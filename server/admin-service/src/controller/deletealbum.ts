
import type { AuthenticatedRequest } from "../middleware.js";
import { Trycatch } from "../Trycatch.js";
import { sql } from "../config/db.js";
import { redisClient } from "../redis.js";
import { destroyByUrl } from "../config/cloudinaryDelete.js";

export const deleteAlbume = Trycatch(
  async (req: AuthenticatedRequest, res) => {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({
        message: "شناسه البوم معتبر نیست.",
      });
      return;
    }

    const album = await sql`
      SELECT * FROM albums WHERE id = ${id}
    `;

    if (album.length === 0) {
      res.status(404).json({
        message: "البومی با این شناسه یافت نشد.",
      });
      return;
    }

    // قبل از حذف، لینک فایل‌های آهنگ‌های این البوم رو نگه می‌داریم
    const songs = await sql`
      SELECT audio, thumbnail FROM songs WHERE album_id = ${id}
    `;

    await sql`
      DELETE FROM songs WHERE album_id = ${id}
    `;

    await sql`
      DELETE FROM albums WHERE id = ${id}
    `;

    // پاک کردن همه فایل‌ها از کلودینری
    await Promise.all([
      destroyByUrl(album[0]!.thumbnail),
      ...songs.flatMap((s) => [
        destroyByUrl(s.audio),
        destroyByUrl(s.thumbnail),
      ]),
    ]);

    await Promise.all([
      redisClient.del("albums").catch(() => { }),
      redisClient.del("songs").catch(() => { }),
    ]);

    res.status(200).json({
      success: true,
      message: "البوم و اهنگ‌های مرتبط با ان حذف شدند.",
    });
  }
);
