import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { FiClock, FiTrash2 } from "react-icons/fi";
import toast from "react-hot-toast";

import { useMusicPlayer, type Song as PlayerSong } from "../context/MusicPlayerContext";
import { clearHistory, getHistory, addToHistory } from "../utils/musicStorage";
import { useArtists } from "../utils/artist";
import { Pic, Title, Empty, BrutalBtn, usePalette } from "../components/ui/Brutal";

const getSongId = (s: PlayerSong | null | undefined): string =>
  String(s?.id ?? s?._id ?? "");

const PER_STRIP = 4;

// دو طرف نوار فیلم
const Holes = () => (
  <div
    aria-hidden
    className="h-3 w-full"
    style={{
      backgroundImage: "repeating-linear-gradient(90deg,#f5f5f5 0 14px,transparent 14px 30px)",
      borderRadius: 2,
    }}
  />
);

export default function History() {
  const { dark, muted } = usePalette();
  const artistOf = useArtists();
  const { playSong, currentSong, isPlaying } = useMusicPlayer();
  const [songs, setSongs] = useState<PlayerSong[]>([]);

  useEffect(() => {
    setSongs(getHistory());
  }, []);

  const playFromHistory = (song: PlayerSong) => {
    const updated = addToHistory(song);
    setSongs(updated);
    playSong(song, updated);
  };

  const handleClear = () => {
    if (!window.confirm("تاریخچه‌ی پخش پاک شود؟")) return;
    clearHistory();
    setSongs([]);
    toast.success("تاریخچه پخش پاک شد.");
  };

  const currentId = getSongId(currentSong);

  const strips = useMemo(() => {
    const rows: PlayerSong[][] = [];
    for (let i = 0; i < songs.length; i += PER_STRIP) rows.push(songs.slice(i, i + PER_STRIP));
    return rows;
  }, [songs]);

  return (
    <div dir="rtl" className={`pb-28 ${dark ? "text-white" : "text-black"}`}>
      <Title
        tag="DEVELOPED JUST NOW"
        words={["FILM", "ROLL"]}
        sub="هر اهنگی که گوش داده‌ای یک فریم از فیلم شبانه‌ات است. روی هر فریم بزنی دوباره پخش می‌شود."
        right={
          songs.length > 0 ? (
            <BrutalBtn onClick={handleClear} solid={false}>
              <FiTrash2 /> پاک‌کردن فیلم
            </BrutalBtn>
          ) : undefined
        }
      />

      {songs.length === 0 ? (
        <Empty
          icon={<FiClock />}
          title="فیلمت خالیه"
          text="یه اهنگ پخش کن تا اولین فریم ثبت بشه."
          to="/"
          cta="برو اهنگ پخش کن"
        />
      ) : (
        <div className="space-y-8">
          <p className={`text-xs font-black tracking-[4px] ${muted}`}>
            {songs.length} FRAMES · {strips.length} STRIPS
          </p>

          {strips.map((strip, r) => (
            <motion.div
              key={r}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              className="border-4 border-black bg-neutral-950 px-3 py-2 shadow-[8px_8px_0_#ec4899]"
            >
              <Holes />

              <div className="my-2 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {strip.map((s, c) => {
                  const n = r * PER_STRIP + c + 1;
                  const sid = getSongId(s);
                  const active = sid === currentId && isPlaying;
                  const cover = s.thumbnail || s.cover || s.image || "";

                  return (
                    <button
                      key={sid || `${r}-${c}`}
                      type="button"
                      onClick={() => playFromHistory(s)}
                      className="group text-right"
                    >
                      <span
                        className={`relative block aspect-[4/3] overflow-hidden border-2 transition ${active ? "border-pink-500 ring-2 ring-pink-500" : "border-neutral-700"
                          }`}
                      >
                        <span
                          className={`block h-full w-full transition duration-500 ${active ? "" : "grayscale group-hover:grayscale-0"
                            }`}
                        >
                          <Pic src={cover} alt={s.title} />
                        </span>
                        <span className="absolute left-1 top-1 bg-black/80 px-1.5 font-mono text-[10px] font-black text-pink-400">
                          {String(n).padStart(2, "0")}A
                        </span>
                        {active && (
                          <span className="absolute bottom-1 right-1 bg-pink-500 px-1.5 font-mono text-[10px] font-black text-black">
                            ▶ ON
                          </span>
                        )}
                      </span>

                      <span className="mt-2 block text-white" dir="auto">
                        <b className="block truncate font-mono text-xs">{s.title}</b>
                        <span className="block truncate font-mono text-[10px] text-pink-300">
                          {artistOf(s) || "Musica"}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>

              <Holes />
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}