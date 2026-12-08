import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
} from "framer-motion";
import toast from "react-hot-toast";
import {
  FiPlay,
  FiPause,
  FiArrowLeft,
  FiHeadphones,
  FiDisc,
} from "react-icons/fi";

import { musicApi } from "../services/api";
import { useAuthStore } from "../store/authStore";
import { useTheme } from "../context/ThemeContext";
import {
  useMusicPlayer,
  type Song as PlayerSong,
} from "../context/MusicPlayerContext";
import type { Album } from "../components/music/AlbumCard";
import { artistFromTitle } from "../utils/artist";

/* ================= Types & helpers ================= */

interface Song {
  id?: number | string;
  _id?: string;
  title: string;
  artist?: string;
  album_title?: string;
  thumbnail?: string;
  cover?: string;
  image?: string;
  src?: string;
  audio?: string;
  audio_url?: string;
  file_url?: string;
  url?: string;
  play_count?: number;
}

const getSongId = (s: Song | PlayerSong) =>
  String(s.id ?? ("_id" in s ? s._id : "") ?? "");
const getAudioUrl = (s: Song) =>
  s.audio_url ?? s.src ?? s.audio ?? s.file_url ?? s.url ?? "";
const getThumb = (s: Song) => s.thumbnail ?? s.cover ?? s.image ?? "";

const extractSongs = (r: any): Song[] =>
  Array.isArray(r)
    ? r
    : Array.isArray(r?.songs)
      ? r.songs
      : Array.isArray(r?.data)
        ? r.data
        : Array.isArray(r?.data?.songs)
          ? r.data.songs
          : [];

const extractAlbums = (r: any): Album[] =>
  Array.isArray(r)
    ? r
    : Array.isArray(r?.albums)
      ? r.albums
      : Array.isArray(r?.data)
        ? r.data
        : [];

const toPlayerSong = (s: Song): PlayerSong | null => {
  const id = s.id ?? s._id;
  const url = getAudioUrl(s);
  if (id == null || !url) return null;
  return {
    id,
    title: s.title,
    artist: s.artist,
    album_title: s.album_title,
    thumbnail: getThumb(s),
    image: s.image,
    src: url,
    audio_url: url,
  };
};

function Pic({ src, alt }: { src?: string; alt: string }) {
  return src ? (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      draggable={false}
      className="h-full w-full object-cover"
    />
  ) : (
    <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-pink-500 to-black text-white/80">
      <FiHeadphones className="text-3xl" />
    </div>
  );
}

function Counter({ value }: { value: number }) {
  const mv = useMotionValue(0);
  const sp = useSpring(mv, { stiffness: 60, damping: 18 });
  const r = useTransform(sp, (v) => Math.round(v));
  useEffect(() => {
    mv.set(value);
  }, [value, mv]);
  return <motion.span>{r}</motion.span>;
}

const PICK_BARS = Array.from({ length: 56 }, (_, i) =>
  Math.round(18 + Math.abs(Math.sin(i * 0.62) * 0.65 + Math.sin(i * 0.17) * 0.35) * 82)
);

const POLAROIDS = [
  { l: "2%", t: "6%", r: -8 },
  { l: "46%", t: "0%", r: 6 },
  { l: "18%", t: "38%", r: 4 },
  { l: "56%", t: "44%", r: -6 },
  { l: "33%", t: "62%", r: 9 },
];

/* Home */

