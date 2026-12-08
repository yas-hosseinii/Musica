import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  FiPlay,
  FiPause,
  FiShuffle,
  FiHeart,
  FiMusic,
  FiRefreshCw,
  FiAlertCircle,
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
import { useArtists } from "../utils/artist";
import { Pic, Title, Empty, BrutalBtn, usePalette } from "../components/ui/Brutal";

const getSongId = (song: Song | null | undefined) => String(song?.id ?? song?._id ?? "");

const extractSongs = (data: any): Song[] => {
  const r = Array.isArray(data) ? data : data?.songs ?? data?.data?.songs ?? data?.data ?? [];
  return Array.isArray(r) ? r : [];
};

export default function AllSongs() {
  const { dark, bd, muted } = usePalette();
  const artistOf = useArtists();
  const { playSong, togglePlay, currentSong, isPlaying } = useMusicPlayer();

  const [songs, setSongs] = useState<Song[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [favIds, setFavIds] = useState<string[]>(() =>
    getFavorites().map((s) => getSongId(s)).filter(Boolean)
  );

  const load = async () => {
    try {
      setLoading(true);
      setError("");
      const res = await musicApi.get("/song/all");
      setSongs(extractSongs(res.data));
    } catch (err: any) {
      setError(err.response?.data?.message || "دریافت اهنگ‌ها با مشکل مواجه شد.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const currentId = getSongId(currentSong);

  const handlePlay = (song: Song) => {
    if (getSongId(song) === currentId) {
      togglePlay();
      return;
    }
    addToHistory(song);
    playSong(song, songs);
  };

  const playAll = () => {
    if (!songs[0]) return;
    addToHistory(songs[0]);
    playSong(songs[0], songs);
  };

  const shuffle = () => {
    if (!songs.length) return;
    const q = [...songs].sort(() => Math.random() - 0.5);
    addToHistory(q[0]);
    playSong(q[0], q);
  };

  const handleFavorite = (song: Song) => {
    const was = isFavorite(song);
    const updated = toggleFavorite(song);
    setFavIds(updated.map((s) => getSongId(s)).filter(Boolean));
    toast.success(was ? "از علاقه‌مندی‌ها حذف شد." : "به علاقه‌مندی‌ها اضافه شد.");
  };

  return (
    <div dir="rtl" className={`pb-32 ${dark ? "text-white" : "text-black"}`}>
      <Title
        tag="THE FULL ARCHIVE"
        words={["ALL", "TRACKS"]}
        sub="تمام اهنگ‌هایی که روی Musica منتشر شده، یک‌جا."
        right={
          <div className="flex flex-wrap items-center gap-4">
            <div className="border-4 border-black bg-pink-500 px-5 py-3 text-center text-black shadow-[5px_5px_0_#000]">
              <p className="text-4xl font-black leading-none tabular-nums">
                {songs.length.toLocaleString("fa-IR")}
              </p>
              <p className="text-[10px] font-black tracking-widest">TRACKS</p>
            </div>
            <BrutalBtn onClick={playAll} disabled={!songs.length}>
              <FiPlay /> پخش همه
            </BrutalBtn>
            <BrutalBtn onClick={shuffle} disabled={!songs.length} solid={false}>
              <FiShuffle /> شافل
            </BrutalBtn>
            <BrutalBtn onClick={load} disabled={loading} solid={false}>
              <FiRefreshCw className={loading ? "animate-spin" : ""} />
            </BrutalBtn>
          </div>
        }
      />

      {error && (
        <div className="mb-8 flex items-center gap-3 border-4 border-red-500 bg-red-500/10 p-4 text-sm font-black text-red-500">
          <FiAlertCircle size={20} /> {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {Array.from({ length: 10 }).map((_, i) => (
            <div key={i} className={`aspect-square animate-pulse border-4 ${bd} bg-pink-500/15`} />
          ))}
        </div>
      ) : songs.length === 0 ? (
        <Empty
          icon={<FiMusic />}
          title="هنوز اهنگی منتشر نشده"
          text="به‌زودی اهنگ‌های تازه اینجا می‌ایند."
        />
      ) : (
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {songs.map((s, i) => {
            const sid = getSongId(s);
            const active = sid === currentId;
            const playing = active && isPlaying;
            const fav = favIds.includes(sid);
            const cover = s.thumbnail || s.cover || s.image || "";

            return (
              <motion.div
                key={sid || i}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ delay: Math.min((i % 5) * 0.05, 0.25) }}
                className="group"
              >
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => handlePlay(s)}
                    aria-label={playing ? `توقف ${s.title}` : `پخش ${s.title}`}
                    className={`relative block aspect-square w-full overflow-hidden border-4 border-black transition group-hover:-translate-y-1 ${active ? "shadow-[7px_7px_0_#fff] ring-4 ring-pink-500" : "shadow-[7px_7px_0_#ec4899]"
                      }`}
                  >
                    <Pic src={cover} alt={s.title} />
                    <span className="absolute left-0 top-0 bg-black px-2 py-0.5 text-[11px] font-black text-pink-400">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span
                      className={`absolute inset-0 flex items-center justify-center bg-black/55 text-4xl text-white transition ${active ? "opacity-100" : "opacity-0 group-hover:opacity-100"
                        }`}
                    >
                      {playing ? <FiPause /> : <FiPlay />}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleFavorite(s)}
                    aria-label={fav ? "حذف از علاقه‌مندی‌ها" : "افزودن به علاقه‌مندی‌ها"}
                    className={`absolute -right-3 -top-3 z-10 flex h-10 w-10 items-center justify-center rounded-full border-4 border-black bg-white transition hover:scale-125 ${fav ? "text-pink-500" : "text-black/40"
                      }`}
                  >
                    <FiHeart className={fav ? "fill-current" : ""} />
                  </button>
                </div>

                <p className="mt-4 truncate font-black" dir="auto">{s.title}</p>
                <p className={`truncate text-xs font-bold ${muted}`} dir="auto">
                  {artistOf(s) || "Musica"}
                </p>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}