
import express from "express";
import { isAuth, isAdmin, validateId } from "./middleware.js";
import { addAlbum } from "./controller/addalbum.js";
import { addSong } from "./controller/addsong.js";
import { addThumbnail } from "./controller/addthumnail.js";
import { deleteAlbume } from "./controller/deletealbum.js";
import { deleteSong } from "./controller/deletesong.js";
import { getAlbums, getSongs } from "./controller/getsong&album.js";
import { updateSong } from "./controller/updatesong.js";
import { getSongById } from "./controller/getSongById.js";
import { getDashboardStats } from "./controller/dashboard.js";
import { updateAlbum } from "./controller/updatealbum.js";
import { signUpload } from "./controller/uploadSign.js";

const router = express.Router()

// امضای آپلود مستقیم به کلودینری (فایل‌ها از سرور رد نمی‌شن)
router.post("/upload/sign", isAuth, isAdmin, signUpload)

// albums
router.get("/albums", isAuth, getAlbums)
router.post("/album/new", isAuth, isAdmin, addAlbum)
router.delete("/album/:id", isAuth, isAdmin, validateId, deleteAlbume)

//songs
router.get("/songs", isAuth, getSongs)
router.get("/song/:id", isAuth, validateId, getSongById)
router.post("/song/new", isAuth, isAdmin, addSong)
router.patch("/song/:id", isAuth, isAdmin, validateId, updateSong)
router.post("/song/:id/thumbnail", isAuth, isAdmin, validateId, addThumbnail)
router.delete("/song/:id", isAuth, isAdmin, validateId, deleteSong)
router.patch("/album/:id", isAuth, isAdmin, validateId, updateAlbum)

//Dashboard 
router.get("/dashboard/stats", isAuth, isAdmin, getDashboardStats)

export default router
