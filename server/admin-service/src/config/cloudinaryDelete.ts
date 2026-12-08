import cloudinary from "./cloudinary.js";

// این تابع از روی لینک کلودینری، public_id و نوع فایل (image / video) رو پیدا می‌کنه
// و فایل رو از کلودینری پاک می‌کنه. اگه لینک مال کلودینری نباشه هیچ کاری نمی‌کنه.
export const destroyByUrl = async (url?: string | null): Promise<void> => {
  if (!url || !url.includes("res.cloudinary.com")) return;

  const match = url.match(
    /\/(image|video|raw)\/upload\/(?:v\d+\/)?(.+?)(?:\.[a-zA-Z0-9]+)?(?:\?.*)?$/
  );

  if (!match) return;

  const resourceType = match[1] as "image" | "video" | "raw";
  const publicId = decodeURIComponent(match[2] as string);

  await cloudinary.uploader
    .destroy(publicId, { resource_type: resourceType })
    .catch((err: unknown) => {
      console.warn("Cloudinary destroy failed:", publicId, err);
    });
};
