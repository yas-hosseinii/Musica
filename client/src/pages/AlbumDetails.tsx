import { useEffect, useMemo, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  FiArrowRight,
  FiPlay,
  FiPause,
  FiShuffle,
  FiHeart,
  FiMusic,
} from "react-icons/fi";
import toast from "react-hot-toast";

import type { Song } from "../components/music/SongCard";
import { useMusicPlayer } from "../context/MusicPlayerContext";
import { musicApi } from "../services/api";
import {
  addToHistory,
  getFavorites,
  isFavorite,
  toggleFavorite,
} from "../utils/musicStorage";
import { artistFromTitle, albumNameFromTitle } from "../utils/artist";
import { Pic, usePalette } from "../components/ui/Brutal";

interface Album {
  id?: string | number;
  _id?: string;
  title: string;
  description?: string;
  artist?: string;
  thumbnail?: string;
  cover?: string;
  image?: string;
  songs?: Song[];
}

function extractSongs(data: any): Song[] {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.songs)) return data.songs;
  if (Array.isArray(data?.data?.songs)) return data.data.songs;
  if (Array.isArray(data?.data)) return data.data;
  return [];
}

function extractAlbum(data: any): Album | null {
  const album = data?.album ?? data?.data?.album ?? data?.data ?? data;
  if (album && !Array.isArray(album) && typeof album === "object" && album.title) {
    return album as Album;
  }
  return null;
}

const getSongId = (song: Song | null | undefined) => String(song?.id ?? song?._id ?? "");

