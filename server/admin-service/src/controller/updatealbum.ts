import type { AuthenticatedRequest } from "../middleware.js";
import { Trycatch } from "../Trycatch.js";
import { sql } from "../config/db.js";
import { redisClient } from "../redis.js";
import { destroyByUrl } from "../config/cloudinaryDelete.js";
import { isValidCloudinaryUrl } from "../config/uploadKinds.js";

export const updateAlbum = Trycatch(async (req: AuthenticatedRequest, res) => {
  const id = Number(req.params.id);
  const body = req.body ?? {};

  const title = typeof body.title === "string" ? body.title.trim() : "";
  const description =
    typeof body.description === "string" ? body.description.trim() : "";

  const found = await sql`SELECT * FROM albums WHERE id = ${id}`;
  const current = found[0];

  if (!current) {
    res.status(404).json({ message: "البوم پیدا نشد." });
    return;
  }

  if (!title || !description) {
    res.status(400).json({ message: "عنوان و توضیحات الزامی است." });
    return;
  }

  let thumbnail: string = current.thumbnail;
  let oldThumbnail: string | null = null;

  // کاور جدید (اختیاری): لینکی که مرورگر از کلودینری گرفته
  if (body.thumbnail) {
    if (!isValidCloudinaryUrl(body.thumbnail, "album-cover")) {
      res.status(400).json({ message: "لینک کاور معتبر نیست. دوباره آپلود کن." });
      return;
    }

    oldThumbnail = current.thumbnail;
    thumbnail = body.thumbnail;
  }

  const result = await sql`
    UPDATE albums
    SET title = ${title}, description = ${description}, thumbnail = ${thumbnail}
    WHERE id = ${id}
    RETURNING *
  `;

  // کاور قبلی از کلودینری پاک می‌شه
  await destroyByUrl(oldThumbnail);

  await redisClient.del("albums").catch(() => { });

  res.status(200).json({
    message: "البوم با موفقیت ویرایش شد.",
    album: result[0],
  });
});
