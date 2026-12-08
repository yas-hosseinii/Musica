import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { FiHeart, FiPlay } from "react-icons/fi";
import toast from "react-hot-toast";

import type { Song } from "../components/music/SongCard";
import { useMusicPlayer } from "../context/MusicPlayerContext";
import { getFavorites, toggleFavorite } from "../utils/musicStorage";
import { useArtists } from "../utils/artist";
import { Pic, Title, Empty, BrutalBtn, usePalette } from "../components/ui/Brutal";

const getSongId = (song: Song | null | undefined) =>
  song ? String(song.id ?? song._id ?? "") : "";


const hashOf = (s: string) => {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
};

export default function Favorites() {
  const { dark } = usePalette();
  const artistOf = useArtists();
  const { playSong, currentSong, isPlaying, togglePlay } = useMusicPlayer();
  const [songs, setSongs] = useState<Song[]>([]);

  useEffect(() => {
    setSongs(getFavorites());
  }, []);

  const removeFavorite = (song: Song) => {
    setSongs(toggleFavorite(song));
    toast.success("از علاقه‌مندی‌ها حذف شد.");
  };

  const handlePlay = (song: Song) => {
    const id = getSongId(song);
    if (id && id === getSongId(currentSong)) {
      togglePlay();
      return;
    }
    playSong(song, songs);
  };

  const playAll = () => songs[0] && playSong(songs[0], songs);
  const playingId = getSongId(currentSong);

  return (
    <div dir="rtl" className={`pb-28 ${dark ? "text-white" : "text-black"}`}>
      <Title
        tag="YOUR COLLECTION"
        words={["LOVED", "CARDS"]}
        sub="هر اهنگی که دوست داشتی یک کارت کلکسیونی شده. کارت‌هایت را جمع کن."
        right={
          <div className="flex items-center gap-4">
            <div className="border-4 border-black bg-pink-500 px-5 py-3 text-center text-black shadow-[5px_5px_0_#000]">
              <p className="text-4xl font-black leading-none tabular-nums">{songs.length}</p>
              <p className="text-[10px] font-black tracking-widest">CARDS</p>
            </div>
            <BrutalBtn onClick={playAll} disabled={!songs.length}>
              <FiPlay /> پخش همه
            </BrutalBtn>
          </div>
        }
      />

      {songs.length === 0 ? (
        <Empty
          icon={<FiHeart />}
          title="هنوز کارتی نداری"
          text="روی قلب اهنگ‌ها بزن تا اینجا به یک کارت کلکسیونی تبدیل شوند."
          to="/"
          cta="برو اهنگ پیدا کن"
        />
      ) : (
        <div className="grid grid-cols-1 gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {songs.map((s, i) => {
            const id = getSongId(s);
            const active = id === playingId && isPlaying;
            const cover = s.thumbnail || s.cover || s.image || "";
            const h = hashOf(id || s.title);
            const stars = (h % 5) + 1;
            const hp = 60 + (h % 90);

            return (
              <motion.div
                key={id || i}
                initial={{ opacity: 0, y: 40, rotate: i % 2 ? 3 : -3 }}
                animate={{ opacity: 1, y: 0, rotate: i % 2 ? 1 : -1 }}
                whileHover={{ y: -10, rotate: 0, scale: 1.03 }}
                transition={{ type: "spring", stiffness: 160, damping: 16, delay: Math.min(i * 0.05, 0.4) }}
                className="group relative"
              >
                <button
                  type="button"
                  onClick={() => handlePlay(s)}
                  aria-label={`پخش ${s.title}`}
                  className={`block w-full border-[6px] border-black bg-gradient-to-br from-pink-400 via-pink-200 to-pink-500 p-2 text-right shadow-[8px_8px_0_#000] ${active ? "ring-4 ring-white" : ""
                    }`}
                >
                  <span className="flex items-center justify-between bg-black px-2 py-1.5 text-pink-400">
                    <b className="truncate text-sm" dir="auto">{s.title}</b>
                    <span className="shrink-0 pr-2 text-[11px] font-black">HP {hp}</span>
                  </span>

                  <span className="relative mt-2 block aspect-[4/3] overflow-hidden border-4 border-black">
                    <Pic src={cover} alt={s.title} />
                    <span className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/45 to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
                    {active && (
                      <span className="absolute bottom-2 left-2 bg-pink-500 px-2 py-0.5 text-[10px] font-black tracking-widest text-black">
                        ▶ PLAYING
                      </span>
                    )}
                  </span>

                  <span className="mt-2 block border-2 border-black bg-[#fffdf5] p-2 text-black">
                    <b className="block truncate text-xs" dir="auto">
                      {artistOf(s) || "Musica"}
                    </b>
                    <span className="mt-1 block text-[10px] font-bold leading-4 text-black/60">
                      کارت کلکسیونی Musica — با گوش‌دادن بیشتر ارزشمندتر می‌شود.
                    </span>
                  </span>

                  <span className="mt-2 flex items-center justify-between px-1 text-[11px] font-black text-black">
                    <span>
                      NO.{String(i + 1).padStart(2, "0")}/{String(songs.length).padStart(2, "0")}
                    </span>
                    <span className="tracking-widest">
                      {"★".repeat(stars)}
                      <span className="opacity-30">{"★".repeat(5 - stars)}</span>
                    </span>
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => removeFavorite(s)}
                  aria-label="حذف از علاقه‌مندی‌ها"
                  className="absolute -right-3 -top-4 z-10 flex h-11 w-11 items-center justify-center rounded-full border-4 border-black bg-white text-pink-500 transition hover:scale-125 hover:rotate-12"
                >
                  <FiHeart className="fill-current" />
                </button>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}