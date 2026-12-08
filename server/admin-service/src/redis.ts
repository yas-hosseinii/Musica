import "dotenv/config";
import { createClient } from "redis";

// آدرس ردیس (REDIS_URL). اگه تنظیم نشده باشه، سایت بدون کَش کار می‌کنه.
const redisUrl = (process.env.REDIS_URL ?? "").trim();

export const redisClient = createClient({
  url: redisUrl || "redis://127.0.0.1:6379",
  socket: {
    connectTimeout: 5000,
    // بعد از ۲ بار تلاش دوباره، تلاش برای اتصال رو متوقف می‌کنه (سرورلس)
    reconnectStrategy: (retries: number) =>
      retries > 2 ? new Error("Redis reconnect stopped") : 200,
  },
});

redisClient.on("error", (err: Error) =>
  console.log("Redis Client Error:", err.message)
);

let connecting: Promise<void> | null = null;
let lastFailure = 0;

// قبل از هر درخواست صدا زده می‌شه. هیچ‌وقت خطا نمی‌ده؛ اگه ردیس نبود، false برمی‌گردونه
// و کنترلرها بدون کَش ادامه می‌دن.
export const ensureRedis = async (): Promise<boolean> => {
  if (!redisUrl) return false;
  if (redisClient.isReady) return true;

  // اگه تازه شکست خورده، ۳۰ ثانیه دوباره تلاش نکن تا درخواست‌ها کند نشن
  if (Date.now() - lastFailure < 30_000) return false;

  if (!connecting) {
    connecting = (async () => {
      try {
        if (!redisClient.isOpen) await redisClient.connect();
      } catch (error) {
        lastFailure = Date.now();
        console.log(
          "Redis connection failed:",
          error instanceof Error ? error.message : error
        );
      } finally {
        connecting = null;
      }
    })();
  }

  await connecting;
  return redisClient.isReady;
};
