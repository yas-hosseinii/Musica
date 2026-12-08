import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { FiArrowLeft, FiArrowRight, FiAlertCircle } from "react-icons/fi";

import { registerUser } from "../services/authService";
import { userApi } from "../services/api";
import { useTheme } from "../context/ThemeContext";
import { Tape } from "../components/ui/Brutal";

type FieldKey = "name" | "email" | "password" | "confirm";

const steps: {
  key: FieldKey;
  q: string;
  hint: string;
  type: string;
  ph: string;
  auto: string;
}[] = [
    { key: "name", q: "اسمت چیه؟", hint: "همون که روی کارت چاپ می‌شه", type: "text", ph: "مثلاً سارا", auto: "name" },
    { key: "email", q: "ایمیلت؟", hint: "برای ورود بهش نیاز داری", type: "email", ph: "you@example.com", auto: "email" },
    { key: "password", q: "یه رمز بساز", hint: "حداقل ۸ کاراکتر؛ هرچی قوی‌تر، کارتت درخشان‌تر!", type: "password", ph: "••••••••", auto: "new-password" },
    { key: "confirm", q: "دوباره رمز رو بزن", hint: "فقط برای اطمینان", type: "password", ph: "••••••••", auto: "new-password" },
  ];

function strength(p: string) {
  let s = 0;
  if (p.length >= 8) s++;
  if (p.length >= 12) s++;
  if (/\d/.test(p)) s++;
  if (/[A-Z]/.test(p) && /[a-z]/.test(p)) s++;
  if (/[^A-Za-z0-9]/.test(p)) s++;
  return s;
}

