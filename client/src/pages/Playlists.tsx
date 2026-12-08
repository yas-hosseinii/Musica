import { useCallback, useEffect, useMemo, useState } from "react";
import axios from "axios";
import { motion } from "framer-motion";
import {
  FiMusic,
  FiX,
  FiRefreshCw,
  FiLock,
  FiAlertCircle,
  FiPlay,
  FiPause,
  FiShuffle,
} from "react-icons/fi";
import toast from "react-hot-toast";

import type { Song } from "../components/music/SongCard";
import { useMusicPlayer } from "../context/MusicPlayerContext";
import { getPlaylist, removeSongFromPlaylist } from "../services/profileService";
import { musicApi } from "../services/api";
import { useAuthStore } from "../store/authStore";
import { useArtists } from "../utils/artist";
import { Pic, Title, Empty, BrutalBtn, usePalette } from "../components/ui/Brutal";

type PlaylistItem =
  | string
  | number
  | Song
  | { id?: string | number; _id?: string | number; songId?: string | number };

const getSongId = (song: PlaylistItem): string => {
  if (typeof song === "string" || typeof song === "number") return String(song);
  const id =
    ("id" in song ? song.id : undefined) ??
    ("_id" in song ? song._id : undefined) ??
    ("songId" in song ? song.songId : undefined);
  return String(id ?? "");
};

const extractSongs = (data: any): Song[] => {
  const r = Array.isArray(data) ? data : data?.songs ?? data?.data?.songs ?? data?.data ?? [];
  return Array.isArray(r) ? r : [];
};

const extractPlaylist = (data: any): PlaylistItem[] => {
  const r = Array.isArray(data) ? data : data?.playlist ?? data?.data?.playlist ?? data?.data ?? [];
  return Array.isArray(r) ? r : [];
};

const coverOf = (s: Song) => s.thumbnail || s.cover || s.image || "";

const BARCODE = Array.from({ length: 30 }, (_, i) => ({
  w: [2, 4, 3, 5, 2, 6][(i * 7) % 6],
  gap: [3, 2, 4][(i * 5) % 3],
}));

