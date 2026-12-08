import type { Response } from "express";
import type {
  UploadApiErrorResponse,
  UploadApiResponse,
} from "cloudinary";

import cloudinary from "../config/cloudinary.js";
import { User } from "../model.js";
import type { AuthenticatedRequest } from "../middleware.js";

interface UploadedFile {
  buffer: Buffer;
  mimetype: string;
}

const uploadToCloudinary = (buffer: Buffer, userId: string) =>
  new Promise<string>((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: "topmusic/profile-images",
        public_id: `user-${userId}`,
        overwrite: true,
        resource_type: "image",
        timeout: 120000,
      },
      (
        error: UploadApiErrorResponse | undefined,
        result: UploadApiResponse | undefined
      ) => {
        if (error) return reject(error);

        if (!result?.secure_url) {
          return reject(new Error("Cloudinary returned no secure URL"));
        }

        resolve(result.secure_url);
      }
    );

    stream.end(buffer);
  });

export const uploadProfileImage = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const user = req.user;

    if (!user) {
      res.status(401).json({
        success: false,
        message: "ابتدا وارد حساب کاربری شوید.",
      });
      return;
    }

    const file = req.file as UploadedFile | undefined;

    if (!file) {
      res.status(400).json({
        success: false,
        message: "لطفاً یک تصویر انتخاب کنید.",
      });
      return;
    }

    if (!file.mimetype.startsWith("image/")) {
      res.status(400).json({
        success: false,
        message: "فقط فایل تصویری مجاز است.",
      });
      return;
    }

    if (file.buffer.length > 4 * 1024 * 1024) {
      res.status(400).json({
        success: false,
        message: "حجم تصویر نباید بیشتر از ۴ مگابایت باشد.",
      });
      return;
    }

    const imageUrl = await uploadToCloudinary(
      file.buffer,
      String(user._id)
    );

    const updated = await User.findByIdAndUpdate(
      user._id,
      { profileImage: imageUrl },
      { new: true }
    );

    if (!updated) {
      res.status(404).json({
        success: false,
        message: "کاربر یافت نشد.",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "تصویر پروفایل با موفقیت تغییر کرد.",
      profileImage: updated.profileImage,
    });
  } catch (error) {
    console.error("Upload profile image error:", error);

    res.status(500).json({
      success: false,
      message: "آپلود تصویر پروفایل ناموفق بود.",
    });
  }
};

export const deleteProfileImage = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const user = req.user;

    if (!user) {
      res.status(401).json({
        success: false,
        message: "ابتدا وارد حساب کاربری شوید.",
      });
      return;
    }

    if (!user.profileImage) {
      res.status(404).json({
        success: false,
        message: "تصویر پروفایلی برای حذف وجود ندارد.",
      });
      return;
    }

    try {
      await cloudinary.uploader.destroy(
        `topmusic/profile-images/user-${user._id}`,
        { resource_type: "image" }
      );
    } catch (cleanupError) {
      console.warn("Profile image cleanup failed:", cleanupError);
    }

    await User.findByIdAndUpdate(user._id, { profileImage: "" });

    res.status(200).json({
      success: true,
      message: "تصویر پروفایل با موفقیت حذف شد.",
      profileImage: "",
    });
  } catch (error) {
    console.error("Delete profile image error:", error);

    res.status(500).json({
      success: false,
      message: "خطا در حذف تصویر پروفایل.",
    });
  }
};
