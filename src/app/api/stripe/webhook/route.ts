import type Stripe from "stripe";
import { admin } from "@/lib/server/admin";
import { stripe } from "@/lib/server/stripe";

// Stripe calls this when someone pays, renews, cancels or a payment fails.
// Needs STRIPE_WEBHOOK_SECRET (from the webhook you add in Stripe) in Netlify.
export async function POST(req: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!stripe || !secret) return new Response("Payments not configured", { status: 503 });

  const raw = await req.text();
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(raw, req.headers.get("stripe-signature") ?? "", secret);
  } catch {
    return new Response("Bad signature", { status: 400 });
  }

  if (event.type === "checkout.session.completed") {
    const s = event.data.object;
    if (s.mode === "subscription" && s.subscription) {
      const sub = await stripe.subscriptions.retrieve(typeof s.subscription === "string" ? s.subscription : s.subscription.id);
      await save(sub, s.client_reference_id);
    }
  } else if (event.type.startsWith("customer.subscription.")) {
    await save(event.data.object as Stripe.Subscription);
  }
  return Response.json({ received: true });
}

async function save(sub: Stripe.Subscription, userIdHint?: string | null) {
  const userId = sub.metadata?.user_id || userIdHint;
  if (!userId) return console.error("Subscription without a user id", sub.id);
  if (!admin) return console.error("SUPABASE_SECRET_KEY missing: can't save subscription", sub.id);
  const item = sub.items.data[0];
  const { error } = await admin.from("subscriptions").upsert({
    user_id: userId,
    stripe_customer_id: typeof sub.customer === "string" ? sub.customer : sub.customer.id,
    stripe_subscription_id: sub.id,
    status: sub.status,
    interval: item?.price.recurring?.interval ?? null,
    current_period_end: item?.current_period_end ? new Date(item.current_period_end * 1000).toISOString() : null,
    cancel_at_period_end: sub.cancel_at_period_end,
    updated_at: new Date().toISOString(),
  });
  if (error) {
    console.error("Couldn't save subscription", error);
    throw new Error("save failed"); // makes Stripe retry later
  }
}
