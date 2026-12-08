import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import toast from "react-hot-toast";
import axios from "axios";
import {
  FiMusic,
  FiDisc,
  FiUsers,
  FiSearch,
  FiRefreshCw,
  FiChevronLeft,
  FiChevronRight,
  FiAlertCircle,
  FiAlertTriangle,
  FiPlus,
  FiEdit2,
  FiTrash2,
  FiX,
  FiSave,
  FiUploadCloud,
  FiImage,
  FiPlay,
  FiPause,
  FiCheckCircle,
} from "react-icons/fi";

import { userApi, adminApi } from "../services/api";
import { uploadToCloudinary } from "../services/cloudinaryUpload";
import { Pic, Title, usePalette } from "../components/ui/Brutal";

/* Types */

interface Song {
  id: string | number;
  title: string;
  description?: string;
  artist?: string;
  album_id?: number | string | null;
  thumbnail?: string;
  thumbnailUrl?: string;
  audio?: string;
}

interface Album {
  id: string | number;
  title?: string;
  name?: string;
  description?: string;
  thumbnail?: string;
  thumbnailUrl?: string;
}

interface Member {
  _id: string;
  name: string;
  email: string;
  role: string;
  playlist?: string[];
}

type ModalType = "album" | "song" | null;
type Tab = "albums" | "songs" | "users";

const PAGE = 6;

/* Helpers */

function getArray<T>(data: any, key: string): T[] {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.[key])) return data[key];
  if (Array.isArray(data?.data?.[key])) return data.data[key];
  return [];
}

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const message = error.response?.data?.message || error.response?.data?.error;
    if (typeof message === "string") return message;
    if (error.response?.status === 401) return "نشست شما معتبر نیست. دوباره وارد شوید.";
    if (error.response?.status === 403) return "شما اجازه انجام این عملیات را ندارید.";
    if (error.response?.status === 404) return "مسیر درخواستی پیدا نشد.";
    if (!error.response) return "ارتباط با سرور برقرار نشد.";
  }
  if (error instanceof Error) return error.message;
  return "خطای غیرمنتظره‌ای رخ داد.";
}

const cover = (x: { thumbnail?: string; thumbnailUrl?: string }) =>
  x.thumbnail || x.thumbnailUrl || "";


function Fld({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-black tracking-widest opacity-70">{label}</span>
      {children}
    </label>
  );
}

function Drop({
  label,
  accept,
  file,
  existing,
  icon,
  onFile,
}: {
  label: string;
  accept: string;
  file: File | null;
  existing?: boolean;
  icon: React.ReactNode;
  onFile: (f: File | null) => void;
}) {
  const { bd, muted } = usePalette();
  return (
    <label
      className={`flex cursor-pointer items-center gap-3 border-4 border-dashed p-3 transition hover:border-pink-500 ${bd}`}
    >
      <span className="flex h-12 w-12 shrink-0 items-center justify-center border-4 border-black bg-pink-500 text-xl text-black">
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <b className="block text-sm">{label}</b>
        <span className={`block truncate text-xs font-bold ${muted}`}>
          {file
            ? file.name
            : existing
              ? "فایل فعلی حفظ می‌شود (برای تغییر، فایل جدید انتخاب کن)"
              : "برای انتخاب کلیک کن"}
        </span>
      </span>
      <input
        type="file"
        accept={accept}
        className="hidden"
        onChange={(e) => onFile(e.target.files?.[0] ?? null)}
      />
    </label>
  );
}

/* Dashboard */

