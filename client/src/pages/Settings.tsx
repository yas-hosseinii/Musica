import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import toast from "react-hot-toast";
import {
  FiSun,
  FiMoon,
  FiBell,
  FiMusic,
  FiShield,
  FiTrash2,
  FiRotateCcw,
  FiCheck,
  FiArrowLeft,
  FiUser,
  FiHeadphones,
  FiLock,
} from "react-icons/fi";

import { useTheme } from "../context/ThemeContext";
import { useAuthStore } from "../store/authStore";
import { clearHistory, getHistory } from "../utils/musicStorage";
import { Title, usePalette } from "../components/ui/Brutal";

interface Preferences {
  newMusic: boolean;
  playlistUpdates: boolean;
  accountAlerts: boolean;
}

const STORAGE_KEY = "topmusic-preferences";

const defaultPreferences: Preferences = {
  newMusic: true,
  playlistUpdates: true,
  accountAlerts: true,
};

const prefItems: {
  key: keyof Preferences;
  title: string;
  desc: string;
  icon: typeof FiMusic;
}[] = [
    { key: "newMusic", title: "اهنگ و البوم جدید", desc: "وقتی موسیقی تازه منتشر شد خبرم کن.", icon: FiMusic },
    { key: "playlistUpdates", title: "تغییرات پلی‌لیست", desc: "بعد از هر تغییر در پلی‌لیستم یاداوری بده.", icon: FiHeadphones },
    { key: "accountAlerts", title: "هشدارهای امنیتی", desc: "از تغییرات مهم حساب کاربری مطلع‌ام کن.", icon: FiLock },
  ];

function Switch({
  on,
  onChange,
  label,
}: {
  on: boolean;
  onChange: () => void;
  label: string;
}) {
  const { dark } = usePalette();
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={onChange}
      className={`relative h-10 w-[76px] shrink-0 border-4 border-black text-[10px] font-black transition-colors ${on ? "bg-pink-500 text-black" : dark ? "bg-neutral-800 text-neutral-400" : "bg-neutral-200 text-neutral-500"
        }`}
    >
      <span className={`absolute top-1/2 -translate-y-1/2 ${on ? "left-2" : "right-2"}`}>
        {on ? "ON" : "OFF"}
      </span>
      <motion.span
        animate={{ x: on ? 36 : 0 }}
        transition={{ type: "spring", stiffness: 500, damping: 30 }}
        className="absolute left-[2px] top-[2px] h-[26px] w-[26px] border-2 border-black bg-white"
      />
    </button>
  );
}

