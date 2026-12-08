import "dotenv/config";
import { verifyMailer, sendLoginCodeEmail } from "./mailer.js";

const to = process.argv[2];

if (!to) {
  console.error("استفاده: npx tsx src/testMail.ts someone@example.com");
  process.exit(1);
}

try {
  const provider = await verifyMailer();
  console.log(`✅ اتصال به ${provider} برقرار است و تنظیمات درست است.`);

  await sendLoginCodeEmail(to, "123456");
  console.log(`✅ ایمیل تست برای ${to} ارسال شد. Inbox و Spam را چک کن.`);
} catch (error) {
  console.error("❌ خطا:", error instanceof Error ? error.message : error);
  process.exit(1);
}

process.exit(0);