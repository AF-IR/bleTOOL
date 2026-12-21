import type { NextPage } from "next";
import { useCallback, useEffect, useState } from "react";

/* eslint-disable @typescript-eslint/no-explicit-any */

const TABS = [
  { id: "setup", label: "🚀 راه‌اندازی / وب‌هوک" },
  { id: "stats", label: "📊 آمار" },
  { id: "users", label: "👥 کاربران" },
  { id: "channels", label: "📢 کانال‌های اسپانسر" },
  { id: "settings", label: "⚙️ تنظیمات و ابزارها" },
  { id: "broadcast", label: "📣 پیام همگانی" },
  { id: "payments", label: "💳 پرداخت‌ها" },
  { id: "logs", label: "📝 لاگ عملیات" },
] as const;

type TabId = (typeof TABS)[number]["id"];

const Admin: NextPage = () => {
  const [token, setToken] = useState<string>("");
  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [tab, setTab] = useState<TabId>("setup");
  const [message, setMessage] = useState("");

  useEffect(() => {
    const saved = localStorage.getItem("admin_token");
    if (saved) setToken(saved);
  }, []);

  const api = useCallback(
    async (path: string, init?: RequestInit) => {
      const res = await fetch(path, {
        ...init,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
          ...(init?.headers || {}),
        },
      });
      const data = await res.json().catch(() => ({ ok: false, error: "پاسخ نامعتبر" }));
      if (res.status === 401) {
        setToken("");
        localStorage.removeItem("admin_token");
        throw new Error(data.error || "نشست منقضی شده");
      }
      if (!data.ok) throw new Error(data.error || "خطا در درخواست");
      return data;
    },
    [token],
  );

  async function doLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoginError("");
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error || "خطا در ورود");
      setToken(data.token);
      localStorage.setItem("admin_token", data.token);
    } catch (err) {
      setLoginError((err as Error).message);
    }
  }

  function flash(msg: string) {
    setMessage(msg);
    setTimeout(() => setMessage(""), 5000);
  }

  if (!token) {
    return (
      <main style={P.main}>
        <form onSubmit={doLogin} style={P.card}>
          <h1 style={P.title}>🔐 پنل مدیریت ربات ابزار بله</h1>
          <input style={P.input} placeholder="نام کاربری ادمین" value={username} onChange={(e) => setUsername(e.target.value)} dir="ltr" />
          <input style={P.input} placeholder="رمز عبور" type="password" value={password} onChange={(e) => setPassword(e.target.value)} dir="ltr" />
          {loginError && <div style={P.error}>{loginError}</div>}
          <button style={P.button} type="submit">ورود</button>
          <p style={P.hint}>نام کاربری و رمز از متغیرهای محیطی ADMIN_USERNAME و ADMIN_PASSWORD خوانده می‌شود.</p>
        </form>
        <style jsx global>{`*{box-sizing:border-box}body{margin:0}`}</style>
      </main>
    );
  }

  return (
    <main style={P.main2}>
      {message && <div style={P.flash}>{message}</div>}
      <header style={P.header}>
        <h1 style={P.title}>🛠 پنل مدیریت ربات ابزار دانلودر/آپلودر بله</h1>
        <button style={P.ghost} onClick={() => { setToken(""); localStorage.removeItem("admin_token"); }}>خروج</button>
      </header>
      <nav style={P.tabs}>
        {TABS.map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)} style={tab === t.id ? P.tabActive : P.tab}>
            {t.label}
          </button>
        ))}
      </nav>
      <div style={P.content}>
        {tab === "setup" && <SetupTab api={api} flash={flash} />}
        {tab === "stats" && <StatsTab api={api} />}
        {tab === "users" && <UsersTab api={api} flash={flash} />}
        {tab === "channels" && <ChannelsTab api={api} flash={flash} />}
        {tab === "settings" && <SettingsTab api={api} flash={flash} />}
        {tab === "broadcast" && <BroadcastTab api={api} flash={flash} />}
        {tab === "payments" && <PaymentsTab api={api} />}
        {tab === "logs" && <LogsTab api={api} />}
      </div>
      <style jsx global>{`*{box-sizing:border-box}body{margin:0}`}</style>
    </main>
  );
};

/* ---------------- راه‌اندازی خودکار وب‌هوک ---------------- */

