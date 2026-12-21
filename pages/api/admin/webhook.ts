/** GET /api/admin/webhook — اطلاعات وضعیت وب‌هوک برای پنل */
import type { NextApiRequest, NextApiResponse } from "next";
import { requireAdmin } from "../../../lib/auth";
import { store } from "../../../lib/store";
import { config } from "../../../lib/config";
import { bale } from "../../../lib/bale";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse,
) {
  if (!requireAdmin(req)) return res.status(401).json({ ok: false, error: "unauthorized" });

  const secret = await store.getWebhookSecret();
  let info: Awaited<ReturnType<typeof bale.getWebhookInfo>> | null = null;
  try {
    info = await bale.getWebhookInfo();
  } catch {
    info = null;
  }
  return res.status(200).json({
    ok: true,
    secretSource: config.webhookSecret ? "env" : secret ? "auto-generated" : "not-set",
    secretSet: !!secret,
    publicUrl: config.publicUrl || null,
    webhookUrl: secret && config.publicUrl ? `${config.publicUrl}/api/webhook/${secret}` : null,
    info,
  });
}