export default function AdminDashboard() {
  const { dark, bd, hard, panel, muted } = usePalette();

  const [songs, setSongs] = useState<Song[]>([]);
  const [albums, setAlbums] = useState<Album[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [selectedMember, setSelectedMember] = useState<Member | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tab, setTab] = useState<Tab>("albums");

  const [userSearch, setUserSearch] = useState("");
  const [songSearch, setSongSearch] = useState("");
  const [albumSearch, setAlbumSearch] = useState("");
  const [userPage, setUserPage] = useState(1);
  const [deletingUser, setDeletingUser] = useState<string | null>(null);

  // Modal
  const [modal, setModal] = useState<ModalType>(null);
  const [editingAlbum, setEditingAlbum] = useState<Album | null>(null);
  const [editingSong, setEditingSong] = useState<Song | null>(null);
  const [saving, setSaving] = useState(false);

  // Album form
  const [albumTitle, setAlbumTitle] = useState("");
  const [albumDescription, setAlbumDescription] = useState("");
  const [albumFile, setAlbumFile] = useState<File | null>(null);

  // Song form
  const [songTitle, setSongTitle] = useState("");
  const [songDescription, setSongDescription] = useState("");
  const [songAlbum, setSongAlbum] = useState("");
  const [songAudio, setSongAudio] = useState<File | null>(null);
  const [songThumbnail, setSongThumbnail] = useState<File | null>(null);

  // Preview
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [previewId, setPreviewId] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      audioRef.current?.pause();
    };
  }, []);

  /* notifications */
  const base = {
    border: "3px solid #000",
    borderRadius: 0,
    fontWeight: 800,
    direction: "rtl" as const,
    color: "#000",
    maxWidth: "calc(100vw - 32px)",
  };
  const notifySuccess = (m: string) =>
    toast.success(m, {
      duration: 3500,
      position: "top-center",
      style: { ...base, background: "#ec4899", boxShadow: "4px 4px 0 #000" },
    });
  const notifyError = (m: string) =>
    toast.error(m, {
      duration: 6000,
      position: "top-center",
      style: { ...base, background: "#fecaca", boxShadow: "4px 4px 0 #ef4444" },
    });
  const notifyInfo = (m: string) =>
    toast(m, {
      duration: 3000,
      position: "top-center",
      icon: "🎵",
      style: { ...base, background: "#fbcfe8", boxShadow: "4px 4px 0 #000" },
    });

  /* load */
  const loadDashboard = useCallback(async (): Promise<boolean> => {
    try {
      setLoading(true);
      setError("");

      const [usersRes, songsRes, albumsRes] = await Promise.all([
        userApi.get("/user/admin/users"),
        adminApi.get("/songs"),
        adminApi.get("/albums"),
      ]);

      const users = getArray<Member>(usersRes.data, "users");
      const normalUsers = users.filter((u) => u.role !== "admin");

      setMembers(normalUsers);
      setSongs(getArray<Song>(songsRes.data, "songs"));
      setAlbums(getArray<Album>(albumsRes.data, "albums"));

      setSelectedMember((current) => {
        if (!current) return normalUsers[0] || null;
        return normalUsers.find((u) => u._id === current._id) || normalUsers[0] || null;
      });

      return true;
    } catch (err) {
      console.error("Dashboard error:", err);
      setError(getErrorMessage(err));
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleRefresh = async () => {
    const ok = await loadDashboard();
    if (ok) notifyInfo("اطلاعات داشبورد بروزرسانی شد.");
    else notifyError("بروزرسانی اطلاعات انجام نشد.");
  };

  /* modal helpers */
  const resetForms = () => {
    setEditingAlbum(null);
    setEditingSong(null);
    setAlbumTitle("");
    setAlbumDescription("");
    setAlbumFile(null);
    setSongTitle("");
    setSongDescription("");
    setSongAlbum("");
    setSongAudio(null);
    setSongThumbnail(null);
  };

  const closeModal = () => {
    if (saving) return;
    setModal(null);
    resetForms();
  };

  const openAddAlbum = () => {
    resetForms();
    setModal("album");
  };

  const openEditAlbum = (a: Album) => {
    resetForms();
    setEditingAlbum(a);
    setAlbumTitle(a.title || a.name || "");
    setAlbumDescription(a.description || "");
    setModal("album");
  };

  const openAddSong = (albumId?: string | number) => {
    resetForms();
    setSongAlbum(albumId != null ? String(albumId) : albums[0] ? String(albums[0].id) : "");
    setModal("song");
  };

  const openEditSong = (s: Song) => {
    resetForms();
    setEditingSong(s);
    setSongTitle(s.title || "");
    setSongDescription(s.description || "");
    setSongAlbum(String(s.album_id || ""));
    setModal("song");
  };

  /* album CRUD */
  const saveAlbum = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (saving) return;

    if (!albumTitle.trim() || !albumDescription.trim()) {
      notifyError("عنوان و توضیحات البوم را وارد کن.");
      return;
    }
    if (!editingAlbum && !albumFile) {
      notifyError("برای البوم جدید انتخاب تصویر کاور الزامی است.");
      return;
    }
    if (albumFile && !albumFile.type.startsWith("image/")) {
      notifyError("فایل کاور باید تصویر باشد.");
      return;
    }

    try {
      setSaving(true);

      // کاور مستقیم روی کلودینری آپلود می‌شه و فقط لینکش به سرور می‌رسه
      const thumbnailUrl = albumFile
        ? await uploadToCloudinary(albumFile, "album-cover")
        : undefined;

      const payload = {
        title: albumTitle.trim(),
        description: albumDescription.trim(),
        ...(thumbnailUrl ? { thumbnail: thumbnailUrl } : {}),
      };

      if (editingAlbum) {
        await adminApi.patch(`/album/${editingAlbum.id}`, payload);
        notifySuccess("البوم با موفقیت ویرایش شد.");
      } else {
        await adminApi.post("/album/new", payload);
        notifySuccess("البوم جدید با موفقیت اضافه شد.");
      }
      setModal(null);
      resetForms();
      await loadDashboard();
    } catch (err) {
      notifyError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const deleteAlbum = async (a: Album) => {
    const name = a.title || a.name || "این البوم";
    if (!window.confirm(`ایا از حذف «${name}» مطمئن هستی؟ اهنگ‌های داخل این البوم نیز حذف می‌شوند.`)) return;
    try {
      await adminApi.delete(`/album/${a.id}`);
      notifySuccess("البوم و اهنگ‌های مرتبط حذف شدند.");
      await loadDashboard();
    } catch (err) {
      notifyError(getErrorMessage(err));
    }
  };

  /* song CRUD */
  const saveSong = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (saving) return;

    if (!songTitle.trim() || !songDescription.trim() || !songAlbum) {
      notifyError("عنوان، توضیحات و البوم را کامل کن.");
      return;
    }
    if (!editingSong && (!songAudio || !songThumbnail)) {
      notifyError("فایل صوتی و کاور اهنگ الزامی هستند.");
      return;
    }
    if (songAudio && !songAudio.type.startsWith("audio/")) {
      notifyError("فایل انتخاب‌شده باید صوتی باشد.");
      return;
    }
    if (songThumbnail && !songThumbnail.type.startsWith("image/")) {
      notifyError("کاور اهنگ باید تصویر باشد.");
      return;
    }

    try {
      setSaving(true);

      // آهنگ و کاور مستقیم روی کلودینری آپلود می‌شن و فقط لینک‌هاشون به سرور می‌رسه
      const [audioUrl, thumbnailUrl] = await Promise.all([
        songAudio ? uploadToCloudinary(songAudio, "song-audio") : undefined,
        songThumbnail ? uploadToCloudinary(songThumbnail, "song-thumbnail") : undefined,
      ]);

      const payload = {
        title: songTitle.trim(),
        description: songDescription.trim(),
        album: Number(songAlbum),
        ...(audioUrl ? { audio: audioUrl } : {}),
        ...(thumbnailUrl ? { thumbnail: thumbnailUrl } : {}),
      };

      if (editingSong) {
        await adminApi.patch(`/song/${editingSong.id}`, payload);
        notifySuccess("اهنگ با موفقیت ویرایش شد.");
      } else {
        await adminApi.post("/song/new", payload);
        notifySuccess("اهنگ جدید با موفقیت اضافه شد.");
      }
      setModal(null);
      resetForms();
      await loadDashboard();
    } catch (err) {
      notifyError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const deleteSong = async (s: Song) => {
    if (!window.confirm(`ایا از حذف اهنگ «${s.title}» مطمئنی؟`)) return;
    try {
      if (previewId === String(s.id)) {
        audioRef.current?.pause();
        setPreviewId(null);
      }
      await adminApi.delete(`/song/${s.id}`);
      notifySuccess("اهنگ با موفقیت حذف شد.");
      await loadDashboard();
    } catch (err) {
      notifyError(getErrorMessage(err));
    }
  };

  /* حذف کاربر */
  const deleteMember = async (m: Member) => {
    if (!window.confirm(`کاربر «${m.name}» برای همیشه حذف شود؟ این کار قابل بازگشت نیست.`)) return;

    try {
      setDeletingUser(m._id);
      await userApi.delete(`/user/admin/users/${m._id}`);
      notifySuccess("کاربر برای همیشه حذف شد.");
      setSelectedMember((cur) => (cur?._id === m._id ? null : cur));
      await loadDashboard();
    } catch (err) {
      notifyError(getErrorMessage(err));
    } finally {
      setDeletingUser(null);
    }
  };

  /* preview */
  const togglePreview = (s: Song) => {
    if (!s.audio) {
      notifyError("فایل صوتی این اهنگ در دسترس نیست.");
      return;
    }
    const id = String(s.id);

    if (!audioRef.current) {
      audioRef.current = new Audio();
      audioRef.current.onended = () => setPreviewId(null);
    }
    const a = audioRef.current;

    if (previewId === id) {
      a.pause();
      setPreviewId(null);
      return;
    }

    a.src = s.audio;
    a.play()
      .then(() => setPreviewId(id))
      .catch(() => notifyError("پخش اهنگ ممکن نشد."));
  };

  /* derived */
  const songCount = useMemo(() => {
    const m = new Map<string, number>();
    songs.forEach((s) => {
      const k = String(s.album_id ?? "");
      m.set(k, (m.get(k) || 0) + 1);
    });
    return m;
  }, [songs]);

  const albumName = useMemo(() => {
    const m = new Map<string, string>();
    albums.forEach((a) => m.set(String(a.id), a.title || a.name || ""));
    return m;
  }, [albums]);

  const emptyAlbums = albums.filter((a) => !songCount.get(String(a.id)));
  const usersWithoutPlaylist = members.filter((m) => !m.playlist?.length).length;
  const totalSaved = members.reduce((t, m) => t + (m.playlist?.length || 0), 0);

  const filteredAlbums = useMemo(() => {
    const v = albumSearch.trim().toLowerCase();
    return v ? albums.filter((a) => (a.title || a.name || "").toLowerCase().includes(v)) : albums;
  }, [albums, albumSearch]);

  const filteredSongs = useMemo(() => {
    const v = songSearch.trim().toLowerCase();
    return v ? songs.filter((s) => s.title?.toLowerCase().includes(v)) : songs;
  }, [songs, songSearch]);

  const filteredMembers = useMemo(() => {
    const v = userSearch.trim().toLowerCase();
    return v
      ? members.filter((m) => m.name?.toLowerCase().includes(v) || m.email?.toLowerCase().includes(v))
      : members;
  }, [members, userSearch]);

  const totalPages = Math.max(1, Math.ceil(filteredMembers.length / PAGE));
  const currentMembers = filteredMembers.slice((userPage - 1) * PAGE, userPage * PAGE);

  useEffect(() => setUserPage(1), [userSearch]);
  useEffect(() => {
    if (userPage > totalPages) setUserPage(totalPages);
  }, [userPage, totalPages]);

  const selectedTracks = useMemo(() => {
    if (!selectedMember?.playlist) return [];
    return selectedMember.playlist
      .map((id) => songs.find((s) => String(s.id) === String(id)))
      .filter((s): s is Song => Boolean(s));
  }, [selectedMember, songs]);

  /* styles */
  const inputCls = `w-full border-4 px-4 py-3 text-sm font-bold outline-none transition focus:border-pink-500 ${bd} ${dark ? "bg-black text-white placeholder:text-neutral-600" : "bg-white text-black placeholder:text-neutral-400"
    }`;
  const btnPink =
    "inline-flex items-center justify-center gap-2 border-4 border-black bg-pink-500 px-5 py-2.5 text-sm font-black text-black shadow-[4px_4px_0_#000] transition hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0_#000] disabled:opacity-50";
  const btnPlain = `inline-flex items-center justify-center gap-2 border-4 px-4 py-2.5 text-sm font-black shadow-[4px_4px_0_#ec4899] transition hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0_#ec4899] ${bd} ${dark ? "bg-black text-white" : "bg-white text-black"
    }`;
  const iconBtn = `flex h-10 w-10 items-center justify-center border-2 border-black transition hover:scale-110`;


  const renderSearch = (value: string, onChange: (v: string) => void, placeholder: string) => (
    <div className="relative mb-6 max-w-md">
      <FiSearch className="absolute right-4 top-1/2 -translate-y-1/2 text-pink-500" />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={`${inputCls} pr-11 shadow-[4px_4px_0_#ec4899]`}
      />
    </div>
  );

  const tabs: { id: Tab; label: string; icon: typeof FiMusic; n: number }[] = [
    { id: "albums", label: "جعبه‌ی البوم‌ها", icon: FiDisc, n: albums.length },
    { id: "songs", label: "لیست اهنگ‌ها", icon: FiMusic, n: songs.length },
    { id: "users", label: "پرونده‌ی کاربران", icon: FiUsers, n: members.length },
  ];

  return (
    <div dir="rtl" className={`pb-20 ${dark ? "text-white" : "text-black"}`}>
      <Title
        tag="BACKSTAGE ACCESS"
        words={["CONTROL", "TOWER"]}
        sub="البوم و اهنگ منتشر کن، کاربرها را ببین و وضعیت سایت را کنترل کن."
        right={
          <div className="flex flex-wrap gap-3">
            <button type="button" onClick={handleRefresh} disabled={loading} className={btnPlain}>
              <FiRefreshCw className={loading ? "animate-spin" : ""} /> بروزرسانی
            </button>
            <button type="button" onClick={openAddAlbum} className={btnPink}>
              <FiPlus /> البوم جدید
            </button>
            <button type="button" onClick={() => openAddSong()} disabled={!albums.length} className={btnPink}>
              <FiPlus /> اهنگ جدید
            </button>
          </div>
        }
      />

      {error && (
        <div className="mb-8 flex flex-wrap items-center gap-3 border-4 border-red-500 bg-red-500/10 p-4 text-sm font-black text-red-500">
          <FiAlertCircle size={20} className="shrink-0" />
          <span className="flex-1">{error}</span>
          <button onClick={handleRefresh} className="underline">
            تلاش دوباره
          </button>
        </div>
      )}

      {/* امار و هشدارها */}
      <section className="mb-12 grid gap-8 lg:grid-cols-[1.4fr_1fr]">
        <div className="grid grid-cols-2 gap-5">
          {[
            { t: "کاربران", v: members.length, i: FiUsers, c: "bg-pink-500 text-black", r: -2 },
            { t: "اهنگ‌ها", v: songs.length, i: FiMusic, c: dark ? "bg-white text-black" : "bg-black text-white", r: 1.5 },
            { t: "البوم‌ها", v: albums.length, i: FiDisc, c: "bg-pink-300 text-black", r: 2 },
            { t: "ذخیره‌شده در پلی‌لیست‌ها", v: totalSaved, i: FiPlay, c: "bg-pink-500 text-black", r: -1.5 },
          ].map((s) => (
            <motion.div
              key={s.t}
              whileHover={{ rotate: 0, scale: 1.04 }}
              style={{ rotate: s.r }}
              className={`border-4 border-black p-5 shadow-[6px_6px_0_#000] ${s.c}`}
            >
              <s.i size={24} />
              <p className="mt-4 text-5xl font-black leading-none tabular-nums">
                {loading ? "…" : s.v.toLocaleString("fa-IR")}
              </p>
              <p className="mt-1 text-xs font-black">{s.t}</p>
            </motion.div>
          ))}
        </div>

        <div className={`border-4 p-5 ${bd} ${hard} ${panel}`}>
          <p className="mb-3 flex items-center gap-2 text-[11px] font-black tracking-[4px] text-pink-500">
            <FiAlertTriangle /> ALERTS
          </p>

          {loading ? (
            <p className={`text-sm font-bold ${muted}`}>در حال بررسی…</p>
          ) : emptyAlbums.length === 0 && usersWithoutPlaylist === 0 ? (
            <p className="flex items-center gap-2 text-sm font-black">
              <FiCheckCircle className="text-green-500" /> همه‌چیز مرتب است.
            </p>
          ) : (
            <div className="space-y-3 text-sm font-bold">
              {emptyAlbums.slice(0, 3).map((a) => (
                <div key={a.id} className="flex items-center justify-between gap-2 border-2 border-dashed border-pink-500 p-2">
                  <span className="min-w-0 truncate">البوم «{a.title || a.name}» اهنگ ندارد</span>
                  <button type="button" onClick={() => openAddSong(a.id)} className="shrink-0 border-2 border-black bg-pink-500 px-2 py-0.5 text-xs font-black text-black">
                    افزودن اهنگ
                  </button>
                </div>
              ))}
              {emptyAlbums.length > 3 && <p className={muted}>و {emptyAlbums.length - 3} البوم خالی دیگر…</p>}
              {usersWithoutPlaylist > 0 && (
                <p className={muted}>{usersWithoutPlaylist.toLocaleString("fa-IR")} کاربر هنوز پلی‌لیست ندارند.</p>
              )}
            </div>
          )}
        </div>
      </section>

      {/* تب‌ها */}
      <div className="mb-8 flex flex-wrap gap-4">
        {tabs.map(({ id, label, icon: Icon, n }) => {
          const active = tab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`flex items-center gap-2 border-4 px-5 py-3 text-sm font-black transition hover:translate-x-[2px] hover:translate-y-[2px] ${active ? "-rotate-1 border-black bg-pink-500 text-black shadow-[5px_5px_0_#000]" : `${bd} ${panel} shadow-[5px_5px_0_#ec4899]`
                }`}
            >
              <Icon size={17} /> {label}
              <span className={`border-2 border-black px-2 text-xs ${active ? "bg-black text-pink-400" : "bg-pink-500 text-black"}`}>
                {n.toLocaleString("fa-IR")}
              </span>
            </button>
          );
        })}
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={tab}
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -12 }}
          transition={{ duration: 0.2 }}
        >
          {/* البوم‌ها */}
          {tab === "albums" && (
            <section>
              {renderSearch(albumSearch, setAlbumSearch, "جستجوی البوم…")}

              {loading ? (
                <div className="grid grid-cols-2 gap-6 md:grid-cols-3 xl:grid-cols-4">
                  {[0, 1, 2, 3].map((i) => (
                    <div key={i} className={`aspect-square animate-pulse border-4 ${bd} bg-pink-500/15`} />
                  ))}
                </div>
              ) : filteredAlbums.length === 0 ? (
                <div className={`border-4 p-12 text-center ${bd} ${hard} ${panel}`}>
                  <FiDisc className="mx-auto mb-3 text-4xl text-pink-500" />
                  <p className="font-black">البومی پیدا نشد</p>
                  <button type="button" onClick={openAddAlbum} className={`${btnPink} mt-5`}>
                    <FiPlus /> اولین البوم را بساز
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-3 xl:grid-cols-4">
                  {filteredAlbums.map((a, i) => {
                    const n = songCount.get(String(a.id)) || 0;
                    return (
                      <motion.div
                        key={a.id}
                        initial={{ opacity: 0, y: 30 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: Math.min(i * 0.04, 0.3) }}
                        className="group"
                      >
                        <div className="relative">
                          <div
                            className="absolute inset-y-1 left-0 right-0 rounded-full border-4 border-black transition-transform duration-500 group-hover:translate-x-[-22%] group-hover:rotate-[200deg]"
                            style={{ background: "repeating-radial-gradient(circle,#0a0a0a 0 2px,#1d1d1d 3px 4px)" }}
                          />
                          <div className="relative aspect-square overflow-hidden border-4 border-black shadow-[6px_6px_0_#ec4899]">
                            <Pic src={cover(a)} alt={a.title || a.name || ""} />
                            <span className="absolute right-0 top-0 border-b-4 border-l-4 border-black bg-pink-500 px-2 py-0.5 text-xs font-black text-black">
                              {n.toLocaleString("fa-IR")} اهنگ
                            </span>
                          </div>
                        </div>

                        <p className="mt-4 truncate font-black">{a.title || a.name}</p>
                        <p className={`truncate text-xs font-bold ${muted}`}>{a.description}</p>

                        <div className="mt-3 flex gap-2">
                          <button type="button" onClick={() => openAddSong(a.id)} aria-label="افزودن اهنگ" title="افزودن اهنگ" className={`${iconBtn} bg-black text-pink-400`}>
                            <FiPlus />
                          </button>
                          <button type="button" onClick={() => openEditAlbum(a)} aria-label="ویرایش" title="ویرایش" className={`${iconBtn} bg-pink-500 text-black`}>
                            <FiEdit2 />
                          </button>
                          <button type="button" onClick={() => deleteAlbum(a)} aria-label="حذف" title="حذف" className={`${iconBtn} bg-white text-black hover:bg-red-500 hover:text-white`}>
                            <FiTrash2 />
                          </button>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {/* اهنگ‌ها */}
          {tab === "songs" && (
            <section>
              {renderSearch(songSearch, setSongSearch, "جستجوی اهنگ…")}

              {loading ? (
                <div className="space-y-3">
                  {[0, 1, 2, 3].map((i) => (
                    <div key={i} className={`h-20 animate-pulse border-4 ${bd} bg-pink-500/15`} />
                  ))}
                </div>
              ) : filteredSongs.length === 0 ? (
                <div className={`border-4 p-12 text-center ${bd} ${hard} ${panel}`}>
                  <FiMusic className="mx-auto mb-3 text-4xl text-pink-500" />
                  <p className="font-black">اهنگی پیدا نشد</p>
                </div>
              ) : (
                <div className={`divide-y-4 border-4 ${bd} ${hard} ${panel} ${dark ? "divide-white" : "divide-black"}`}>
                  {filteredSongs.map((s, i) => {
                    const playing = previewId === String(s.id);
                    return (
                      <div
                        key={s.id}
                        className={`flex flex-wrap items-center gap-4 p-4 transition ${playing ? "bg-pink-500 text-black" : ""}`}
                      >
                        <span className="w-8 text-center text-xl font-black tabular-nums opacity-60">
                          {String(i + 1).padStart(2, "0")}
                        </span>
                        <div className="h-14 w-14 shrink-0 overflow-hidden border-2 border-black">
                          <Pic src={cover(s)} alt={s.title} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-black">{s.title}</p>
                          <p className={`truncate text-xs font-bold ${playing ? "text-black/70" : muted}`}>
                            {s.description}
                          </p>
                        </div>
                        <span className="hidden max-w-[160px] truncate border-2 border-black bg-black px-2 py-0.5 text-[11px] font-black text-pink-400 sm:block">
                          {albumName.get(String(s.album_id)) || "بدون البوم"}
                        </span>
                        <div className="flex gap-2">
                          <button type="button" onClick={() => togglePreview(s)} aria-label="پیش‌شنود" title="پیش‌شنود" className={`${iconBtn} bg-black text-pink-400`}>
                            {playing ? <FiPause /> : <FiPlay />}
                          </button>
                          <button type="button" onClick={() => openEditSong(s)} aria-label="ویرایش" title="ویرایش" className={`${iconBtn} bg-pink-500 text-black`}>
                            <FiEdit2 />
                          </button>
                          <button type="button" onClick={() => deleteSong(s)} aria-label="حذف" title="حذف" className={`${iconBtn} bg-white text-black hover:bg-red-500 hover:text-white`}>
                            <FiTrash2 />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {/* کاربران */}
          {tab === "users" && (
            <section className="grid gap-8 lg:grid-cols-[1fr_1.1fr]">
              <div>
                {renderSearch(userSearch, setUserSearch, "جستجوی نام یا ایمیل…")}

                {loading ? (
                  <div className="space-y-3">
                    {[0, 1, 2].map((i) => (
                      <div key={i} className={`h-20 animate-pulse border-4 ${bd} bg-pink-500/15`} />
                    ))}
                  </div>
                ) : currentMembers.length === 0 ? (
                  <div className={`border-4 p-10 text-center ${bd} ${panel}`}>
                    <FiUsers className="mx-auto mb-2 text-3xl text-pink-500" />
                    <p className="font-black">کاربری پیدا نشد</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {currentMembers.map((m) => {
                      const active = selectedMember?._id === m._id;
                      return (
                        <button
                          key={m._id}
                          type="button"
                          onClick={() => setSelectedMember(m)}
                          className={`flex w-full items-center gap-4 border-4 p-3 text-right transition hover:-translate-y-0.5 ${active ? "border-black bg-pink-500 text-black shadow-[6px_6px_0_#000]" : `${bd} ${panel} hover:shadow-[5px_5px_0_#ec4899]`
                            }`}
                        >
                          <span className="flex h-12 w-12 shrink-0 items-center justify-center border-4 border-black bg-black text-lg font-black text-pink-400">
                            {m.name?.[0]?.toUpperCase() ?? "?"}
                          </span>
                          <span className="min-w-0 flex-1">
                            <b className="block truncate">{m.name}</b>
                            <span className={`block truncate text-xs font-bold ${active ? "text-black/70" : muted}`} dir="ltr">
                              {m.email}
                            </span>
                          </span>
                          <span className="shrink-0 border-2 border-black bg-white px-2 text-xs font-black text-black">
                            {(m.playlist?.length || 0).toLocaleString("fa-IR")} اهنگ
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}

                <div className="mt-5 flex items-center justify-center gap-3">
                  <button type="button" disabled={userPage <= 1} onClick={() => setUserPage((p) => p - 1)} className={`${btnPlain} !px-3 disabled:opacity-40`} aria-label="صفحه‌ی قبل">
                    <FiChevronRight />
                  </button>
                  <span className="text-sm font-black tabular-nums">
                    {userPage.toLocaleString("fa-IR")} / {totalPages.toLocaleString("fa-IR")}
                  </span>
                  <button type="button" disabled={userPage >= totalPages} onClick={() => setUserPage((p) => p + 1)} className={`${btnPlain} !px-3 disabled:opacity-40`} aria-label="صفحه‌ی بعد">
                    <FiChevronLeft />
                  </button>
                </div>
              </div>

              {/* پرونده */}
              <div className={`relative self-start border-4 p-6 ${bd} ${hard} ${panel}`}>
                <span className="absolute -top-4 right-5 -rotate-3 border-2 border-black bg-pink-500 px-3 py-1 text-[11px] font-black tracking-[3px] text-black">
                  USER FILE
                </span>

                {selectedMember ? (
                  <>
                    <div className="mt-2 flex items-center gap-4">
                      <span className="flex h-16 w-16 items-center justify-center border-4 border-black bg-pink-500 text-3xl font-black text-black">
                        {selectedMember.name?.[0]?.toUpperCase() ?? "?"}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-xl font-black">{selectedMember.name}</p>
                        <p className={`truncate text-xs font-bold ${muted}`} dir="ltr">
                          {selectedMember.email}
                        </p>
                      </div>
                    </div>

                    <p className="mb-3 mt-6 text-sm font-black">
                      پلی‌لیست ({selectedTracks.length.toLocaleString("fa-IR")} اهنگ)
                    </p>

                    {selectedTracks.length === 0 ? (
                      <p className={`border-2 border-dashed p-4 text-center text-sm font-bold ${bd} ${muted}`}>
                        این کاربر هنوز اهنگی در پلی‌لیست ندارد.
                      </p>
                    ) : (
                      <div className="max-h-[360px] space-y-2 overflow-y-auto pr-1">
                        {selectedTracks.map((s) => (
                          <div key={s.id} className={`flex items-center gap-3 border-2 p-2 ${bd}`}>
                            <div className="h-10 w-10 shrink-0 overflow-hidden border-2 border-black">
                              <Pic src={cover(s)} alt={s.title} />
                            </div>
                            <span className="min-w-0 flex-1 truncate text-sm font-black">{s.title}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => deleteMember(selectedMember)}
                      disabled={deletingUser === selectedMember._id}
                      className="mt-6 flex w-full items-center justify-center gap-2 border-4 border-black bg-red-500 px-5 py-3 text-sm font-black text-white shadow-[4px_4px_0_#000] transition hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0_#000] disabled:opacity-50"
                    >
                      <FiTrash2 />
                      {deletingUser === selectedMember._id ? "در حال حذف…" : "حذف کامل این کاربر"}
                    </button>
                  </>
                ) : (
                  <p className={`mt-4 text-sm font-bold ${muted}`}>یک کاربر را از لیست انتخاب کن.</p>
                )}
              </div>
            </section>
          )}
        </motion.div>
      </AnimatePresence>

      {/* مودال */}
      <AnimatePresence>
        {modal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeModal}
            className="fixed inset-0 z-[90] flex items-center justify-center bg-black/80 p-4"
          >
            <motion.form
              onSubmit={modal === "album" ? saveAlbum : saveSong}
              onClick={(e) => e.stopPropagation()}
              initial={{ y: 60, opacity: 0, rotate: 2 }}
              animate={{ y: 0, opacity: 1, rotate: 0 }}
              exit={{ y: 40, opacity: 0 }}
              transition={{ type: "spring", stiffness: 160, damping: 18 }}
              className={`max-h-[92dvh] w-full max-w-lg space-y-5 overflow-y-auto border-4 p-6 shadow-[10px_10px_0_#ec4899] sm:p-8 ${bd} ${panel} ${dark ? "text-white" : "text-black"
                }`}
            >
              <div className="flex items-center justify-between">
                <h3 className="text-2xl font-black">
                  {modal === "album"
                    ? editingAlbum
                      ? "ویرایش البوم"
                      : "البوم جدید"
                    : editingSong
                      ? "ویرایش اهنگ"
                      : "اهنگ جدید"}
                </h3>
                <button type="button" onClick={closeModal} aria-label="بستن" className={`${iconBtn} bg-pink-500 text-black`}>
                  <FiX />
                </button>
              </div>

              {modal === "album" ? (
                <>
                  <Fld label="عنوان البوم (اسم خواننده - اسم البوم)">
                    <input value={albumTitle} onChange={(e) => setAlbumTitle(e.target.value)} className={inputCls} />
                  </Fld>
                  <Fld label="توضیحات">
                    <textarea rows={3} value={albumDescription} onChange={(e) => setAlbumDescription(e.target.value)} className={inputCls} />
                  </Fld>
                  <Drop
                    label="تصویر کاور البوم"
                    accept="image/*"
                    file={albumFile}
                    existing={!!editingAlbum}
                    icon={<FiImage />}
                    onFile={setAlbumFile}
                  />
                </>
              ) : (
                <>
                  <Fld label="عنوان اهنگ">
                    <input value={songTitle} onChange={(e) => setSongTitle(e.target.value)} className={inputCls} />
                  </Fld>
                  <Fld label="توضیحات">
                    <textarea rows={2} value={songDescription} onChange={(e) => setSongDescription(e.target.value)} className={inputCls} />
                  </Fld>
                  <Fld label="البوم">
                    <select value={songAlbum} onChange={(e) => setSongAlbum(e.target.value)} className={inputCls}>
                      <option value="">انتخاب البوم…</option>
                      {albums.map((a) => (
                        <option key={a.id} value={String(a.id)}>
                          {a.title || a.name}
                        </option>
                      ))}
                    </select>
                  </Fld>
                  <Drop
                    label="فایل صوتی"
                    accept="audio/*"
                    file={songAudio}
                    existing={!!editingSong}
                    icon={<FiUploadCloud />}
                    onFile={setSongAudio}
                  />
                  <Drop
                    label="کاور اهنگ"
                    accept="image/*"
                    file={songThumbnail}
                    existing={!!editingSong}
                    icon={<FiImage />}
                    onFile={setSongThumbnail}
                  />
                </>
              )}

              <div className="flex flex-wrap gap-3 pt-2">
                <button type="submit" disabled={saving} className={btnPink}>
                  <FiSave /> {saving ? "در حال ذخیره و اپلود…" : "ذخیره"}
                </button>
                <button type="button" onClick={closeModal} disabled={saving} className={btnPlain}>
                  انصراف
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}