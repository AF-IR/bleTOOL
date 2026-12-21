/** متن‌های فارسی ربات */
import type { AppSettings, ToolToggles } from "../types";

export const texts = {
  welcome: [
    "👋 <b>به ربات ابزار دانلودر و آپلودر بله خوش آمدید!</b>",
    "",
    "هر <b>لینک مستقیم فایل</b> (عکس، ویدیو، موزیک، PDF، ZIP و…) را بفرستید تا خودِ بله آن را آپلود و برایتان ارسال کند — سریع و بدون واسطه.",
    "",
    "🛠 ابزارهای دیگر:",
    "▪️ /repo — دانلود ZIP ریپازیتوری گیت‌هاب",
    "▪️ /search — جستجو در گیت‌هاب",
    "▪️ /qr — ساخت QR کد",
    "▪️ /weather — آب‌وهوا",
    "▪️ /wiki — ویکی‌پدیای فارسی",
    "▪️ /short — کوتاه‌کننده لینک",
    "▪️ /calc — ماشین‌حساب",
    "",
    "برای وضعیت و لینک دعوت: /status | راهنما: /help",
  ].join("\n"),

  help: [
    "📖 <b>راهنمای ربات ابزار</b>",
    "",
    "<b>⬇️ دانلودر / آپلودر</b>",
    "لینک مستقیم فایل را مستقیم بفرستید (بدون هیچ دستوری):",
    "<code>https://example.com/files/photo.jpg</code>",
    "فرمت‌های پشتیبانی‌شده: عکس، ویدیو، صدا، ویس، PDF/ZIP/APK و…",
    "",
    "<b>🐙 گیت‌هاب</b>",
    "/repo owner/name یا لینک کامل ریپو ← دریافت ZIP کل ریپو",
    "/search query ← جستجوی ۵ ریپوی برتر",
    "",
    "<b>🛠 ابزارها</b>",
    "/qr متن یا لینک ← QR کد",
    "/weather شهر ← آب‌وهوا",
    "/wiki عبارت ← خلاصه ویکی‌پدیا",
    "/short لینک ← کوتاه‌سازی",
    "/calc عبارت ← ماشین‌حساب (مثلاً 25*(3+4))",
    "",
    "/status — سهمیه، توکن و لینک دعوت",
    "/buy — خرید اکانت ماهانه و بسته توکن",
    "/invite — دعوت دوستان",
  ].join("\n"),

  mustJoinChannels: "🔔 برای استفاده از ربات ابتدا باید در کانال‌های زیر عضو شوید:",
  joinedOk: "✅ عضویت شما تأیید شد!",

  uploading: "⏳ در حال ارسال درخواست به بله برای آپلود...",
  unsupported: [
    "❌ <b>لینک شما پشتیبانی نشد!</b>",
    "",
    "دلایل رایج:",
    "▪️ لینک باید <b>مستقیم</b> باشد (به خود فایل اشاره کند، نه صفحه وب)",
    "▪️ لینک‌های یوتیوب/اینستاگرام/آپارات و… مستقیم نیستند",
    "▪️ فایل ممکن است خراب یا در دسترس نباشد",
    "",
    "💡 لینک دیگری را امتحان کنید.",
  ].join("\n"),
  notDirectHint: "⚠️ این نوع لینک (صفحه استریم/شبکه اجتماعی) مستقیم نیست و قابل آپلود توسط بله نیست.",
  quotaHintMb: (mb: number) => `ℹ️ نکته: آپلود با URL معمولاً تا حدود ${mb} مگابایت کار می‌کند.`,

  quotaExhausted(args: { monthly: number }) {
    return [
      "🔒 <b>سهمیه رایگان امروز شما تمام شد!</b>",
      "",
      "برای ادامه می‌توانید:",
      `👥 دوستانتان را دعوت کنید (سهمیه رایگان بگیرید)`,
      `💰 بسته توکن بخرید (هر عملیات ۱ توکن)`,
      `💳 اکانت ماهانه ${args.monthly} تومانی بخرید (عملیات نامحدود)`,
    ].join("\n");
  },
  notEnoughTokens: "❌ توکن کافی ندارید. از /buy بسته توکن بخرید یا اکانت ماهانه تهیه کنید.",
  opFree: "✅ با سهمیه رایگان انجام شد.",
  opToken: (n: number) => `✅ ۱ توکن کسر شد (موجودی: ${n})`,

  status(args: { tokens: number; used: number; limit: string; invites: number; planUntil: string; bonus: number }) {
    return [
      "📊 <b>وضعیت شما</b>",
      `📅 مصرف امروز: ${args.used} از ${args.limit}`,
      `💰 توکن: ${args.tokens} (هر عملیات ۱ توکن)`,
      `👥 دعوت‌های موفق: ${args.invites}`,
      `🎁 سهمیه هدیه دعوت: ${args.bonus}`,
      `💳 اکانت ماهانه: ${args.planUntil}`,
    ].join("\n");
  },

  inviteInfo(args: { link: string; invites: number; bonus: number; step: number; quota: number }) {
    return [
      "👥 <b>دعوت دوستان</b>",
      "",
      "لینک اختصاصی شما:",
      args.link,
      "",
      `📈 دعوت‌های موفق: ${args.invites}`,
      `🎁 سهمیه روزانه اضافه: ${args.bonus}`,
      `ℹ️ هر ${args.step} دعوت = ${args.quota} سهمیه بیشتر`,
    ].join("\n");
  },

  buyMenu: "🛒 <b>فروشگاه</b>\n\nمورد مورد نظر را انتخاب کنید:",
  buyManual: "💳 پرداخت آنلاین فعلاً غیرفعال است. برای خرید با پشتیبانی تماس بگیرید.",
  invoiceSent: "🧾 فاکتور پرداخت ارسال شد. لطفاً پرداخت را تکمیل کنید.",
  paymentSuccess(args: { what: string }) {
    return `✅ <b>پرداخت موفق بود!</b>\n\n${args.what}\n\nممنون از حمایتتان 🙏`;
  },
  subActivated: (until: string) => `💳 اکانت ماهانه شما فعال شد تا <b>${until}</b> — عملیات نامحدود!`,
  tokensAdded: (n: number) => `💰 ${n} توکن به موجودی شما اضافه شد.`,

  toolDisabled: "⚠️ این ابزار فعلاً توسط ادمین غیرفعال شده است.",
  usage(args: { cmd: string; example: string }) {
    return `نحوه استفاده:\n<code>/${args.cmd} ${args.example}</code>`;
  },
  noResult: "❌ نتیجه‌ای پیدا نشد.",
  calcResult: (expr: string, result: string) => `🧮 <code>${expr}</code>\n<b>= ${result}</b>`,
  calcInvalid: "❌ عبارت ریاضی نامعتبر است. مثال: /calc 25*(3+4)",
  rateLimit: "⏳ سقف نرخ جستجوی گیت‌هاب پر شده است. چند دقیقه بعد دوباره امتحان کنید یا ادمین GITHUB_TOKEN را تنظیم کند.",
  repoNotFound: "❌ ریپازیتوری پیدا نشد یا خصوصی است. owner/name را بررسی کنید.",
  blocked: "⛔ دسترسی شما مسدود شده است.",
  unknown: "دستور نامعتبر است. /help را امتحان کنید.",
};

export function toolsListHtml(t: ToolToggles): string {
  const rows: [string, string, boolean][] = [
    ["⬇️ دانلودر لینک مستقیم", "لینک فایل را بفرستید", t.downloader],
    ["🐙 دانلود ریپو گیت‌هاب", "/repo owner/name", t.github],
    ["🔍 جستجوی گیت‌هاب", "/search query", t.github],
    ["🔳 QR کد", "/qr متن", t.qr],
    ["🌦 آب‌وهوا", "/weather شهر", t.weather],
    ["📚 ویکی‌پدیا", "/wiki عبارت", t.wiki],
    ["🔗 کوتاه‌کننده لینک", "/short لینک", t.shortlink],
    ["🧮 ماشین‌حساب", "/calc عبارت", t.calc],
  ];
  return rows
    .filter((r) => r[2])
    .map((r) => `▪️ ${r[0]} — <code>${r[1]}</code>`)
    .join("\n");
}

export function statusLimit(settings: AppSettings, inviteBonus: number, planActive: boolean): string {
  return planActive ? "نامحدود (اکانت ماهانه)" : String(settings.freeDaily + inviteBonus);
}
