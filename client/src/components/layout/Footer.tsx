import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { FiArrowUp, FiMail, FiInstagram } from "react-icons/fi";

import { useTheme } from "../../context/ThemeContext";

const links = [
  { t: "خانه", to: "/" },
  { t: "البوم‌های تازه", to: "/newalbum" },
  { t: "پلی‌لیست‌ها", to: "/playlists" },
  { t: "علاقه‌مندی‌ها", to: "/favorites" },
  { t: "تاریخچه", to: "/history" },
  { t: "پروفایل", to: "/profile" },
];

export default function Footer() {
  const { theme } = useTheme();
  const dark = theme === "dark";
  const stroke = dark ? "#ec4899" : "#000";

  return (
    <footer
      dir="rtl"
      className={`relative mt-16 overflow-hidden border-t-4 ${dark ? "border-pink-500 bg-black text-white" : "border-black bg-pink-100 text-black"
        }`}
    >
      {/* نوار کج بالای فوتر */}
      <div
        dir="ltr"
        className="border-b-4 border-inherit bg-pink-500 py-2 text-center text-sm font-black tracking-[6px] text-black"
      >

      </div>

      <div className="mx-auto grid max-w-[1280px] gap-10 px-6 pb-6 pt-12 md:grid-cols-[1.2fr_1fr_auto]">
        <div>
          <h3 className="text-3xl font-black leading-tight sm:text-4xl">
            <br />
            <span className="text-pink-500">Musica</span>
          </h3>
          <div className="mt-6 flex gap-3">
            <a
              href="mailto:support@musica.com"
              aria-label="ایمیل"
              className={`flex h-12 w-12 items-center justify-center rounded-xl border-2 transition hover:-translate-y-1 ${dark
                ? "border-white shadow-[4px_4px_0_#ec4899]"
                : "border-black bg-white shadow-[4px_4px_0_#000]"
                }`}
            >
              <FiMail />
            </a>
            <a
              href="#"
              aria-label="اینستاگرام"
              className={`flex h-12 w-12 items-center justify-center rounded-xl border-2 transition hover:-translate-y-1 ${dark
                ? "border-white shadow-[4px_4px_0_#ec4899]"
                : "border-black bg-white shadow-[4px_4px_0_#000]"
                }`}
            >
              <FiInstagram />
            </a>
          </div>
        </div>

        <nav className="grid grid-cols-2 gap-x-6 gap-y-2 self-start">
          {links.map((l) => (
            <Link
              key={l.to + l.t}
              to={l.to}
              className="group relative w-fit text-base font-black"
            >
              {l.t}
              <span className="absolute -bottom-0.5 right-0 h-[3px] w-0 bg-pink-500 transition-all duration-300 group-hover:w-full" />
            </Link>
          ))}
        </nav>

        <button
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          aria-label="برگشت به بالا"
          className="group flex h-24 w-24 items-center justify-center self-start rounded-full border-4 border-black bg-pink-500 text-black shadow-[6px_6px_0_#fff] transition hover:translate-x-1 hover:translate-y-1 hover:shadow-[2px_2px_0_#fff] md:justify-self-end"
        >
          <FiArrowUp
            size={34}
            className="transition-transform duration-300 group-hover:-translate-y-1.5"
          />
        </button>
      </div>

      {/* اسم غول‌پیکر */}
      <div
        dir="ltr"
        className="flex select-none justify-center overflow-hidden px-2 leading-none"
        style={{ height: "clamp(4rem, 15vw, 13rem)" }}
      >
        {"MUSICA".split("").map((c, i) => (
          <motion.span
            key={i}
            whileHover={{
              y: -28,
              color: "#ec4899",
            }}
            transition={{ type: "spring", stiffness: 400, damping: 14 }}
            className="cursor-default font-black"
            style={{
              fontSize: "clamp(5rem, 19vw, 17rem)",
              lineHeight: 0.85,
              color: "transparent",
              WebkitTextStroke: `3px ${stroke}`,
            }}
          >
            {c}
          </motion.span>
        ))}
      </div>

      <p
        className={`border-t-4 py-3 text-center text-[11px] font-black tracking-[4px] ${dark ? "border-pink-500" : "border-black"
          }`}
      >
      </p>
    </footer>
  );
}