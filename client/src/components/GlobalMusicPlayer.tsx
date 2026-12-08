import { useEffect, useState } from "react";
import {
  FiPlay,
  FiPause,
  FiSkipBack,
  FiSkipForward,
  FiVolume2,
  FiVolumeX,
  FiRepeat,
  FiShuffle,
  FiPlus,
  FiX,
} from "react-icons/fi";

import { useMusicPlayer } from "../context/MusicPlayerContext";
import { useTheme } from "../context/ThemeContext";
import { useArtists } from "../utils/artist";

const formatTime = (time: number) => {
  if (!Number.isFinite(time)) return "0:00";
  const minutes = Math.floor(time / 60);
  const seconds = Math.floor(time % 60);
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
};

const WAVE = Array.from({ length: 56 }, (_, i) =>
  Math.round(25 + Math.abs(Math.sin(i * 0.62) * 0.65 + Math.sin(i * 0.17) * 0.35) * 75)
);
const LEDS = 12;

export default function GlobalMusicPlayer() {
  const { theme } = useTheme();
  const dark = theme === "dark";
  const artistOf = useArtists();

  const {
    currentSong,
    isPlaying,
    currentTime,
    duration,
    volume,
    isMuted,
    isShuffle,
    repeatMode,
    togglePlay,
    nextSong,
    previousSong,
    seek,
    setVolume,
    toggleMute,
    toggleShuffle,
    toggleRepeat,
    addCurrentSongToPlaylist,
  } = useMusicPlayer();

  const [isVisible, setIsVisible] = useState(true);

  // با انتخاب اهنگ جدید، پلیر دوباره نمایش داده شود
  useEffect(() => {
    if (currentSong) setIsVisible(true);
  }, [currentSong]);

  if (!currentSong || !isVisible) return null;

  const cover = currentSong.thumbnail || currentSong.cover || currentSong.image || "";
  const artist = artistOf(currentSong) || "Musica";

  const ratio = duration ? Math.min(1, currentTime / duration) : 0;
  const filledBars = Math.floor(ratio * WAVE.length);
  const shownVolume = isMuted ? 0 : volume;
  const level = Math.round(shownVolume * LEDS);

  const handleClose = () => {
    if (isPlaying) togglePlay();
    setIsVisible(false);
  };

  const off = dark ? "bg-white/20" : "bg-black/15";
  const ctrl = `flex h-10 w-10 items-center justify-center border-2 transition hover:-translate-y-0.5 ${dark ? "border-white/30 hover:border-pink-500" : "border-black/30 hover:border-pink-500"
    }`;

  return (
    <div dir="ltr" className="fixed inset-x-2 bottom-2 z-[100] sm:inset-x-4 sm:bottom-4">
      <div
        className={`relative border-4 shadow-[8px_8px_0_#ec4899] ${dark ? "border-white bg-black text-white" : "border-black bg-white text-black"
          }`}
      >
        <button
          type="button"
          onClick={handleClose}
          title="بستن پلیر"
          aria-label="بستن پلیر و توقف پخش"
          className="absolute -right-3 -top-3 z-10 flex h-8 w-8 items-center justify-center border-2 border-black bg-pink-500 text-black transition hover:bg-red-500 hover:text-white"
        >
          <FiX size={16} />
        </button>

        <div className="flex flex-col gap-3 p-3 md:grid md:grid-cols-[minmax(0,1fr)_minmax(0,1.7fr)_minmax(0,0.9fr)] md:items-center md:gap-6">
          {/* دیسک و اطلاعات */}
          <div className="flex min-w-0 items-center gap-3">
            <div
              className={`relative h-16 w-16 shrink-0 rounded-full border-4 border-black ${isPlaying ? "animate-[spin_6s_linear_infinite]" : ""
                }`}
              style={{
                background: "repeating-radial-gradient(circle,#0a0a0a 0 2px,#1d1d1d 3px 4px)",
              }}
            >
              <div className="absolute inset-[20%] overflow-hidden rounded-full border-2 border-black bg-pink-500">
                {cover ? (
                  <img src={cover} alt={currentSong.title} className="h-full w-full object-cover" />
                ) : (
                  <span className="flex h-full items-center justify-center text-sm text-black">♪</span>
                )}
              </div>
              <span className="absolute inset-[46%] rounded-full bg-black" />
            </div>

            <div className="min-w-0 flex-1" dir="auto">
              <p className="truncate text-sm font-black">{currentSong.title}</p>
              <p className="truncate text-xs font-bold text-pink-500">{artist}</p>
            </div>

            <button
              type="button"
              onClick={addCurrentSongToPlaylist}
              title="افزودن به پلی‌لیست"
              aria-label="افزودن اهنگ به پلی‌لیست"
              className="flex h-10 w-10 shrink-0 items-center justify-center border-2 border-black bg-pink-500 text-black transition hover:scale-110"
            >
              <FiPlus size={20} />
            </button>
          </div>

          {/* کنترل و موج */}
          <div className="flex min-w-0 flex-col items-center gap-2">
            <div className="flex items-center gap-2 sm:gap-3">
              <button
                type="button"
                onClick={toggleShuffle}
                title="پخش تصادفی"
                aria-label="پخش تصادفی"
                className={`${ctrl} ${isShuffle ? "!border-pink-500 text-pink-500" : ""}`}
              >
                <FiShuffle size={16} />
              </button>
              <button type="button" onClick={previousSong} aria-label="قبلی" className={ctrl}>
                <FiSkipBack size={18} />
              </button>
              <button
                type="button"
                onClick={togglePlay}
                aria-label={isPlaying ? "توقف" : "پخش"}
                className="flex h-14 w-14 items-center justify-center border-4 border-black bg-pink-500 text-2xl text-black shadow-[4px_4px_0_#000] transition hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0_#000]"
              >
                {isPlaying ? <FiPause /> : <FiPlay className="ml-0.5" />}
              </button>
              <button type="button" onClick={nextSong} aria-label="بعدی" className={ctrl}>
                <FiSkipForward size={18} />
              </button>
              <button
                type="button"
                onClick={toggleRepeat}
                title={`Repeat: ${repeatMode}`}
                aria-label="تکرار"
                className={`${ctrl} relative ${repeatMode !== "off" ? "!border-pink-500 text-pink-500" : ""}`}
              >
                <FiRepeat size={16} />
                {repeatMode === "one" && (
                  <span className="absolute -right-1.5 -top-1.5 flex h-4 w-4 items-center justify-center bg-pink-500 text-[9px] font-black text-black">
                    1
                  </span>
                )}
              </button>
            </div>

            {/* از چپ به راست پر می‌شود */}
            <div className="flex w-full items-center gap-2">
              <span className="w-10 shrink-0 text-center text-[11px] font-black tabular-nums">
                {formatTime(currentTime)}
              </span>

              <div className="relative h-9 flex-1">
                <div className="flex h-full items-center gap-[2px]">
                  {WAVE.map((h, i) => (
                    <span
                      key={i}
                      style={{ height: `${h}%` }}
                      className={`flex-1 rounded-[1px] ${i < filledBars ? "bg-pink-500" : off}`}
                    />
                  ))}
                </div>
                <input
                  type="range"
                  dir="ltr"
                  min={0}
                  max={duration || 0}
                  step={0.1}
                  value={Math.min(currentTime, duration || 0)}
                  onChange={(e) => seek(Number(e.target.value))}
                  disabled={!duration}
                  aria-label="موقعیت اهنگ"
                  className="absolute inset-0 h-full w-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
                />
              </div>

              <span className="w-10 shrink-0 text-center text-[11px] font-black tabular-nums">
                {formatTime(duration)}
              </span>
            </div>
          </div>

          {/*  صدا: LED از چپ به راست */}
          <div className="hidden items-center gap-3 md:flex">
            <button
              type="button"
              onClick={toggleMute}
              title={isMuted || volume === 0 ? "وصل کردن صدا" : "قطع صدا"}
              aria-label={isMuted || volume === 0 ? "وصل کردن صدا" : "قطع صدا"}
              className={ctrl}
            >
              {isMuted || volume === 0 ? <FiVolumeX size={18} /> : <FiVolume2 size={18} />}
            </button>

            <div className="relative h-9 flex-1">
              <div className="flex h-full items-end gap-[3px]">
                {Array.from({ length: LEDS }).map((_, i) => (
                  <span
                    key={i}
                    style={{ height: `${30 + i * 6}%` }}
                    className={`flex-1 ${i < level ? "bg-pink-500" : off}`}
                  />
                ))}
              </div>
              <input
                type="range"
                dir="ltr"
                min={0}
                max={1}
                step={0.01}
                value={shownVolume}
                onChange={(e) => setVolume(Number(e.target.value))}
                aria-label="میزان صدا"
                className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
              />
            </div>

            <span className="w-10 shrink-0 text-right text-[11px] font-black tabular-nums">
              {Math.round(shownVolume * 100)}%
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}