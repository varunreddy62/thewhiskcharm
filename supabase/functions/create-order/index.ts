import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { ...cors, "Content-Type": "application/json" },
});

async function telegramSend(chatId: string, text: string) {
  const token = Deno.env.get("TELEGRAM_BOT_TOKEN");
  if (!token || !chatId) return { ok: false, error: "Telegram secrets not configured" };
  const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, text, disable_web_page_preview: true }),
  });
  const data = await res.json();
  return res.ok && data.ok ? { ok: true, message_id: data.result?.message_id } : { ok: false, error: data.description || "Telegram send failed" };
}
function safe(s: unknown) { return String(s ?? "").replace(/[<>&]/g, " ").slice(0, 500); }

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  try {
    const body = await req.json();
    const items = Array.isArray(body.items) ? body.items : [];
    const customer = body.customer || {};
    const delivery = body.delivery || {};
    if (!items.length || items.length > 20) return json({ error: "Add between 1 and 20 order items." }, 400);
    if (!customer.name || !/^[0-9+ -]{8,15}$/.test(String(customer.phone || ""))) return json({ error: "Valid customer name and phone are required." }, 400);
    if (!delivery.address_line1 || !delivery.area || !/^[0-9]{6}$/.test(String(delivery.pincode || "")) || !delivery.requested_date) return json({ error: "Complete delivery address, 6-digit PIN code and requested date." }, 400);

    const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const ids = [...new Set(items.map((x: any) => String(x.product_id)))];
    const { data: products, error: productError } = await supabase.from("products").select("id,name,price_paise,is_active").in("id", ids).eq("is_active", true);
    if (productError) throw productError;
    if (!products || products.length !== ids.length) return json({ error: "One or more cakes are unavailable. Refresh and try again." }, 400);

    const normalized = items.map((item: any) => {
      const product = products.find((p: any) => p.id === String(item.product_id));
      const quantity = Number(item.quantity);
      if (!product || !Number.isInteger(quantity) || quantity < 1 || quantity > 20) throw new Error("Invalid product or quantity.");
      return { product_id: product.id, product_name: product.name, quantity, unit_price_paise: product.price_paise, line_total_paise: product.price_paise * quantity };
    });
    const subtotal = normalized.reduce((sum: number, x: any) => sum + x.line_total_paise, 0);
    const deliveryFee = 0; // Configure authoritative PIN-code zone pricing before production.
    const total = subtotal + deliveryFee;
    const orderNumber = `MDC-${new Date().getFullYear()}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;

    const { data: order, error: orderError } = await supabase.from("orders").insert({
      order_number: orderNumber, customer_name: safe(customer.name), phone: safe(customer.phone),
      address_line1: safe(delivery.address_line1), area: safe(delivery.area),
      city: safe(delivery.city || "Hyderabad"), state: safe(delivery.state || "Telangana"),
      pincode: String(delivery.pincode), requested_date: delivery.requested_date,
      notes: safe(body.notes), subtotal_paise: subtotal, delivery_fee_paise: deliveryFee, total_paise: total,
    }).select("id,order_number").single();
    if (orderError) throw orderError;

    const { error: itemError } = await supabase.from("order_items").insert(normalized.map((x: any) => ({ ...x, order_id: order.id })));
    if (itemError) {
      await supabase.from("orders").delete().eq("id", order.id);
      throw itemError;
    }

    const message = [
      "🎂 NEW WEBSITE ORDER",
      `Order: ${orderNumber}`,
      `Customer: ${safe(customer.name)}`,
      `Phone: ${safe(customer.phone)}`,
      ...normalized.map((x: any) => `Cake: ${safe(x.product_name)} × ${x.quantity}`),
      `Requested date: ${safe(delivery.requested_date)}`,
      `Address: ${safe(delivery.address_line1)}, ${safe(delivery.area)}, ${safe(delivery.pincode)}`,
      `Subtotal: ₹${(subtotal / 100).toFixed(2)}`,
      `Delivery: ₹${(deliveryFee / 100).toFixed(2)}`,
      `Total: ₹${(total / 100).toFixed(2)}`,
      "Status: PENDING REVIEW",
    ].join("\n");

    const ownerChat = Deno.env.get("TELEGRAM_OWNER_CHAT_ID") || "";
    const groupChat = Deno.env.get("TELEGRAM_GROUP_CHAT_ID") || "";
    const destinations = await Promise.all([
      ownerChat ? telegramSend(ownerChat, message) : Promise.resolve({ ok: false, error: "Owner chat not configured" }),
      groupChat ? telegramSend(groupChat, message) : Promise.resolve({ ok: false, error: "Staff group not configured" }),
    ]);
    return json({
      order_number: orderNumber, status: "PENDING_REVIEW", total_paise: total,
      notifications: { owner: destinations[0].ok, group: destinations[1].ok },
      notification_warning: destinations.every(x => x.ok) ? null : "Order saved, but one or more Telegram notifications failed. Check server logs and retry.",
    }, 201);
  } catch (e) {
    console.error("create-order error", e);
    return json({ error: e instanceof Error ? e.message : "Unexpected server error" }, 500);
  }
});