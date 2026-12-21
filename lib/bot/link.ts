/**
 * موتور تشخیص لینک — سرور فقط «نوع» را تشخیص می‌دهد و URL را به بله می‌دهد؛
 * هیچ دانلودی روی سرور انجام نمی‌شود.
 */

export type FileKind = "photo" | "video" | "audio" | "voice" | "document";

const EXT_MAP: Record<string, FileKind> = {
  // تصاویر
  jpg: "photo", jpeg: "photo", png: "photo", webp: "photo", heic: "photo", bmp: "photo",
  gif: "photo",
  // ویدیو
  mp4: "video", mkv: "video", mov: "video", webm: "video", avi: "video", m4v: "video", "3gp": "video",
  // صدا
  mp3: "audio", m4a: "audio", wav: "audio", flac: "audio", aac: "audio", wma: "audio",
  // ویس
  ogg: "voice", opus: "voice",
  // اسناد و بقیه
  pdf: "document", zip: "document", rar: "document", "7z": "document", apk: "document",
  doc: "document", docx: "document", xls: "document", xlsx: "document", ppt: "document",
  pptx: "document", txt: "document", csv: "document", iso: "document", exe: "document",
  json: "document", xml: "document", psd: "document", epub: "document", tar: "document",
  gz: "document",
};

/** هاست‌هایی که لینک مستقیم فایل نیستند و صفحات وب/ویدیو استریم هستند */
const NON_DIRECT_HOSTS = [
  "youtube.com", "youtu.be", "youtube-nocookie.com",
  "instagram.com", "tiktok.com", "aparat.com",
  "google.com", "google.ir", "facebook.com", "twitter.com", "x.com",
  "t.me", "ble.ir", "bale.ai", "github.com",
  "wikipedia.org", "reddit.com", "soundcloud.com", "spotify.com",
];

export interface LinkInfo {
  url: string;
  kind: FileKind;
  filename: string;
  /** لینک گیت‌هاب تبدیل‌شده به آرشیو codeload */
  converted?: boolean;
}

export function extractUrl(text: string): string | null {
  const m = text.match(/https?:\/\/\S+/);
  return m ? m[0] : null;
}

function pathOf(url: string): string {
  try {
    return new URL(url).pathname;
  } catch {
    return "";
  }
}

function extOf(url: string): string {
  const p = pathOf(url).split("?")[0];
  const base = p.split("/").pop() || "";
  const dot = base.lastIndexOf(".");
  if (dot <= 0) return "";
  return base.slice(dot + 1).toLowerCase();
}

function baseNameOf(url: string): string {
  const p = pathOf(url).split("?")[0];
  const base = p.split("/").pop() || "file";
  return decodeURIComponent(base).slice(0, 60) || "file";
}

/** آیا لینک به هاست‌های غیرمستقیم (صفحه استریم/شبکه اجتماعی) تعلق دارد؟ */
export function isNonDirectLink(url: string): boolean {
  try {
    const host = new URL(url).hostname.replace(/^www\./, "").toLowerCase();
    return NON_DIRECT_HOSTS.some((h) => host === h || host.endsWith("." + h));
  } catch {
    return true;
  }
}

export interface GithubRepoRef {
  owner: string;
  repo: string;
}

/** تشخیص ریپازیتوری گیت‌هاب از لینک یا متن owner/name */
export function parseGithubRepo(text: string): GithubRepoRef | null {
  const m =
    text.match(/github\.com\/([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)/) ||
    text.match(/^([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)$/);
  if (!m) return null;
  const [, owner, repo] = m;
  return {
    owner: owner.replace(/\.git$/, ""),
    repo: repo.replace(/\.git$/, "").replace(/#.*/, "").replace(/\?.*/, ""),
  };
}

/** تبدیل ریپو به لینک مستقیم آرشیو ZIP (دانلود توسط خود بله) */
export function repoZipUrl(ref: GithubRepoRef): string {
  return `https://codeload.github.com/${ref.owner}/${ref.repo}/zip/HEAD`;
}

/**
 * تشخیص نوع فایل از لینک مستقیم.
 * خروجی همان URL است — فقط نوع ارسال مشخص می‌شود.
 */
export function classifyLink(url: string): LinkInfo {
  const ext = extOf(url);
  const kind: FileKind = EXT_MAP[ext] || "document";
  return { url, kind, filename: baseNameOf(url) };
}

/** ارسال لینک با متد مناسب — آپلود کاملاً توسط بله */
export async function sendByBale(
  chatId: number,
  info: LinkInfo,
  caption?: string,
): Promise<void> {
  const { bale } = await import("../bale");
  switch (info.kind) {
    case "photo":
      await bale.sendPhotoByUrl(chatId, info.url, caption);
      break;
    case "video":
      await bale.sendVideoByUrl(chatId, info.url, caption);
      break;
    case "audio":
      await bale.sendAudioByUrl(chatId, info.url, caption);
      break;
    case "voice":
      await bale.sendVoiceByUrl(chatId, info.url, caption);
      break;
    default:
      await bale.sendDocumentByUrl(chatId, info.url, caption);
  }
}
