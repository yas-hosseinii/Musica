import "dotenv/config";
import nodemailer from "nodemailer";

type Mailer = ReturnType<typeof nodemailer.createTransport>;


const CANDIDATES = [
  { port: 465, secure: true },
  { port: 587, secure: false },
] as const;

const cache = new Map<number, Mailer>();

const getCredentials = () => {
  const user = (process.env.EMAIL_USER ?? "").trim();
  const pass = (process.env.EMAIL_PASS ?? "").replace(/\s+/g, "");
  return { user, pass };
};

const isNetworkError = (err: unknown) =>
  /ECONNREFUSED|ETIMEDOUT|ECONNRESET|ENOTFOUND|EHOSTUNREACH|ENETUNREACH|ESOCKET|ECONNECTION|timed? ?out/i.test(
    err instanceof Error ? `${err.message} ${(err as { code?: string }).code ?? ""}` : String(err)
  );

const makeTransporter = async (port: number, secure: boolean): Promise<Mailer | null> => {
  const { user, pass } = getCredentials();
  if (!user || !pass) return null;

  const cached = cache.get(port);
  if (cached) return cached;

  const options: Record<string, unknown> = {
    host: "smtp.gmail.com",
    port,
    secure,
    ...(secure ? {} : { requireTLS: true }),
    auth: { user, pass },
    connectionTimeout: 12000,
    greetingTimeout: 12000,
    socketTimeout: 20000,
  };


  const proxy = (process.env.MAIL_PROXY ?? "").trim();
  if (proxy) options.proxy = proxy;

  const transporter = nodemailer.createTransport(options as any);

  if (proxy.startsWith("socks")) {
    try {

      const moduleName = "socks";
      const mod: any = await import(moduleName);
      (transporter as any).set("proxy_socks_module", mod.default ?? mod);
    } catch {
      throw new Error(
        "برای پروکسی SOCKS داخل پوشه‌ی server/user-service این را بزن: npm install socks"
      );
    }
  }

  cache.set(port, transporter);
  return transporter;
};

/* قالب ایمیل */
const buildEmail = (code: string, minutes: number) => {
  const mins = minutes.toLocaleString("fa-IR");

  const digits = code
    .split("")
    .map(
      (d) =>
        `<td style="padding:0 3px"><div style="width:44px;height:56px;line-height:56px;background:#0a0a0a;color:#f472b6;font-family:'Courier New',monospace;font-size:30px;font-weight:900;text-align:center;border:3px solid #0a0a0a;box-shadow:3px 3px 0 #ec4899">${d}</div></td>`
    )
    .join("");

  const html = `
<!DOCTYPE html>
<html dir="rtl" lang="fa">
<body style="margin:0;padding:0;background:#0a0a0a">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#0a0a0a;padding:32px 12px">
    <tr><td align="center">
      <table role="presentation" width="460" cellpadding="0" cellspacing="0" style="width:100%;max-width:460px;background:#ffffff;border:4px solid #000000;box-shadow:8px 8px 0 #ec4899">

        <tr><td align="center" style="background:#ec4899;padding:26px 16px 20px;border-bottom:4px solid #000000">
          <div style="font-family:Arial,Helvetica,sans-serif;font-size:42px;font-weight:900;letter-spacing:-2px;color:#000000;line-height:1">Musica</div>
        </td></tr>

        <tr><td align="center" style="padding:22px 12px 8px">
          <table role="presentation" cellpadding="0" cellspacing="0" dir="ltr"><tr>${digits}</tr></table>
        </td></tr>

        <tr><td align="center" style="padding:20px 24px 8px;font-family:Tahoma,Arial,sans-serif">
          <div style="display:inline-block;background:#fce7f3;border:3px solid #000000;padding:10px 18px;font-size:13px;font-weight:700;color:#000000">
             این کد <b>${mins} دقیقه</b> اعتبار دارد
          </div>
        </td></tr>

      </table>
    </td></tr>
  </table>
</body>
</html>`;

  const text = `کد ورود شما به Musica: ${code}\nاین کد ${mins} دقیقه اعتبار دارد.\nاین کد را برای هیچ‌کس نفرست. اگر خودت درخواست نکرده‌ای، این ایمیل را نادیده بگیر.`;

  return { html, text, subject: `کد ورود Musica: ${code}` };
};

// بررسی اتصال و درستی EMAIL_USER / EMAIL_PASS
export async function verifyMailer(): Promise<string> {
  const { user, pass } = getCredentials();

  if (!user || !pass) {
    throw new Error("EMAIL_USER و EMAIL_PASS در .env تنظیم نشده‌اند.");
  }

  let lastError: unknown;

  for (const c of CANDIDATES) {
    try {
      const t = await makeTransporter(c.port, c.secure);
      await t!.verify();
      return `Gmail (پورت ${c.port})`;
    } catch (err) {
      lastError = err;
      if (!isNetworkError(err)) throw err; // مثلاً رمز اشتباه
    }
  }

  throw new Error(
    `به smtp.gmail.com وصل نشد (پورت‌های ۴۶۵ و ۵۸۷). VPN را در حالت سراسری روشن کن یا MAIL_PROXY را در .env بگذار. جزئیات: ${lastError instanceof Error ? lastError.message : String(lastError)
    }`
  );
}

