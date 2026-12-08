import axios from "axios";
import { adminApi } from "./api";

export type UploadKind = "song-audio" | "song-thumbnail" | "album-cover";

interface SignResponse {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  signature: string;
  folder: string;
  resourceType: "image" | "video";
}

// آپلود مستقیم فایل از مرورگر به کلودینری (فایل از سرور ورسل رد نمی‌شه)
// ۱) از سرور ادمین «امضا» می‌گیریم  ۲) فایل رو مستقیم به کلودینری می‌فرستیم  ۳) لینک رو برمی‌گردونیم
export const uploadToCloudinary = async (
  file: File,
  kind: UploadKind
): Promise<string> => {
  const { data: sig } = await adminApi.post<SignResponse>("/upload/sign", { kind });

  const form = new FormData();
  form.append("file", file);
  form.append("api_key", sig.apiKey);
  form.append("timestamp", String(sig.timestamp));
  form.append("signature", sig.signature);
  form.append("folder", sig.folder);

  try {
    // مهم: از axios ساده استفاده می‌کنیم (نه adminApi) تا هدر token به کلودینری نره
    const { data } = await axios.post<{ secure_url: string }>(
      `https://api.cloudinary.com/v1_1/${sig.cloudName}/${sig.resourceType}/upload`,
      form
    );

    if (!data?.secure_url) {
      throw new Error("آپلود روی کلودینری ناموفق بود.");
    }

    return data.secure_url;
  } catch (error) {
    if (axios.isAxiosError(error)) {
      const message = error.response?.data?.error?.message;
      throw new Error(
        message
          ? `خطای کلودینری: ${message}`
          : "آپلود فایل روی کلودینری ناموفق بود. اینترنت یا حجم فایل را بررسی کن."
      );
    }
    throw error;
  }
};
