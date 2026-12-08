import type { Response } from "express";
import mongoose from "mongoose";

import Trycatch from "../Trycatch.js";
import { User } from "../model.js";
import { LoginCode } from "../loginCode.js";
import type { AuthenticatedRequest } from "../middleware.js";

export const deleteUserByAdmin = Trycatch(
  async (req: AuthenticatedRequest, res: Response) => {
    const admin = req.user;

    if (!admin || admin.role !== "admin") {
      res.status(403).json({ success: false, message: "فقط مدیر می‌تواند کاربر را حذف کند." });
      return;
    }

    const id = String(req.params.id ?? "");

    if (!mongoose.isValidObjectId(id)) {
      res.status(400).json({ success: false, message: "شناسه‌ی کاربر معتبر نیست." });
      return;
    }

    if (id === String(admin._id)) {
      res.status(400).json({ success: false, message: "نمی‌توانی حساب خودت را حذف کنی." });
      return;
    }

    const target = await User.findById(id);

    if (!target) {
      res.status(404).json({ success: false, message: "کاربر پیدا نشد." });
      return;
    }

    if (target.role === "admin") {
      res.status(403).json({ success: false, message: "حساب مدیر را نمی‌توان حذف کرد." });
      return;
    }

    await LoginCode.deleteMany({ email: target.email });
    await target.deleteOne();

    res.status(200).json({ success: true, message: "کاربر برای همیشه حذف شد." });
  }
);