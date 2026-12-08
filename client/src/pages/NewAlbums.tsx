import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { FiRefreshCw, FiAlertCircle, FiDisc, FiArrowLeft } from "react-icons/fi";

import type { Album } from "../components/music/AlbumCard";
import { musicApi } from "../services/api";
import { artistFromTitle, albumNameFromTitle } from "../utils/artist";
import { Pic, Title, Empty, BrutalBtn, usePalette } from "../components/ui/Brutal";

type AlbumWithDate = Album & {
  created_at?: string;
  createdAt?: string;
  release_date?: string;
  releaseDate?: string;
};

const extractAlbums = (response: any): AlbumWithDate[] => {
  const data = response?.data;
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.albums)) return data.albums;
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data?.data?.albums)) return data.data.albums;
  return [];
};

const dateOf = (a: AlbumWithDate) =>
  a.created_at || a.createdAt || a.release_date || a.releaseDate || "";

export default function NewAlbums() {
  const { dark, ink, bd, hard, panel, muted } = usePalette();

  const [albums, setAlbums] = useState<AlbumWithDate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchAlbums = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const response = await musicApi.get("/album/all");
      const sorted = [...extractAlbums(response)].sort(
        (a, b) => new Date(dateOf(b) || 0).getTime() - new Date(dateOf(a) || 0).getTime()
      );
      setAlbums(sorted);
    } catch (err: any) {
      setError(err.response?.data?.message || "دریافت البوم‌ها با مشکل مواجه شد.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAlbums();
  }, [fetchAlbums]);

  return (
    <div dir="rtl" className={`pb-28 ${dark ? "text-white" : "text-black"}`}>
      <Title
        tag="FRESH OFF THE PRESS"
        words={["FRESH", "DROPS"]}
        sub="جدیدترین البوم‌های دنیای موسیقی"
        right={
          <BrutalBtn onClick={fetchAlbums} disabled={loading}>
            <FiRefreshCw className={loading ? "animate-spin" : ""} />
            بروزرسانی
          </BrutalBtn>
        }
      />

      {error && (
        <div className="mb-8 flex items-center gap-3 border-4 border-red-500 bg-red-500/10 p-4 text-sm font-black text-red-500">
          <FiAlertCircle size={20} /> {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-6">
          {[0, 1, 2].map((i) => (
            <div key={i} className={`h-44 animate-pulse border-4 ${bd} bg-pink-500/15`} />
          ))}
        </div>
      ) : albums.length === 0 ? (
        <Empty
          icon={<FiDisc />}
          title="هنوز البومی نیست"
          text="به‌زودی البوم‌های تازه اینجا پرس می‌شن."
        />
      ) : (
        <div className="space-y-8">
          {albums.map((a, i) => {
            const id = a.id ?? a._id;
            const img = a.thumbnail || a.cover || a.image || "";
            const count = a.song_count ?? a.songsCount;
            const date = dateOf(a);
            const big = i === 0;
            const artist = a.artist || artistFromTitle(a.title) || "Musica";
            const name = albumNameFromTitle(a.title) || a.title;

            return (
              <motion.div
                key={id ?? i}
                initial={{ opacity: 0, x: i % 2 ? 80 : -80 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ type: "spring", stiffness: 110, damping: 16 }}
                className={i % 2 ? "md:mr-20" : "md:ml-20"}
              >
                <Link
                  to={id != null ? `/album/${id}` : "#"}
                  className={`group relative flex flex-wrap items-center gap-6 border-4 p-4 transition hover:-translate-y-1 sm:flex-nowrap sm:gap-8 sm:p-5 ${bd} ${panel} ${hard}`}
                >
                  <span
                    className={`hidden font-black leading-none sm:block ${big ? "w-28 text-8xl" : "w-20 text-6xl"
                      }`}
                    style={{ color: "transparent", WebkitTextStroke: `2px ${ink}` }}
                  >
                    {String(i + 1).padStart(2, "0")}
                  </span>

                  <div
                    className={`relative shrink-0 border-4 border-black shadow-[6px_6px_0_#ec4899] transition-transform duration-300 group-hover:rotate-0 group-hover:scale-105 ${big ? "h-64 w-64" : "h-40 w-40"
                      }`}
                    style={{ transform: `rotate(${i % 2 ? 3 : -3}deg)` }}
                  >
                    <Pic src={img} alt={a.title} />
                    {i < 3 && (
                      <span className="absolute -right-5 -top-5 flex h-14 w-14 rotate-12 items-center justify-center rounded-full border-4 border-black bg-pink-500 text-[11px] font-black text-black">
                        NEW
                      </span>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-black tracking-[4px] text-pink-500">
                      {big ? "HEADLINER" : "ALBUM"}
                    </p>
                    <h3
                      dir="auto"
                      className={`truncate font-black leading-tight ${big ? "text-4xl sm:text-5xl" : "text-2xl sm:text-3xl"
                        }`}
                    >
                      {name}
                    </h3>
                    <p dir="auto" className={`mt-1 truncate text-sm font-bold ${muted}`}>
                      {artist}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2 text-[11px] font-black">
                      {count != null && (
                        <span className="border-2 border-black bg-pink-500 px-2 py-0.5 text-black">
                          {count} اهنگ
                        </span>
                      )}
                      {date && (
                        <span className={`border-2 px-2 py-0.5 ${bd}`}>
                          {new Date(date).toLocaleDateString("fa-IR")}
                        </span>
                      )}
                    </div>
                  </div>

                  <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-4 border-black bg-pink-500 text-xl text-black transition group-hover:-translate-x-2">
                    <FiArrowLeft />
                  </span>
                </Link>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}