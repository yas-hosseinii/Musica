import type { Response } from "express";
import crypto from "crypto";
import bcrypt from "bcrypt";

import Trycatch from "../Trycatch.js";
import { User } from "../model.js";
import type { AuthenticatedRequest } from "../middleware.js";

const WINDOW = 15 * 60 * 1000;
const MAX_TRIES = 5;
const tries = new Map<string, { count: number; first: number }>();

const safeEqual = (a: string, b: string) => {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};

export const setAdminPassword = Trycatch(
  async (req: AuthenticatedRequest, res: Response) => {
    const current = req.user;

    if (!current) {
      res.status(401).json({ success: false, message: "ابتدا وارد شوید." });
      return;
    }

    if (current.role !== "admin") {
      res.status(403).json({ success: false, message: "فقط مدیر به این بخش دسترسی دارد." });
      return;
    }

    const adminPassword = process.env.ADMIN_PASSWORD;

    if (!adminPassword) {
      res.status(503).json({
        success: false,
        message: "رمز مدیریت روی سرور تنظیم نشده است (ADMIN_PASSWORD).",
      });
      return;
    }

    const key = String(current._id);
    const now = Date.now();
    const rec = tries.get(key);

    if (rec && now - rec.first < WINDOW && rec.count >= MAX_TRIES) {
      res.status(429).json({
        success: false,
        message: "تلاش‌های زیاد. بعداً دوباره امتحان کن.",
      });
      return;
    }

    const provided = String(req.body?.adminPassword ?? "");
    const newPassword = String(req.body?.newPassword ?? "");

    if (!provided || !safeEqual(provided, adminPassword)) {
      tries.set(
        key,
        rec && now - rec.first < WINDOW
          ? { count: rec.count + 1, first: rec.first }
          : { count: 1, first: now }
      );
      res.status(403).json({ success: false, message: "رمز مشترک مدیران اشتباه است." });
      return;
    }

    if (newPassword.length < 8) {
      res.status(400).json({
        success: false,
        message: "رمز جدید باید حداقل ۸ کاراکتر باشد.",
      });
      return;
    }

    tries.delete(key);

    await User.findByIdAndUpdate(current._id, {
      password: await bcrypt.hash(newPassword, 12),
      $inc: { tokenVersion: 1 }, // نشست‌های قبلی باطل می‌شوند
    });

    res.status(200).json({
      success: true,
      message: "رمز شخصی تعیین شد. دوباره وارد شوید.",
    });
  }
);