import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import toast from "react-hot-toast";
import {
  FiUser,
  FiMail,
  FiEdit2,
  FiSave,
  FiX,
  FiLock,
  FiEye,
  FiEyeOff,
  FiLogOut,
  FiShield,
  FiChevronDown,
  FiMusic,
  FiDisc,
  FiUsers,
  FiRefreshCw,
  FiActivity,
} from "react-icons/fi";

import { useAuthStore } from "../store/authStore";
import {
  updateProfile,
  setAdminPassword,
  logoutUser,
} from "../services/profileService";
import { userApi, adminApi } from "../services/api";
import { Title, usePalette } from "../components/ui/Brutal";

type SectionId = "info" | "security" | "system";

const countOf = (data: any, key: string) =>
  Array.isArray(data) ? data.length : Array.isArray(data?.[key]) ? data[key].length : 0;

const barcode = Array.from({ length: 34 }, (_, i) => ({
  w: [2, 4, 3, 5, 2, 6][(i * 7) % 6],
  gap: [3, 2, 4][(i * 5) % 3],
}));

function Section({
  id,
  title,
  desc,
  icon,
  open,
  onToggle,
  children,
}: {
  id: SectionId;
  title: string;
  desc: string;
  icon: ReactNode;
  open: SectionId | null;
  onToggle: (id: SectionId) => void;
  children: ReactNode;
}) {
  const { bd, hard, panel, muted } = usePalette();
  const isOpen = open === id;

  return (
    <div className={`border-4 ${bd} ${panel} ${isOpen ? hard : ""}`}>
      <button
        type="button"
        onClick={() => onToggle(id)}
        aria-expanded={isOpen}
        className="flex w-full items-center gap-4 p-5 text-right"
      >
        <span
          className={`flex h-12 w-12 shrink-0 items-center justify-center border-4 border-black text-xl ${isOpen ? "bg-pink-500 text-black" : "bg-black text-pink-400"
            }`}
        >
          {icon}
        </span>
        <span className="min-w-0 flex-1">
          <b className="block text-lg">{title}</b>
          <span className={`block text-xs font-bold ${muted}`}>{desc}</span>
        </span>
        <motion.span animate={{ rotate: isOpen ? 180 : 0 }} className="text-2xl">
          <FiChevronDown />
        </motion.span>
      </button>

      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="overflow-hidden"
          >
            <div className={`border-t-4 p-5 sm:p-7 ${bd}`}>{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function AdminProfile() {
  const navigate = useNavigate();
  const { dark, bd, muted } = usePalette();

  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);
  const logout = useAuthStore((s) => s.logout);

  const [open, setOpen] = useState<SectionId | null>("info");

  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState(user?.name || "");
  const [email, setEmail] = useState(user?.email || "");

  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [adminPassword, setAdminPasswordValue] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const [overview, setOverview] = useState<{ users: number; songs: number; albums: number } | null>(null);
  const [ovLoading, setOvLoading] = useState(false);
  const [ovError, setOvError] = useState("");

  const initials = useMemo(() => {
    const parts = (user?.name || "Admin").trim().split(/\s+/).filter(Boolean);
    return parts.slice(0, 2).map((p) => p.charAt(0)).join("").toUpperCase() || "AD";
  }, [user?.name]);

  useEffect(() => {
    setName(user?.name || "");
    setEmail(user?.email || "");
  }, [user?.name, user?.email]);

  const loadOverview = useCallback(async () => {
    try {
      setOvLoading(true);
      setOvError("");
      const [u, s, a] = await Promise.all([
        userApi.get("/user/admin/users"),
        adminApi.get("/songs"),
        adminApi.get("/albums"),
      ]);
      setOverview({
        users: countOf(u.data, "users"),
        songs: countOf(s.data, "songs"),
        albums: countOf(a.data, "albums"),
      });
    } catch (err: any) {
      setOverview(null);
      setOvError(err?.response?.data?.message || "دریافت وضعیت سیستم ممکن نشد.");
    } finally {
      setOvLoading(false);
    }
  }, []);

  useEffect(() => {
    if (open === "system" && !overview && !ovLoading) loadOverview();
  }, [open, overview, ovLoading, loadOverview]);

  const toggle = (id: SectionId) => setOpen((cur) => (cur === id ? null : id));

  /* styles */
  const inputCls = `w-full border-4 px-4 py-3 text-sm font-bold outline-none transition focus:border-pink-500 disabled:cursor-not-allowed disabled:opacity-60 shadow-[4px_4px_0_#ec4899] ${bd} ${dark ? "bg-black text-white placeholder:text-neutral-600" : "bg-white text-black placeholder:text-neutral-400"
    }`;
  const btnPink =
    "inline-flex items-center justify-center gap-2 border-4 border-black bg-pink-500 px-6 py-3 text-sm font-black text-black shadow-[5px_5px_0_#000] transition hover:translate-x-[3px] hover:translate-y-[3px] hover:shadow-[2px_2px_0_#000] disabled:cursor-not-allowed disabled:opacity-50";
  const btnPlain = `inline-flex items-center justify-center gap-2 border-4 px-5 py-3 text-sm font-black shadow-[5px_5px_0_#ec4899] transition hover:translate-x-[3px] hover:translate-y-[3px] hover:shadow-[2px_2px_0_#ec4899] disabled:opacity-50 ${bd} ${dark ? "bg-black text-white" : "bg-white text-black"
    }`;

  /* handlers */
  const handleSaveProfile = async () => {
    if (saving) return;

    if (!name.trim() || !email.trim()) {
      toast.error("نام و ایمیل را وارد کنید.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      toast.error("فرمت ایمیل معتبر نیست.");
      return;
    }
    if (!user) {
      toast.error("اطلاعات کاربر پیدا نشد.");
      return;
    }

    try {
      setSaving(true);
      await updateProfile({ name: name.trim(), email: email.trim() });
      setUser({ ...user, name: name.trim(), email: email.trim() });
      setIsEditing(false);
      toast.success("اطلاعات پروفایل ذخیره شد.");
    } catch (error: any) {
      toast.error(error?.response?.data?.message || "خطا در ذخیره اطلاعات پروفایل.");
    } finally {
      setSaving(false);
    }
  };

  const handleCancelEdit = () => {
    setName(user?.name || "");
    setEmail(user?.email || "");
    setIsEditing(false);
  };

  const resetPasswordForm = () => {
    setShowPasswordForm(false);
    setAdminPasswordValue("");
    setNewPassword("");
    setConfirmPassword("");
    setShowPasswords(false);
  };

  const handleSetPassword = async () => {
    if (saving) return;

    if (!adminPassword || !newPassword || !confirmPassword) {
      toast.error("تمام فیلدها را تکمیل کنید.");
      return;
    }
    if (newPassword.length < 8) {
      toast.error("رمز جدید باید حداقل ۸ کاراکتر باشد.");
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error("تکرار رمز عبور مطابقت ندارد.");
      return;
    }

    try {
      setSaving(true);
      await setAdminPassword({ adminPassword, newPassword });
      toast.success("رمز شخصی تعیین شد. دوباره وارد شوید.");

      logout();
      navigate("/login", {
        replace: true,
        state: { message: "رمز شخصی تعیین شد. دوباره وارد شوید." },
      });
    } catch (error: any) {
      toast.error(
        error?.response?.data?.message ||
        (error?.request ? "ارتباط با سرور برقرار نشد." : "تعیین رمز انجام نشد.")
      );
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    if (loggingOut) return;
    try {
      setLoggingOut(true);
      await logoutUser();
      toast.success("با موفقیت از حساب خارج شدید.");
    } catch {
      toast.error("ارتباط با سرور برقرار نشد؛ خروج انجام شد.");
    } finally {
      logout();
      navigate("/login", { replace: true });
      setLoggingOut(false);
    }
  };

  if (!user) return null;

  return (
    <div dir="rtl" className={`pb-16 ${dark ? "text-white" : "text-black"}`}>
      <Title
        tag="RESTRICTED AREA"
        words={["ADMIN", "BADGE"]}
        sub="کارت دسترسی مدیر؛ اطلاعات، امنیت و وضعیت سیستم در یک نگاه."
      />

      <div className="grid gap-10 lg:grid-cols-[320px_1fr]">
        {/* کارت شناسایی */}
        <aside className="self-start lg:sticky lg:top-24">
          <motion.div
            initial={{ opacity: 0, y: -80, rotate: -6 }}
            animate={{ opacity: 1, y: 0, rotate: -1.5 }}
            transition={{ type: "spring", stiffness: 90, damping: 12 }}
            className="mx-auto w-full max-w-[320px]"
          >
            <div className="mx-auto h-10 w-6 border-x-4 border-black bg-pink-500" />
            <div className="mx-auto -mt-1 h-3 w-16 rounded-t-md border-4 border-black bg-neutral-300" />

            <div className="overflow-hidden border-4 border-black bg-[#fffdf5] text-black shadow-[10px_10px_0_#ec4899]">
              <div
                className="flex h-28 items-end justify-between p-4"
                style={{
                  background:
                    "conic-gradient(from 210deg at 70% 20%, #ec4899, #fbcfe8, #f472b6, #fff, #ec4899)",
                }}
              >
                <p className="text-2xl font-black tracking-tighter">MUSICA</p>
                <p className="border-2 border-black bg-black px-2 py-0.5 text-[10px] font-black tracking-[3px] text-pink-400">
                  STAFF
                </p>
              </div>

              <div className="-mt-10 flex justify-center">
                <div className="flex h-24 w-24 items-center justify-center border-4 border-black bg-black text-4xl font-black text-pink-400">
                  {initials}
                </div>
              </div>

              <div className="px-5 pb-6 pt-3 text-center">
                <p className="truncate text-xl font-black">{user.name}</p>
                <p className="truncate text-xs font-bold text-neutral-600" dir="ltr">
                  {user.email}
                </p>

                <p className="mt-4 inline-block border-4 border-black bg-pink-500 px-4 py-1 text-xs font-black tracking-[4px]">
                  ADMINISTRATOR
                </p>

                <div className="mt-5 grid grid-cols-2 gap-2 text-[11px] font-black">
                  <div className="border-2 border-black p-2">
                    <span className="block text-neutral-500">LEVEL</span>3 / FULL
                  </div>
                  <div className="border-2 border-black p-2">
                    <span className="block text-neutral-500">ACCESS</span>ALL AREAS
                  </div>
                </div>

                <div dir="ltr" className="mt-5 flex h-10 items-end justify-center overflow-hidden">
                  {barcode.map((b, i) => (
                    <span key={i} className="h-full bg-black" style={{ width: b.w, marginRight: b.gap }} />
                  ))}
                </div>
              </div>
            </div>
          </motion.div>

          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="mx-auto mt-8 flex w-full max-w-[320px] items-center justify-center gap-2 border-4 border-black bg-red-500 px-6 py-3 text-sm font-black text-white shadow-[5px_5px_0_#000] transition hover:translate-x-[3px] hover:translate-y-[3px] hover:shadow-[2px_2px_0_#000] disabled:opacity-50"
          >
            <FiLogOut /> {loggingOut ? "در حال خروج…" : "خروج از حساب"}
          </button>
        </aside>

        {/* پنل‌ها */}
        <div className="space-y-6">
          {/* اطلاعات */}
          <Section
            id="info"
            title="اطلاعات حساب"
            desc="نام و ایمیلی که با ان شناخته می‌شوی."
            icon={<FiUser />}
            open={open}
            onToggle={toggle}
          >
            <div className="grid gap-6 md:grid-cols-2">
              <label className="block">
                <span className="mb-1.5 flex items-center gap-1.5 text-xs font-black tracking-widest opacity-70">
                  <FiUser /> نام
                </span>
                <input value={name} disabled={!isEditing} onChange={(e) => setName(e.target.value)} className={inputCls} />
              </label>
              <label className="block">
                <span className="mb-1.5 flex items-center gap-1.5 text-xs font-black tracking-widest opacity-70">
                  <FiMail /> ایمیل
                </span>
                <input
                  value={email}
                  dir="ltr"
                  disabled={!isEditing}
                  onChange={(e) => setEmail(e.target.value)}
                  className={inputCls}
                />
              </label>
            </div>

            <div className="mt-7 flex flex-wrap gap-3">
              {isEditing ? (
                <>
                  <button type="button" onClick={handleSaveProfile} disabled={saving} className={btnPink}>
                    <FiSave /> {saving ? "در حال ذخیره…" : "ذخیره تغییرات"}
                  </button>
                  <button type="button" onClick={handleCancelEdit} disabled={saving} className={btnPlain}>
                    <FiX /> انصراف
                  </button>
                </>
              ) : (
                <button type="button" onClick={() => setIsEditing(true)} className={btnPlain}>
                  <FiEdit2 /> ویرایش اطلاعات
                </button>
              )}
            </div>
          </Section>

          {/* امنیت */}
          <Section
            id="security"
            title="امنیت حساب"
            desc="تعیین یا تغییر رمز شخصی مدیر."
            icon={<FiShield />}
            open={open}
            onToggle={toggle}
          >
            <p className={`mb-5 border-2 border-dashed p-3 text-xs font-bold leading-6 ${bd} ${muted}`}>
              برای ورود مدیر، «رمز مشترک مدیران + کد ایمیل» کافی است. اگر می‌خواهی یک رمز شخصی هم داشته باشی،
              اینجا تعیینش کن. برای تایید هویت، <b>رمز مشترک مدیران</b> را وارد کن (نیازی به رمز فعلی نیست).
            </p>

            {!showPasswordForm ? (
              <button type="button" onClick={() => setShowPasswordForm(true)} className={btnPink}>
                <FiLock /> تعیین رمز شخصی
              </button>
            ) : (
              <div className="space-y-5">
                {[
                  { label: "رمز مشترک مدیران", v: adminPassword, set: setAdminPasswordValue, auto: "off" },
                  { label: "رمز شخصی جدید (حداقل ۸ کاراکتر)", v: newPassword, set: setNewPassword, auto: "new-password" },
                  { label: "تکرار رمز شخصی جدید", v: confirmPassword, set: setConfirmPassword, auto: "new-password" },
                ].map((f) => (
                  <label key={f.label} className="block">
                    <span className="mb-1.5 block text-xs font-black tracking-widest opacity-70">{f.label}</span>
                    <input
                      type={showPasswords ? "text" : "password"}
                      dir="ltr"
                      autoComplete={f.auto}
                      value={f.v}
                      onChange={(e) => f.set(e.target.value)}
                      className={inputCls}
                    />
                  </label>
                ))}

                <button
                  type="button"
                  onClick={() => setShowPasswords((v) => !v)}
                  className="flex items-center gap-2 text-sm font-black underline decoration-pink-500 decoration-4 underline-offset-4"
                >
                  {showPasswords ? <FiEyeOff /> : <FiEye />} {showPasswords ? "پنهان‌کردن رمزها" : "نمایش رمزها"}
                </button>

                <div className="flex flex-wrap gap-3">
                  <button type="button" onClick={handleSetPassword} disabled={saving} className={btnPink}>
                    <FiSave /> {saving ? "در حال ثبت…" : "ثبت رمز شخصی"}
                  </button>
                  <button type="button" onClick={resetPasswordForm} disabled={saving} className={btnPlain}>
                    <FiX /> انصراف
                  </button>
                </div>
              </div>
            )}
          </Section>

          {/* وضعیت سیستم */}
          <Section
            id="system"
            title="وضعیت سیستم"
            desc="امار زنده‌ی کاربران، اهنگ‌ها و البوم‌ها."
            icon={<FiActivity />}
            open={open}
            onToggle={toggle}
          >
            <div className="mb-5 flex items-center justify-between">
              <p className={`text-xs font-bold ${muted}`}>اخرین وضعیت از سرور</p>
              <button type="button" onClick={loadOverview} disabled={ovLoading} className={btnPlain}>
                <FiRefreshCw className={ovLoading ? "animate-spin" : ""} /> بروزرسانی
              </button>
            </div>

            {ovError && (
              <p className="mb-4 border-4 border-red-500 bg-red-500/10 p-3 text-sm font-black text-red-500">{ovError}</p>
            )}

            <div className="grid gap-5 sm:grid-cols-3">
              {[
                { t: "کاربران", v: overview?.users, i: FiUsers, c: "bg-pink-500 text-black", r: -2 },
                { t: "اهنگ‌ها", v: overview?.songs, i: FiMusic, c: dark ? "bg-white text-black" : "bg-black text-white", r: 1.5 },
                { t: "البوم‌ها", v: overview?.albums, i: FiDisc, c: "bg-pink-300 text-black", r: -1 },
              ].map((s) => (
                <motion.div
                  key={s.t}
                  whileHover={{ rotate: 0, scale: 1.05 }}
                  style={{ rotate: s.r }}
                  className={`border-4 border-black p-4 shadow-[5px_5px_0_#000] ${s.c}`}
                >
                  <s.i size={22} />
                  <p className="mt-3 text-4xl font-black leading-none tabular-nums">
                    {ovLoading ? "…" : s.v != null ? s.v.toLocaleString("fa-IR") : "—"}
                  </p>
                  <p className="mt-1 text-xs font-black">{s.t}</p>
                </motion.div>
              ))}
            </div>
          </Section>
        </div>
      </div>
    </div>
  );
}