export default function AlbumDetails() {
  const { id } = useParams<{ id: string }>();
  const { dark, bd, muted } = usePalette();

  const [album, setAlbum] = useState<Album | null>(null);
  const [rawSongs, setRawSongs] = useState<Song[]>([]);
  const [loading, setLoading] = useState(true);
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() =>
    getFavorites().map((s) => getSongId(s)).filter(Boolean)
  );

  const { playSong, togglePlay, currentSong, isPlaying } = useMusicPlayer();

  // دریافت اطلاعات البوم
  useEffect(() => {
    if (!id) {
      setLoading(false);
      return;
    }

    const loadAlbum = async () => {
      try {
        setLoading(true);

        const [albumResponse, albumsResponse] = await Promise.allSettled([
          musicApi.get(`/album/${id}`),
          musicApi.get("/album/all"),
        ]);

        let albumData: Album | null = null;
        let albumSongs: Song[] = [];

        if (albumResponse.status === "fulfilled") {
          const data = albumResponse.value.data;
          albumData = extractAlbum(data);
          albumSongs = extractSongs(data);
          if (albumData?.songs?.length) albumSongs = albumData.songs;
        }

        if (albumsResponse.status === "fulfilled") {
          const all = extractSongs({
            data: albumsResponse.value.data,
          }) as unknown as Album[];
          const found = all.find((item) => String(item.id ?? item._id) === String(id));
          if (found) albumData = { ...found, ...albumData };
        }

        if (!albumData && albumSongs.length === 0) throw new Error("Album not found");

        setAlbum(albumData);
        setRawSongs(albumSongs);
      } catch (error) {
        console.error("Album details error:", error);
        toast.error("دریافت اطلاعات البوم با خطا مواجه شد.");
      } finally {
        setLoading(false);
      }
    };

    loadAlbum();
  }, [id]);

  // اسم خواننده از عنوان البوم گرفته می‌شود
  const artist = artistFromTitle(album?.title) || "Musica";
  const albumName = albumNameFromTitle(album?.title) || album?.title || "";
  const cover = album?.thumbnail || album?.cover || album?.image || "";

  const songs = useMemo<Song[]>(
    () => rawSongs.map((s) => ({ ...s, artist, album_title: album?.title ?? s.album_title })),
    [rawSongs, artist, album?.title]
  );

  const currentId = getSongId(currentSong);
  const albumPlaying = isPlaying && songs.some((s) => getSongId(s) === currentId);
  const favCount = songs.filter((s) => favoriteIds.includes(getSongId(s))).length;

  const handlePlay = (song: Song) => {
    const selected = getSongId(song);
    if (selected && selected === currentId) {
      togglePlay();
      return;
    }
    addToHistory(song);
    playSong(song, songs);
  };

  const handlePlayAll = () => {
    if (!songs.length) {
      toast.error("این البوم هنوز اهنگی ندارد.");
      return;
    }
    addToHistory(songs[0]);
    playSong(songs[0], songs);
  };

  const handleShuffle = () => {
    if (!songs.length) {
      toast.error("این البوم هنوز اهنگی ندارد.");
      return;
    }
    const shuffled = [...songs].sort(() => Math.random() - 0.5);
    addToHistory(shuffled[0]);
    playSong(shuffled[0], shuffled);
  };

  const handleFavorite = (song: Song) => {
    const was = isFavorite(song);
    const updated = toggleFavorite(song);
    setFavoriteIds(updated.map((s) => getSongId(s)).filter(Boolean));
    toast.success(was ? "از علاقه‌مندی‌ها حذف شد." : "به علاقه‌مندی‌ها اضافه شد.");
  };

  return (
    <div dir="rtl" className={`pb-32 ${dark ? "text-white" : "text-black"}`}>
      <Link
        to="/newalbum"
        className={`mb-8 inline-flex items-center gap-2 border-4 px-4 py-2 text-sm font-black shadow-[4px_4px_0_#ec4899] transition hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0_#ec4899] ${bd} ${dark ? "bg-black" : "bg-white"
          }`}
      >
        <FiArrowRight /> البوم‌های تازه
      </Link>

      {loading ? (
        <div className="grid gap-10 md:grid-cols-[360px_1fr]">
          <div className={`aspect-square animate-pulse border-4 ${bd} bg-pink-500/15`} />
          <div className="space-y-4">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className={`h-16 animate-pulse border-4 ${bd} bg-pink-500/15`} />
            ))}
          </div>
        </div>
      ) : !album && songs.length === 0 ? (
        <div className={`border-4 p-12 text-center ${bd}`}>
          <FiMusic className="mx-auto mb-3 text-4xl text-pink-500" />
          <p className="font-black">البوم پیدا نشد.</p>
        </div>
      ) : (
        <>
          {/* هدر با پس‌زمینه‌ی تار کاور */}
          <section
            className={`relative overflow-hidden border-4 p-6 shadow-[10px_10px_0_#ec4899] sm:p-10 ${bd} ${dark ? "bg-black" : "bg-white"
              }`}
          >
            {cover && (
              <img
                src={cover}
                alt=""
                aria-hidden
                className="pointer-events-none absolute inset-0 h-full w-full scale-125 object-cover opacity-25 blur-2xl"
              />
            )}
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-l from-pink-500/25 to-transparent" />

            <div className="relative grid items-center gap-12 md:grid-cols-[340px_1fr]">

              <div className="relative mx-auto h-[280px] w-[280px] sm:h-[320px] sm:w-[320px] md:ml-auto">
                <div
                  className={`absolute inset-3 transition-transform duration-700 ease-out ${albumPlaying ? "-translate-x-6 sm:-translate-x-24" : "translate-x-0"
                    }`}
                >
                  <div
                    className={`h-full w-full rounded-full border-4 border-black shadow-[6px_6px_0_#000] ${albumPlaying ? "animate-[spin_5s_linear_infinite]" : ""
                      }`}
                    style={{
                      background: "repeating-radial-gradient(circle,#0a0a0a 0 2px,#1d1d1d 3px 4px)",
                    }}
                  >
                    <div className="absolute inset-[34%] rounded-full border-4 border-black bg-pink-500" />
                    <div className="absolute inset-[48%] rounded-full bg-black" />
                  </div>
                </div>

                <div className="absolute inset-0 z-10 -rotate-2 overflow-hidden border-4 border-black shadow-[10px_10px_0_#000]">
                  <Pic src={cover} alt={album?.title ?? ""} />
                </div>
              </div>

              {/* مشخصات */}
              <div className="min-w-0">
                <p className="mb-3 inline-block -rotate-2 border-2 border-black bg-pink-500 px-3 py-1 text-xs font-black tracking-[4px] text-black">
                  ALBUM
                </p>

                <h1
                  dir="auto"
                  className="font-black leading-[1.1]"
                  style={{ fontSize: "clamp(2.4rem, 6vw, 4.6rem)", textShadow: "4px 4px 0 #ec4899" }}
                >
                  {albumName}
                </h1>

                <p className="mt-4 flex flex-wrap items-center gap-3 text-lg font-black">
                  <span className="border-4 border-black bg-black px-3 py-1 text-pink-400">BY</span>
                  <span dir="auto">{artist}</span>
                </p>

                {album?.description && (
                  <p dir="auto" className={`mt-4 max-w-xl text-sm font-bold leading-7 ${muted}`}>
                    {album.description}
                  </p>
                )}

                <div className="mt-6 flex flex-wrap gap-4">
                  {[
                    { n: songs.length, l: "اهنگ", c: "bg-pink-500 text-black", r: -2 },
                    { n: favCount, l: "علاقه‌مندی", c: "bg-black text-pink-400", r: 2 },
                  ].map((s) => (
                    <div
                      key={s.l}
                      style={{ transform: `rotate(${s.r}deg)` }}
                      className={`border-4 border-black px-5 py-2 text-center shadow-[4px_4px_0_#000] ${s.c}`}
                    >
                      <p className="text-3xl font-black leading-none tabular-nums">{s.n}</p>
                      <p className="text-[11px] font-black">{s.l}</p>
                    </div>
                  ))}
                </div>

                <div className="mt-8 flex flex-wrap gap-4">
                  <button
                    type="button"
                    onClick={handlePlayAll}
                    className="flex items-center gap-3 border-4 border-black bg-pink-500 px-8 py-4 text-base font-black text-black shadow-[6px_6px_0_#000] transition hover:translate-x-1 hover:translate-y-1 hover:shadow-[2px_2px_0_#000]"
                  >
                    <FiPlay /> پخش البوم
                  </button>
                  <button
                    type="button"
                    onClick={handleShuffle}
                    className={`flex items-center gap-3 border-4 px-6 py-4 text-base font-black shadow-[6px_6px_0_#ec4899] transition hover:translate-x-1 hover:translate-y-1 hover:shadow-[2px_2px_0_#ec4899] ${bd} ${dark ? "bg-black" : "bg-white"
                      }`}
                  >
                    <FiShuffle /> شافل
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* اهنگ‌ها */}
          <section className="mt-14">
            <div className="mb-6 flex items-center justify-between border-4 border-black bg-black px-5 py-3 text-pink-400">
              <p className="text-sm font-black tracking-[5px]">TRACKLIST</p>
              <p className="text-xs font-black tracking-widest">
                {songs.length.toLocaleString("fa-IR")} اهنگ
              </p>
            </div>

            {songs.length === 0 ? (
              <div className={`border-4 p-12 text-center ${bd}`}>
                <FiMusic className="mx-auto mb-3 text-4xl text-pink-500" />
                <p className="font-black">این البوم هنوز اهنگی ندارد.</p>
              </div>
            ) : (
              <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {songs.map((s, i) => {
                  const sid = getSongId(s);
                  const active = sid === currentId;
                  const playing = active && isPlaying;
                  const fav = favoriteIds.includes(sid);
                  const songCover = s.thumbnail || s.cover || s.image || "";

                  return (
                    <motion.div
                      key={sid || i}
                      initial={{ opacity: 0, y: 30 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.2 }}
                      transition={{ delay: Math.min((i % 6) * 0.05, 0.3) }}
                      whileHover={{ y: -5 }}
                      className={`group flex items-stretch gap-4 border-4 border-black p-3 transition ${active
                          ? "bg-pink-500 text-black shadow-[7px_7px_0_#000]"
                          : `${dark ? "bg-black" : "bg-white"} shadow-[7px_7px_0_#ec4899]`
                        }`}
                    >
                      {/* عکس خود اهنگ */}
                      <button
                        type="button"
                        onClick={() => handlePlay(s)}
                        aria-label={playing ? `توقف ${s.title}` : `پخش ${s.title}`}
                        className="relative h-28 w-28 shrink-0 overflow-hidden border-4 border-black"
                      >
                        <Pic src={songCover || cover} alt={s.title} />
                        <span className="absolute left-0 top-0 bg-black px-2 py-0.5 text-[11px] font-black text-pink-400">
                          {String(i + 1).padStart(2, "0")}
                        </span>
                        <span
                          className={`absolute inset-0 flex items-center justify-center bg-black/55 text-3xl text-white transition ${active ? "opacity-100" : "opacity-0 group-hover:opacity-100"
                            }`}
                        >
                          {playing ? <FiPause /> : <FiPlay />}
                        </span>
                      </button>

                      {/* مشخصات */}
                      <div className="flex min-w-0 flex-1 flex-col justify-between py-0.5">
                        <div dir="auto">
                          <b className="block truncate text-base">{s.title}</b>
                          <span
                            className={`block truncate text-xs font-bold ${active ? "text-black/70" : muted
                              }`}
                          >
                            {artist}
                          </span>
                        </div>

                        <div className="flex items-end justify-between">
                          {playing ? (
                            <span className="flex h-5 items-end gap-[3px]" aria-label="در حال پخش">
                              {[0, 1, 2, 3, 4].map((b) => (
                                <span
                                  key={b}
                                  className="w-1.5 animate-pulse bg-black"
                                  style={{
                                    height: `${40 + ((b * 37) % 60)}%`,
                                    animationDelay: `${b * 0.15}s`,
                                  }}
                                />
                              ))}
                            </span>
                          ) : (
                            <span className="text-[10px] font-black tracking-[3px] opacity-60">
                              TRACK {String(i + 1).padStart(2, "0")}
                            </span>
                          )}

                          <button
                            type="button"
                            onClick={() => handleFavorite(s)}
                            aria-label={fav ? "حذف از علاقه‌مندی‌ها" : "افزودن به علاقه‌مندی‌ها"}
                            className={`flex h-9 w-9 items-center justify-center transition hover:scale-125 ${fav ? (active ? "text-black" : "text-pink-500") : "opacity-50"
                              }`}
                          >
                            <FiHeart className={fav ? "fill-current" : ""} size={20} />
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}