/** تنظیمات سراسری — همه از متغیرهای محیطی سمت سرور خوانده می‌شود */

function req(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`متغیر محیطی ${name} تنظیم نشده است`);
  return v;
}

export const config = {
  get botToken() {
    return req("BALE_BOT_TOKEN");
  },
  get apiBase() {
    return process.env.BALE_API_BASE || "https://tapi.bale.ai";
  },
  /**
   * رشته وب‌هوک: اگر در env تنظیم شده باشد از env استفاده می‌شود؛
   * در غیر این صورت در اولین راه‌اندازی (/api/admin/setup) به‌صورت
   * خودکار تولید و در دیتابیس ذخیره می‌شود و وب‌هوک هم خودکار ست می‌گردد.
   */
  get webhookSecret() {
    return process.env.WEBHOOK_SECRET || "";
  },
  get adminUsername() {
    return process.env.ADMIN_USERNAME || "admin";
  },
  get adminPassword() {
    return req("ADMIN_PASSWORD");
  },
  get adminSecret() {
    return req("ADMIN_SECRET");
  },
  get payToken() {
    return process.env.BALE_PAY_TOKEN || "";
  },
  /** توکن گیت‌هاب (اختیاری — فقط برای سقف نرخ بالاتر جستجو) */
  get githubToken() {
    return process.env.GITHUB_TOKEN || "";
  },
  get kvUrl() {
    return req("KV_REST_API_URL");
  },
  get kvToken() {
    return req("KV_REST_API_TOKEN");
  },
  get publicUrl() {
    const v =
      process.env.PUBLIC_APP_URL ||
      (process.env.VERCEL_PROJECT_PRODUCTION_URL
        ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
        : process.env.VERCEL_URL
          ? `https://${process.env.VERCEL_URL}`
          : "");
    return v.replace(/\/+$/, "");
  },
};

/** تنظیمات قابل تغییر از پنل ادمین (پیش‌فرض؛ در KV ذخیره می‌شود) */
export const DEFAULT_SETTINGS = {
  /** سهمیه عملیات (دانلود/ابزار فایل) رایگان روزانه */
  freeDaily: 10,
  /** هر N دعوت موفق */
  inviteBonusStep: 1,
  /** N سهمیه روزانه اضافه */
  inviteBonusQuota: 2,
  /** قیمت اکانت ماهانه (تومان) — عملیات نامحدود */
  monthlyPriceToman: 35000,
  /** قیمت بسته توکن (تومان) */
  tokenPackPriceToman: 25000,
  /** تعداد توکن هر بسته — هر عملیات ۱ توکن */
  tokenPackAmount: 500,
  /** تومان به ریال (فاکتور بله به ریال است) */
  tomanToRial: 10,
  /** حداکثر سایز فایل قابل ارسال با URL (بایت) — فقط برای پیام راهنما */
  maxFileHintMb: 20,
  botName: "ربات ابزار بله",
  /** خاموش/روشن کردن ابزارها از پنل */
  tools: {
    downloader: true,
    github: true,
    qr: true,
    weather: true,
    wiki: true,
    shortlink: true,
    calc: true,
  },
};
