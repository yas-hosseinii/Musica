
import type { AuthenticatedRequest } from "../middleware.js";
import { Trycatch } from "../Trycatch.js";
import { sql } from "../config/db.js";
import { redisClient } from "../redis.js";
import { destroyByUrl } from "../config/cloudinaryDelete.js";
import { isValidCloudinaryUrl } from "../config/uploadKinds.js";

// فایل‌ها قبلاً مستقیم از مرورگر روی کلودینری آپلود شدن؛ اینجا فقط لینک‌ها ذخیره می‌شن
export const addSong = Trycatch(async (req: AuthenticatedRequest, res) => {
    const { title, description, album, audio, thumbnail } = req.body ?? {};
    const albumId = Number(album);

    if (
        typeof title !== "string" || !title.trim() ||
        typeof description !== "string" || !description.trim() ||
        !Number.isInteger(albumId) || albumId <= 0
    ) {
        res.status(400).json({
            message: "عنوان، توضیحات و شناسه معتبر البوم الزامی هستند.",
        });
        return;
    }

    if (
        !isValidCloudinaryUrl(audio, "song-audio") ||
        !isValidCloudinaryUrl(thumbnail, "song-thumbnail")
    ) {
        res.status(400).json({
            message: "لینک فایل صوتی یا کاور معتبر نیست. دوباره آپلود کن.",
        });
        return;
    }

    const isAlbum = await sql`
        SELECT id FROM albums WHERE id = ${albumId}
    `;

    if (isAlbum.length === 0) {
        res.status(404).json({
            message: "البوم موردنظر یافت نشد.",
        });
        return;
    }

    let song;

    try {
        const result = await sql`
            INSERT INTO songs (
                title,
                description,
                album_id,
                audio,
                thumbnail
            )
            VALUES (
                ${title.trim()},
                ${description.trim()},
                ${albumId},
                ${audio},
                ${thumbnail}
            )
            RETURNING *
        `;

        song = result[0];
    } catch (error) {
        await Promise.all([destroyByUrl(audio), destroyByUrl(thumbnail)]);
        throw error;
    }

    await redisClient.del("songs").catch(() => { });

    res.status(201).json({
        message: "اهنگ و کاور با موفقیت به البوم اضافه شدند.",
        song,
    });
});
