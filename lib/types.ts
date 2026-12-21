/** انواع داده مشترک — فرمت پیام‌های بله هماهنگ با Telegram Bot API است */

export interface BaleUser {
  id: number;
  first_name?: string;
  last_name?: string;
  username?: string;
}

export interface BaleChat {
  id: number;
  type?: string;
}

export interface BaleMessage {
  message_id: number;
  from?: BaleUser;
  chat: BaleChat;
  date: number;
  text?: string;
  successful_payment?: SuccessfulPayment;
}

export interface SuccessfulPayment {
  currency: string;
  total_amount: number;
  invoice_payload: string;
  provider_payment_charge_id?: string;
}

export interface BaleCallbackQuery {
  id: string;
  from: BaleUser;
  data?: string;
}

export interface PreCheckoutQuery {
  id: string;
  from: BaleUser;
  currency: string;
  total_amount: number;
  invoice_payload: string;
}

export interface BaleUpdate {
  update_id: number;
  message?: BaleMessage;
  callback_query?: BaleCallbackQuery;
  pre_checkout_query?: PreCheckoutQuery;
}

export interface BotUser {
  id: number;
  username?: string;
  /** موجودی توکن (هر عملیات ۱ توکن) */
  tokens: number;
  /** تعداد دعوت‌های موفق */
  invites: number;
  /** کد دعوت اختصاصی */
  refCode: string;
  /** کد دعوت معرف */
  referredBy?: string;
  /** انقضای اکانت ماهانه (epoch ms) — 0 یعنی ندارد */
  planUntil: number;
  lastSeen: number;
  blocked: boolean;
}

export interface SponsorChannel {
  chatId: string;
  title: string;
  link: string;
  active: boolean;
}

export interface ToolToggles {
  downloader: boolean;
  github: boolean;
  qr: boolean;
  weather: boolean;
  wiki: boolean;
  shortlink: boolean;
  calc: boolean;
}

export interface AppSettings {
  freeDaily: number;
  inviteBonusStep: number;
  inviteBonusQuota: number;
  monthlyPriceToman: number;
  tokenPackPriceToman: number;
  tokenPackAmount: number;
  tomanToRial: number;
  maxFileHintMb: number;
  botName: string;
  tools: ToolToggles;
}

export interface PaymentLog {
  id: string;
  userId: number;
  type: "subscription" | "tokens" | "manual";
  amountRial: number;
  amountToman: number;
  payload: string;
  createdAt: number;
  note?: string;
}

/** لاگ عملیات (دانلود/ابزارها) برای پنل ادمین */
export interface OpLog {
  id: string;
  userId: number;
  tool: string;
  target: string;
  ok: boolean;
  createdAt: number;
}

/** کلیدهای KV */
export const K = {
  user: (id: number | string) => `user:${id}`,
  ref: (code: string) => `ref:${code}`,
  daily: (id: number | string, date: string) => `daily:${id}:${date}`,
  channels: "channels",
  settings: "settings",
  payments: "payments",
  oplogs: "oplogs",
  webhookSecret: "sys:webhooksecret",
};
