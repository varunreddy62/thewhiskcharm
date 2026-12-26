import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const isSupabaseConfigured = Boolean(url && anonKey && !url.includes("YOUR_PROJECT"));
export const supabase = isSupabaseConfigured
  ? createClient(url!, anonKey!)
  : null;

export type Product = {
  id: string;
  name: string;
  description: string;
  price_paise: number;
  category: string;
  image_url: string;
  tag?: string;
};

export async function submitOrder(payload: Record<string, unknown>) {
  if (!supabase) throw new Error("Supabase is not configured. Add your project URL and anon key to .env.");
  const { data, error } = await supabase.functions.invoke("create-order", { body: payload });
  if (error) throw new Error(error.message || "Could not submit order.");
  if (data?.error) throw new Error(data.error);
  return data;
}

export async function submitCustomRequest(payload: Record<string, unknown>) {
  if (!supabase) throw new Error("Supabase is not configured. Add your project URL and anon key to .env.");
  const { data, error } = await supabase.functions.invoke("create-custom-request", { body: payload });
  if (error) throw new Error(error.message || "Could not submit enquiry.");
  if (data?.error) throw new Error(data.error);
  return data;
}