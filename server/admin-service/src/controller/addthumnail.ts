
import type { AuthenticatedRequest } from "../middleware.js";
import { Trycatch } from "../Trycatch.js";
import { sql } from "../config/db.js";
import { redisClient } from "../redis.js";
import { destroyByUrl } from "../config/cloudinaryDelete.js";
import { isValidCloudinaryUrl } from "../config/uploadKinds.js";

export const addThumbnail = Trycatch(async (req: AuthenticatedRequest, res) => {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({
            message: "شناسه اهنگ معتبر نیست.",
        });
        return;
    }

    const songs = await sql`
        SELECT id, thumbnail FROM songs WHERE id = ${id}
    `;

    if (songs.length === 0) {
        res.status(404).json({
            message: "اهنگی با این شناسه یافت نشد.",
        });
        return;
    }

    const thumbnail = req.body?.thumbnail;

    if (!isValidCloudinaryUrl(thumbnail, "song-thumbnail")) {
        res.status(400).json({
            message: "لینک کاور معتبر نیست. دوباره آپلود کن.",
        });
        return;
    }

    let song;

    try {
        const result = await sql`
            UPDATE songs
            SET thumbnail = ${thumbnail}
            WHERE id = ${id}
            RETURNING *
        `;

        song = result[0];
    } catch (error) {
        await destroyByUrl(thumbnail);
        throw error;
    }

    // کاور قبلی از کلودینری پاک می‌شه
    await destroyByUrl(songs[0]!.thumbnail);

    await redisClient.del("songs").catch(() => { });

    res.status(200).json({
        message: "کاور با موفقیت اضافه شد.",
        song,
    });
});
