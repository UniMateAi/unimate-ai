import "server-only";
import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";
import { FREE_LIMITS } from "@/lib/plan";
import { weekKey } from "@/lib/game";

// Server-only Supabase client with full access. Never import this into a page.
// Needs SUPABASE_SECRET_KEY (Supabase -> Project Settings -> API Keys -> Secret key) in Netlify.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const secret = process.env.SUPABASE_SECRET_KEY;
export const admin: SupabaseClient | null = url && secret ? createClient(url, secret, { auth: { persistSession: false } }) : null;

// The logged-in user who sent this request (from the "Authorization: Bearer <token>" header).
export async function requestUser(req: Request): Promise<User | null> {
  const token = req.headers.get("authorization")?.replace(/^Bearer /, "");
  if (!token || !admin) return null;
  const { data } = await admin.auth.getUser(token);
  return data.user ?? null;
}

export const ACTIVE = ["active", "trialing", "past_due"];

export async function isPremium(userId: string): Promise<boolean> {
  if (!admin) return false;
  const { data } = await admin.from("subscriptions").select("status,current_period_end").eq("user_id", userId).maybeSingle();
  return !!data && ACTIVE.includes(data.status) && (!data.current_period_end || Date.parse(data.current_period_end) > Date.now());
}

// Free plan AI uploads, counted on the server so they can't be reset from the browser.
export async function uploadsUsed(userId: string): Promise<number> {
  if (!admin) return 0;
  const { data } = await admin.from("ai_usage").select("uploads").eq("user_id", userId).eq("week_key", weekKey(new Date())).maybeSingle();
  return data?.uploads ?? 0;
}

export async function countUpload(userId: string) {
  if (!admin) return;
  const wk = weekKey(new Date());
  const used = await uploadsUsed(userId);
  await admin.from("ai_usage").upsert({ user_id: userId, week_key: wk, uploads: used + 1 });
}

export const FREE_UPLOADS = FREE_LIMITS.uploadsPerWeek;
