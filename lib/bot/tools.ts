/**
 * ابزارهای ربات — همه به‌صورت «URL را به بله بده» یا درخواست‌های
 * بسیار سبک JSON (چند کیلوبایت)؛ هیچ فایلی روی سرور دانلود نمی‌شود.
 */
import { config } from "../config";
import { bale } from "../bale";
import {
  parseGithubRepo,
  repoZipUrl,
  type GithubRepoRef,
} from "./link";

// ---------------- گیت‌هاب ----------------

/** ارسال آرشیو ZIP ریپازیتوری — آپلود توسط خود بله از codeload */
export async function githubRepoZip(chatId: number, ref: GithubRepoRef): Promise<void> {
  await bale.sendDocumentByUrl(
    chatId,
    repoZipUrl(ref),
    `📦 آرشیو کامل ریپازیتوری ${ref.owner}/${ref.repo} (شاخه پیش‌فرض)`,
  );
}

export interface GithubSearchItem {
  full_name: string;
  html_url: string;
  description: string | null;
  stargazers_count: number;
  language: string | null;
}

/** جستجوی ریپازیتوری در گیت‌هاب — بدون توکن هم کار می‌کند (سقف نرخ پایین‌تر) */
export async function githubSearch(query: string, limit = 5): Promise<GithubSearchItem[]> {
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "User-Agent": "bale-tools-bot",
  };
  if (config.githubToken) {
    headers.Authorization = `Bearer ${config.githubToken}`;
  }
  const res = await fetch(
    `https://api.github.com/search/repositories?q=${encodeURIComponent(query)}&per_page=${limit}&sort=stars`,
    { headers, cache: "no-store" },
  );
  if (!res.ok) {
    if (res.status === 403) {
      throw new Error("RATE_LIMIT");
    }
    throw new Error(`GitHub HTTP ${res.status}`);
  }
  const data = (await res.json()) as { items?: GithubSearchItem[] };
  return data.items || [];
}

export function formatSearchResults(items: GithubSearchItem[]): string {
  return items
    .map(
      (it, i) =>
        `<b>${i + 1}. ${it.full_name}</b>\n⭐ ${it.stargazers_count.toLocaleString("en-US")}` +
        (it.language ? ` | 💻 ${it.language}` : "") +
        `\n${it.description ? it.description.slice(0, 120) : "(بدون توضیح)"}` +
        `\n🔗 ${it.html_url}`,
    )
    .join("\n\n");
}

// ---------------- QR ----------------

export async function sendQr(chatId: number, data: string): Promise<void> {
  const url = `https://api.qrserver.com/v1/create-qr-code/?size=400x400&data=${encodeURIComponent(data)}`;
  await bale.sendPhotoByUrl(chatId, url, `🔳 QR برای: ${data.slice(0, 100)}`);
}

// ---------------- آب‌وهوا ----------------

export async function sendWeather(chatId: number, city: string): Promise<void> {
  const url = `https://wttr.in/${encodeURIComponent(city)}.png`;
  await bale.sendPhotoByUrl(chatId, url, `🌦 وضعیت آب‌وهوای ${city}`);
}

// ---------------- ویکی‌پدیا ----------------

export async function wikiSummary(query: string): Promise<{ title: string; extract: string; url: string }> {
  // ۱) جستجوی عنوان (پاسخ JSON کوچک)
  const s = await fetch(
    `https://fa.wikipedia.org/w/api.php?action=opensearch&search=${encodeURIComponent(query)}&limit=1&format=json&origin=*`,
    { cache: "no-store" },
  );
  if (!s.ok) throw new Error(`Wiki HTTP ${s.status}`);
  const arr = (await s.json()) as [string, string[]];
  if (!arr[1] || arr[1].length === 0) throw new Error("NOT_FOUND");
  const title = arr[1][0];

  // ۲) خلاصه صفحه (JSON کوچک)
  const r = await fetch(
    `https://fa.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`,
    { cache: "no-store" },
  );
  if (!r.ok) throw new Error(`Wiki HTTP ${r.status}`);
  const d = (await r.json()) as { title: string; extract?: string; content_urls?: { desktop?: { page?: string } } };
  return {
    title: d.title,
    extract: d.extract || "",
    url: d.content_urls?.desktop?.page || "",
  };
}

// ---------------- کوتاه‌کننده لینک ----------------

export async function shortenUrl(url: string): Promise<string> {
  const res = await fetch(
    `https://is.gd/create.php?format=json&url=${encodeURIComponent(url)}`,
    { cache: "no-store" },
  );
  const d = (await res.json()) as { shorturl?: string; errormessage?: string };
  if (!d.shorturl) throw new Error(d.errormessage || "کوتاه‌سازی ناموفق بود");
  return d.shorturl;
}

// ---------------- ماشین‌حساب ----------------

/** ارزیابی امن عبارت ریاضی — فقط عملگرها و عدد مجاز است */
export function safeCalc(expr: string): number {
  const cleaned = expr.replace(/[×x]/g, "*").replace(/÷/g, "/").replace(/,/g, "");
  if (!/^[0-9+\-*/(). %]+$/.test(cleaned)) {
    throw new Error("INVALID");
  }
  if (/\/\s*0(?![.\d])/.test(cleaned)) {
    throw new Error("DIV0");
  }
  // eslint-disable-next-line no-new-func
  const result = Function(`"use strict"; return (${cleaned});`)() as unknown;
  if (typeof result !== "number" || !Number.isFinite(result)) {
    throw new Error("INVALID");
  }
  return result;
}
