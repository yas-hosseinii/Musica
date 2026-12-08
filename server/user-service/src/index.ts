import express from "express";
import dotenv from "dotenv";
import cors from "cors";

dotenv.config();

import connectDB from "./config/db.js";
import "./config/cloudinary.js";
import userRoute from "./route.js";

const app = express();

const PORT = Number(process.env.PORT) || 4000;

// آدرس‌های مجاز فرانت‌اند.
// آدرس سایت ورسل رو توی .env (یا تنظیمات Render) بذار:
// FRONTEND_URLS=https://اسم-پروژه-تو.vercel.app,https://دامنه-دلخواه.com
const allowedOrigins = [
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "https://topmusic-frontend.onrender.com",
  ...(process.env.FRONTEND_URLS ?? "")
    .split(",")
    .map((u) => u.trim().replace(/\/+$/, ""))
    .filter(Boolean),
];

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error("Not allowed by CORS"));
      }
    },
    credentials: true,
  })
);

app.use(express.json());

app.get("/", (req, res) => {
  res.status(200).send("TopMusic User Service is running!");
});

// قبل از هر درخواست مطمئن می‌شه دیتابیس وصله
app.use(async (_req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (error) {
    res.status(503).json({
      success: false,
      message: "اتصال به دیتابیس برقرار نشد. کمی بعد دوباره تلاش کن.",
    });
  }
});

app.use("/api/v1", userRoute);

// روی ورسل app همین‌طور export می‌شه و ورسل خودش اجراش می‌کنه.
// فقط روی کامپیوتر خودت (npm run dev) سرور روی پورت اجرا می‌شه.
if (!process.env.VERCEL) {
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`User Service running on port ${PORT}`);
  });
}

export default app;
