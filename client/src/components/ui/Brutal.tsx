import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { FiHeadphones } from "react-icons/fi";

import { useTheme } from "../../context/ThemeContext";

export function usePalette() {
  const { theme } = useTheme();
  const dark = theme === "dark";
  return {
    dark,
    ink: dark ? "#fff" : "#000",
    bd: dark ? "border-white" : "border-black",
    hard: dark ? "shadow-[6px_6px_0_#ec4899]" : "shadow-[6px_6px_0_#000]",
    text: dark ? "text-white" : "text-black",
    panel: dark ? "bg-black" : "bg-white",
    muted: dark ? "text-neutral-400" : "text-neutral-600",
  };
}

export function Pic({
  src,
  alt,
  className = "",
}: {
  src?: string;
  alt: string;
  className?: string;
}) {
  return src ? (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      draggable={false}
      className={`h-full w-full object-cover ${className}`}
    />
  ) : (
    <div
      className={`flex h-full w-full items-center justify-center bg-gradient-to-br from-pink-500 to-black text-white/80 ${className}`}
    >
      <FiHeadphones className="text-3xl" />
    </div>
  );
}

/* نوار کج با متن متحرک */
export function Tape({
  text,
  rotate = 0,
  solid = true,
}: {
  text: string;
  rotate?: number;
  solid?: boolean;
}) {
  const { dark } = usePalette();
  return (
    <div
      dir="ltr"
      className={`my-2 border-y-4 py-2 text-center text-sm font-black tracking-[6px] sm:text-base ${solid
          ? "border-black bg-pink-500 text-black"
          : dark
            ? "border-pink-500 bg-black text-pink-400"
            : "border-black bg-white text-black"
        }`}
      style={{ transform: `rotate(${rotate}deg)` }}
    >
      {text}
    </div>
  );
}

/* تیتر بزرگ صفحه */
export function Title({
  tag,
  words,
  sub,
  right,
}: {
  tag: string;
  words: [string, string];
  sub?: string;
  right?: ReactNode;
}) {
  const { ink, muted } = usePalette();
  return (
    <header className="relative mb-8 flex flex-wrap items-end justify-between gap-6">
      <div>
        <motion.span
          initial={{ opacity: 0, x: 40 }}
          animate={{ opacity: 1, x: 0 }}
          className="mb-3 inline-block -rotate-2 border-2 border-black bg-pink-500 px-3 py-1 text-xs font-black tracking-[4px] text-black"
        >
          {tag}
        </motion.span>

        <h1
          dir="ltr"
          className="font-black leading-[0.85] tracking-tighter"
          style={{ fontSize: "clamp(3.2rem, 10vw, 8rem)" }}
        >
          <motion.span
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: "spring", stiffness: 150, damping: 14 }}
            className="block"
            style={{ color: "transparent", WebkitTextStroke: `3px ${ink}` }}
          >
            {words[0]}
          </motion.span>
          <motion.span
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.12, type: "spring", stiffness: 150, damping: 14 }}
            className="block text-pink-500"
            style={{ textShadow: `5px 5px 0 ${ink}` }}
          >
            {words[1]}
          </motion.span>
        </h1>

        {sub && <p className={`mt-4 max-w-md text-sm font-bold leading-7 ${muted}`}>{sub}</p>}
      </div>
      {right}
    </header>
  );
}

/* صفحه‌ی خالی / نیاز به ورود */
export function Empty({
  icon,
  title,
  text,
  to,
  cta,
}: {
  icon: ReactNode;
  title: string;
  text: string;
  to?: string;
  cta?: string;
}) {
  const { bd, hard, panel, muted } = usePalette();
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.92, rotate: -2 }}
      animate={{ opacity: 1, scale: 1, rotate: -1 }}
      className={`mx-auto my-10 max-w-lg border-4 p-10 text-center ${bd} ${hard} ${panel}`}
    >
      <motion.div
        animate={{ y: [0, -10, 0], rotate: [-6, 6, -6] }}
        transition={{ duration: 3.5, repeat: Infinity }}
        className="mx-auto mb-5 flex h-24 w-24 items-center justify-center rounded-full border-4 border-black bg-pink-500 text-4xl text-black"
      >
        {icon}
      </motion.div>
      <h2 className="text-3xl font-black">{title}</h2>
      <p className={`mt-3 text-sm font-bold leading-7 ${muted}`}>{text}</p>
      {to && cta && (
        <Link
          to={to}
          className="mt-6 inline-block border-4 border-black bg-pink-500 px-8 py-3 text-sm font-black text-black shadow-[5px_5px_0_#fff] transition hover:translate-x-1 hover:translate-y-1 hover:shadow-[2px_2px_0_#fff]"
        >
          {cta}
        </Link>
      )}
    </motion.div>
  );
}

/* دکمه‌ی بروتال */
export function BrutalBtn({
  children,
  onClick,
  disabled,
  solid = true,
}: {
  children: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  solid?: boolean;
}) {
  const { dark } = usePalette();
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`flex items-center gap-2 border-4 px-5 py-2.5 text-sm font-black transition hover:translate-x-[3px] hover:translate-y-[3px] disabled:opacity-50 ${solid
          ? "border-black bg-pink-500 text-black shadow-[5px_5px_0_#000] hover:shadow-[2px_2px_0_#000]"
          : dark
            ? "border-white bg-black text-white shadow-[5px_5px_0_#ec4899] hover:shadow-[2px_2px_0_#ec4899]"
            : "border-black bg-white text-black shadow-[5px_5px_0_#ec4899] hover:shadow-[2px_2px_0_#ec4899]"
        }`}
    >
      {children}
    </button>
  );
}