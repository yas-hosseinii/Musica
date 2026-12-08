import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  FiEye,
  FiEyeOff,
  FiAlertCircle,
  FiCheckCircle,
  FiArrowLeft,
  FiMail,
  FiUser,
  FiShield,
} from "react-icons/fi";

import { requestLoginCode, verifyLoginCode } from "../services/authService";
import { userApi } from "../services/api";
import { useAuthStore } from "../store/authStore";
import { useTheme } from "../context/ThemeContext";
import { Tape } from "../components/ui/Brutal";

type Mode = "user" | "admin";
type Step = "credentials" | "code";
type RouteState = { message?: string; email?: string } | null;

function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const routeState = location.state as RouteState;

  const setAuth = useAuthStore((s) => s.setAuth);
  const { theme } = useTheme();
  const dark = theme === "dark";

  const [mode, setMode] = useState<Mode>("user");
  const [step, setStep] = useState<Step>("credentials");
  const [email, setEmail] = useState(routeState?.email ?? "");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [code, setCode] = useState("");
  const [devCode, setDevCode] = useState("");
  const [cooldown, setCooldown] = useState(0);
  const [loading, setLoading] = useState(false);
  const [focus, setFocus] = useState(false);
  const [error, setError] = useState("");
  const verifying = useRef(false);

  const isAdmin = mode === "admin";

  // شمارش معکوس ارسال مجدد
  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const errorText = (err: any, fallback: string) =>
    err.response?.data?.message ||
    (err.request
      ? `به سرور وصل نشد (${userApi.defaults.baseURL}). user-service را اجرا کن.`
      : fallback);

  const switchMode = (m: Mode) => {
    if (m === mode) return;
    setMode(m);
    setError("");
    setPassword("");
  };

  /* مرحله ۱: رمز را بفرست، کد به ایمیل می‌رود */
  const sendCode = async () => {
    try {
      setLoading(true);
      setError("");

      const res = await requestLoginCode({
        email: email.trim(),
        password,
        mode,
      });

      setDevCode(res.devCode ?? "");
      setCode("");
      setCooldown(60); setStep("code");
    } catch (err: any) {
      setError(errorText(err, "ورود انجام نشد."));
    } finally {
      setLoading(false);
    }
  };

  const handleCredentials = (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    sendCode();
  };

  /* مرحله ۲: کد را تایید کن */
  const verify = async (value: string) => {
    if (verifying.current || loading) return;

    if (!/^\d{6}$/.test(value)) {
      setError("کد ۶ رقمی را کامل وارد کن.");
      return;
    }

    verifying.current = true;

    try {
      setLoading(true);
      setError("");

      const response = await verifyLoginCode({ email: email.trim(), code: value });

      setAuth(response.user, response.token);
      navigate(response.user.role === "admin" ? "/admin" : "/profile", {
        replace: true,
      });
    } catch (err: any) {
      setError(errorText(err, "تایید کد انجام نشد."));
      setCode("");
    } finally {
      verifying.current = false;
      setLoading(false);
    }
  };

  const handleCodeChange = (raw: string) => {
    const v = raw.replace(/\D/g, "").slice(0, 6);
    setCode(v);
    if (v.length === 6) verify(v);
  };

  const backToCredentials = () => {
    setStep("credentials");
    setCode("");
    setError("");
    setDevCode("");
  };

  const needle = loading || focus || step === "code";
  const speed = loading ? "0.7s" : step === "code" ? "2.2s" : focus ? "2.2s" : "7s";

  const input =
    "w-full border-4 border-black bg-white px-4 py-3 text-sm font-bold text-black outline-none transition placeholder:text-black/40 focus:translate-x-[2px] focus:translate-y-[2px] shadow-[4px_4px_0_#000] focus:shadow-[2px_2px_0_#000]";

  return (
    <div
      dir="rtl"
      className={`relative min-h-dvh overflow-hidden ${dark ? "text-white" : "text-black"}`}
      style={{ background: dark ? "#0a0a0a" : "#fff0f7" }}
    >
      <style>{`@keyframes lp { to { transform: rotate(360deg); } }`}</style>

      <div className="pt-6">
        <Tape text="WELCOME BACK ✦ MUSICA" rotate={-1} />
      </div>

      <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-10 lg:grid-cols-2">
        {/* فرم */}
        <motion.div
          initial={{ opacity: 0, y: 60, rotate: 2 }}
          animate={{ opacity: 1, y: 0, rotate: 0 }}
          transition={{ type: "spring", stiffness: 110, damping: 14 }}
          className={`relative z-10 border-4 border-black p-7 text-black sm:p-9 ${dark
            ? "bg-pink-500 shadow-[10px_10px_0_#fff]"
            : "bg-white shadow-[10px_10px_0_#ec4899]"
            }`}
        >
          <p className="mb-2 inline-block -rotate-2 border-2 border-black bg-black px-3 py-1 text-[11px] font-black tracking-[4px] text-pink-400">
            {step === "code" ? "EMAIL VERIFICATION" : "MEMBERS ENTRANCE"}
          </p>

          <h1 dir="ltr" className="text-6xl font-black leading-[0.9] tracking-tighter sm:text-7xl">
            {step === "code" ? (
              <>
                VER<span className="text-pink-500" style={{ textShadow: "3px 3px 0 #000" }}>IFY</span>
              </>
            ) : (
              <>
                LOG<span className="text-pink-500" style={{ textShadow: "3px 3px 0 #000" }}>IN</span>
              </>
            )}
          </h1>

          <AnimatePresence>
            {routeState?.message && !error && step === "credentials" && (
              <motion.div
                key="ok"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="mt-5 flex items-center gap-2 border-4 border-black bg-white p-3 text-sm font-black"
              >
                <FiCheckCircle className="shrink-0 text-green-600" />
                {routeState.message}
              </motion.div>
            )}
            {error && (
              <motion.div
                key={error}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1, x: [0, -10, 10, -8, 8, 0] }}
                exit={{ opacity: 0 }}
                className="mt-5 flex items-center gap-2 border-4 border-black bg-red-500 p-3 text-sm font-black text-white"
              >
                <FiAlertCircle className="shrink-0" />
                {error}
              </motion.div>
            )}
          </AnimatePresence>

          {/* مرحله ۱ */}
          {step === "credentials" && (
            <form onSubmit={handleCredentials}>
              <div
                role="tablist"
                className="relative my-6 grid grid-cols-2 border-4 border-black bg-white p-1"
              >
                <motion.span
                  aria-hidden
                  animate={{ x: isAdmin ? "-100%" : "0%" }}
                  transition={{ type: "spring", stiffness: 380, damping: 30 }}
                  className="absolute bottom-1 right-1 top-1 bg-black"
                  style={{ width: "calc(50% - 4px)" }}
                />

                {[
                  { k: "user" as Mode, t: "ورود کاربر", icon: FiUser },
                  { k: "admin" as Mode, t: "ورود مدیر", icon: FiShield },
                ].map((m) => (
                  <button
                    key={m.k}
                    type="button"
                    role="tab"
                    aria-selected={mode === m.k}
                    onClick={() => switchMode(m.k)}
                    className={`relative z-10 flex items-center justify-center gap-2 py-3 text-sm font-black transition-colors ${mode === m.k ? "text-pink-400" : "text-black"
                      }`}
                  >
                    <m.icon size={17} />
                    {m.t}
                  </button>
                ))}
              </div>

              {isAdmin && (
                <p className="mb-4 border-2 border-dashed border-black p-3 text-xs font-bold leading-6">
                  ایمیل خودت را بنویس و <b>رمز مشترک مدیران</b> را وارد کن. بعد کد تایید به ایمیل خودت می‌رسد.
                </p>
              )}

              <label htmlFor="login-email" className="mb-1 block text-xs font-black tracking-widest">
                ایمیل
              </label>
              <input
                id="login-email"
                type="email"
                required
                dir="ltr"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onFocus={() => setFocus(true)}
                onBlur={() => setFocus(false)}
                placeholder="you@example.com"
                className={input}
              />

              <label htmlFor="login-pass" className="mb-1 mt-5 block text-xs font-black tracking-widest">
                {isAdmin ? "رمز مدیریت" : "رمز عبور"}
              </label>
              <div className="relative">
                <input
                  id="login-pass"
                  type={show ? "text" : "password"}
                  required
                  dir="ltr"
                  autoComplete={isAdmin ? "off" : "current-password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onFocus={() => setFocus(true)}
                  onBlur={() => setFocus(false)}
                  placeholder="••••••••"
                  className={`${input} pl-12`}
                />
                <button
                  type="button"
                  onClick={() => setShow((v) => !v)}
                  aria-label="نمایش رمز"
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-black"
                >
                  {show ? <FiEyeOff /> : <FiEye />}
                </button>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="group mt-7 flex w-full items-center justify-center gap-3 border-4 border-black bg-black py-4 text-base font-black text-pink-400 shadow-[6px_6px_0_#ec4899] transition hover:translate-x-1 hover:translate-y-1 hover:shadow-[2px_2px_0_#ec4899] disabled:opacity-60"
              >
                {loading ? "در حال ارسال کد…" : "ارسال کد به ایمیل"}
                <FiMail className="transition group-hover:scale-125" />
              </button>

              <p className="mt-6 text-center text-sm font-bold">
                کارت عضویت نداری؟{" "}
                <Link
                  to="/register"
                  className="underline decoration-4 underline-offset-4 hover:text-pink-600"
                >
                  همین حالا بگیر
                </Link>
              </p>
            </form>
          )}

          {/* ===== مرحله ۲ ===== */}
          {step === "code" && (
            <div className="mt-6">
              <p className="text-sm font-bold leading-7">
                کد ۶ رقمی به <b dir="ltr">{email}</b> ارسال شد. کد را وارد کن تا وارد شوی.
              </p>

              {devCode && (
                <p className="mt-3 border-2 border-dashed border-black bg-white p-2 text-center text-xs font-black">
                  حالت توسعه (SMTP تنظیم نیست) — کد: <span dir="ltr" className="text-base tracking-[4px]">{devCode}</span>
                </p>
              )}

              <input
                autoFocus
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                dir="ltr"
                value={code}
                onChange={(e) => handleCodeChange(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && verify(code)}
                placeholder="······"
                aria-label="کد تایید"
                className={`${input} mt-5 text-center text-4xl tracking-[14px]`}
              />

              <button
                type="button"
                onClick={() => verify(code)}
                disabled={loading || code.length !== 6}
                className="group mt-6 flex w-full items-center justify-center gap-3 border-4 border-black bg-black py-4 text-base font-black text-pink-400 shadow-[6px_6px_0_#ec4899] transition hover:translate-x-1 hover:translate-y-1 hover:shadow-[2px_2px_0_#ec4899] disabled:opacity-60"
              >
                {loading ? "در حال بررسی…" : isAdmin ? "تایید و ورود مدیر" : "تایید و ورود"}
                <FiArrowLeft className="transition group-hover:-translate-x-1" />
              </button>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-sm font-black">
                <button
                  type="button"
                  onClick={sendCode}
                  disabled={cooldown > 0 || loading}
                  className="underline decoration-4 underline-offset-4 disabled:no-underline disabled:opacity-50"
                >
                  {cooldown > 0 ? `ارسال دوباره (${cooldown})` : "ارسال دوباره کد"}
                </button>
                <button
                  type="button"
                  onClick={backToCredentials}
                  className="underline decoration-4 underline-offset-4"
                >
                  تغییر ایمیل
                </button>
              </div>
            </div>
          )}
        </motion.div>


        <motion.div
          initial={{ opacity: 0, x: -80 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ type: "spring", stiffness: 70, damping: 14, delay: 0.1 }}
          className="pointer-events-none relative mx-auto aspect-square w-full max-w-[480px]"
        >
          <div className="absolute inset-0 rotate-2 border-4 border-black bg-pink-500 shadow-[12px_12px_0_#000]" />

          <div
            className="absolute inset-[9%] rounded-full border-4 border-black"
            style={{
              animation: `lp ${speed} linear infinite`,
              background: "repeating-radial-gradient(circle,#0a0a0a 0 2px,#1d1d1d 3px 4px)",
            }}
          >
            <div className="absolute inset-[33%] flex items-center justify-center rounded-full border-4 border-black bg-pink-500">
              <span className="text-[11px] font-black tracking-widest text-black">MUSICA</span>
            </div>
            <div className="absolute inset-[48.5%] rounded-full bg-black" />
          </div>

          <motion.div
            animate={{ rotate: needle ? 24 : -4 }}
            transition={{ type: "spring", stiffness: 60, damping: 12 }}
            className="absolute right-[7%] top-[6%] h-[58%] w-5 origin-top"
          >
            <div className="mx-auto h-full w-2.5 rounded-full border-2 border-black bg-white" />
            <div className="absolute -bottom-2 left-0 h-7 w-5 rounded-sm border-4 border-black bg-black" />
            <div className="absolute -top-3 left-1/2 h-9 w-9 -translate-x-1/2 rounded-full border-4 border-black bg-neutral-200" />
          </motion.div>

          <p className="absolute bottom-3 left-5 text-[10px] font-black tracking-[4px] text-black">
            MUSICA ✦ HI-FI STEREO
          </p>
        </motion.div>
      </div>

      <div className="pb-6">
        <Tape text="AFTER DARK ✦ LISTEN LOUD" rotate={1} solid={false} />
      </div>
    </div>
  );
}

export default Login;