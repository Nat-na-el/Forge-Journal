// netlify/functions/stripe-checkout.js
// Creates a Stripe Checkout session for a Pro/Ultra subscription.
// Pricing.jsx calls this; it did not exist before, so checkout 404'd.
//
// Required Netlify environment variables:
//   STRIPE_SECRET_KEY   – from dashboard.stripe.com (never in the browser)
//   STRIPE_PRICE_PRO    – Stripe price id for the Pro plan
//   STRIPE_PRICE_ULTRA  – Stripe price id for the Ultra plan
//   FIREBASE_SERVICE_ACCOUNT – service-account JSON (verifies the user)
//   SITE_ORIGIN         – optional extra allowed origin for redirect URLs
//
// The price id sent by the browser is only accepted if it matches one of
// the server-configured prices, so a tampered client cannot check out at
// an arbitrary price.

const admin = require("firebase-admin");

const json = (statusCode, body) => ({
  statusCode,
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

function getAdmin() {
  if (!admin.apps.length) {
    if (!process.env.FIREBASE_SERVICE_ACCOUNT) {
      throw new Error("FIREBASE_SERVICE_ACCOUNT is not configured");
    }
    admin.initializeApp({
      credential: admin.credential.cert(
        JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)
      ),
    });
  }
  return admin;
}

async function verifyUser(idToken) {
  if (!idToken) return null;
  try {
    const decoded = await getAdmin().auth().verifyIdToken(idToken);
    return { uid: decoded.uid, email: decoded.email || null };
  } catch {
    return null;
  }
}

function allowedRedirect(url) {
  try {
    const parsed = new URL(url);
    const allowedHosts = new Set(["forgejournal.netlify.app", "localhost"]);
    if (process.env.SITE_ORIGIN) {
      allowedHosts.add(new URL(process.env.SITE_ORIGIN).host);
    }
    return (
      (parsed.protocol === "https:" || parsed.hostname === "localhost") &&
      allowedHosts.has(parsed.host)
    );
  } catch {
    return false;
  }
}

exports.handler = async (event) => {
  if (event.httpMethod !== "POST") return json(405, { error: "Method not allowed" });
  if (!process.env.STRIPE_SECRET_KEY) {
    return json(501, { error: "Payments are not configured yet." });
  }

  const token = (event.headers.authorization || event.headers.Authorization || "").replace(
    /^Bearer\s+/i,
    ""
  );
  const user = await verifyUser(token);
  if (!user) return json(401, { error: "Please log in again." });

  let payload;
  try {
    payload = JSON.parse(event.body || "{}");
  } catch {
    return json(400, { error: "Bad request" });
  }

  const prices = {
    pro: process.env.STRIPE_PRICE_PRO,
    ultra: process.env.STRIPE_PRICE_ULTRA,
  };
  const tier = payload.tier;
  if (!prices[tier] || payload.priceId !== prices[tier]) {
    return json(400, { error: "Unknown plan." });
  }
  if (!allowedRedirect(payload.successUrl) || !allowedRedirect(payload.cancelUrl)) {
    return json(400, { error: "Invalid redirect URL." });
  }

  const form = new URLSearchParams({
    mode: "subscription",
    "line_items[0][price]": prices[tier],
    "line_items[0][quantity]": "1",
    success_url: payload.successUrl,
    cancel_url: payload.cancelUrl,
    client_reference_id: user.uid,
    "metadata[uid]": user.uid,
    "metadata[tier]": tier,
    "subscription_data[metadata][uid]": user.uid,
    "subscription_data[metadata][tier]": tier,
  });
  if (user.email) form.set("customer_email", user.email);

  try {
    const res = await fetch("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: form.toString(),
    });
    const data = await res.json();
    if (!res.ok || !data.url) {
      console.error("Stripe checkout error:", res.status, data.error && data.error.message);
      return json(502, { error: "Could not start checkout. Please try again." });
    }
    return json(200, { url: data.url });
  } catch (err) {
    console.error("Stripe checkout function error:", err);
    return json(500, { error: "Could not start checkout. Please try again." });
  }
};