function Register() {
  const navigate = useNavigate();
  const { theme } = useTheme();
  const dark = theme === "dark";

  const [step, setStep] = useState(0);
  const [form, setForm] = useState<Record<FieldKey, string>>({
    name: "",
    email: "",
    password: "",
    confirm: "",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [printed, setPrinted] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  const memberNo = useMemo(() => String(Math.floor(1000 + Math.random() * 9000)), []);
  const score = strength(form.password);
  const cur = steps[step];
  const last = step === steps.length - 1;

  const validate = (): string => {
    if (cur.key === "name" && form.name.trim().length < 2) return "اسم باید حداقل ۲ حرف باشه.";
    if (cur.key === "email" && !/^\S+@\S+\.\S+$/.test(form.email.trim())) return "ایمیل معتبر وارد کن.";
    if (cur.key === "password" && form.password.length < 8) return "رمز عبور باید حداقل ۸ کاراکتر باشد.";
    if (cur.key === "confirm" && form.confirm !== form.password) return "رمز عبور و تکرار ان یکسان نیستند.";
    return "";
  };

  const submit = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await registerUser({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
      });

      setPrinted(true);
      timer.current = setTimeout(() => {
        navigate("/login", {
          state: {
            message: response.message || "ثبت‌نام با موفقیت انجام شد.",
            email: form.email.trim(),
          },
        });
      }, 2200);
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
        (err.request
          ? `به سرور وصل نشد (${userApi.defaults.baseURL}). user-service را اجرا کن.`
          : "ثبت‌نام انجام نشد.")
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (loading || printed) return;

    const v = validate();
    if (v) {
      setError(v);
      return;
    }
    setError("");

    if (last) submit();
    else setStep((s) => s + 1);
  };

  const back = () => {
    setError("");
    setStep((s) => Math.max(0, s - 1));
  };

  const holo =
    score >= 4
      ? "conic-gradient(from 200deg at 70% 30%, #ec4899, #67e8f9, #fde047, #f0abfc, #ec4899)"
      : score >= 2
        ? "conic-gradient(from 210deg at 70% 30%, #ec4899, #fbcfe8, #f472b6, #fff, #ec4899)"
        : "linear-gradient(135deg, #d4d4d8, #f9a8d4)";

  return (
    <div
      dir="rtl"
      className={`relative min-h-dvh overflow-hidden ${dark ? "text-white" : "text-black"}`}
      style={{ background: dark ? "#0a0a0a" : "#fff0f7" }}
    >
      <div className="pt-6">
        <Tape text="GET YOUR MEMBER CARD ✦ MUSICA" rotate={-1} />
      </div>

      <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-8 lg:grid-cols-[1fr_auto]">
        {/* ---------- سؤال‌ها ---------- */}
        <form onSubmit={handleSubmit} noValidate>
          <div className="mb-8 flex gap-2" dir="ltr">
            {steps.map((s, i) => (
              <span
                key={s.key}
                className={`h-3 flex-1 border-2 border-black transition-all ${i < step ? "bg-pink-500" : i === step ? "bg-pink-300" : dark ? "bg-white/10" : "bg-white"
                  }`}
              />
            ))}
          </div>

          <p className="mb-2 inline-block -rotate-2 border-2 border-black bg-pink-500 px-3 py-1 text-[11px] font-black tracking-[4px] text-black">
            STEP {step + 1} / {steps.length}
          </p>

          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, x: -60 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 60 }}
              transition={{ duration: 0.25 }}
            >
              <h1
                className="font-black leading-[1.15] tracking-tight"
                style={{ fontSize: "clamp(2.6rem, 7vw, 5.5rem)", textShadow: "4px 4px 0 #ec4899" }}
              >
                {cur.q}
              </h1>
              <p className="mt-2 text-sm font-bold opacity-70">{cur.hint}</p>

              <input
                autoFocus
                type={cur.type}
                name={cur.key}
                autoComplete={cur.auto}
                dir={cur.key === "name" ? "rtl" : "ltr"}
                value={form[cur.key]}
                onChange={(e) => setForm({ ...form, [cur.key]: e.target.value })}
                placeholder={cur.ph}
                className={`mt-8 w-full border-0 border-b-8 border-pink-500 bg-transparent pb-3 text-4xl font-black outline-none placeholder:opacity-25 sm:text-6xl ${dark ? "text-white" : "text-black"
                  }`}
              />
            </motion.div>
          </AnimatePresence>

          <AnimatePresence>
            {error && (
              <motion.div
                key={error}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1, x: [0, -10, 10, -6, 6, 0] }}
                exit={{ opacity: 0 }}
                className="mt-5 flex items-center gap-2 border-4 border-black bg-red-500 p-3 text-sm font-black text-white"
              >
                <FiAlertCircle className="shrink-0" />
                {error}
              </motion.div>
            )}
          </AnimatePresence>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <button
              type="submit"
              disabled={loading || printed}
              className="group flex items-center gap-3 border-4 border-black bg-pink-500 px-8 py-4 text-base font-black text-black shadow-[6px_6px_0_#000] transition hover:translate-x-1 hover:translate-y-1 hover:shadow-[2px_2px_0_#000] disabled:opacity-60"
            >
              {last ? (loading ? "در حال ثبت…" : "کارتم رو چاپ کن!") : "بعدی"}
              <FiArrowLeft className="transition group-hover:-translate-x-1" />
            </button>

            {step > 0 && (
              <button
                type="button"
                onClick={back}
                disabled={loading || printed}
                className={`flex items-center gap-2 border-4 px-5 py-4 text-sm font-black ${dark ? "border-white bg-black" : "border-black bg-white"
                  }`}
              >
                <FiArrowRight /> قبلی
              </button>
            )}

            <p className="text-xs font-bold opacity-70">
              عضو هستی؟{" "}
              <Link to="/login" className="underline decoration-4 underline-offset-4 hover:text-pink-500">
                وارد شو
              </Link>
            </p>
          </div>
        </form>

        {/* کارت */}
        <div className="pointer-events-none relative mx-auto w-[350px] max-w-full">
          <motion.div
            animate={
              printed
                ? { y: [0, 30, 700], rotate: [0, -3, 14], opacity: [1, 1, 0] }
                : { y: 0, rotate: [-1.5, 1.5, -1.5] }
            }
            transition={
              printed
                ? { duration: 1.8, times: [0, 0.35, 1], ease: "easeIn" }
                : { duration: 6, repeat: Infinity, ease: "easeInOut" }
            }
            className="relative h-[215px] overflow-hidden rounded-2xl border-4 border-black p-5 text-black shadow-[9px_9px_0_#ec4899]"
          >
            <div className="absolute inset-0 transition-all duration-700" style={{ background: holo }} />
            <div
              className="absolute inset-0 opacity-30 mix-blend-overlay"
              style={{ backgroundImage: "repeating-linear-gradient(115deg,#000 0 2px,transparent 2px 9px)" }}
            />

            <div className="relative flex h-full flex-col justify-between">
              <div className="flex items-start justify-between">
                <p className="text-2xl font-black tracking-tighter">MUSICA</p>
                <p className="border-2 border-black px-2 text-[10px] font-black tracking-[3px]">CLUB</p>
              </div>

              <div className="flex items-center gap-3">
                <span className="h-9 w-12 rounded-md border-2 border-black bg-black/80" />
                <p className="truncate text-xs font-black" dir="ltr">
                  {form.email || "your@email.com"}
                </p>
              </div>

              <div>
                <p className="truncate text-xl font-black">{form.name || "YOUR NAME"}</p>
                <div className="mt-2 flex items-center justify-between gap-3">
                  <div className="flex flex-1 gap-1" dir="ltr">
                    {[0, 1, 2, 3, 4].map((i) => (
                      <span
                        key={i}
                        className={`h-2 flex-1 border border-black transition-colors ${i < score ? "bg-black" : "bg-white/50"
                          }`}
                      />
                    ))}
                  </div>
                  <p className="text-[9px] font-black tracking-[3px]" dir="ltr">
                    NO.{memberNo}
                  </p>
                </div>
              </div>
            </div>

            <AnimatePresence>
              {printed && (
                <motion.div
                  initial={{ scale: 3, opacity: 0, rotate: -30 }}
                  animate={{ scale: 1, opacity: 1, rotate: -14 }}
                  className="absolute inset-0 flex items-center justify-center"
                >
                  <span className="border-4 border-green-600 bg-white/70 px-4 py-1 text-3xl font-black tracking-[6px] text-green-600">
                    APPROVED
                  </span>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>

          <p className="mt-6 text-center text-[10px] font-black tracking-[5px] opacity-60">
            LIVE PREVIEW ✦ SECURITY {score}/5
          </p>
        </div>
      </div>

      <div className="pb-6">
        <Tape text="WELCOME TO THE CLUB ✦ MUSICA" rotate={1} solid={false} />
      </div>
    </div>
  );
}

export default Register;