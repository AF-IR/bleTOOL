/**
 * /api/admin/broadcast — پیام همگانی
 * POST { text, onlyBlocked?, onlySubs? } — به کاربران (تا ۵۰۰ نفر در هر فراخوان)
 */
import type { NextApiRequest, NextApiResponse } from "next";
import { requireAdmin } from "../../../lib/auth";
import { store } from "../../../lib/store";
import { bale } from "../../../lib/bale";
import type { BotUser } from "../../../lib/types";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse,
) {
  if (!requireAdmin(req)) return res.status(401).json({ ok: false, error: "unauthorized" });
  if (req.method !== "POST") {
    return res.status(405).json({ ok: false, error: "method not allowed" });
  }

  const text = String(req.body?.text || "").trim();
  const onlySubs = !!req.body?.onlySubs;
  if (!text) return res.status(400).json({ ok: false, error: "متن الزامی است" });

  let users = (await store.allUsers()).filter((u) => !u.blocked);
  if (onlySubs) users = users.filter((u) => u.planUntil > Date.now());
  users = users.slice(0, 500);

  let sent = 0;
  let failed = 0;
  for (const u of users) {
    try {
      await bale.sendMessage(u.id, text);
      sent++;
    } catch {
      failed++;
    }
  }
  return res.status(200).json({ ok: true, sent, failed, total: users.length });
}
