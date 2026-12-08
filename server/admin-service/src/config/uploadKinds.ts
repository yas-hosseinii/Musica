// انواع آپلود مجاز مستقیم از مرورگر به کلودینری
// (چون ورسل درخواست‌های بزرگ‌تر از ۴.۵ مگابایت رو قبول نمی‌کنه، فایل‌ها از سرور رد نمی‌شن)
export type UploadKind = "song-audio" | "song-thumbnail" | "album-cover";

export const UPLOAD_KINDS: Record<
  UploadKind,
  { folder: string; resourceType: "image" | "video" }
> = {
  "song-audio": { folder: "songs/audio", resourceType: "video" },
  "song-thumbnail": { folder: "songs/thumbnails", resourceType: "image" },
  "album-cover": { folder: "albums", resourceType: "image" },
};

// فقط لینک‌هایی که واقعاً مال همین حساب کلودینری و همون پوشه‌ی درست هستن پذیرفته می‌شن
export const isValidCloudinaryUrl = (value: unknown, kind: UploadKind): value is string => {
  if (typeof value !== "string" || value.length > 500) return false;

  const cloudName = (process.env.CLOUD_NAME ?? "").trim();
  if (!cloudName) return false;

  const { folder, resourceType } = UPLOAD_KINDS[kind];

  return (
    value.startsWith(`https://res.cloudinary.com/${cloudName}/${resourceType}/upload/`) &&
    value.includes(`/${folder}/`)
  );
};
