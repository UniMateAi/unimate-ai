import "server-only";
import Stripe from "stripe";

// Needs STRIPE_SECRET_KEY in Netlify. Prices are created automatically the first time someone checks out.
export const stripe = process.env.STRIPE_SECRET_KEY ? new Stripe(process.env.STRIPE_SECRET_KEY) : null;

export type Interval = "month" | "year";
const PRICE = {
  month: { lookup: "unimate_premium_monthly", cents: 499 },
  year: { lookup: "unimate_premium_yearly", cents: 2999 },
};

// Finds the Premium price in Stripe, or creates it (A$4.99/month, A$29.99/year) if it isn't there yet.
export async function priceId(s: Stripe, interval: Interval): Promise<string> {
  const p = PRICE[interval];
  const found = await s.prices.list({ lookup_keys: [p.lookup], active: true, limit: 1 });
  if (found.data[0]) return found.data[0].id;
  const products = await s.products.search({ query: "metadata['app']:'unimate-premium'" }).catch(() => null);
  const product = products?.data[0] ?? (await s.products.create({ name: "UniMate Premium", metadata: { app: "unimate-premium" } }));
  const price = await s.prices.create({ product: product.id, currency: "aud", unit_amount: p.cents, recurring: { interval }, lookup_key: p.lookup });
  return price.id;
}

export function siteUrl(req: Request) {
  return process.env.URL ?? new URL(req.url).origin; // Netlify sets URL to the live site address
}
