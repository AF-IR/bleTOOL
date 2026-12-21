/**
 * راه‌اندازی خودکار وب‌هوک: POST /api/setup (نیاز به توکن ادمین)
 * - اگر WEBHOOK_SECRET در env نباشد، رشته امن به‌صورت خودکار تولید و در دیتابیس ذخیره می‌شود
 * - آدرس https://<دامنه>/api/webhook/<secret> به‌صورت خودکار در بله ست می‌شود
 */
import type { NextApiRequest, NextApiResponse } from "next";
import { requireAdmin } from "../../lib/auth";
import { store } from "../../lib/store";
import { config } from "../../lib/config";
import { bale } from "../../lib/bale";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse,
) {
  if (!requireAdmin(req)) return res.status(401).json({ ok: false, error: "unauthorized" });
  if (req.method !== "POST") {
    return res.status(405).json({ ok: false, error: "method not allowed" });
  }

  try {
    const secret = await store.ensureWebhookSecret();
    const domain = config.publicUrl;
    if (!domain) {
      return res.status(400).json({
        ok: false,
        error:
          "آدرس عمومی پیدا نشد. متغیر PUBLIC_APP_URL را روی دامنه پروژه تنظیم کنید و Redeploy بزنید.",
      });
    }
    const url = `${domain}/api/webhook/${secret}`;
    const result = await bale.setWebhook(url);
    const info = await bale.getWebhookInfo();
    return res.status(200).json({
      ok: true,
      url,
      secretSource: config.webhookSecret ? "env" : "auto-generated",
      result,
      info,
    });
  } catch (e) {
    return res.status(500).json({ ok: false, error: String(e) });
  }
}
