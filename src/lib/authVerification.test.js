import { canUseApp, needsEmailVerification } from "./authVerification";

const passwordUser = (emailVerified) => ({
  uid: "abc",
  email: "trader@example.com",
  emailVerified,
  providerData: [{ providerId: "password" }],
});

test("unverified email/password users cannot use the app", () => {
  expect(needsEmailVerification(passwordUser(false))).toBe(true);
  expect(canUseApp(passwordUser(false))).toBe(false);
});

test("verified email/password users can use the app", () => {
  expect(needsEmailVerification(passwordUser(true))).toBe(false);
  expect(canUseApp(passwordUser(true))).toBe(true);
});

test("Google and MT5 custom-token users are not blocked", () => {
  const googleUser = {
    uid: "g1",
    emailVerified: true,
    providerData: [{ providerId: "google.com" }],
  };
  const mt5User = { uid: "mt5_123", emailVerified: false, providerData: [] };
  expect(canUseApp(googleUser)).toBe(true);
  expect(canUseApp(mt5User)).toBe(true);
});

test("signed-out users cannot use the app", () => {
  expect(needsEmailVerification(null)).toBe(false);
  expect(canUseApp(null)).toBe(false);
  expect(canUseApp(undefined)).toBe(false);
});

test("raw Supabase email users need email_confirmed_at", () => {
  const unconfirmed = {
    id: "u1",
    email_confirmed_at: null,
    identities: [{ provider: "email" }],
  };
  const confirmed = {
    id: "u1",
    email_confirmed_at: "2026-12-28T00:00:00Z",
    identities: [{ provider: "email" }],
  };
  expect(canUseApp(unconfirmed)).toBe(false);
  expect(canUseApp(confirmed)).toBe(true);
});

test("raw Supabase Google users are not blocked", () => {
  const googleUser = {
    id: "g2",
    email_confirmed_at: null,
    identities: [{ provider: "google" }],
    app_metadata: { provider: "google" },
  };
  expect(canUseApp(googleUser)).toBe(true);
});
