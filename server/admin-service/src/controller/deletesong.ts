import type { AuthenticatedRequest } from "../middleware.js"
import { Trycatch } from "../Trycatch.js"
import { sql } from "../config/db.js";
import { redisClient } from "../redis.js";
import { destroyByUrl } from "../config/cloudinaryDelete.js";

export const deleteSong = Trycatch(async (req: AuthenticatedRequest, res) => {

    const { id } = req.params

    const song = await sql`SELECT * FROM songs WHERE id =${id as string}`

    if (song.length === 0) {
        res.status(404).json({ message: 'اهنگی با این شناسه یافت نشد.' })
        return
    }

    const oldSong = song[0]!

    await sql`DELETE FROM songs WHERE id = ${id as string}`

    // پاک کردن فایل صوتی و کاور از کلودینری
    await Promise.all([
        destroyByUrl(oldSong.audio),
        destroyByUrl(oldSong.thumbnail),
    ])

    await redisClient.del("songs").catch(() => { })

    res.json({
        message: 'اهنگ با موفقیت حذف شد',
    })

})
