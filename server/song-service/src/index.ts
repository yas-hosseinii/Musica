import "dotenv/config";
import express from "express";
import cors from "cors";
import router from "./routes.js";
import { ensureRedis } from "./redis.js";

const app = express();

app.use(cors());
app.use(express.json());

app.get("/", (_req, res) => {
  res.status(200).send("TopMusic Song Service is running!");
});

// قبل از هر درخواست، اتصال ردیس (اختیاری) رو آماده می‌کنه
app.use(async (_req, _res, next) => {
  await ensureRedis();
  next();
});

app.use("/api/v1", router);

// روی ورسل app همین‌طور export می‌شه و ورسل خودش اجراش می‌کنه.
// فقط روی کامپیوتر خودت (npm run dev) سرور روی پورت اجرا می‌شه.
if (!process.env.VERCEL) {
  const port = Number(process.env.PORT) || 5000;

  app.listen(port, "0.0.0.0", () => {
    console.log(`✅ Song server is running on port ${port}`);
  });
}

export default app;
