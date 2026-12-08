
import type { AuthenticatedRequest } from "../middleware.js";
import { Trycatch } from "../Trycatch.js";
import { sql } from "../config/db.js";
import { redisClient } from "../redis.js";
import { destroyByUrl } from "../config/cloudinaryDelete.js";
import { isValidCloudinaryUrl } from "../config/uploadKinds.js";

export const addAlbum = Trycatch(async (req: AuthenticatedRequest, res) => {
    const body = req.body ?? {};

    const title = typeof body.title === "string" ? body.title.trim() : "";
    const description =
        typeof body.description === "string" ? body.description.trim() : "";
    const thumbnail = body.thumbnail;

    if (!title || !description) {
        res.status(400).json({
            message: "عنوان و توضیحات الزامی است.",
        });
        return;
    }

    if (!isValidCloudinaryUrl(thumbnail, "album-cover")) {
        res.status(400).json({
            message: "لینک کاور معتبر نیست. دوباره آپلود کن.",
        });
        return;
    }

    let album;

    try {
        const result = await sql`
            INSERT INTO albums (title, description, thumbnail)
            VALUES (${title}, ${description}, ${thumbnail})
            RETURNING *
        `;

        album = result[0];
    } catch (error) {
        await destroyByUrl(thumbnail);
        throw error;
    }

    await redisClient.del("albums").catch(() => { });

    res.status(201).json({
        message: "البوم با موفقیت ساخته شد.",
        album,
    });
});
