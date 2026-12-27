// Email/password accounts must confirm their email before using the app.
//
// With Supabase, an unconfirmed email/password user normally gets no
// session at all (email confirmation is required on the project), so
// they never reach the app shell. This check is defence in depth for
// the cases where a session does exist before confirmation (e.g. if
// the project's confirmation setting is ever relaxed): a password user
// whose email is not confirmed is blocked, while Google users arrive
// already confirmed by Google and are never blocked.
//
// Accepts both the wrapped user shape used across the app
// ({ uid, emailVerified, providerData }) and a raw Supabase user
// ({ id, email_confirmed_at, identities / app_metadata }).
export function needsEmailVerification(user) {
  if (!user) return false;

  const providers = user.providerData || [];
  const isPasswordUser =
    providers.some((provider) => provider.providerId === "password") ||
    (user.identities || []).some((identity) => identity.provider === "email") ||
    user.app_metadata?.provider === "email";
  if (!isPasswordUser) return false;

  if (typeof user.emailVerified === "boolean") return !user.emailVerified;
  return !user.email_confirmed_at;
}

export function canUseApp(user) {
  return !!user && !needsEmailVerification(user);
}
