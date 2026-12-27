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
