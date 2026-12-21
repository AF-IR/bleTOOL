/** روتر اصلی ربات — تمام آپدیت‌های بله اینجا پردازش می‌شوند */
import { bale, normalize, BaleApiError } from "../bale";
import type { ReplyMarkup } from "../bale";
import { store } from "../store";
import type { BaleUpdate, BotUser, ToolToggles } from "../types";
import { texts, toolsListHtml, statusLimit } from "./texts";
import { joinButtons, mainKeyboard, quotaButtons } from "./keyboards";
import {
  classifyLink,
  extractUrl,
  isNonDirectLink,
  parseGithubRepo,
  sendByBale,
} from "./link";
import {
  formatSearchResults,
  githubRepoZip,
  githubSearch,
  safeCalc,
  sendQr,
  sendWeather,
  shortenUrl,
  wikiSummary,
} from "./tools";
import {
  confirmPurchase,
  handlePreCheckout,
  handleSuccessfulPayment,
  sendInvoiceFor,
  showBuyMenu,
} from "./pay";

const BOT_LINK_BASE = process.env.BOT_LINK_BASE || "https://ble.ir";
let botUsername: string | null = null;

async function getBotUsername(): Promise<string> {
  if (!botUsername) {
    const me = await bale.getMe();
    botUsername = me.username || "";
  }
  return botUsername;
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function faDate(ms: number): string {
  return new Date(ms).toLocaleDateString("fa-IR", { year: "numeric", month: "long", day: "numeric" });
}

async function send(chatId: number, text: string, markup?: ReplyMarkup) {
  try {
    await bale.sendMessage(chatId, text, markup ? { reply_markup: markup } : undefined);
  } catch (e) {
    console.error("sendMessage failed", chatId, e);
  }
}

// ---------------------------------------------------------- policy gates

async function ensureJoined(user: BotUser): Promise<boolean> {
  const { ok, missing } = await store.hasJoinedChannels(user.id);
  if (ok) return true;
  await send(
    user.id,
    texts.mustJoinChannels,
    joinButtons(missing.map((m) => ({ link: m.link, title: m.title }))),
  );
  return false;
}

/** بررسی سهمیه: true = مجاز (هنوز کسر نشده) */
async function allowOperation(user: BotUser): Promise<
  { ok: true; mode: "free" | "tokens" | "plan" } | { ok: false; mode: "denied" }
> {
  const settings = await store.getSettings();
  const q = await store.quotaInfo(user, settings);
  if (q.planActive) return { ok: true, mode: "plan" };
  if (q.remaining > 0) return { ok: true, mode: "free" };
  if (user.tokens >= 1) return { ok: true, mode: "tokens" };
  await send(
    user.id,
    texts.quotaExhausted({ monthly: settings.monthlyPriceToman }),
    quotaButtons(),
  );
  return { ok: false, mode: "denied" };
}

/** کسر سهمیه/توکن بعد از موفقیت عملیات */
async function chargeAfterSuccess(user: BotUser, mode: "free" | "tokens" | "plan"): Promise<void> {
  if (mode === "free") {
    await store.consumeQuota(user.id);
    return;
  }
  if (mode === "tokens") {
    user.tokens -= 1;
    await store.saveUser(user);
    await send(user.id, texts.opToken(user.tokens));
  }
}

async function logOpSafe(userId: number, tool: string, target: string, ok: boolean) {
  try {
    await store.logOp({ userId, tool, target: target.slice(0, 120), ok });
  } catch (e) {
    console.error("logOp failed", e);
  }
}

// ---------------------------------------------------------- downloader

async function handleFileLink(user: BotUser, chatId: number, url: string, tools: ToolToggles) {
  if (!tools.downloader) {
    await send(chatId, texts.toolDisabled);
    return;
  }
  if (isNonDirectLink(url)) {
    await send(chatId, texts.notDirectHint + "\n\n" + texts.unsupported);
    await logOpSafe(user.id, "download", url, false);
    return;
  }
  const gate = await allowOperation(user);
  if (!gate.ok) return;

  const info = classifyLink(url);
  try {
    // آپلود کاملاً توسط خود بله از لینک مستقیم — سرور فقط URL را می‌دهد
    await sendByBale(chatId, info, `📄 ${info.filename}`);
    await chargeAfterSuccess(user, gate.mode);
    await logOpSafe(user.id, "download", url, true);
  } catch (e) {
    await logOpSafe(user.id, "download", url, false);
    if (e instanceof BaleApiError) {
      await send(chatId, texts.unsupported);
      const settings = await store.getSettings();
      await send(chatId, texts.quotaHintMb(settings.maxFileHintMb));
    } else {
      throw e;
    }
  }
}

// ---------------------------------------------------------- github

async function handleRepo(user: BotUser, chatId: number, arg: string, tools: ToolToggles) {
  if (!tools.github) {
    await send(chatId, texts.toolDisabled);
    return;
  }
  const ref = parseGithubRepo(arg);
  if (!ref) {
    await send(chatId, texts.usage({ cmd: "repo", example: "vercel/next.js یا لینک ریپو" }));
    return;
  }
  const gate = await allowOperation(user);
  if (!gate.ok) return;
  try {
    await githubRepoZip(chatId, ref);
    await chargeAfterSuccess(user, gate.mode);
    await logOpSafe(user.id, "github-repo", `${ref.owner}/${ref.repo}`, true);
  } catch (e) {
    await logOpSafe(user.id, "github-repo", `${ref.owner}/${ref.repo}`, false);
    if (e instanceof BaleApiError) {
      await send(chatId, texts.repoNotFound);
      const settings = await store.getSettings();
      await send(chatId, texts.quotaHintMb(settings.maxFileHintMb));
    } else {
      throw e;
    }
  }
}

async function handleSearch(user: BotUser, chatId: number, query: string, tools: ToolToggles) {
  if (!tools.github) {
    await send(chatId, texts.toolDisabled);
    return;
  }
  if (!query) {
    await send(chatId, texts.usage({ cmd: "search", example: "bale bot" }));
    return;
  }
  const gate = await allowOperation(user);
  if (!gate.ok) return;
  try {
    const items = await githubSearch(query, 5);
    if (items.length === 0) {
      await send(chatId, texts.noResult);
      return;
    }
    await send(chatId, formatSearchResults(items), mainKeyboard());
    await chargeAfterSuccess(user, gate.mode);
    await logOpSafe(user.id, "github-search", query, true);
  } catch (e) {
    await logOpSafe(user.id, "github-search", query, false);
    if (e instanceof Error && e.message === "RATE_LIMIT") {
      await send(chatId, texts.rateLimit);
    } else {
      await send(chatId, texts.noResult);
    }
  }
}

// ---------------------------------------------------------- other tools

async function runTool(
  user: BotUser,
  chatId: number,
  tool: "qr" | "weather" | "wiki" | "short" | "calc",
  arg: string,
  tools: ToolToggles,
) {
  const flagMap = { qr: tools.qr, weather: tools.weather, wiki: tools.wiki, short: tools.shortlink, calc: tools.calc };
  if (!flagMap[tool]) {
    await send(chatId, texts.toolDisabled);
    return;
  }
  const needsArg = tool !== "calc";
  if (needsArg && !arg) {
    const examples: Record<string, { cmd: string; example: string }> = {
      qr: { cmd: "qr", example: "متن یا لینک شما" },
      weather: { cmd: "weather", example: "تهران" },
      wiki: { cmd: "wiki", example: "نادر شاه" },
      short: { cmd: "short", example: "https://example.com/very/long/url" },
      calc: { cmd: "calc", example: "25*(3+4)" },
    };
    await send(chatId, texts.usage(examples[tool]));
    return;
  }
  const gate = await allowOperation(user);
  if (!gate.ok) return;

  try {
    switch (tool) {
      case "qr":
        await sendQr(chatId, arg);
        break;
      case "weather":
        await sendWeather(chatId, arg);
        break;
      case "wiki": {
        const r = await wikiSummary(arg);
        if (!r.extract) {
          await send(chatId, texts.noResult);
          return;
        }
        await send(
          chatId,
          `📚 <b>${escapeHtml(r.title)}</b>\n\n${escapeHtml(r.extract.slice(0, 800))}` +
            (r.url ? `\n\n🔗 ${r.url}` : ""),
          mainKeyboard(),
        );
        break;
      }
      case "short": {
        const u = extractUrl(arg);
        if (!u || isNonDirectLink(u)) {
          await send(chatId, texts.usage({ cmd: "short", example: "https://example.com" }));
          return;
        }
        const short = await shortenUrl(u);
        await send(chatId, `🔗 لینک کوتاه:\n<code>${short}</code>`, mainKeyboard());
        break;
      }
      case "calc": {
        const result = safeCalc(arg);
        await send(chatId, texts.calcResult(escapeHtml(arg), String(result)), mainKeyboard());
        break;
      }
    }
    await chargeAfterSuccess(user, gate.mode);
    await logOpSafe(user.id, tool, arg, true);
  } catch (e) {
    await logOpSafe(user.id, tool, arg, false);
    if (e instanceof Error && e.message === "INVALID") {
      await send(chatId, texts.calcInvalid);
    } else {
      await send(chatId, texts.noResult);
    }
  }
}

// ---------------------------------------------------------- misc commands

async function cmdStatus(user: BotUser, chatId: number) {
  const settings = await store.getSettings();
  const q = await store.quotaInfo(user, settings);
  await send(
    chatId,
    texts.status({
      tokens: user.tokens,
      used: q.used,
      limit: statusLimit(settings, q.inviteBonus, q.planActive),
      invites: user.invites,
      planUntil: q.planActive ? `تا ${faDate(user.planUntil)}` : "ندارد",
      bonus: q.inviteBonus,
    }),
    mainKeyboard(),
  );
}

async function cmdInvite(user: BotUser, chatId: number) {
  const settings = await store.getSettings();
  const username = await getBotUsername();
  const link = `${BOT_LINK_BASE}/${username}?start=${user.refCode}`;
  const q = await store.quotaInfo(user, settings);
  await send(
    chatId,
    texts.inviteInfo({
      link,
      invites: user.invites,
      bonus: q.inviteBonus,
      step: settings.inviteBonusStep,
      quota: settings.inviteBonusQuota,
    }),
    mainKeyboard(),
  );
}

// ---------------------------------------------------------- dispatcher

const BUTTON_MAP: Record<string, string> = {
  "🛠 ابزارها": "/tools",
  "📊 وضعیت": "/status",
  "🛒 خرید": "/buy",
  "👥 دعوت": "/invite",
  "📖 راهنما": "/help",
};

async function handleCallback(user: BotUser, chatId: number, data: string, cbId: string) {
  const ack = (t?: string, alert = false) =>
    bale.answerCallbackQuery(cbId, t, alert).catch(() => undefined);

  if (data === "checkjoin") {
    await ack("در حال بررسی...", false);
    if (await ensureJoined(user)) {
      await send(chatId, texts.joinedOk, mainKeyboard());
    }
    return;
  }
  if (data === "buy:sub") {
    await ack();
    await confirmPurchase(user, "sub");
    return;
  }
  if (data === "buy:tokens") {
    await ack();
    await confirmPurchase(user, "tokens");
    return;
  }
  if (data === "pay:sub") {
    await ack();
    await sendInvoiceFor(user, "sub");
    return;
  }
  if (data === "pay:tokens") {
    await ack();
    await sendInvoiceFor(user, "tokens");
    return;
  }
  if (data === "showinvite") {
    await ack();
    await cmdInvite(user, chatId);
    return;
  }
  await ack();
}

async function handleMessage(user: BotUser, chatId: number, rawText: string, update: BaleUpdate) {
  if (update.message?.successful_payment) {
    await handleSuccessfulPayment(user.id, update.message.successful_payment);
    return;
  }
  if (user.blocked) {
    await send(chatId, texts.blocked);
    return;
  }

  let text = BUTTON_MAP[rawText] ?? rawText;

  if (text.startsWith("/")) {
    const [cmd, ...rest] = text.split(/\s+/);
    const arg = rest.join(" ").trim();
    const settings = await store.getSettings();
    const tools = settings.tools;

    switch (cmd) {
      case "/start": {
        const fresh = await store.ensureUser(user.id, user.username, arg || undefined);
        await send(chatId, texts.welcome, mainKeyboard());
        if (!(await ensureJoined(fresh))) return;
        return;
      }
      case "/help":
        await send(chatId, texts.help, mainKeyboard());
        return;
      case "/tools":
        await send(chatId, "🛠 <b>ابزارهای فعال:</b>\n\n" + toolsListHtml(tools), mainKeyboard());
        return;
      case "/status":
        await cmdStatus(user, chatId);
        return;
      case "/invite":
        await cmdInvite(user, chatId);
        return;
      case "/buy":
        await showBuyMenu(user);
        return;
      case "/repo":
        await handleRepo(user, chatId, arg, tools);
        return;
      case "/search":
        await handleSearch(user, chatId, arg, tools);
        return;
      case "/qr":
        await runTool(user, chatId, "qr", arg, tools);
        return;
      case "/weather":
        await runTool(user, chatId, "weather", arg, tools);
        return;
      case "/wiki":
        await runTool(user, chatId, "wiki", arg, tools);
        return;
      case "/short":
        await runTool(user, chatId, "short", arg, tools);
        return;
      case "/calc":
        await runTool(user, chatId, "calc", arg, tools);
        return;
      default:
        await send(chatId, texts.unknown, mainKeyboard());
        return;
    }
  }

  // پیام عادی: اگر لینک دارد → دانلودر؛ وگرنه راهنما
  const url = extractUrl(text);
  if (url) {
    const settings = await store.getSettings();
    // لینک ریپوی گیت‌هاب → آرشیو ZIP
    const ref = parseGithubRepo(url);
    if (ref && /github\.com/.test(url) && !/\.(zip|tar|gz)$/i.test(url) && url.split("/").length <= 5) {
      await handleRepo(user, chatId, url, settings.tools);
      return;
    }
    await handleFileLink(user, chatId, url, settings.tools);
    return;
  }

  await send(chatId, texts.help, mainKeyboard());
}

export async function handleUpdate(update: BaleUpdate): Promise<void> {
  const n = normalize(update);
  if (!n) return;

  if (n.kind === "pre_checkout") {
    await handlePreCheckout(n.query);
    return;
  }

  const user = await store.ensureUser(n.from.id, n.from.username);
  if (n.kind === "callback") {
    await bale.answerCallbackQuery(n.callbackId).catch(() => undefined);
    await handleCallback(user, n.chatId, n.text, n.callbackId);
    return;
  }

  await handleMessage(user, n.chatId, n.text, update);
}
