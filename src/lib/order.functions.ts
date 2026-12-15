import { createServerFn } from "@tanstack/react-start";
import { notifyOwner } from "@lovable.dev/email-js";

import { normalizePhone, orderSchema, orderTotal } from "./order";
import { readSiteSettings } from "./site.server";

export const placeOrder = createServerFn({ method: "POST" })
  .inputValidator((d) => orderSchema.parse(d))
  .handler(async ({ data }) => {
    const phone = normalizePhone(data.phone);
    if (!phone) return { ok: false as const };

    const id = crypto.randomUUID();
    let priceTaka: number;
    try {
      priceTaka = (await readSiteSettings()).priceTaka;
    } catch (error) {
      console.error(error);
      return { ok: false as const };
    }
    const total = orderTotal(data.quantity, priceTaka, data.customTotalTaka);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("orders").insert({
      id,
      customer_name: data.name,
      phone,
      address: data.address,
      customer_note: data.note,
      quantity: data.quantity,
      total_taka: total,
    });
    if (error) {
      console.error("order insert failed", error.message);
      return { ok: false as const };
    }
    if (data.trap) return { ok: true as const, total, eventId: "" }; // a bot: stored, not emailed

    await notifyOwner(
      {
        subject: "New SEEZ Super 4 Combo order",
        text: `Name: ${data.name}\nPhone: ${phone}\nAddress: ${data.address}\nQuantity: ${data.quantity}\nTotal: ${total} taka (cash on delivery)`,
      },
      { apiKey: process.env["LOVABLE_API_KEY"], idempotencyKey: `order-${id}` },
    );
    return { ok: true as const, total, eventId: id };
  });
