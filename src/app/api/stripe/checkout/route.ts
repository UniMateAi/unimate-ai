import { admin, isPremium, requestUser } from "@/lib/server/admin";
import { priceId, siteUrl, stripe, type Interval } from "@/lib/server/stripe";

// Starts a Stripe Checkout for Premium and returns the payment page URL.
export async function POST(req: Request) {
  if (!stripe || !admin) return Response.json({ error: "Payments aren't switched on yet. Check back soon!" }, { status: 503 });
  const user = await requestUser(req);
  if (!user) return Response.json({ error: "Log in first so Premium is saved to your account." }, { status: 401 });
  if (await isPremium(user.id)) return Response.json({ error: "You're already Premium!" }, { status: 400 });

  const body = await req.json().catch(() => ({}));
  const interval: Interval = body.interval === "year" ? "year" : "month";

  // Reuse the Stripe customer if this user has paid before.
  const { data: row } = await admin.from("subscriptions").select("stripe_customer_id").eq("user_id", user.id).maybeSingle();
  let customer = row?.stripe_customer_id as string | undefined;
  if (!customer) {
    customer = (await stripe.customers.create({ email: user.email, metadata: { user_id: user.id } })).id;
    await admin.from("subscriptions").upsert({ user_id: user.id, stripe_customer_id: customer, status: "none" });
  }

  const site = siteUrl(req);
  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    customer,
    client_reference_id: user.id,
    line_items: [{ price: await priceId(stripe, interval), quantity: 1 }],
    subscription_data: { metadata: { user_id: user.id } },
    allow_promotion_codes: true,
    success_url: `${site}/premium?paid=1`,
    cancel_url: `${site}/premium`,
  });
  return Response.json({ url: session.url });
}
