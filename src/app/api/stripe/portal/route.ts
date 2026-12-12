import { admin, requestUser } from "@/lib/server/admin";
import { siteUrl, stripe } from "@/lib/server/stripe";

// Opens Stripe's billing page, where Premium users can cancel or change their card.
export async function POST(req: Request) {
  if (!stripe || !admin) return Response.json({ error: "Payments aren't switched on yet." }, { status: 503 });
  const user = await requestUser(req);
  if (!user) return Response.json({ error: "Log in first." }, { status: 401 });
  const { data: row } = await admin.from("subscriptions").select("stripe_customer_id").eq("user_id", user.id).maybeSingle();
  if (!row?.stripe_customer_id) return Response.json({ error: "No subscription found." }, { status: 404 });
  const session = await stripe.billingPortal.sessions.create({ customer: row.stripe_customer_id, return_url: `${siteUrl(req)}/premium` });
  return Response.json({ url: session.url });
}
