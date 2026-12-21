/**
 * کلاینت API بله — https://tapi.bale.ai/bot<token>/METHOD_NAME
 * نکته مهم معماری: سرور هرگز فایل را دانلود نمی‌کند؛ فقط «آدرس مستقیم»
 * فایل به بله داده می‌شود و آپلود/ارسال توسط خود بله انجام می‌شود.
 */
import { config } from "./config";
import type {
  BaleMessage,
  BaleUpdate,
  PreCheckoutQuery,
} from "./types";

export interface InlineButton {
  text: string;
  callback_data?: string;
  url?: string;
  pay?: boolean;
}

export interface ReplyMarkup {
  inline_keyboard?: InlineButton[][];
  keyboard?: { text: string }[][];
  resize_keyboard?: boolean;
  one_time_keyboard?: boolean;
}

export interface SendOptions {
  reply_markup?: ReplyMarkup;
  parse_mode?: "HTML" | "Markdown";
  reply_to_message_id?: number;
  caption?: string;
}

export class BaleApiError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "BaleApiError";
  }
}

async function api<T = unknown>(method: string, payload?: object): Promise<T> {
  const res = await fetch(
    `${config.apiBase}/bot${config.botToken}/${method}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload ?? {}),
      cache: "no-store",
    },
  );
  const data = await res.json().catch(() => ({}));
  if (!data.ok) {
    const desc = data.description || JSON.stringify(data);
    throw new BaleApiError(`Bale API ${method} failed: ${desc}`);
  }
  return data.result as T;
}

export const bale = {
  sendMessage(
    chatId: number | string,
    text: string,
    opts?: SendOptions,
  ): Promise<BaleMessage> {
    return api("sendMessage", { chat_id: chatId, text, ...opts });
  },

  // ---------- ارسال فایل با URL — آپلود توسط خود بله ----------

  sendPhotoByUrl(chatId: number | string, url: string, caption?: string): Promise<BaleMessage> {
    return api("sendPhoto", { chat_id: chatId, photo: url, ...(caption ? { caption } : {}) });
  },

  sendVideoByUrl(chatId: number | string, url: string, caption?: string): Promise<BaleMessage> {
    return api("sendVideo", { chat_id: chatId, video: url, ...(caption ? { caption } : {}) });
  },

  sendAudioByUrl(chatId: number | string, url: string, caption?: string): Promise<BaleMessage> {
    return api("sendAudio", { chat_id: chatId, audio: url, ...(caption ? { caption } : {}) });
  },

  sendVoiceByUrl(chatId: number | string, url: string, caption?: string): Promise<BaleMessage> {
    return api("sendVoice", { chat_id: chatId, voice: url, ...(caption ? { caption } : {}) });
  },

  sendDocumentByUrl(chatId: number | string, url: string, caption?: string): Promise<BaleMessage> {
    return api("sendDocument", { chat_id: chatId, document: url, ...(caption ? { caption } : {}) });
  },

  // ---------- سایر ----------

  answerCallbackQuery(id: string, text?: string, showAlert = false) {
    return api("answerCallbackQuery", { callback_query_id: id, text, show_alert: showAlert });
  },

  answerPreCheckoutQuery(ok: boolean, id: string, errorMessage?: string) {
    return api("answerPreCheckoutQuery", {
      pre_checkout_query_id: id,
      ok,
      error_message: errorMessage,
    });
  },

  sendInvoice(
    chatId: number | string,
    args: {
      title: string;
      description: string;
      payload: string;
      amountRial: number;
    },
  ): Promise<BaleMessage> {
    return api("sendInvoice", {
      chat_id: chatId,
      title: args.title,
      description: args.description,
      payload: args.payload,
      provider_token: config.payToken,
      currency: "IRR",
      prices: [{ label: "مبلغ", amount: args.amountRial }],
    });
  },

  async getChatMember(chatId: string, userId: number): Promise<{ status: string }> {
    return api("getChatMember", { chat_id: chatId, user_id: userId });
  },

  getMe(): Promise<{ id: number; username?: string; first_name?: string }> {
    return api("getMe");
  },

  setWebhook(url: string) {
    return api("setWebhook", {
      url,
      allowed_updates: ["message", "callback_query", "pre_checkout_query"],
    });
  },

  deleteWebhook() {
    return api("deleteWebhook");
  },

  getWebhookInfo(): Promise<{ url?: string; pending_update_count?: number; last_error_message?: string }> {
    return api("getWebhookInfo");
  },
};

/** استخراج پیام/کال‌بک از آپدیت به شکل یکنواخت */
export function normalize(update: BaleUpdate) {
  if (update.message?.from) {
    return {
      kind: "message" as const,
      from: update.message.from,
      chatId: update.message.chat.id,
      text: (update.message.text || "").trim(),
      message: update.message,
    };
  }
  if (update.callback_query) {
    return {
      kind: "callback" as const,
      from: update.callback_query.from,
      chatId: update.callback_query.from.id,
      text: update.callback_query.data || "",
      callbackId: update.callback_query.id,
      message: null,
    };
  }
  if (update.pre_checkout_query) {
    return {
      kind: "pre_checkout" as const,
      from: update.pre_checkout_query.from,
      chatId: update.pre_checkout_query.from.id,
      query: update.pre_checkout_query as PreCheckoutQuery,
      text: "",
      message: null,
    };
  }
  return null;
}