function SetupTab({ api, flash }: { api: (p: string, i?: RequestInit) => Promise<any>; flash: (m: string) => void }) {
  const [info, setInfo] = useState<any>(null);

  const load = useCallback(async () => {
    try {
      const d = await api("/api/admin/webhook");
      setInfo(d);
    } catch (e) {
      flash("❌ " + (e as Error).message);
    }
  }, [api, flash]);
  useEffect(() => { load(); }, [load]);

  async function setup() {
    try {
      const d = await api("/api/setup", { method: "POST" });
      flash(`✅ وب‌هوک ست شد: ${d.url}`);
      load();
    } catch (e) {
      flash("❌ " + (e as Error).message);
    }
  }

  return (
    <div>
      <h3>🚀 راه‌اندازی خودکار وب‌هوک</h3>
      <p style={P.muted}>
        با زدن دکمه زیر، اگر متغیر WEBHOOK_SECRET تنظیم نشده باشد، رشته امن به‌صورت خودکار تولید و در دیتابیس ذخیره می‌شود و
        آدرس وب‌هوک هم خودکار در بله ثبت می‌گردد. (نیازمند متغیر PUBLIC_APP_URL یا دیپلوی روی دامنه Vercel)
      </p>
      <button style={P.button} onClick={setup}>⚡ ساخت رشته و ست خودکار وب‌هوک در بله</button>

      {info && (
        <div style={{ marginTop: 20 }}>
          <p>📍 منبع رشته وب‌هوک: <b>{info.secretSource === "env" ? "متغیر محیطی" : info.secretSource === "auto-generated" ? "تولید خودکار" : "تنظیم نشده"}</b></p>
          {info.webhookUrl && (
            <p dir="ltr" style={{ fontSize: 13, wordBreak: "break-all", background: "#f4f6fa", padding: 10, borderRadius: 8 }}>
              {info.webhookUrl}
            </p>
          )}
          {info.publicUrl && <p>🌐 دامنه: <b dir="ltr">{info.publicUrl}</b></p>}
          {info.info ? (
            <p>
              وضعیت از سمت بله: URL ثبت‌شده <b dir="ltr">{info.info.url || "—"}</b>
              {info.info.last_error_message ? ` | آخرین خطا: ${info.info.last_error_message}` : ""}
            </p>
          ) : (
            <p style={P.error}>دریافت وضعیت وب‌هوک از بله ناموفق بود (توکن ربات را بررسی کنید).</p>
          )}
        </div>
      )}

      <h3 style={{ marginTop: 30 }}>✅ چک‌لیست راه‌اندازی</h3>
      <ol style={{ lineHeight: 2, fontSize: 14 }}>
        <li>متغیرهای محیطی (توکن ربات، دیتابیس، رمز ادمین) را در Vercel تنظیم کنید و Redeploy بزنید.</li>
        <li>دکمه «ست خودکار وب‌هوک» را بزنید.</li>
        <li>در تب کانال‌های اسپانسر، کانال‌های اجباری را ثبت کنید (ربات باید ادمین کانال باشد).</li>
        <li>در بته به ربات <code dir="ltr">/start</code> بدهید و لینک مستقیم فایل را تست کنید.</li>
      </ol>
    </div>
  );
}

/* ---------------- آمار ---------------- */

