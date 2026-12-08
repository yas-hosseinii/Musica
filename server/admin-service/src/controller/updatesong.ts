
import type { AuthenticatedRequest } from "../middleware.js";
import { Trycatch } from "../Trycatch.js";
import { sql } from "../config/db.js";
import type { Response } from "express";
import { isValidCloudinaryUrl } from "../config/uploadKinds.js";
import { destroyByUrl } from "../config/cloudinaryDelete.js";
import { redisClient } from "../redis.js";

export const updateSong = Trycatch(
  async (req: AuthenticatedRequest, res: Response) => {


    // دریافت شناسه اهنگ
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({
        message: "شناسه اهنگ معتبر نیست.",
      });
      return;
    }

    // بررسی وجود اهنگ
    const existing = await sql`
      SELECT * FROM songs
      WHERE id = ${id}
    `;

    if (existing.length === 0) {
      res.status(404).json({
        message: "اهنگ پیدا نشد.",
      });
      return;
    }

    const oldSong = existing[0]!;

    // اطلاعات جدید یا مقادیر قبلی
    const title =
      req.body?.title !== undefined
        ? String(req.body.title).trim()
        : oldSong.title;

    const description =
      req.body?.description !== undefined
        ? String(req.body.description).trim()
        : oldSong.description;

    const albumId =
      req.body?.album !== undefined
        ? Number(req.body.album)
        : Number(oldSong.album_id);

    if (
      !title ||
      !description ||
      !Number.isInteger(albumId) ||
      albumId <= 0
    ) {
      res.status(400).json({
        message: "عنوان، توضیحات یا شناسه البوم معتبر نیست.",
      });
      return;
    }

    // بررسی وجود البوم
    const albums = await sql`
      SELECT id FROM albums
      WHERE id = ${albumId}
    `;

    if (albums.length === 0) {
      res.status(404).json({
        message: "البوم موردنظر پیدا نشد.",
      });
      return;
    }

    // حفظ فایل‌های قبلی در صورت ارسال‌نشدن لینک جدید
    let audio: string = oldSong.audio;
    let thumbnail: string = oldSong.thumbnail;
    const toDelete: string[] = [];

    // لینک آهنگ جدید (اختیاری): مرورگر قبلاً مستقیم روی کلودینری آپلود کرده
    if (req.body?.audio) {
      if (!isValidCloudinaryUrl(req.body.audio, "song-audio")) {
        res.status(400).json({ message: "لینک فایل صوتی معتبر نیست. دوباره آپلود کن." });
        return;
      }

      toDelete.push(oldSong.audio);
      audio = req.body.audio;
    }

    // لینک کاور جدید (اختیاری)
    if (req.body?.thumbnail) {
      if (!isValidCloudinaryUrl(req.body.thumbnail, "song-thumbnail")) {
        res.status(400).json({ message: "لینک کاور معتبر نیست. دوباره آپلود کن." });
        return;
      }

      toDelete.push(oldSong.thumbnail);
      thumbnail = req.body.thumbnail;
    }

    // ذخیره تغییرات در دیتابیس
    const result = await sql`
      UPDATE songs
      SET
        title = ${title},
        description = ${description},
        album_id = ${albumId},
        audio = ${audio},
        thumbnail = ${thumbnail}
      WHERE id = ${id}
      RETURNING *
    `;

    // فایل‌های قبلی (که جایگزین شدن) از کلودینری پاک می‌شن
    await Promise.all(toDelete.map((u) => destroyByUrl(u)));

    await redisClient.del("songs").catch(() => { });
    res.status(200).json({
      message: "اهنگ با موفقیت ویرایش شد.",
      song: result[0],
    });
  }
);