// ارسال ایمیل با Gmail API از طریق HTTPS (پورت ۴۴۳)
// چون Render پلن رایگان پورت‌های SMTP (۴۶۵ و ۵۸۷) رو می‌بنده، Gmail SMTP اونجا کار نمی‌کنه.
// این روش با همون حساب Gmail خودت کار می‌کنه و به سرویس دیگه‌ای نیاز نداره.
let cachedToken: { value: string; expiresAt: number } | null = null;

const getGoogleAccessToken = async (): Promise<string> => {
  if (cachedToken && Date.now() < cachedToken.expiresAt - 60_000) {
    return cachedToken.value;
  }

  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: (process.env.GMAIL_CLIENT_ID ?? "").trim(),
      client_secret: (process.env.GMAIL_CLIENT_SECRET ?? "").trim(),
      refresh_token: (process.env.GMAIL_REFRESH_TOKEN ?? "").trim(),
      grant_type: "refresh_token",
    }),
    signal: AbortSignal.timeout(15000),
  });

  if (!res.ok) {
    throw new Error(`Google token ${res.status}: ${await res.text()}`);
  }

  const data = (await res.json()) as { access_token: string; expires_in: number };

  cachedToken = {
    value: data.access_token,
    expiresAt: Date.now() + data.expires_in * 1000,
  };

  return cachedToken.value;
};

const sendViaGmailApi = async (
  to: string,
  email: { subject: string; html: string; text: string }
): Promise<void> => {
  const { user } = getCredentials();

  if (!user) {
    throw new Error("EMAIL_USER (آدرس Gmail فرستنده) تنظیم نشده است.");
  }

  // ساخت خود پیام ایمیل (بدون ارسال) با nodemailer
  const composer = nodemailer.createTransport({
    streamTransport: true,
    buffer: true,
    newline: "unix",
  });

  const built = await composer.sendMail({
    from: `"Musica" <${user}>`,
    to,
    subject: email.subject,
    text: email.text,
    html: email.html,
  });

  const raw = (built.message as Buffer).toString("base64url");
  const accessToken = await getGoogleAccessToken();

  const res = await fetch(
    "https://gmail.googleapis.com/gmail/v1/users/me/messages/send",
    {
      method: "POST",
      headers: {
        authorization: `Bearer ${accessToken}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({ raw }),
      signal: AbortSignal.timeout(15000),
    }
  );

  if (!res.ok) {
    throw new Error(`Gmail API ${res.status}: ${await res.text()}`);
  }

  console.log(`📧 Mail to ${to} sent via Gmail API`);
};

// true = ایمیل واقعی ارسال شد | false = EMAIL_USER/EMAIL_PASS تنظیم نیست (حالت توسعه)
export async function sendLoginCodeEmail(
  to: string,
  code: string,
  minutes = 15
): Promise<boolean> {
  // اگه GMAIL_REFRESH_TOKEN تنظیم شده باشه، ایمیل از طریق Gmail API ارسال می‌شه (برای Render)
  if ((process.env.GMAIL_REFRESH_TOKEN ?? "").trim()) {
    await sendViaGmailApi(to, buildEmail(code, minutes));
    return true;
  }

  const { user, pass } = getCredentials();

  if (!user || !pass) {
    console.log(`\n📧 [DEV] کد ورود برای ${to}: ${code}\n`);
    return false;
  }

  const email = buildEmail(code, minutes);
  let lastError: unknown;

  for (const c of CANDIDATES) {
    try {
      const t = await makeTransporter(c.port, c.secure);

      const info = await t!.sendMail({
        from: `"Musica" <${user}>`, // نام نمایشی + دقیقاً همان حساب Gmail
        to,
        subject: email.subject,
        text: email.text,
        html: email.html,
      });

      console.log(
        `📧 Mail to ${to} (port ${c.port}): accepted=${JSON.stringify(
          info.accepted
        )} rejected=${JSON.stringify(info.rejected)} response=${info.response}`
      );

      if (!info.accepted?.length || info.rejected?.length) {
        throw new Error(`Recipient rejected: ${to}`);
      }

      return true;
    } catch (err) {
      lastError = err;
      console.error(
        `Mail via port ${c.port} failed:`,
        err instanceof Error ? err.message : err
      );

      if (!isNetworkError(err)) break;
    }
  }

  throw lastError instanceof Error ? lastError : new Error(String(lastError));
}