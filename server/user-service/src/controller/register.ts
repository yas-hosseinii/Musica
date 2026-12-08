import type { Request, Response } from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import Trycatch from "../Trycatch.js";
import { User } from "../model.js";

const EMAIL_RE = /^\S+@\S+\.\S+$/;

export const registerUser = Trycatch(async (req: Request, res: Response) => {
  const name = String(req.body?.name ?? "").trim();
  const email = String(req.body?.email ?? "").trim().toLowerCase();
  const password = String(req.body?.password ?? "");

  if (name.length < 2) {
    res.status(400).json({ message: "اسم باید حداقل ۲ حرف باشد." });
    return;
  }
  if (!EMAIL_RE.test(email)) {
    res.status(400).json({ message: "ایمیل معتبر نیست." });
    return;
  }
  if (password.length < 8) {
    res.status(400).json({ message: "رمز عبور باید حداقل ۸ کاراکتر باشد." });
    return;
  }

  if (await User.findOne({ email })) {
    res.status(400).json({ message: "کاربر قبلا ثبت نام کرده." });
    return;
  }

  const JWT_SEC = process.env.JWT_SEC;
  if (!JWT_SEC) {
    throw new Error("JWT_SEC is not defined in environment variables");
  }

  let user;
  try {
    user = await User.create({
      name,
      email,
      password: await bcrypt.hash(password, 12),
    });
  } catch (err: any) {
    // اگر همزمان دو ثبت‌نام با یک ایمیل انجام شد
    if (err?.code === 11000) {
      res.status(400).json({ message: "کاربر قبلا ثبت نام کرده." });
      return;
    }
    throw err;
  }

  const token = jwt.sign(
    { _id: user._id.toString(), tokenVersion: user.tokenVersion },
    JWT_SEC,
    { expiresIn: "10d" }
  );

  res.status(201).json({
    success: true,
    message: "ثبت نام انجام شد.",
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
    token,
  });
});