import { NavLink, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  FiDisc,
  FiHeart,
  FiHome,
  FiMusic,
  FiSettings,
  FiClock,
  FiUser,
  FiX,
  FiSun,
  FiMoon,
  FiLogOut,
  FiLogIn,
  FiUserPlus,
  FiShield,
  FiChevronRight,
  FiChevronLeft,
} from "react-icons/fi";

import { useTheme } from "../../context/ThemeContext";
import { useAuthStore } from "../../store/authStore";

interface SideBarProps {
  mobileOpen: boolean;
  onClose: () => void;
  collapsed: boolean;
  onToggle: () => void;
}

const mainLinks = [
  { title: "خانه", path: "/", icon: FiHome },
  { title: "البوم‌ها", path: "/newalbum", icon: FiDisc },
];

const libraryLinks = [
  { title: "پلی‌لیست‌های من", path: "/playlists", icon: FiMusic },
  { title: "علاقه‌مندی‌ها", path: "/favorites", icon: FiHeart },
  { title: "تاریخچه پخش", path: "/history", icon: FiClock },
];

export default function SideBar({
  mobileOpen,
  onClose,
  collapsed,
  onToggle,
}: SideBarProps) {
  const { theme, toggleTheme } = useTheme();
  const dark = theme === "dark";
  const navigate = useNavigate();

  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const isAdmin = user?.role === "admin";

  // رنگ‌ها: تاریک = سایدبار صورتی | روشن = سایدبار مشکی
  const shell = dark
    ? "bg-pink-500 text-black border-black"
    : "bg-[#0b0b0b] text-white border-pink-500";
  const activeBox = dark
    ? "bg-black text-pink-400 border-black shadow-[4px_4px_0_#fff]"
    : "bg-pink-500 text-black border-pink-500 shadow-[4px_4px_0_#fff]";
  const idleBox = dark
    ? "border-transparent hover:border-black hover:shadow-[3px_3px_0_#000]"
    : "border-transparent hover:border-pink-500 hover:shadow-[3px_3px_0_#ec4899]";
  const chipBtn = dark
    ? "border-black bg-pink-400 hover:bg-black hover:text-pink-400"
    : "border-pink-500 bg-white/5 hover:bg-pink-500 hover:text-black";

  const go = (to: string) => {
    onClose();
    navigate(to);
  };

  const handleLogout = () => {
    logout();
    onClose();
    navigate("/login", { replace: true });
  };

  const renderItem = (
    l: (typeof mainLinks)[number],
    i: number
  ) => {
    const Icon = l.icon;
    return (
      <NavLink
        key={l.path}
        to={l.path}
        end={l.path === "/"}
        onClick={onClose}
        title={collapsed ? l.title : undefined}
        className="group block"
      >
        {({ isActive }) =>
          collapsed ? (
            <div className="hidden justify-center py-1 lg:flex">
              <span
                className={`flex h-12 w-12 items-center justify-center rounded-xl border-2 transition ${isActive ? activeBox : idleBox
                  }`}
              >
                <Icon size={20} />
              </span>
            </div>
          ) : (
            <div
              className={`flex items-center gap-3 rounded-xl border-2 px-4 py-3 transition-all duration-200 ${isActive ? `${activeBox} -rotate-1` : idleBox
                }`}
            >
              <span className="text-[10px] font-black tabular-nums opacity-60">
                {String(i + 1).padStart(2, "0")}
              </span>
              <span className="flex-1 whitespace-nowrap text-[17px] font-black leading-none transition-transform duration-200 group-hover:-translate-x-1">
                {l.title}
              </span>
              <Icon
                size={18}
                className="transition-transform duration-300 group-hover:rotate-12 group-hover:scale-125"
              />
            </div>
          )
        }
      </NavLink>
    );
  };

  const tag = (text: string) =>
    collapsed ? (
      <div className="mx-auto my-2 hidden h-[3px] w-7 bg-current opacity-40 lg:block" />
    ) : (
      <p className="mb-2 mt-5 text-[11px] font-black tracking-[5px] opacity-70">
        {text}
      </p>
    );

  /* کلید روز/شب به شکل کشویی */
  const ThemeSwitch = (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label="تغییر حالت تاریک/روشن"
      className={`relative flex h-10 items-center rounded-full border-2 border-current px-1 ${collapsed ? "lg:w-12 lg:justify-center" : "w-full"
        }`}
    >
      <motion.span
        layout
        transition={{ type: "spring", stiffness: 500, damping: 30 }}
        style={{ marginInlineStart: dark && !collapsed ? "auto" : 0 }}
        className={`z-10 flex h-7 w-7 items-center justify-center rounded-full ${dark ? "bg-black text-pink-400" : "bg-pink-500 text-black"
          }`}
      >
        {dark ? <FiMoon size={14} /> : <FiSun size={14} />}
      </motion.span>
      {!collapsed && (
        <span
          className={`absolute text-[10px] font-black tracking-[3px] ${dark ? "right-4" : "left-4"
            }`}
        >
          {dark ? "NIGHT" : "DAY"}
        </span>
      )}
    </button>
  );

  const iconBtn = (
    onClick: () => void,
    icon: React.ReactNode,
    label: string
  ) => (
    <button
      type="button"
      onClick={onClick}
      title={label}
      aria-label={label}
      className={`flex h-10 items-center justify-center gap-1.5 rounded-xl border-2 text-[12px] font-black transition active:translate-y-0.5 ${chipBtn} ${collapsed ? "lg:w-12" : "flex-1"
        }`}
    >
      {icon}
      <span className={collapsed ? "lg:hidden" : ""}>{label}</span>
    </button>
  );

  return (
    <>
      <style>{`@keyframes ringspin { to { transform: rotate(360deg); } }`}</style>

      {/* موبایل */}
      <button
        type="button"
        aria-label="بستن منو"
        onClick={onClose}
        className={`fixed inset-0 z-40 bg-black/80 transition-opacity duration-300 lg:hidden ${mobileOpen
          ? "pointer-events-auto opacity-100"
          : "pointer-events-none opacity-0"
          }`}
      />

      <aside
        aria-label="منوی اصلی"
        className={`fixed right-0 top-0 z-50 flex h-dvh flex-col border-l-4 transition-[width,transform] duration-300 ease-in-out ${shell} ${collapsed ? "lg:w-[82px]" : "lg:w-[255px]"
          } w-[min(82vw,280px)] sm:w-[255px] ${mobileOpen ? "translate-x-0" : "translate-x-full lg:translate-x-0"
          }`}
      >
        {/* جمع/باز */}
        <button
          type="button"
          onClick={onToggle}
          aria-label={collapsed ? "باز کردن سایدبار" : "جمع کردن سایدبار"}
          className={`absolute -left-[22px] top-1/2 z-[60] hidden h-16 w-5 -translate-y-1/2 items-center justify-center rounded-l-lg border-2 border-r-0 lg:flex ${dark ? "border-black bg-black text-pink-400" : "border-pink-500 bg-pink-500 text-black"
            }`}
        >
          {collapsed ? <FiChevronLeft size={14} /> : <FiChevronRight size={14} />}
        </button>

        <button
          type="button"
          onClick={onClose}
          aria-label="بستن منو"
          className="absolute left-3 top-3 rounded-lg p-2 lg:hidden"
        >
          <FiX size={20} />
        </button>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pb-4 pt-5 [scrollbar-width:none]">
          {/* کارت پروفایل (بالای منو) */}
          {user ? (
            <div>
              <div className={`flex items-center gap-3 ${collapsed ? "lg:flex-col" : ""}`}>
                <div
                  className={`relative shrink-0 ${collapsed ? "lg:h-14 lg:w-14" : ""
                    } h-[84px] w-[84px]`}
                >
                  {!collapsed && (
                    <svg
                      viewBox="0 0 100 100"
                      className="absolute inset-0"
                      style={{ animation: "ringspin 16s linear infinite" }}
                    >
                      <defs>
                        <path
                          id="mring"
                          d="M50,50 m-43,0 a43,43 0 1,1 86,0 a43,43 0 1,1 -86,0"
                        />
                      </defs>
                      <text
                        fontSize="9.6"
                        fontWeight="900"
                        letterSpacing="2.2"
                        fill="currentColor"
                      >
                        <textPath href="#mring">
                          MUSICA ✦ MEMBER ✦ MUSICA ✦ MEMBER ✦
                        </textPath>
                      </text>
                    </svg>
                  )}
                  <div
                    className={`absolute overflow-hidden rounded-full border-2 border-current ${collapsed ? "inset-0" : "inset-[17%]"
                      }`}
                  >
                    {user.profileImage ? (
                      <img
                        src={user.profileImage}
                        alt={user.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span
                        className={`flex h-full w-full items-center justify-center text-xl font-black ${dark ? "bg-black text-pink-400" : "bg-pink-500 text-black"
                          }`}
                      >
                        {user.name?.[0]?.toUpperCase() ?? "M"}
                      </span>
                    )}
                  </div>
                </div>

                {!collapsed && (
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-lg font-black leading-tight">
                      {user.name}
                    </p>
                    <span
                      className={`mt-1 inline-block rounded px-2 py-0.5 text-[9px] font-black tracking-[3px] ${dark ? "bg-black text-pink-400" : "bg-pink-500 text-black"
                        }`}
                    >
                      {isAdmin ? "ADMIN" : "MEMBER"}
                    </span>
                  </div>
                )}
              </div>

              <div
                className={`mt-4 flex gap-2 ${collapsed ? "lg:flex-col lg:items-center" : "flex-wrap"
                  }`}
              >
                {iconBtn(
                  () => go(isAdmin ? "/admin/profile" : "/profile"),
                  <FiUser size={15} />,
                  "پروفایل"
                )}
                {iconBtn(() => go("/settings"), <FiSettings size={15} />, "تنظیمات")}
                {isAdmin &&
                  iconBtn(() => go("/admin"), <FiShield size={15} />, "مدیریت")}
              </div>
            </div>
          ) : (
            <div className={`flex gap-2 ${collapsed ? "lg:flex-col lg:items-center" : ""}`}>
              {iconBtn(() => go("/login"), <FiLogIn size={15} />, "ورود")}
              {iconBtn(() => go("/register"), <FiUserPlus size={15} />, "عضویت")}
            </div>
          )}

          <div className={`mt-3 flex gap-2 ${collapsed ? "lg:flex-col lg:items-center" : ""}`}>
            <div className={collapsed ? "" : "flex-1"}>{ThemeSwitch}</div>
            {user &&
              (collapsed ? (
                <button
                  onClick={handleLogout}
                  title="خروج"
                  aria-label="خروج"
                  className={`hidden h-10 w-12 items-center justify-center rounded-xl border-2 lg:flex ${chipBtn}`}
                >
                  <FiLogOut size={16} />
                </button>
              ) : (
                <button
                  onClick={handleLogout}
                  title="خروج"
                  aria-label="خروج"
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 ${chipBtn}`}
                >
                  <FiLogOut size={16} />
                </button>
              ))}
          </div>

          <div className="my-4 h-[3px] bg-current opacity-30" />

          {/* ایتم‌های منو */}
          {tag("EXPLORE")}
          <nav className="space-y-2">{mainLinks.map((l, i) => renderItem(l, i))}</nav>

          {tag("MY STUFF")}
          <nav className="space-y-2">
            {libraryLinks.map((l, i) => renderItem(l, i + mainLinks.length))}
          </nav>
        </div>

        {!collapsed && (
          <p className="shrink-0 border-t-2 border-current/30 py-3 text-center text-[10px] font-black tracking-[5px] opacity-70">

          </p>
        )}
      </aside>
    </>
  );
}