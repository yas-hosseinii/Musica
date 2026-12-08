import type { AuthenticatedRequest } from "../middleware.js";
import { Trycatch } from "../Trycatch.js";
import cloudinary from "../config/cloudinary.js";
import { UPLOAD_KINDS, type UploadKind } from "../config/uploadKinds.js";

// مرورگر ادمین اول از اینجا «امضا» می‌گیره، بعد فایل رو مستقیم به کلودینری می‌فرسته.
export const signUpload = Trycatch(async (req: AuthenticatedRequest, res) => {
  const kind = (req.body?.kind ?? "") as UploadKind;
  const config = UPLOAD_KINDS[kind];

  if (!config) {
    res.status(400).json({ message: "نوع آپلود معتبر نیست." });
    return;
  }

  const timestamp = Math.round(Date.now() / 1000);

  const signature = cloudinary.utils.api_sign_request(
    { folder: config.folder, timestamp },
    process.env.CLOUD_API_SECRET as string
  );

  res.json({
    cloudName: process.env.CLOUD_NAME,
    apiKey: process.env.CLOUD_API_KEY,
    timestamp,
    signature,
    folder: config.folder,
    resourceType: config.resourceType,
  });
});
