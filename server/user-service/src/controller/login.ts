import crypto from "crypto";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

import Trycatch from "../Trycatch.js";
import { User } from "../model.js";
import { LoginCode } from "../loginCode.js";
import { sendLoginCodeEmail } from "../mailer.js";

const EMAIL_RE = /^\S+@\S+\.\S+$/;
const CODE_TTL = 15 * 60 * 1000; // اعتبار کد: ۱۵ دقیقه
const RESEND_GAP = 60 * 1000; // فاصله‌ی ارسال مجدد: ۱ دقیقه
const ADMIN_WINDOW = 15 * 60 * 1000;
const ADMIN_MAX = 8; // حداکثر حدس رمز مدیریت در ۱۵ دقیقه
const MAX_CODE_TRIES = 10; // حداکثر دفعات وارد کردن کد


const adminTries = new Map<string, { count: number; first: number }>();

const hashCode = (email: string, code: string) =>
  crypto
    .createHmac("sha256", process.env.JWT_SEC || "")
    .update(`${email}:${code}`)
    .digest("hex");

const safeEqual = (a: string, b: string) => {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};

/* مرحله ۱: بررسی رمز و ارسال کد به ایمیل */
export const loginUser = Trycatch(async (req, res) => {
  const email = String(req.body?.email ?? "").trim().toLowerCase();
  const password = String(req.body?.password ?? "");
  const purpose: "user" | "admin" = req.body?.mode === "admin" ? "admin" : "user";

  if (!EMAIL_RE.test(email) || !password) {
    res.status(400).json({ message: "ایمیل و رمز عبور را وارد کنید." });
    return;
  }

  if (!process.env.JWT_SEC) {
    throw new Error("JWT_SEC is not defined in environment variables");
  }

  if (purpose === "admin") {
    // مدیر: ایمیل خودش + رمز مشترک مدیران
    const adminPassword = process.env.ADMIN_PASSWORD;

    if (!adminPassword) {
      res.status(503).json({ message: "رمز مدیریت روی سرور تنظیم نشده است (ADMIN_PASSWORD)." });
      return;
    }

    const now = Date.now();
    const rec = adminTries.get(email);

    if (rec && now - rec.first < ADMIN_WINDOW && rec.count >= ADMIN_MAX) {
      res.status(429).json({ message: "تلاش‌های زیاد. بعداً دوباره امتحان کنید." });
      return;
    }

    if (!safeEqual(password, adminPassword)) {
      adminTries.set(
        email,
        rec && now - rec.first < ADMIN_WINDOW
          ? { count: rec.count + 1, first: rec.first }
          : { count: 1, first: now }
      );
      res.status(403).json({ message: "رمز مدیریت اشتباه است." });
      return;
    }

    adminTries.delete(email);
  } else {
    // کاربر عادی: رمز خودش
    const user = await User.findOne({ email });

    if (!user) {
      res.status(400).json({ message: "کاربر یافت نشد." });
      return;
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      res.status(401).json({ message: "اطلاعات واردشده صحیح نیست." });
      return;
    }
  }

  // جلوگیری از ارسال پشت‌سرهم ایمیل
  const last = await LoginCode.findOne({ email }).sort({ sentAt: -1 });

  if (last) {
    const wait = RESEND_GAP - (Date.now() - last.sentAt.getTime());
    if (wait > 0) {
      res.status(429).json({
        message: `لطفاً ${Math.ceil(wait / 1000)} ثانیه صبر کنید و دوباره تلاش کنید.`,
      });
      return;
    }
  }

  const code = String(crypto.randomInt(100000, 1000000));

  await LoginCode.deleteMany({ email });
  await LoginCode.create({
    email,
    codeHash: hashCode(email, code),
    purpose,
    expiresAt: new Date(Date.now() + CODE_TTL),
  });

  let sent = false;

  try {
    sent = await sendLoginCodeEmail(email, code, CODE_TTL / 60000);
  } catch (err) {
    console.error("Send login code email failed:", err);
    await LoginCode.deleteMany({ email });
    res.status(502).json({ message: "ارسال ایمیل ناموفق بود. تنظیمات SMTP سرور را بررسی کنید." });
    return;
  }

  res.status(200).json({
    success: true,
    message: "کد تایید ۶ رقمی به ایمیل شما ارسال شد.",
    expiresIn: CODE_TTL / 1000,

    devCode: !sent && process.env.NODE_ENV !== "production" ? code : undefined,
  });
});

/* مرحله ۲: تایید کد و ورود */
export const verifyLoginCode = Trycatch(async (req, res) => {
  const email = String(req.body?.email ?? "").trim().toLowerCase();
  const code = String(req.body?.code ?? "").trim();

  if (!EMAIL_RE.test(email) || !/^\d{6}$/.test(code)) {
    res.status(400).json({ message: "کد ۶ رقمی را وارد کنید." });
    return;
  }

  const JWT_SEC = process.env.JWT_SEC;
  if (!JWT_SEC) {
    throw new Error("JWT_SEC is not defined in environment variables");
  }

  const record = await LoginCode.findOne({ email });

  if (!record || record.expiresAt.getTime() < Date.now()) {
    res.status(400).json({ message: "کد منقضی شده است. دوباره وارد شوید تا کد جدید بگیرید." });
    return;
  }

  if (record.attempts >= MAX_CODE_TRIES) {
    await record.deleteOne();
    res.status(429).json({ message: "تلاش‌های زیاد. دوباره وارد شوید و کد جدید بگیرید." });
    return;
  }

  if (!safeEqual(hashCode(email, code), record.codeHash)) {
    record.attempts += 1;
    await record.save();
    res.status(400).json({ message: "کد اشتباه است." });
    return;
  }

  const purpose = record.purpose;
  await record.deleteOne(); // هر کد فقط یک‌بار قابل استفاده است

  let user = await User.findOne({ email });

  if (purpose === "admin") {
    if (!user) {
      user = await User.create({
        name: email.split("@")[0],
        email,
        // مدیرانی که با رمز مشترک وارد می‌شوند، رمز شخصی ندارند
        password: await bcrypt.hash(crypto.randomBytes(24).toString("hex"), 12),
        role: "admin",
      });
    } else if (user.role !== "admin") {
      user.role = "admin";
      await user.save();
    }
  } else if (!user) {
    res.status(400).json({ message: "کاربر یافت نشد." });
    return;
  }

  const token = jwt.sign(
    { _id: user._id.toString(), tokenVersion: user.tokenVersion },
    JWT_SEC,
    { expiresIn: "10d" }
  );

  res.status(200).json({
    success: true,
    message: "ورود با موفقیت انجام شد.",
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      profileImage: user.profileImage,
    },
    token,
  });
});