export default function Playlists() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const { dark, bd, muted } = usePalette();
  const artistOf = useArtists();
  const { currentSong, isPlaying, playSong, togglePlay, playlistVersion } = useMusicPlayer();

  const [playlistSongs, setPlaylistSongs] = useState<Song[]>([]);
  const [loading, setLoading] = useState(true);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const fetchPlaylist = useCallback(async () => {
    if (!isAuthenticated) {
      setPlaylistSongs([]);
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      setError("");
      const data = extractPlaylist(await getPlaylist());
      const ids = data.map(getSongId).filter(Boolean);
      const embedded = data.filter(
        (i): i is Song => typeof i === "object" && i !== null && "title" in i
      );
      try {
        const res = await musicApi.get("/song/all");
        const matched = extractSongs(res.data).filter((s) => ids.includes(getSongId(s)));
        setPlaylistSongs(matched.length ? matched : embedded);
      } catch {
        setPlaylistSongs(embedded);
      }
    } catch (err) {
      setError(
        axios.isAxiosError(err)
          ? err.response?.data?.message || "دریافت پلی‌لیست با مشکل مواجه شد."
          : "خطایی رخ داده است. دوباره تلاش کنید."
      );
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    fetchPlaylist();
  }, [fetchPlaylist, playlistVersion]);

  const handleRemove = async (id: string) => {
    try {
      setRemovingId(id);
      const res = await removeSongFromPlaylist(id);
      await fetchPlaylist();
      toast.success(res?.message || "اهنگ از پلی‌لیست حذف شد.");
    } catch (err) {
      toast.error(
        axios.isAxiosError(err)
          ? err.response?.data?.message || "حذف اهنگ انجام نشد."
          : "خطایی رخ داده است."
      );
    } finally {
      setRemovingId(null);
    }
  };

  const playingId = useMemo(() => (currentSong ? getSongId(currentSong) : ""), [currentSong]);

  const handlePlay = (song: Song) => {
    if (getSongId(song) === playingId) {
      togglePlay();
      return;
    }
    playSong(song, playlistSongs);
  };

  const playAll = () => playlistSongs[0] && playSong(playlistSongs[0], playlistSongs);
  const shuffle = () => {
    if (!playlistSongs.length) return;
    const q = [...playlistSongs].sort(() => Math.random() - 0.5);
    playSong(q[0], q);
  };

  const mosaic = playlistSongs.slice(0, 4);
  const heroCover = mosaic[0] ? coverOf(mosaic[0]) : "";
  const artistsCount = new Set(playlistSongs.map((s) => artistOf(s)).filter(Boolean)).size;

  if (!isAuthenticated) {
    return (
      <Empty
        icon={<FiLock />}
        title="پلی‌لیستت قفله!"
        text="برای دیدن و ساختن پلی‌لیست‌هایت اول وارد حساب کاربری شو."
        to="/login"
        cta="ورود به حساب"
      />
    );
  }

  return (
    <div dir="rtl" className={`pb-32 ${dark ? "text-white" : "text-black"}`}>
      <Title
        tag="YOUR PRIVATE MIX"
        words={["MY", "PLAYLIST"]}
        sub="هر اهنگی که ذخیره کرده‌ای، یک بلیت ورود به شب موسیقی توست."
        right={
          <BrutalBtn onClick={fetchPlaylist} disabled={loading} solid={false}>
            <FiRefreshCw className={loading ? "animate-spin" : ""} /> بروزرسانی
          </BrutalBtn>
        }
      />

      {error && (
        <div className="mb-6 flex items-center gap-3 border-4 border-red-500 bg-red-500/10 p-4 text-sm font-black text-red-500">
          <FiAlertCircle size={20} /> {error}
        </div>
      )}

      {/* هدر: کاورها */}
      {playlistSongs.length > 0 && (
        <motion.section
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          className={`relative mb-12 overflow-hidden border-4 p-6 shadow-[10px_10px_0_#ec4899] sm:p-8 ${bd} ${dark ? "bg-black" : "bg-white"
            }`}
        >
          {heroCover && (
            <img
              src={heroCover}
              alt=""
              aria-hidden
              className="pointer-events-none absolute inset-0 h-full w-full scale-125 object-cover opacity-25 blur-2xl"
            />
          )}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-l from-pink-500/25 to-transparent" />

          <div className="relative grid items-center gap-8 md:grid-cols-[220px_1fr]">
            <div className="mx-auto grid h-[220px] w-[220px] -rotate-3 grid-cols-2 gap-1 border-4 border-black bg-black shadow-[8px_8px_0_#000]">
              {Array.from({ length: 4 }).map((_, i) => {
                const s = mosaic[i];
                return (
                  <div key={i} className="overflow-hidden bg-pink-500">
                    {s ? (
                      <Pic src={coverOf(s)} alt={s.title} />
                    ) : (
                      <div className="flex h-full items-center justify-center text-3xl text-black">
                        <FiMusic />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="min-w-0">
              <p className="mb-3 inline-block -rotate-2 border-2 border-black bg-pink-500 px-3 py-1 text-xs font-black tracking-[4px] text-black">
                PLAYLIST
              </p>
              <h2
                className="font-black leading-[1.1]"
                style={{ fontSize: "clamp(2rem, 5vw, 3.6rem)", textShadow: "4px 4px 0 #ec4899" }}
              >
                مجموعه‌ی من
              </h2>

              <div className="mt-5 flex flex-wrap gap-4">
                {[
                  { n: playlistSongs.length, l: "اهنگ", c: "bg-pink-500 text-black", r: -2 },
                  { n: artistsCount, l: "خواننده", c: "bg-black text-pink-400", r: 2 },
                ].map((s) => (
                  <div
                    key={s.l}
                    style={{ transform: `rotate(${s.r}deg)` }}
                    className={`border-4 border-black px-5 py-2 text-center shadow-[4px_4px_0_#000] ${s.c}`}
                  >
                    <p className="text-3xl font-black leading-none tabular-nums">
                      {s.n.toLocaleString("fa-IR")}
                    </p>
                    <p className="text-[11px] font-black">{s.l}</p>
                  </div>
                ))}
              </div>

              <div className="mt-7 flex flex-wrap gap-4">
                <BrutalBtn onClick={playAll}>
                  <FiPlay /> پخش همه
                </BrutalBtn>
                <BrutalBtn onClick={shuffle} solid={false}>
                  <FiShuffle /> شافل
                </BrutalBtn>
              </div>
            </div>
          </div>
        </motion.section>
      )}

      {/* بلیت‌ها */}
      {loading ? (
        <div className="grid gap-6 lg:grid-cols-2">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className={`h-36 animate-pulse border-4 ${bd} bg-pink-500/15`} />
          ))}
        </div>
      ) : playlistSongs.length === 0 ? (
        <Empty
          icon={<FiMusic />}
          title="هنوز بلیتی نداری"
          text="از نوار پخش، اهنگ مورد علاقه‌ات را به پلی‌لیست اضافه کن."
          to="/songs"
          cta="برو اهنگ پیدا کن"
        />
      ) : (
        <div className="grid gap-x-8 gap-y-8 lg:grid-cols-2">
          {playlistSongs.map((s, i) => {
            const id = getSongId(s);
            const active = id === playingId;
            const playing = active && isPlaying;

            return (
              <motion.div
                key={id || i}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ delay: Math.min((i % 2) * 0.08, 0.2) }}
                whileHover={{ y: -4 }}
                className={`relative flex items-stretch border-4 border-black ${active
                    ? "bg-pink-500 text-black shadow-[8px_8px_0_#000]"
                    : `${dark ? "bg-black" : "bg-white"} shadow-[8px_8px_0_#ec4899]`
                  }`}
              >
                {/* عکس اهنگ */}
                <button
                  type="button"
                  onClick={() => handlePlay(s)}
                  aria-label={playing ? `توقف ${s.title}` : `پخش ${s.title}`}
                  className="group relative w-32 shrink-0 overflow-hidden border-l-4 border-black sm:w-40"
                >
                  <Pic src={coverOf(s)} alt={s.title} />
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


                <span aria-hidden className="w-0 border-l-4 border-dashed border-black" />

                {/* مشخصات */}
                <div className="flex min-w-0 flex-1 flex-col justify-between p-3 sm:p-4">
                  <div dir="auto" className="min-w-0 pl-9">
                    <p className="text-[10px] font-black tracking-[3px] opacity-60">
                      ADMIT ONE · TRACK {String(i + 1).padStart(2, "0")}
                    </p>
                    <b className="mt-1 block truncate text-lg">{s.title}</b>
                    <span className={`block truncate text-xs font-bold ${active ? "text-black/70" : muted}`}>
                      {artistOf(s) || "Musica"}
                    </span>
                  </div>

                  <div dir="ltr" className="mt-3 flex h-8 items-end overflow-hidden opacity-70">
                    {BARCODE.map((b, k) => (
                      <span
                        key={k}
                        className={`h-full ${active ? "bg-black" : dark ? "bg-white" : "bg-black"}`}
                        style={{ width: b.w, marginRight: b.gap }}
                      />
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleRemove(id)}
                  disabled={removingId === id}
                  aria-label="حذف از پلی‌لیست"
                  className="absolute left-2 top-2 flex h-8 w-8 items-center justify-center border-2 border-black bg-white text-black transition hover:bg-red-500 hover:text-white disabled:opacity-50"
                >
                  {removingId === id ? <FiRefreshCw className="animate-spin" size={14} /> : <FiX />}
                </button>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}