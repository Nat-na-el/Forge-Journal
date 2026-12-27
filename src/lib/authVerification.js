// Email/password accounts must confirm their email before using the app.
//
// Firebase signs a brand-new email/password user in immediately, so
// checking only "is there a user?" lets an unverified account straight
// into the dashboard (and creates its default account) before the
// confirmation email is even sent. Google accounts arrive already
// verified by Google, and MT5 custom-token users have no password
// provider, so neither of those is blocked here.
export function needsEmailVerification(user) {
  if (!user || user.emailVerified) return false;
  const providers = user.providerData || [];
  return providers.some((provider) => provider.providerId === "password");
}

export function canUseApp(user) {
  return !!user && !needsEmailVerification(user);
}
