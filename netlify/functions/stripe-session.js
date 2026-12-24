// netlify/functions/stripe-session.js
// Verifies a completed Stripe Checkout session and records the subscription
// on users/{uid} from the server. The browser must never write the
// subscription field itself (firestore.rules blocks it), otherwise anyone
// could grant themselves Pro for free.
//
// Required Netlify environment variables:
//   STRIPE_SECRET_KEY (see stripe-checkout.js)
//   FIREBASE_SERVICE_ACCOUNT – same service-account JSON the mt5 function uses
//
// Note: this confirms the initial purchase only. Renewals, cancellations
// and failed payments still need a Stripe webhook to stay in sync.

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
    return decoded.uid;
  } catch {
    return null;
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
  const uid = await verifyUser(token);
  if (!uid) return json(401, { error: "Please log in again." });

  let payload;
  try {
    payload = JSON.parse(event.body || "{}");
  } catch {
    return json(400, { error: "Bad request" });
  }
  const sessionId = String(payload.sessionId || "");
  if (!/^cs_[A-Za-z0-9_]+$/.test(sessionId)) {
    return json(400, { error: "Invalid session." });
  }

  try {
    const res = await fetch(
      `https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sessionId)}`,
      { headers: { Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}` } }
    );
    const session = await res.json();
    if (!res.ok) return json(502, { error: "Could not verify checkout." });

    const sessionUid =
      session.client_reference_id || (session.metadata && session.metadata.uid);
    const tier = session.metadata && session.metadata.tier;
    if (sessionUid !== uid || !["pro", "ultra"].includes(tier)) {
      return json(403, { error: "This checkout does not belong to your account." });
    }
    if (session.status !== "complete" || session.payment_status !== "paid") {
      return json(409, { error: "Payment is not complete yet." });
    }

    const subscription = {
      tier,
      status: "active",
      stripeCustomerId: session.customer || null,
      stripeSubscriptionId: session.subscription || null,
      stripeSessionId: session.id,
      updatedAt: new Date().toISOString(),
    };
    await getAdmin()
      .firestore()
      .collection("users")
      .doc(uid)
      .set({ subscription }, { merge: true });

    return json(200, { subscription });
  } catch (err) {
    console.error("Stripe session function error:", err);
    return json(500, { error: "Could not verify checkout." });
  }
};
