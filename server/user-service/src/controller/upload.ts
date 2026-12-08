import multer from "multer";
import type { NextFunction, Request, Response } from "express";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 4 * 1024 * 1024 },
  fileFilter: (_req, file, callback) => {
    if (file.mimetype.startsWith("image/")) {
      callback(null, true);
    } else {
      callback(new Error("فقط فایل تصویری مجاز است."));
    }
  },
});


export const uploadProfileImageMiddleware = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  upload.single("file")(req, res, (err: unknown) => {
    if (err) {
      const message =
        err instanceof multer.MulterError && err.code === "LIMIT_FILE_SIZE"
          ? "حجم تصویر نباید بیشتر از ۴ مگابایت باشد."
          : err instanceof Error
            ? err.message
            : "اپلود فایل ناموفق بود.";

      res.status(400).json({ success: false, message });
      return;
    }
    next();
  });
};