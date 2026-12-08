import { FiMenu } from "react-icons/fi";

import { useTheme } from "../../context/ThemeContext";

interface NavbarProps {
  onMenuClick: () => void;
}

export default function Navbar({ onMenuClick }: NavbarProps) {
  const { theme } = useTheme();
  const dark = theme === "dark";

  return (
    <header className="sticky top-0 z-30 flex items-center gap-3 px-3 py-3 sm:px-6 lg:hidden">
      <button
        type="button"
        onClick={onMenuClick}
        aria-label="باز کردن منو"
        className={`flex h-11 w-11 items-center justify-center border-2 shadow-[4px_4px_0_#ec4899] transition-all hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0_#ec4899] ${dark ? "border-white bg-black text-white" : "border-black bg-white text-black"
          }`}
      >
        <FiMenu size={20} />
      </button>

      <span className="text-xl font-black">
        Music<span className="text-pink-500">a</span>
      </span>
    </header>
  );
}