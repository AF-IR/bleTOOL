/** کیبوردهای ربات */
import type { InlineButton, ReplyMarkup } from "../bale";

export function mainKeyboard(): ReplyMarkup {
  return {
    keyboard: [
      [{ text: "🛠 ابزارها" }, { text: "📊 وضعیت" }],
      [{ text: "🛒 خرید" }, { text: "👥 دعوت" }, { text: "📖 راهنما" }],
    ],
    resize_keyboard: true,
  };
}

export function quotaButtons(): ReplyMarkup {
  return {
    inline_keyboard: [
      [{ text: "🛒 خرید اکانت ماهانه", callback_data: "buy:sub" }],
      [{ text: "💰 خرید بسته توکن", callback_data: "buy:tokens" }],
      [{ text: "👥 دعوت دوستان", callback_data: "showinvite" }],
    ],
  };
}

export function buyButtons(hasPay: boolean): ReplyMarkup {
  if (!hasPay) {
    return {
      inline_keyboard: [[{ text: "👥 دعوت دوستان (سهمیه رایگان)", callback_data: "showinvite" }]],
    };
  }
  return {
    inline_keyboard: [
      [{ text: "💳 اکانت ماهانه — عملیات نامحدود", callback_data: "buy:sub" }],
      [{ text: "💰 خرید بسته توکن", callback_data: "buy:tokens" }],
    ],
  };
}

export function buyTokenConfirm(price: number, amount: number): ReplyMarkup {
  return {
    inline_keyboard: [
      [{ text: `✅ پرداخت ${price.toLocaleString("fa-IR")} تومان (${amount} توکن)`, callback_data: "pay:tokens" }],
    ],
  };
}

export function buySubConfirm(price: number): ReplyMarkup {
  return {
    inline_keyboard: [
      [{ text: `✅ پرداخت ${price.toLocaleString("fa-IR")} تومان (۱ ماه)`, callback_data: "pay:sub" }],
    ],
  };
}

export function joinButtons(missing: { link: string; title: string }[]): ReplyMarkup {
  const rows: InlineButton[][] = missing.map((m) => [
    { text: `📢 عضویت در ${m.title}`, url: m.link },
  ]);
  rows.push([{ text: "✅ بررسی عضویت", callback_data: "checkjoin" }]);
  return { inline_keyboard: rows };
}