function Home() {
  const { theme } = useTheme();
  const dark = theme === "dark";
  const navigate = useNavigate();

  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const user = useAuthStore((s) => s.user);
  const { currentSong, isPlaying, playSong, togglePlay } = useMusicPlayer();

  const [songs, setSongs] = useState<Song[]>([]);
  const [albums, setAlbums] = useState<Album[]>([]);
  const [loading, setLoading] = useState(true);
  const [albumsLoading, setAlbumsLoading] = useState(true);
  const [topZ, setTopZ] = useState(10);

  const songLimit = 13;


  /* دریافت داده */
  useEffect(() => {
    let active = true;
    setLoading(true);
    musicApi
      .get(`/songs/popular?limit=${songLimit}`)
      .then((res) => active && setSongs(extractSongs(res.data).slice(0, songLimit)))
      .catch(() => active && setSongs([]))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [songLimit]);

  useEffect(() => {
    let active = true;
    musicApi
      .get("/album/all")
      .then((res) => active && setAlbums(extractAlbums(res.data)))
      .catch(() => active && setAlbums([]))
      .finally(() => active && setAlbumsLoading(false));
    return () => {
      active = false;
    };
  }, []);

  /* پخش */
  const handlePlay = (song: Song) => {
    const ps = toPlayerSong(song);
    if (!ps) {
      toast.error("ادرس فایل صوتی این اهنگ موجود نیست");
      return;
    }
    const id = getSongId(song);
    if (currentSong && getSongId(currentSong) === id) {
      togglePlay();
      return;
    }
    const queue = songs
      .map(toPlayerSong)
      .filter((x): x is PlayerSong => x !== null);
    playSong(ps, queue);
    if (id) musicApi.post(`/songs/${id}/play`).catch(() => { });
  };

  const isActive = (s: Song) =>
    !!currentSong && getSongId(currentSong) === getSongId(s) && isPlaying;

  /* کلیدهای 1 تا 0 = اهنگ‌ها */
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (["INPUT", "TEXTAREA"].includes(t.tagName) || e.ctrlKey || e.metaKey) return;
      const i = "1234567890".indexOf(e.key);
      if (i >= 0 && songs[i]) handlePlay(songs[i]);
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  });

  /* داده‌های مشتق */
  const lead = songs[0];
  const totalPlays = songs.reduce((a, s) => a + (s.play_count ?? 0), 0);

  const collage = useMemo(() => {
    if (albums.length)
      return albums.slice(0, 5).map((a) => {
        const id = a.id ?? a._id;
        return {
          key: String(id ?? a.title),
          title: a.title,
          img: a.thumbnail || a.cover || a.image || "",
          open: () => id != null && navigate(`/album/${id}`),
        };
      });
    return songs.slice(0, 5).map((s) => ({
      key: getSongId(s) || s.title,
      title: s.title,
      img: getThumb(s),
      open: () => handlePlay(s),
    }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [albums, songs]);

  /* کارت عضویت */
  const rx = useMotionValue(0);
  const ry = useMotionValue(0);
  const srx = useSpring(rx, { stiffness: 150, damping: 15 });
  const sry = useSpring(ry, { stiffness: 150, damping: 15 });

  /* رنگ‌ها */
  const ink = dark ? "#fff" : "#000";
  const pageBg = dark ? "#0a0a0a" : "#fff0f7";
  const hard = dark ? "shadow-[6px_6px_0_#ec4899]" : "shadow-[6px_6px_0_#000]";
  const bd = dark ? "border-white" : "border-black";

  return (
    <div
      dir="rtl"
      className={`relative overflow-hidden rounded-3xl border-4 ${bd} ${dark ? "text-white" : "text-black"
        }`}
      style={{ background: pageBg }}
    >
      <div className="relative z-10 px-5 pb-20 pt-10 sm:px-10">
        {/* HERO */}
        <section className="grid items-center gap-10 lg:grid-cols-[1.05fr_0.95fr]">
          <div className="relative">
            <motion.p
              initial={{ opacity: 0, x: 40 }}
              animate={{ opacity: 1, x: 0 }}
              className="mb-3 inline-block -rotate-2 border-2 border-black bg-pink-500 px-3 py-1 text-xs font-black tracking-[4px] text-black"
            >
              {isAuthenticated ? `سلام ${user?.name ?? ""}` : "WELCOME, NIGHT OWL"}
            </motion.p>

            <h1
              dir="ltr"
              className="font-black leading-[0.82] tracking-tighter"
              style={{ fontSize: "clamp(4.2rem, 12vw, 10.5rem)" }}
            >
              {["HEAR", "THE", "NIGHT"].map((w, i) => (
                <motion.span
                  key={w}
                  initial={{ opacity: 0, y: 70, rotate: i % 2 ? 4 : -4 }}
                  animate={{ opacity: 1, y: 0, rotate: 0 }}
                  transition={{ delay: 0.1 + i * 0.12, type: "spring", stiffness: 140, damping: 14 }}
                  className="block"
                  style={
                    i === 1
                      ? { color: "transparent", WebkitTextStroke: `3px ${ink}` }
                      : i === 2
                        ? { color: "#ec4899", textShadow: `6px 6px 0 ${ink}` }
                        : undefined
                  }
                >
                  {w}
                </motion.span>
              ))}
            </h1>

            {lead
              ? `همین الان «${lead.title}» از ${lead.artist || artistFromTitle(lead.album_title) || "Musica"
              } داغ‌ترین اهنگ است.`
              : "هر شب یک صدای تازه، فقط برای تو."}


            {/* استیکر چرخان پخش */}
            <div className="relative mt-6 h-[150px] w-[150px] lg:absolute lg:-left-2 lg:bottom-0 lg:mt-0">
              <svg
                viewBox="0 0 150 150"
                className="absolute inset-0 animate-[spin_12s_linear_infinite]"
              >
                <defs>
                  <path id="stk" d="M75,75 m-60,0 a60,60 0 1,1 120,0 a60,60 0 1,1 -120,0" />
                </defs>
                <circle cx="75" cy="75" r="73" fill="#ec4899" stroke="#000" strokeWidth="4" />
                <text fontSize="13" fontWeight="900" letterSpacing="3.4" fill="#000">
                  <textPath href="#stk">PLAY THE TOP TRACK ✦ PLAY THE TOP TRACK ✦</textPath>
                </text>
              </svg>
              <button
                onClick={() => lead && handlePlay(lead)}
                aria-label="پخش اهنگ اول"
                className="absolute inset-[34px] flex items-center justify-center rounded-full border-4 border-black bg-black text-2xl text-pink-400 transition hover:scale-110"
              >
                {lead && isActive(lead) ? <FiPause /> : <FiPlay />}
              </button>
            </div>
          </div>


          <div className="relative mx-auto h-[470px] w-full max-w-[540px]">
            {collage.length === 0 && !loading && !albumsLoading ? (
              <div className="flex h-full items-center justify-center">
                <FiDisc className="text-6xl text-pink-500" />
              </div>
            ) : (
              collage.map((c, i) => {
                const p = POLAROIDS[i % POLAROIDS.length];
                return (
                  <motion.div
                    key={c.key}
                    drag
                    dragMomentum={false}
                    initial={{ opacity: 0, scale: 0.6, rotate: p.r * 2 }}
                    animate={{ opacity: 1, scale: 1, rotate: p.r }}
                    whileHover={{ scale: 1.06, rotate: 0 }}
                    whileDrag={{ scale: 1.12, rotate: 0, cursor: "grabbing" }}
                    onPointerDown={() => setTopZ((z) => z + 1)}
                    onTap={c.open}
                    transition={{ type: "spring", stiffness: 200, damping: 16, delay: i * 0.08 }}
                    className="absolute w-[190px] cursor-grab border-4 border-black bg-white p-2 pb-9 shadow-[7px_7px_0_#ec4899]"
                    style={{ left: p.l, top: p.t, zIndex: i + 1 }}
                    onPointerDownCapture={(e) => {
                      (e.currentTarget as HTMLElement).style.zIndex = String(topZ + 1);
                    }}
                  >
                    <div className="aspect-square overflow-hidden border-2 border-black">
                      <Pic src={c.img} alt={c.title} />
                    </div>
                    <p className="absolute inset-x-2 bottom-2 truncate text-center text-sm font-black text-black">
                      {c.title}
                    </p>
                  </motion.div>
                );
              })
            )}
            <p className="absolute -bottom-2 right-0 text-[10px] font-black tracking-[4px] opacity-60">
              ✦ DRAG ME AROUND
            </p>
          </div>
        </section>

        {/* انتخاب امشب */}
        {lead && (
          <section className="my-20">
            <div
              className={`relative grid items-center gap-8 border-4 p-6 sm:p-10 md:grid-cols-[250px_1fr_auto] ${bd} ${hard}`}
              style={{ background: dark ? "#000" : "#fff" }}
            >
              <span className="absolute -top-4 right-6 -rotate-3 border-2 border-black bg-pink-500 px-3 py-1 text-xs font-black tracking-[4px] text-black">
                TONIGHT'S PICK
              </span>

              <div className="mx-auto h-[230px] w-[230px] border-4 border-black shadow-[8px_8px_0_#ec4899]">
                <Pic src={getThumb(lead)} alt={lead.title} />
              </div>

              <div className="min-w-0 text-center md:text-right">
                <h3 className="truncate text-4xl font-black leading-tight sm:text-6xl">{lead.title}</h3>
                <p className="mt-2 text-base font-bold opacity-70">{lead.artist || artistFromTitle(lead.album_title) || "—"}</p>

                {lead.play_count != null && (
                  <p className="mt-4 inline-block border-2 border-black bg-pink-500 px-3 py-1 text-sm font-black text-black">
                    {lead.play_count.toLocaleString("fa-IR")} بار پخش
                  </p>
                )}

                <div dir="ltr" className="mt-6 flex h-14 items-end gap-[3px]">
                  {PICK_BARS.map((h, i) => (
                    <span
                      key={i}
                      style={{ height: `${h}%` }}
                      className={`flex-1 rounded-full ${isActive(lead) ? "bg-pink-500" : "bg-pink-500/40"}`}
                    />
                  ))}
                </div>
              </div>

              <button
                onClick={() => handlePlay(lead)}
                className="mx-auto flex h-24 w-24 items-center justify-center rounded-full border-4 border-black bg-pink-500 text-4xl text-black shadow-[6px_6px_0_#000] transition hover:translate-x-1 hover:translate-y-1 hover:shadow-[2px_2px_0_#000]"
                aria-label="پخش"
              >
                {isActive(lead) ? <FiPause /> : <FiPlay />}
              </button>
            </div>
          </section>
        )}

        {/* استیکرهای امار */}
        <section className="mb-20 flex flex-wrap justify-center gap-6">
          {[
            { n: songs.length, l: "اهنگ داغ", r: -4, bg: "bg-pink-500 text-black" },
            { n: albums.length, l: "البوم", r: 3, bg: dark ? "bg-white text-black" : "bg-black text-white" },
            { n: totalPlays, l: "بار پخش", r: -2, bg: "bg-pink-300 text-black" },
          ].map((s) => (
            <motion.div
              key={s.l}
              whileHover={{ rotate: 0, scale: 1.08 }}
              style={{ rotate: s.r }}
              className={`min-w-[170px] border-4 border-black px-6 py-4 text-center shadow-[6px_6px_0_#000] ${s.bg}`}
            >
              <p className="text-5xl font-black tabular-nums leading-none">
                <Counter value={s.n} />
              </p>
              <p className="mt-1 text-xs font-black tracking-widest">{s.l}</p>
            </motion.div>
          ))}
        </section>

        {/* BEAT PADS */}
        <section className="mb-24">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <h2
              dir="ltr"
              className="text-5xl font-black leading-none sm:text-7xl"
              style={{ textShadow: `4px 4px 0 #ec4899` }}
            >
              BEAT PADS
            </h2>
            <p className="max-w-[240px] text-xs font-bold leading-6 opacity-70">
            </p>
          </div>

          {loading ? (
            <div className="grid grid-cols-3 gap-4 sm:grid-cols-4 lg:grid-cols-5">
              {Array.from({ length: 10 }).map((_, i) => (
                <div key={i} className={`aspect-square animate-pulse border-4 ${bd} bg-pink-500/20`} />
              ))}
            </div>
          ) : songs.length === 0 ? (
            <div className={`border-4 ${bd} p-14 text-center ${hard}`}>
              <FiHeadphones className="mx-auto mb-3 text-4xl text-pink-500" />
              <p className="font-black">هنوز پدی روشن نشده</p>
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-4 sm:grid-cols-4 lg:grid-cols-5">
              {songs.map((s, i) => {
                const active = isActive(s);
                return (
                  <motion.button
                    key={getSongId(s) || i}
                    type="button"
                    onClick={() => handlePlay(s)}
                    whileTap={{ x: 5, y: 5, boxShadow: "0px 0px 0 #ec4899" }}
                    animate={
                      active
                        ? { boxShadow: ["6px 6px 0 #ec4899", "6px 6px 0 #fff", "6px 6px 0 #ec4899"] }
                        : { boxShadow: "6px 6px 0 #ec4899" }
                    }
                    transition={active ? { duration: 0.9, repeat: Infinity } : { duration: 0.15 }}
                    className={`group relative aspect-square overflow-hidden border-4 text-right ${active ? "border-pink-400" : bd
                      }`}
                  >
                    <div className="absolute inset-0 transition duration-500 group-hover:scale-110">
                      <Pic src={getThumb(s)} alt={s.title} />
                    </div>
                    <div
                      className={`absolute inset-0 transition ${active
                        ? "bg-pink-500/50"
                        : "bg-gradient-to-t from-black/90 via-black/20 to-transparent"
                        }`}
                    />
                    <span className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center border-2 border-black bg-pink-500 text-xs font-black text-black">
                      {i < 10 ? (i + 1) % 10 : "·"}
                    </span>
                    {active && (
                      <span className="absolute left-2 top-2 flex h-6 items-end gap-[2px]" dir="ltr">
                        {[0, 1, 2, 3].map((b) => (
                          <motion.i
                            key={b}
                            animate={{ scaleY: [0.3, 1, 0.4, 0.9, 0.3] }}
                            transition={{ duration: 0.9, repeat: Infinity, delay: b * 0.1 }}
                            className="h-full w-1 origin-bottom bg-white"
                          />
                        ))}
                      </span>
                    )}
                    <span className="absolute inset-x-2 bottom-2 text-white">
                      <b className="block truncate text-sm font-black">{s.title}</b>
                      <span className="block truncate text-[11px] opacity-80">{s.artist || artistFromTitle(s.album_title) || "—"}</span>
                    </span>
                  </motion.button>
                );
              })}
            </div>
          )}
          {!loading && songs.length > 0 && (
            <div className="mt-4 flex justify-center">
              <Link
                to="/songs"
                className="group inline-flex items-center gap-2 border-2 border-black bg-pink-500 px-4 py-1.5 text-xs font-black text-black shadow-[3px_3px_0_#000] transition hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[1px_1px_0_#000]"
              >
                <FiHeadphones size={14} />
                برای دیدن بیشتر موزیک‌ها کلیک کنید
                <FiArrowLeft size={14} className="transition group-hover:-translate-x-1" />
              </Link>
            </div>
          )}
        </section>

        {/* RECORD CRATE */}
        <section className="mb-24">
          <div className="mb-8 flex items-end justify-between">
            <h2
              dir="ltr"
              className="text-5xl font-black leading-none sm:text-7xl"
              style={{ color: "transparent", WebkitTextStroke: `3px ${ink}` }}
            >
              THE CRATE
            </h2>
            <Link
              to="/newalbum"
              className="flex items-center gap-2 text-sm font-black underline decoration-pink-500 decoration-4 underline-offset-4"
            >
              همه‌ی البوم‌ها <FiArrowLeft />
            </Link>
          </div>

          {albumsLoading ? (
            <div className="flex gap-6 overflow-hidden">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className={`h-48 w-48 shrink-0 animate-pulse border-4 ${bd} bg-pink-500/20`} />
              ))}
            </div>
          ) : albums.length === 0 ? (
            <div className={`border-4 ${bd} p-10 text-center ${hard}`}>
              <FiDisc className="mx-auto mb-2 text-4xl text-pink-500" />
              <p className="font-black">جعبه خالی است</p>
            </div>
          ) : (
            <div className="-mx-2 flex gap-10 overflow-x-auto px-2 pb-8 pt-2 [scrollbar-width:none]">
              {albums.map((a, i) => {
                const id = a.id ?? a._id;
                const img = a.thumbnail || a.cover || a.image || "";
                return (
                  <Link
                    key={id ?? i}
                    to={id != null ? `/album/${id}` : "#"}
                    className="group relative block h-52 w-52 shrink-0"
                    style={{ marginLeft: 80 }}
                  >
                    {/* صفحه‌ هایی که بیرون می‌اید */}
                    <div
                      className="absolute left-0 top-0 h-52 w-52 -translate-x-2 rounded-full border-4 border-black transition-transform duration-500 ease-out group-hover:-translate-x-[45%] group-hover:rotate-[240deg]"
                      style={{
                        background:
                          "repeating-radial-gradient(circle,#0a0a0a 0 2px,#1d1d1d 3px 4px)",
                      }}
                    >
                      <div className="absolute inset-[33%] rounded-full border-2 border-black bg-pink-500" />
                    </div>

                    {/* جلد */}
                    <div
                      className={`relative z-10 h-full w-full overflow-hidden border-4 border-black ${dark ? "shadow-[6px_6px_0_#ec4899]" : "shadow-[6px_6px_0_#000]"
                        } transition-transform duration-300 group-hover:-translate-y-1`}
                    >
                      <Pic src={img} alt={a.title} />
                      <span className="absolute right-0 top-0 border-b-4 border-l-4 border-black bg-pink-500 px-2 py-0.5 text-xs font-black text-black">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                    </div>

                    <p className="relative z-10 mt-3 truncate text-sm font-black">{a.title}</p>
                    <p className="relative z-10 truncate text-xs opacity-60">{a.artist ?? "Various"}</p>
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        {/* کارت عضویت */}
        <section
          className={`grid items-center gap-10 border-4 p-6 sm:p-10 lg:grid-cols-[auto_1fr] ${bd} ${hard}`}
          style={{ background: dark ? "#000" : "#fff" }}
        >
          <div style={{ perspective: 900 }} className="mx-auto">
            <motion.div
              onMouseMove={(e) => {
                const b = e.currentTarget.getBoundingClientRect();
                ry.set(((e.clientX - b.left) / b.width - 0.5) * 28);
                rx.set(-((e.clientY - b.top) / b.height - 0.5) * 28);
              }}
              onMouseLeave={() => {
                rx.set(0);
                ry.set(0);
              }}
              style={{ rotateX: srx, rotateY: sry, transformStyle: "preserve-3d" }}
              className="relative h-[210px] w-[340px] max-w-full overflow-hidden rounded-2xl border-4 border-black p-5 text-black shadow-[8px_8px_0_#ec4899]"
            >
              <div
                className="absolute inset-0"
                style={{
                  background:
                    "conic-gradient(from 210deg at 70% 30%, #ec4899, #fbcfe8, #f472b6, #fff, #ec4899)",
                }}
              />
              <div
                className="absolute inset-0 opacity-30 mix-blend-overlay"
                style={{
                  backgroundImage:
                    "repeating-linear-gradient(115deg,#000 0 2px,transparent 2px 9px)",
                }}
              />
              <div className="relative flex h-full flex-col justify-between">
                <div className="flex items-start justify-between">
                  <p className="text-2xl font-black tracking-tighter">MUSICA</p>
                  <p className="border-2 border-black px-2 text-[10px] font-black tracking-[3px]">
                    CLUB
                  </p>
                </div>
                <span className="h-9 w-12 rounded-md border-2 border-black bg-black/80" />
                <div className="flex items-end justify-between">
                  <p className="max-w-[200px] truncate text-lg font-black">
                    {user?.name ?? "YOUR NAME"}
                  </p>
                  <p className="text-[10px] font-black tracking-[4px]" dir="ltr">
                    NO.0001
                  </p>
                </div>
              </div>
            </motion.div>
          </div>

          <div className="text-center lg:text-right">
            <p className="mb-2 inline-block rotate-1 bg-pink-500 px-3 py-1 text-xs font-black tracking-[4px] text-black">
              MEMBERS ONLY
            </p>
            <h3 className="text-3xl font-black leading-snug sm:text-5xl">
              {isAuthenticated ? "کارتت اماده است." : "کارت عضویتت را بگیر."}
            </h3>
            <p className="mt-3 max-w-lg text-sm font-bold leading-8 opacity-75">
              {isAuthenticated
                ? "پلی‌لیست بساز، اهنگ‌ها را ذخیره کن و تاریخچه‌ی پخش را مرور کن."
                : "۱۰ اهنگ اول برای همه ازاد است. با عضویت رایگان به ۳۰ اهنگ و امکانات ویژه دسترسی داری."}
            </p>
            <Link
              to={isAuthenticated ? "/profile" : "/register"}
              className="group mt-6 inline-flex items-center gap-3 border-4 border-black bg-pink-500 px-8 py-4 text-sm font-black text-black shadow-[6px_6px_0_#fff] transition hover:translate-x-1 hover:translate-y-1 hover:shadow-[2px_2px_0_#fff]"
            >
              {isAuthenticated ? "ورود به پروفایل" : "عضویت رایگان"}
              <FiArrowLeft className="transition group-hover:-translate-x-1" />
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}

export default Home;