export default function Settings() {
  const { theme, toggleTheme } = useTheme();
  const { dark, bd, hard, panel, muted } = usePalette();
  const user = useAuthStore((s) => s.user);

  const [preferences, setPreferences] = useState<Preferences>(defaultPreferences);
  const [loaded, setLoaded] = useState(false);
  const [flash, setFlash] = useState(false);
  const [historyCount, setHistoryCount] = useState(0);

  // بارگذاری
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        setPreferences({ ...defaultPreferences, ...JSON.parse(stored) });
      }
    } catch {
      setPreferences(defaultPreferences);
    }
    setHistoryCount(getHistory().length);
    setLoaded(true);
  }, []);

  // ذخیره‌ی خودکار
  useEffect(() => {
    if (!loaded) return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences));
    setFlash(true);
    const t = setTimeout(() => setFlash(false), 1400);
    return () => clearTimeout(t);
  }, [preferences, loaded]);

  const toggle = (key: keyof Preferences) =>
    setPreferences((p) => ({ ...p, [key]: !p[key] }));

  const setAll = (value: boolean) =>
    setPreferences({ newMusic: value, playlistUpdates: value, accountAlerts: value });

  const chooseTheme = (target: "light" | "dark") => {
    if (theme !== target) toggleTheme();
  };

  const handleClearHistory = () => {
    if (!historyCount) {
      toast("تاریخچه‌ات از قبل خالی است.");
      return;
    }
    if (!window.confirm("تاریخچه‌ی پخش پاک شود؟")) return;
    clearHistory();
    setHistoryCount(0);
    toast.success("تاریخچه‌ی پخش پاک شد.");
  };

  const handleReset = () => {
    setPreferences(defaultPreferences);
    toast.success("تنظیمات به حالت پیش‌فرض برگشت.");
  };

  const btnPlain = `inline-flex items-center gap-2 border-4 px-5 py-2.5 text-sm font-black shadow-[4px_4px_0_#ec4899] transition hover:translate-x-[3px] hover:translate-y-[3px] hover:shadow-[1px_1px_0_#ec4899] ${bd} ${dark ? "bg-black text-white" : "bg-white text-black"
    }`;

  const enabledCount = Object.values(preferences).filter(Boolean).length;

  return (
    <div dir="rtl" className={`pb-16 ${dark ? "text-white" : "text-black"}`}>
      <Title
        tag="MAKE IT YOURS"
        words={["CONTROL", "ROOM"]}
        sub="ظاهر، اعلان‌ها و داده‌هایت را همین‌جا مثل میز میکس تنظیم کن. همه‌چیز خودکار ذخیره می‌شود."
        right={
          <AnimatePresence>
            {flash && (
              <motion.span
                initial={{ opacity: 0, scale: 0.7, rotate: -8 }}
                animate={{ opacity: 1, scale: 1, rotate: -3 }}
                exit={{ opacity: 0 }}
                className="flex items-center gap-2 border-4 border-black bg-pink-500 px-4 py-2 text-sm font-black text-black shadow-[4px_4px_0_#000]"
              >
                <FiCheck /> ذخیره شد
              </motion.span>
            )}
          </AnimatePresence>
        }
      />

      <div className="grid gap-8 lg:grid-cols-[320px_1fr]">
        {/* حساب */}
        <aside className="space-y-8 self-start lg:sticky lg:top-24">
          <motion.section
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            className={`relative border-4 p-6 ${bd} ${hard} ${panel}`}
          >
            <span className="absolute -top-4 right-5 -rotate-3 border-2 border-black bg-pink-500 px-3 py-1 text-[11px] font-black tracking-[3px] text-black">
              YOUR ACCOUNT
            </span>

            {user ? (
              <>
                <div className="mt-2 flex items-center gap-4">
                  <div className="h-16 w-16 shrink-0 overflow-hidden border-4 border-black bg-pink-500">
                    {user.profileImage ? (
                      <img src={user.profileImage} alt={user.name} className="h-full w-full object-cover" />
                    ) : (
                      <span className="flex h-full w-full items-center justify-center text-3xl font-black text-black">
                        {user.name?.[0]?.toUpperCase() ?? "M"}
                      </span>
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-lg font-black">{user.name}</p>
                    <p className={`truncate text-xs font-bold ${muted}`} dir="ltr">
                      {user.email}
                    </p>
                    <span className="mt-1 inline-block bg-black px-2 py-0.5 text-[10px] font-black tracking-[3px] text-pink-400">
                      {user.role === "admin" ? "ADMIN" : "MEMBER"}
                    </span>
                  </div>
                </div>

                <Link
                  to="/profile"
                  className="group mt-5 flex items-center justify-between border-4 border-black bg-pink-500 px-4 py-3 text-sm font-black text-black shadow-[4px_4px_0_#000] transition hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0_#000]"
                >
                  <span className="flex items-center gap-2">
                    <FiUser /> ویرایش پروفایل
                  </span>
                  <FiArrowLeft className="transition group-hover:-translate-x-1" />
                </Link>
              </>
            ) : (
              <>
                <p className={`mt-3 text-sm font-bold leading-7 ${muted}`}>
                  برای مدیریت حساب، اول وارد شو.
                </p>
                <Link
                  to="/login"
                  className="mt-4 inline-flex items-center gap-2 border-4 border-black bg-pink-500 px-5 py-2.5 text-sm font-black text-black shadow-[4px_4px_0_#000]"
                >
                  ورود <FiArrowLeft />
                </Link>
              </>
            )}
          </motion.section>

          {/* وضعیت */}
          <div className={`border-4 p-5 ${bd} ${panel}`}>
            <p className="text-[11px] font-black tracking-[4px] text-pink-500">STATUS</p>
            <div className="mt-3 space-y-2 text-sm font-bold">
              <div className="flex justify-between">
                <span className={muted}>حالت ظاهر</span>
                <b>{theme === "dark" ? "تاریک" : "روشن"}</b>
              </div>
              <div className="flex justify-between">
                <span className={muted}>اعلان‌های روشن</span>
                <b>{enabledCount} از ۳</b>
              </div>
              <div className="flex justify-between">
                <span className={muted}>تاریخچه‌ی پخش</span>
                <b>{historyCount} اهنگ</b>
              </div>
            </div>
          </div>
        </aside>


        <div className="space-y-10">
          {/* ظاهر */}
          <section>
            <h2 className="mb-5 flex items-center gap-3 text-2xl font-black">
              <span className="flex h-11 w-11 items-center justify-center border-4 border-black bg-pink-500 text-black">
                {theme === "dark" ? <FiMoon /> : <FiSun />}
              </span>
              ظاهر برنامه
            </h2>

            <div className="grid gap-6 sm:grid-cols-2">
              {(
                [
                  { id: "light" as const, title: "روشن", sub: "DAY MODE", icon: FiSun },
                  { id: "dark" as const, title: "تاریک", sub: "NIGHT MODE", icon: FiMoon },
                ]
              ).map((o) => {
                const active = theme === o.id;
                const night = o.id === "dark";
                return (
                  <motion.button
                    key={o.id}
                    type="button"
                    onClick={() => chooseTheme(o.id)}
                    whileHover={{ y: -4 }}
                    whileTap={{ scale: 0.98 }}
                    aria-pressed={active}
                    className={`relative border-4 p-4 text-right transition ${active
                        ? "border-pink-500 shadow-[8px_8px_0_#ec4899]"
                        : `${bd} shadow-[5px_5px_0_#000] opacity-90`
                      } ${panel}`}
                  >
                    {active && (
                      <span className="absolute -top-4 left-4 rotate-3 border-2 border-black bg-pink-500 px-2 py-0.5 text-[10px] font-black tracking-[3px] text-black">
                        ACTIVE
                      </span>
                    )}


                    <div
                      className={`mb-4 flex h-28 overflow-hidden border-2 border-black ${night ? "bg-[#0a0a0a]" : "bg-[#fff0f7]"
                        }`}
                    >
                      <div className={`w-1/4 ${night ? "bg-pink-500" : "bg-black"}`} />
                      <div className="flex-1 space-y-2 p-3">
                        <div className={`h-3 w-2/3 ${night ? "bg-white" : "bg-black"}`} />
                        <div className="h-3 w-1/2 bg-pink-500" />
                        <div className="flex gap-2 pt-1">
                          <div className={`h-9 w-9 border-2 border-black ${night ? "bg-neutral-700" : "bg-white"}`} />
                          <div className={`h-9 w-9 border-2 border-black ${night ? "bg-neutral-700" : "bg-white"}`} />
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-xl font-black">{o.title}</p>
                        <p className={`text-[10px] font-black tracking-[3px] ${muted}`}>{o.sub}</p>
                      </div>
                      <o.icon size={24} className="text-pink-500" />
                    </div>
                  </motion.button>
                );
              })}
            </div>
          </section>

          {/* اعلان‌ها */}
          <section>
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <h2 className="flex items-center gap-3 text-2xl font-black">
                <span className="flex h-11 w-11 items-center justify-center border-4 border-black bg-pink-500 text-black">
                  <FiBell />
                </span>
                اعلان‌ها
              </h2>
              <div className="flex gap-2">
                <button type="button" onClick={() => setAll(true)} className={btnPlain}>
                  همه روشن
                </button>
                <button type="button" onClick={() => setAll(false)} className={btnPlain}>
                  همه خاموش
                </button>
              </div>
            </div>

            <div className={`divide-y-4 border-4 ${bd} ${hard} ${panel} ${dark ? "divide-white" : "divide-black"}`}>
              {prefItems.map((p) => (
                <div key={p.key} className="flex items-center gap-4 p-5">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center border-4 border-black bg-pink-500 text-xl text-black">
                    <p.icon />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-base font-black">{p.title}</p>
                    <p className={`text-xs font-bold leading-6 ${muted}`}>{p.desc}</p>
                  </div>
                  <Switch on={preferences[p.key]} onChange={() => toggle(p.key)} label={p.title} />
                </div>
              ))}
            </div>
          </section>

          {/* داده‌ها */}
          <section>
            <h2 className="mb-5 flex items-center gap-3 text-2xl font-black">
              <span className="flex h-11 w-11 items-center justify-center border-4 border-black bg-pink-500 text-black">
                <FiShield />
              </span>
              داده‌ها و حریم خصوصی
            </h2>

            <div className="grid gap-6 sm:grid-cols-2">
              <div className={`border-4 p-5 ${bd} ${panel}`}>
                <p className="text-lg font-black">تاریخچه‌ی پخش</p>
                <p className={`mt-1 text-xs font-bold leading-6 ${muted}`}>
                  لیست اهنگ‌هایی که روی این مرورگر گوش داده‌ای ({historyCount} مورد).
                </p>
                <button type="button" onClick={handleClearHistory} className={`${btnPlain} mt-4`}>
                  <FiTrash2 /> پاک‌کردن تاریخچه
                </button>
              </div>

              <div className={`border-4 p-5 ${bd} ${panel}`}>
                <p className="text-lg font-black">بازنشانی تنظیمات</p>
                <p className={`mt-1 text-xs font-bold leading-6 ${muted}`}>
                  همه‌ی اعلان‌ها به حالت پیش‌فرض (روشن) برمی‌گردند.
                </p>
                <button type="button" onClick={handleReset} className={`${btnPlain} mt-4`}>
                  <FiRotateCcw /> بازنشانی
                </button>
              </div>
            </div>

            <p className={`mt-5 text-xs font-bold ${muted}`}>
              ✦ تنظیمات روی همین مرورگر ذخیره می‌شود و با پاک‌کردن اطلاعات مرورگر از بین می‌رود.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}