function StatsTab({ api }: { api: (p: string, i?: RequestInit) => Promise<any> }) {
  const [data, setData] = useState<any>(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    api("/api/admin/stats").then(setData).catch((e) => setErr(e.message));
  }, [api]);

  if (err) return <p style={P.error}>{err}</p>;
  if (!data) return <p>در حال بارگذاری...</p>;
  const s = data.stats;
  return (
    <div>
      <div style={P.grid}>
        <Box label="کل کاربران" value={s.totalUsers} />
        <Box label="فعال امروز" value={s.activeToday} />
        <Box label="عملیات امروز" value={s.opsToday} />
        <Box label="مجموع توکن‌ها" value={s.totalTokens} />
        <Box label="اکانت‌های فعال" value={s.activeSubs} />
        <Box label="مسدود شده" value={s.blocked} />
      </div>
      <h3>💳 پرداخت‌های اخیر</h3>
      {data.payments.length === 0 ? (
        <p style={P.muted}>هنوز پرداختی ثبت نشده است.</p>
      ) : (
        <table style={P.table}>
          <thead><tr><th>کاربر</th><th>نوع</th><th>مبلغ (تومان)</th><th>تاریخ</th></tr></thead>
          <tbody>
            {data.payments.map((p: any) => (
              <tr key={p.id}>
                <td dir="ltr">{p.userId}</td>
                <td>{p.type === "subscription" ? "اکانت ماهانه" : "توکن"}</td>
                <td dir="ltr">{p.amountToman}</td>
                <td>{new Date(p.createdAt).toLocaleString("fa-IR")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

function Box({ label, value }: { label: string; value: any }) {
  return (
    <div style={P.box}>
      <div style={P.boxValue}>{String(value ?? "—")}</div>
      <div style={P.boxLabel}>{label}</div>
    </div>
  );
}

/* ---------------- کاربران ---------------- */

function UsersTab({ api, flash }: { api: (p: string, i?: RequestInit) => Promise<any>; flash: (m: string) => void }) {
  const [users, setUsers] = useState<any[]>([]);
  const [q, setQ] = useState("");
  const [err, setErr] = useState("");
  const [dm, setDm] = useState<{ id: number; text: string } | null>(null);

  const load = useCallback(async () => {
    try {
      const d = await api(`/api/admin/users?q=${encodeURIComponent(q)}`);
      setUsers(d.users);
    } catch (e) { setErr((e as Error).message); }
  }, [api, q]);

  useEffect(() => { load(); }, [load]);

  async function act(userId: number, action: string, value?: number | string) {
    try {
      await api("/api/admin/users", { method: "POST", body: JSON.stringify({ userId, action, value }) });
      flash("✅ انجام شد");
      setDm(null);
      load();
    } catch (e) { flash("❌ " + (e as Error).message); }
  }

  return (
    <div>
      <input style={P.input} placeholder="جستجو: شناسه، نام کاربری، کد دعوت..." value={q} onChange={(e) => setQ(e.target.value)} />
      {err && <p style={P.error}>{err}</p>}
      <table style={P.table}>
        <thead>
          <tr><th>شناسه</th><th>توکن</th><th>دعوت</th><th>اکانت</th><th>عملیات</th></tr>
        </thead>
        <tbody>
          {users.map((u) => (
            <tr key={u.id} style={u.blocked ? { opacity: 0.5 } : undefined}>
              <td dir="ltr">{u.id} {u.blocked ? "⛔" : ""}</td>
              <td>{u.tokens}</td>
              <td>{u.invites}</td>
              <td>{u.planUntil > Date.now() ? "✅" : "—"}</td>
              <td style={{ whiteSpace: "nowrap" }}>
                <button style={P.mini} onClick={() => act(u.id, "addTokens", 500)}>+۵۰۰ توکن</button>
                <button style={P.mini} onClick={() => act(u.id, "addPlan", 30)}>+۳۰ روز</button>
                <button style={P.mini} onClick={() => act(u.id, "resetQuota")}>ریست سهمیه</button>
                <button style={P.mini} onClick={() => setDm({ id: u.id, text: "" })}>✉️ پیام</button>
                <button style={P.mini} onClick={() => act(u.id, u.blocked ? "unblock" : "block")}>
                  {u.blocked ? "رفع مسدودی" : "مسدود"}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {dm && (
        <div style={{ marginTop: 14, background: "#f4f6fa", padding: 14, borderRadius: 10 }}>
          <b>پیام به کاربر {dm.id}</b>
          <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
            <input style={P.input} placeholder="متن پیام (HTML مجاز)" value={dm.text} onChange={(e) => setDm({ ...dm, text: e.target.value })} />
            <button style={P.button} onClick={() => act(dm.id, "sendMessage", dm.text)}>ارسال</button>
            <button style={P.ghost} onClick={() => setDm(null)}>بستن</button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------------- کانال‌های اسپانسر ---------------- */

function ChannelsTab({ api, flash }: { api: (p: string, i?: RequestInit) => Promise<any>; flash: (m: string) => void }) {
  const [channels, setChannels] = useState<any[]>([]);
  const [form, setForm] = useState({ chatId: "", title: "", link: "" });

  const load = useCallback(async () => {
    const d = await api("/api/admin/channels");
    setChannels(d.channels);
  }, [api]);
  useEffect(() => { load(); }, [load]);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    try {
      const d = await api("/api/admin/channels", { method: "POST", body: JSON.stringify(form) });
      setChannels(d.channels);
      setForm({ chatId: "", title: "", link: "" });
      flash("✅ کانال اضافه شد");
    } catch (e) { flash("❌ " + (e as Error).message); }
  }

  async function toggle(ch: any) {
    try {
      const d = await api("/api/admin/channels", { method: "PATCH", body: JSON.stringify({ chatId: ch.chatId, active: !ch.active }) });
      setChannels(d.channels);
    } catch (e) { flash("❌ " + (e as Error).message); }
  }

  async function del(chatId: string) {
    if (!confirm(`حذف کانال ${chatId}؟`)) return;
    try {
      const d = await api(`/api/admin/channels?chatId=${encodeURIComponent(chatId)}`, { method: "DELETE" });
      setChannels(d.channels);
      flash("✅ حذف شد");
    } catch (e) { flash("❌ " + (e as Error).message); }
  }

  return (
    <div>
      <p style={P.muted}>کاربران باید پیش از هر عملیات در همه کانال‌های فعال عضو باشند. ربات باید ادمین کانال‌ها باشد تا عضویت قابل بررسی باشد.</p>
      <form onSubmit={add} style={P.formRow}>
        <input style={P.input} placeholder="شناسه کانال (@username یا -100...)" value={form.chatId} onChange={(e) => setForm({ ...form, chatId: e.target.value })} dir="ltr" />
        <input style={P.input} placeholder="عنوان" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
        <input style={P.input} placeholder="لینک عضویت (https://ble.ir/...)" value={form.link} onChange={(e) => setForm({ ...form, link: e.target.value })} dir="ltr" />
        <button style={P.button}>افزودن</button>
      </form>
      <table style={P.table}>
        <thead><tr><th>عنوان</th><th>شناسه</th><th>لینک</th><th>وضعیت</th><th>عملیات</th></tr></thead>
        <tbody>
          {channels.map((c) => (
            <tr key={c.chatId}>
              <td>{c.title}</td>
              <td dir="ltr">{c.chatId}</td>
              <td><a href={c.link} target="_blank" rel="noreferrer" dir="ltr">{c.link}</a></td>
              <td>{c.active ? "✅ فعال" : "⛔ غیرفعال"}</td>
              <td style={{ whiteSpace: "nowrap" }}>
                <button style={P.mini} onClick={() => toggle(c)}>{c.active ? "غیرفعال کن" : "فعال کن"}</button>
                <button style={P.mini} onClick={() => del(c.chatId)}>🗑️</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ---------------- تنظیمات ---------------- */

const SETTING_LABELS: Record<string, string> = {
  freeDaily: "سهمیه رایگان روزانه",
  inviteBonusStep: "هر N دعوت",
  inviteBonusQuota: "= N سهمیه اضافه",
  monthlyPriceToman: "قیمت اکانت ماهانه (تومان)",
  tokenPackPriceToman: "قیمت بسته توکن (تومان)",
  tokenPackAmount: "تعداد توکن بسته",
  tomanToRial: "تومان به ریال",
  maxFileHintMb: "حد آپلود راهنما (مگابایت)",
  botName: "نام نمایشی ربات",
};

const TOOL_LABELS: Record<string, string> = {
  downloader: "⬇️ دانلودر لینک مستقیم",
  github: "🐙 گیت‌هاب (ریپو + جستجو)",
  qr: "🔳 QR کد",
  weather: "🌦 آب‌وهوا",
  wiki: "📚 ویکی‌پدیا",
  shortlink: "🔗 کوتاه‌کننده لینک",
  calc: "🧮 ماشین‌حساب",
};

function SettingsTab({ api, flash }: { api: (p: string, i?: RequestInit) => Promise<any>; flash: (m: string) => void }) {
  const [settings, setSettings] = useState<any>(null);
  useEffect(() => { api("/api/admin/settings").then((d) => setSettings(d.settings)); }, [api]);

  async function save() {
    try {
      await api("/api/admin/settings", { method: "PUT", body: JSON.stringify(settings) });
      flash("✅ تنظیمات ذخیره شد");
    } catch (e) { flash("❌ " + (e as Error).message); }
  }

  if (!settings) return <p>در حال بارگذاری...</p>;
  return (
    <div>
      <h3>⚙️ تنظیمات عمومی</h3>
      {Object.entries(settings)
        .filter(([k]) => k !== "tools")
        .map(([k, v]) => (
          <div key={k} style={{ marginBottom: 10 }}>
            <label style={P.label}>{SETTING_LABELS[k] || k}</label>
            <input style={P.input} value={String(v)} dir={typeof v === "number" ? "ltr" : "rtl"}
              onChange={(e) => setSettings({ ...settings, [k]: typeof v === "number" ? Number(e.target.value) : e.target.value })} />
          </div>
        ))}

      <h3>🛠 خاموش/روشن کردن ابزارها</h3>
      {Object.entries(settings.tools || {}).map(([k, v]) => (
        <label key={k} style={{ display: "block", marginBottom: 8, fontSize: 14 }}>
          <input type="checkbox" checked={!!v} style={{ marginLeft: 8 }}
            onChange={(e) => setSettings({ ...settings, tools: { ...settings.tools, [k]: e.target.checked } })} />
          {TOOL_LABELS[k] || k}
        </label>
      ))}

      <button style={P.button} onClick={save}>💾 ذخیره تنظیمات</button>
    </div>
  );
}

/* ---------------- پیام همگانی ---------------- */

function BroadcastTab({ api, flash }: { api: (p: string, i?: RequestInit) => Promise<any>; flash: (m: string) => void }) {
  const [text, setText] = useState("");
  const [onlySubs, setOnlySubs] = useState(false);
  const [busy, setBusy] = useState(false);
  async function send() {
    if (!text.trim()) return;
    setBusy(true);
    try {
      const d = await api("/api/admin/broadcast", { method: "POST", body: JSON.stringify({ text, onlySubs }) });
      flash(`✅ ارسال به ${d.sent} کاربر (${d.failed} ناموفق)`);
      setText("");
    } catch (e) { flash("❌ " + (e as Error).message); }
    setBusy(false);
  }
  return (
    <div>
      <p style={P.muted}>پیام به کاربران غیرمسدود ارسال می‌شود (حداکثر ۵۰۰ نفر در هر درخواست — محدودیت سرورلس).</p>
      <textarea style={{ ...P.input, height: 140 }} placeholder="متن پیام (HTML مجاز است: <b>متن</b>)" value={text} onChange={(e) => setText(e.target.value)} />
      <label style={{ display: "block", margin: "10px 0", fontSize: 14 }}>
        <input type="checkbox" checked={onlySubs} onChange={(e) => setOnlySubs(e.target.checked)} style={{ marginLeft: 8 }} />
        فقط به خریداران اکانت ماهانه
      </label>
      <button style={P.button} onClick={send} disabled={busy}>{busy ? "در حال ارسال..." : "📣 ارسال همگانی"}</button>
    </div>
  );
}

/* ---------------- پرداخت‌ها ---------------- */

function PaymentsTab({ api }: { api: (p: string, i?: RequestInit) => Promise<any> }) {
  const [payments, setPayments] = useState<any[]>([]);
  useEffect(() => {
    api("/api/admin/payments?limit=200").then((d) => setPayments(d.payments));
  }, [api]);
  if (payments.length === 0) return <p style={P.muted}>پرداختی ثبت نشده است.</p>;
  return (
    <table style={P.table}>
      <thead><tr><th>کاربر</th><th>نوع</th><th>ریال</th><th>تومان</th><th>payload</th><th>تاریخ</th></tr></thead>
      <tbody>
        {payments.map((p) => (
          <tr key={p.id}>
            <td dir="ltr">{p.userId}</td>
            <td>{p.type === "subscription" ? "اکانت ماهانه" : p.type === "tokens" ? "توکن" : "دستی"}</td>
            <td dir="ltr">{p.amountRial}</td>
            <td dir="ltr">{p.amountToman}</td>
            <td dir="ltr">{p.payload}</td>
            <td>{new Date(p.createdAt).toLocaleString("fa-IR")}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/* ---------------- لاگ عملیات ---------------- */

function LogsTab({ api }: { api: (p: string, i?: RequestInit) => Promise<any> }) {
  const [logs, setLogs] = useState<any[]>([]);
  useEffect(() => {
    api("/api/admin/logs?limit=200").then((d) => setLogs(d.logs));
  }, [api]);
  if (logs.length === 0) return <p style={P.muted}>هنوز عملیاتی ثبت نشده است.</p>;
  return (
    <table style={P.table}>
      <thead><tr><th>کاربر</th><th>ابزار</th><th>هدف</th><th>وضعیت</th><th>زمان</th></tr></thead>
      <tbody>
        {logs.map((l) => (
          <tr key={l.id}>
            <td dir="ltr">{l.userId}</td>
            <td>{l.tool}</td>
            <td dir="ltr" style={{ maxWidth: 260, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{l.target}</td>
            <td>{l.ok ? "✅" : "❌"}</td>
            <td>{new Date(l.createdAt).toLocaleString("fa-IR")}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/* ---------------- styles ---------------- */

const P: Record<string, React.CSSProperties> = {
  main: { minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "linear-gradient(135deg,#123d2f,#1d7a5e)", fontFamily: "Vazirmatn, Tahoma, sans-serif", padding: 20 },
  main2: { minHeight: "100vh", background: "#f4f6fa", fontFamily: "Vazirmatn, Tahoma, sans-serif", padding: "0 0 60px" },
  card: { background: "#fff", borderRadius: 16, padding: 32, maxWidth: 400, width: "100%", boxShadow: "0 20px 60px rgba(0,0,0,.35)", display: "flex", flexDirection: "column", gap: 12 },
  title: { margin: "0 0 8px", fontSize: 19, color: "#143a2c", textAlign: "center" },
  input: { width: "100%", padding: "11px 14px", borderRadius: 10, border: "1px solid #d5dce6", fontSize: 14.5, fontFamily: "inherit" },
  button: { background: "#1d7a5e", color: "#fff", border: "none", padding: "12px 22px", borderRadius: 10, fontWeight: 700, cursor: "pointer", fontSize: 14.5 },
  ghost: { background: "transparent", border: "1px solid #c9d3e0", color: "#374151", padding: "8px 16px", borderRadius: 10, cursor: "pointer", fontSize: 13.5 },
  hint: { fontSize: 12, color: "#5b6472", margin: 0, lineHeight: 1.8 },
  error: { background: "#fdf0ef", color: "#9e3030", border: "1px solid #eab8b4", borderRadius: 8, padding: "8px 12px", fontSize: 13 },
  flash: { position: "fixed", bottom: 20, right: 20, background: "#143a2c", color: "#fff", padding: "12px 20px", borderRadius: 10, zIndex: 99, fontSize: 14, boxShadow: "0 8px 30px rgba(0,0,0,.3)", maxWidth: "80vw" },
  header: { display: "flex", justifyContent: "space-between", alignItems: "center", padding: "18px 28px", background: "#fff", borderBottom: "1px solid #e3e8ef", flexWrap: "wrap", gap: 8 },
  tabs: { display: "flex", flexWrap: "wrap", gap: 8, padding: "14px 28px 0" },
  tab: { background: "#fff", border: "1px solid #d5dce6", borderRadius: 10, padding: "9px 16px", cursor: "pointer", fontSize: 13.5, fontFamily: "inherit" },
  tabActive: { background: "#1d7a5e", border: "1px solid #1d7a5e", color: "#fff", borderRadius: 10, padding: "9px 16px", cursor: "pointer", fontSize: 13.5, fontFamily: "inherit" },
  content: { margin: "18px 28px", background: "#fff", border: "1px solid #e3e8ef", borderRadius: 14, padding: 24, minHeight: 400 },
  grid: { display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(140px,1fr))", gap: 12, marginBottom: 24 },
  box: { background: "#f4f6fa", borderRadius: 12, padding: "14px 10px", textAlign: "center", border: "1px solid #e3e8ef" },
  boxValue: { fontSize: 22, fontWeight: 700, color: "#143a2c" },
  boxLabel: { fontSize: 12.5, color: "#5b6472", marginTop: 4 },
  table: { width: "100%", borderCollapse: "collapse", fontSize: 13.5, marginTop: 10 },
  mini: { background: "#e2f2ec", color: "#1d7a5e", border: "1px solid #bcd9cd", borderRadius: 7, padding: "4px 10px", margin: "2px", cursor: "pointer", fontSize: 12, fontFamily: "inherit" },
  muted: { color: "#5b6472", fontSize: 13, lineHeight: 1.9 },
  label: { display: "block", fontSize: 13, color: "#374151", marginBottom: 4 },
  formRow: { display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 14 },
};

export default Admin;
