import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

// null until the Supabase keys are set, so the app still works without logins.
export const supabase: SupabaseClient | null = url && key ? createClient(url, key) : null;
