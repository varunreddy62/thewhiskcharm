import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
const safe = (s: unknown) => String(s ?? "").replace(/[<>&]/g, " ").slice(0, 700);
async function send(chatId: string, text: string) {
  const token = Deno.env.get("TELEGRAM_BOT_TOKEN"); if (!token || !chatId) return false;
  const r = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, { method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({chat_id:chatId,text,disable_web_page_preview:true}) });
  const j = await r.json(); return r.ok && j.ok;
}
serve(async req => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  try {
    const b = await req.json();
    if (!b.name || !/^[0-9+ -]{8,15}$/.test(String(b.phone || "")) || !b.occasion || !b.requested_date || !b.design_notes) return json({ error: "Please complete the required fields." }, 400);
    const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const requestNumber = `MDC-C-${crypto.randomUUID().slice(0,8).toUpperCase()}`;
    const { data, error } = await db.from("custom_requests").insert({
      request_number: requestNumber, name: safe(b.name), phone: safe(b.phone),
      occasion: safe(b.occasion), servings: safe(b.servings), flavour: safe(b.flavour),
      requested_date: b.requested_date, design_notes: safe(b.design_notes),
      reference_image_url: b.reference_image_url ? safe(b.reference_image_url) : null
    }).select("id").single();
    if (error) throw error;
    const message = ["🎀 NEW CUSTOM CAKE ENQUIRY", `Request: ${requestNumber}`, `Name: ${safe(b.name)}`, `Phone: ${safe(b.phone)}`, `Occasion: ${safe(b.occasion)}`, `Servings: ${safe(b.servings)}`, `Flavour: ${safe(b.flavour)}`, `Needed by: ${safe(b.requested_date)}`, `Design: ${safe(b.design_notes)}`, `Reference: ${safe(b.reference_image_url || "Not provided")}`, "Action: Review and send a quote."].join("\n");
    const owner = Deno.env.get("TELEGRAM_OWNER_CHAT_ID") || "";
    const group = Deno.env.get("TELEGRAM_GROUP_CHAT_ID") || "";
    const results = await Promise.all([send(owner,message),send(group,message)]);
    return json({ request_number: requestNumber, notifications: { owner: results[0], group: results[1] }, notification_warning: results.every(Boolean) ? null : "Enquiry saved; one or more Telegram alerts failed." }, 201);
  } catch (e) { console.error(e); return json({ error: e instanceof Error ? e.message : "Unexpected error" }, 500); }
});