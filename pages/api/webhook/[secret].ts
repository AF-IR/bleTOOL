/** وب‌هوک ربات: POST /api/webhook/<secret>
 * رشته وب‌هوک یا از env (WEBHOOK_SECRET) یا از دیتابیس (تولید خودکار) خوانده می‌شود.
 */
import type { NextApiRequest, NextApiResponse } from "next";
import { handleUpdate } from "../../../lib/bot/handler";
import { store } from "../../../lib/store";
import type { BaleUpdate } from "../../../lib/types";

let cachedSecret = "";
let cachedAt = 0;

async function currentSecret(): Promise<string> {
  if (cachedSecret && Date.now() - cachedAt < 60_000) return cachedSecret;
  const s = await store.getWebhookSecret();
  cachedSecret = s;
  cachedAt = Date.now();
  return s;
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse,
) {
  if (req.method !== "POST") {
    return res.status(405).json({ ok: false, error: "method not allowed" });
  }

  const secret = Array.isArray(req.query.secret) ? req.query.secret[0] : req.query.secret;
  const expected = await currentSecret();
  if (!expected || secret !== expected) {
    return res.status(401).json({ ok: false, error: "unauthorized" });
  }

  try {
    const update = req.body as BaleUpdate;
    if (update && typeof update.update_id === "number") {
      await handleUpdate(update);
    }
    return res.status(200).json({ ok: true });
  } catch (e) {
    console.error("webhook error:", e);
    return res.status(200).json({ ok: true, handled: false });
  }
}
