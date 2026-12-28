// src/lib/auth.js — Supabase Auth behind the user shape the app already
// uses ({ uid, email, displayName, emailVerified, providerData,
// getIdToken(), reload() }), so pages did not need to change how they
// read the signed-in user. This replaces firebase/auth.
import { supabase } from "./supabaseClient";

const PROVIDER_IDS = { email: "password", google: "google.com" };

export function wrapUser(sbUser) {
  if (!sbUser) return null;
  const meta = sbUser.user_metadata || {};
  const identities = sbUser.identities || [];
  const providerData = identities.length
    ? identities.map((identity) => ({
        providerId: PROVIDER_IDS[identity.provider] || identity.provider,
      }))
    : sbUser.app_metadata?.provider
      ? [
          {
            providerId:
              PROVIDER_IDS[sbUser.app_metadata.provider] ||
              sbUser.app_metadata.provider,
          },
        ]
      : [];
  const isPasswordUser = providerData.some((p) => p.providerId === "password");

  const user = {
    uid: sbUser.id,
    email: sbUser.email || null,
    displayName: meta.display_name || meta.full_name || meta.name || null,
    // Google users arrive confirmed by Google; only password users can
    // be unconfirmed.
    emailVerified: !isPasswordUser || Boolean(sbUser.email_confirmed_at),
    providerData,
    // Raw Supabase user, for anything that needs the original shape.
    supabaseUser: sbUser,
    async reload() {
      const { data, error } = await supabase.auth.getUser();
      if (!error && data?.user) {
        const fresh = wrapUser(data.user);
        user.emailVerified = fresh.emailVerified;
        user.displayName = fresh.displayName;
        user.supabaseUser = data.user;
        if (auth.currentUser?.uid === user.uid) auth.currentUser = user;
      }
      return user;
    },
    async getIdToken() {
      const { data } = await supabase.auth.getSession();
      return data?.session?.access_token || null;
    },
  };
  return user;
}

// The auth object pages import: currentUser + onAuthStateChanged +
// signOut, mirroring how the app used Firebase Auth.
export const auth = {
  currentUser: null,
  onAuthStateChanged(callback) {
    let active = true;
    let lastSignature = "__unset__";
    const emit = (sbUser) => {
      if (!active) return;
      const wrapped = wrapUser(sbUser);
      const signature = wrapped
        ? `${wrapped.uid}|${wrapped.emailVerified}|${wrapped.displayName || ""}`
        : "null";
      if (signature === lastSignature) return;
      lastSignature = signature;
      auth.currentUser = wrapped;
      callback(wrapped);
    };

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      emit(session?.user || null);
    });
    // Deliver the restored session promptly even if the change event
    // has not fired yet (deduplicated by signature above).
    supabase.auth
      .getSession()
      .then(({ data }) => emit(data?.session?.user || null))
      .catch(() => emit(null));

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  },
  async signOut() {
    const { error } = await supabase.auth.signOut();
    auth.currentUser = null;
    if (error) throw error;
  },
};

// Keep auth.currentUser in sync from module load, so pages that read it
// synchronously (Topbar, Pricing) see the restored session.
supabase.auth
  .getSession()
  .then(({ data }) => {
    auth.currentUser = wrapUser(data?.session?.user || null);
  })
  .catch(() => {});
supabase.auth.onAuthStateChange((_event, session) => {
  auth.currentUser = wrapUser(session?.user || null);
});

function authError(message, code) {
  const err = new Error(message);
  err.code = code;
  return err;
}

function mapSignInError(error) {
  const message = error?.message || "Login failed. Check your credentials.";
  if (/email not confirmed/i.test(message)) {
    return authError(message, "auth/email-not-confirmed");
  }
  if (/invalid login credentials/i.test(message)) {
    return authError(message, "auth/invalid-credential");
  }
  if (/rate limit|too many/i.test(message)) {
    return authError(message, "auth/too-many-requests");
  }
  return authError(message, error?.code || "auth/unknown");
}

export async function signInWithEmailAndPassword(_auth, email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });
  if (error) throw mapSignInError(error);
  const user = wrapUser(data.user);
  auth.currentUser = user;
  return { user };
}

// Registers with Supabase, which sends the confirmation email itself
// (email confirmation is required on the project) and returns no
// session until the link is clicked. Returns needsConfirmation so the
// Register page can show the "check your email" notice without trying
// to send a second email.
export async function createUserWithEmailAndPassword(_auth, email, password) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${window.location.origin}/login?confirmed=1`,
    },
  });
  if (error) {
    const message = error.message || "Account creation failed.";
    if (/already registered|already exists/i.test(message)) {
      throw authError(message, "auth/email-already-in-use");
    }
    if (/password/i.test(message) && /weak|short|least/i.test(message)) {
      throw authError(message, "auth/weak-password");
    }
    if (/invalid.*email|email.*invalid/i.test(message)) {
      throw authError(message, "auth/invalid-email");
    }
    throw authError(message, error.code || "auth/unknown");
  }
  // With confirmation required, signing up an existing email returns a
  // user with no identities instead of an error (enumeration guard).
  if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
    throw authError(
      "That email already has an account.",
      "auth/email-already-in-use"
    );
  }
  return {
    user: wrapUser(data.user),
    needsConfirmation: !data.session,
  };
}

// Resend the confirmation email (Login's unverified path and Settings).
export async function sendEmailVerification(user) {
  const email = typeof user === "string" ? user : user?.email;
  if (!email) throw authError("No email address to verify.", "auth/invalid-email");
  const { error } = await supabase.auth.resend({
    type: "signup",
    email,
    options: { emailRedirectTo: `${window.location.origin}/login?confirmed=1` },
  });
  if (error) throw authError(error.message, error.code || "auth/unknown");
}

// Google sign-in is a full-page OAuth redirect on Supabase (there is no
// popup equivalent), so this navigates away and the session is picked
// up by the auth listener when Google returns to /dashboard.
export async function signInWithGoogle() {
  const { error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${window.location.origin}/dashboard` },
  });
  if (error) throw authError(error.message, error.code || "auth/unknown");
}

export async function signOut() {
  return auth.signOut();
}

export async function updateProfile(user, { displayName } = {}) {
  const { data, error } = await supabase.auth.updateUser({
    data: { display_name: displayName || null },
  });
  if (error) throw authError(error.message, error.code || "auth/unknown");
  const wrapped = wrapUser(data.user);
  if (user) user.displayName = wrapped.displayName;
  auth.currentUser = wrapped;
  return wrapped;
}
