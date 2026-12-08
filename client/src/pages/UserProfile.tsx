import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type ReactNode,
} from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import toast from "react-hot-toast";
import {
  FiUser,
  FiLock,
  FiEdit3,
  FiLogOut,
  FiX,
  FiCheck,
  FiMusic,
  FiShield,
  FiCamera,
  FiTrash2,
  FiHeart,
  FiClock,
  FiKey,
} from "react-icons/fi";

import type { User } from "../store/authStore";
import { useAuthStore } from "../store/authStore";
import {
  updateProfile,
  changePassword,
  logoutUser,
  uploadProfileImage,
  deleteProfileImage,
} from "../services/profileService";
import { getFavorites, getHistory } from "../utils/musicStorage";
import { Title, usePalette } from "../components/ui/Brutal";
import Playlists from "./Playlists";

interface Props {
  user: User;
}

type ProfileTab = "profile" | "playlist" | "settings";

const barcode = Array.from({ length: 46 }, (_, i) => ({
  w: [2, 4, 3, 6, 2, 5][(i * 7) % 6],
  gap: [3, 2, 4][(i * 5) % 3],
}));

function Field({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-black tracking-widest opacity-70">
        {label}
      </span>
      {children}
    </label>
  );
}

function UserProfile({ user }: Props) {
  const navigate = useNavigate();
  const { dark, bd, hard, panel, muted } = usePalette();

  const setUser = useAuthStore((state) => state.setUser);
  const logout = useAuthStore((state) => state.logout);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [activeTab, setActiveTab] = useState<ProfileTab>("profile");

  // Profile
  const [name, setName] = useState(user.name || "");
  const [email, setEmail] = useState(user.email || "");
  const [editMode, setEditMode] = useState(false);

  // Password
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPasswordForm, setShowPasswordForm] = useState(false);

  // Image
  const [profileImage, setProfileImage] = useState(user.profileImage || "");
  const [previewImage, setPreviewImage] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  // Loading
  const [loading, setLoading] = useState(false);
  const [imageLoading, setImageLoading] = useState(false);

  const firstName = user.name?.trim().split(" ")[0] || "کاربر";
  const memberNo = String(user._id ?? "0000").slice(-4).toUpperCase();

  const counts = useMemo(
    () => ({
      fav: getFavorites().length,
      hist: getHistory().length,
    }),
    []
  );

  // Sync user
  useEffect(() => {
    setName(user.name || "");
    setEmail(user.email || "");
    setProfileImage(user.profileImage || "");
  }, [user.name, user.email, user.profileImage]);

  // Release preview URL
  useEffect(() => {
    return () => {
      if (previewImage) URL.revokeObjectURL(previewImage);
    };
  }, [previewImage]);


  const inputStyle = `w-full border-4 px-4 py-3 text-sm font-bold outline-none transition focus:border-pink-500 disabled:cursor-not-allowed disabled:opacity-60 shadow-[4px_4px_0_#ec4899] ${bd} ${dark ? "bg-black text-white placeholder:text-neutral-600" : "bg-white text-black placeholder:text-neutral-400"
    }`;

  const btnPink =
    "inline-flex items-center justify-center gap-2 border-4 border-black bg-pink-500 px-6 py-3 text-sm font-black text-black shadow-[5px_5px_0_#000] transition hover:translate-x-[3px] hover:translate-y-[3px] hover:shadow-[2px_2px_0_#000] disabled:cursor-not-allowed disabled:opacity-50";

  const btnPlain = `inline-flex items-center justify-center gap-2 border-4 px-5 py-3 text-sm font-black shadow-[5px_5px_0_#ec4899] transition hover:translate-x-[3px] hover:translate-y-[3px] hover:shadow-[2px_2px_0_#ec4899] disabled:opacity-50 ${bd} ${dark ? "bg-black text-white" : "bg-white text-black"
    }`;

  const tabs: { id: ProfileTab; label: string; icon: typeof FiUser }[] = [
    { id: "profile", label: "اطلاعات شخصی", icon: FiUser },
    { id: "playlist", label: "پلی‌لیست من", icon: FiMusic },
    { id: "settings", label: "امنیت حساب", icon: FiShield },
  ];

  /* عکس */
  const handleImageSelect = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("لطفاً یک تصویر معتبر انتخاب کنید.");
      e.target.value = "";
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      toast.error("حجم تصویر نباید بیشتر از ۴ مگابایت باشد.");
      e.target.value = "";
      return;
    }

    if (previewImage) URL.revokeObjectURL(previewImage);
    setSelectedFile(file);
    setPreviewImage(URL.createObjectURL(file));
  };

  const handleUploadImage = async () => {
    if (!selectedFile || imageLoading) return;
    try {
      setImageLoading(true);
      const response = await uploadProfileImage(selectedFile);

      if (!response.success || !response.profileImage) {
        throw new Error(response.message || "اپلود تصویر ناموفق بود.");
      }

      const imageUrl = response.profileImage;
      setProfileImage(imageUrl);
      setPreviewImage("");
      setSelectedFile(null);
      setUser({ ...user, profileImage: imageUrl });

      if (fileInputRef.current) fileInputRef.current.value = "";
      toast.success("تصویر پروفایل با موفقیت تغییر کرد.");
    } catch (err: any) {
      console.error("Upload profile image error:", err);
      toast.error(err.response?.data?.message || err.message || "اپلود تصویر انجام نشد.");
    } finally {
      setImageLoading(false);
    }
  };

  const handleCancelImage = () => {
    if (previewImage) URL.revokeObjectURL(previewImage);
    setPreviewImage("");
    setSelectedFile(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleDeleteImage = async () => {
    if (!profileImage || imageLoading) return;
    if (!window.confirm("ایا از حذف تصویر پروفایل مطمئن هستید؟")) return;

    try {
      setImageLoading(true);
      const response = await deleteProfileImage();

      if (!response.success) {
        throw new Error(response.message || "حذف تصویر ناموفق بود.");
      }

      setProfileImage("");
      setUser({ ...user, profileImage: "" });
      toast.success("تصویر پروفایل حذف شد.");
    } catch (err: any) {
      console.error("Delete profile image error:", err);
      toast.error(err.response?.data?.message || err.message || "حذف تصویر انجام نشد.");
    } finally {
      setImageLoading(false);
    }
  };

  /* اطلاعات */
  const handleUpdateProfile = async () => {
    if (loading) return;

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName || !trimmedEmail) {
      toast.error("نام و ایمیل را وارد کنید.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      toast.error("فرمت ایمیل معتبر نیست.");
      return;
    }

    try {
      setLoading(true);
      const response = await updateProfile({ name: trimmedName, email: trimmedEmail });

      if (!response.success || !response.user) {
        throw new Error(response.message || "ویرایش پروفایل ناموفق بود.");
      }

      const updatedUser: User = {
        ...user,
        name: response.user.name,
        email: response.user.email,
        profileImage,
      };

      setUser(updatedUser);
      setName(updatedUser.name);
      setEmail(updatedUser.email);
      setEditMode(false);
      toast.success("اطلاعات پروفایل ذخیره شد.");
    } catch (err: any) {
      console.error("Update profile error:", err);
      toast.error(err.response?.data?.message || err.message || "ویرایش اطلاعات انجام نشد.");
    } finally {
      setLoading(false);
    }
  };

  const cancelEdit = () => {
    setName(user.name || "");
    setEmail(user.email || "");
    setEditMode(false);
  };

  /* رمز */
  const handleChangePassword = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (loading) return;

    if (!currentPassword || !newPassword || !confirmPassword) {
      toast.error("تمام فیلدها را پر کنید.");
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
    if (currentPassword === newPassword) {
      toast.error("رمز جدید باید با رمز فعلی متفاوت باشد.");
      return;
    }

    try {
      setLoading(true);
      await changePassword({ currentPassword, newPassword });

      toast.success("رمز عبور با موفقیت تغییر کرد.");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setShowPasswordForm(false);

      logout();
      navigate("/login", {
        replace: true,
        state: { message: "رمز عبور تغییر کرد. دوباره وارد شوید." },
      });
    } catch (err: any) {
      console.error("Change password error:", err);
      toast.error(err.response?.data?.message || err.message || "تغییر رمز عبور انجام نشد.");
    } finally {
      setLoading(false);
    }
  };

  /* خروج */
  const handleLogout = async () => {
    if (loading) return;
    try {
      setLoading(true);
      await logoutUser();
      toast.success("با موفقیت از حساب خارج شدید.");
    } catch (err) {
      console.error("Logout request failed:", err);
      toast.error("ارتباط با سرور برقرار نشد؛ خروج انجام شد.");
    } finally {
      logout();
      navigate("/login", { replace: true });
      setLoading(false);
    }
  };

  const shownImage = previewImage || profileImage;

  return (
    <main dir="rtl" className={`pb-16 ${dark ? "text-white" : "text-black"}`}>
      <Title
        tag="MEMBER AREA"
        words={["MY", "PROFILE"]}
        sub="هویتت توی Musica؛ اطلاعات، عکس و امنیت حسابت همین‌جاست."
      />

      {/* کارت هویت */}
      <motion.section
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 110, damping: 15 }}
        className={`relative mb-10 grid gap-8 border-4 p-6 sm:p-9 md:grid-cols-[250px_1fr] ${bd} ${hard} ${panel}`}
      >
        <span className="absolute -top-4 right-6 -rotate-3 border-2 border-black bg-pink-500 px-3 py-1 text-xs font-black tracking-[4px] text-black">
          MEMBER CARD · NO.{memberNo}
        </span>

        {/* عکس */}
        <div className="mx-auto w-full max-w-[250px]">
          <div className="relative rotate-[-3deg]">
            <div className="aspect-square overflow-hidden border-4 border-black bg-pink-500 shadow-[8px_8px_0_#ec4899]">
              {shownImage ? (
                <img src={shownImage} alt={user.name} className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-8xl font-black text-black">
                  {user.name?.[0]?.toUpperCase() ?? "M"}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={imageLoading}
              aria-label="تغییر عکس"
              className="absolute -bottom-4 -left-4 flex h-14 w-14 items-center justify-center rounded-full border-4 border-black bg-black text-xl text-pink-400 transition hover:scale-110 hover:rotate-12 disabled:opacity-50"
            >
              <FiCamera />
            </button>

            {profileImage && !previewImage && (
              <button
                type="button"
                onClick={handleDeleteImage}
                disabled={imageLoading}
                aria-label="حذف عکس"
                className="absolute -right-3 -top-3 flex h-11 w-11 items-center justify-center rounded-full border-4 border-black bg-white text-black transition hover:bg-red-500 hover:text-white disabled:opacity-50"
              >
                <FiTrash2 />
              </button>
            )}
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleImageSelect}
            className="hidden"
          />

          <AnimatePresence>
            {selectedFile && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="mt-8 flex gap-2"
              >
                <button
                  type="button"
                  onClick={handleUploadImage}
                  disabled={imageLoading}
                  className={`${btnPink} flex-1 !px-3`}
                >
                  <FiCheck /> {imageLoading ? "…" : "ذخیره"}
                </button>
                <button
                  type="button"
                  onClick={handleCancelImage}
                  disabled={imageLoading}
                  className={`${btnPlain} !px-3`}
                  aria-label="انصراف"
                >
                  <FiX />
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>


        <div className="flex min-w-0 flex-col justify-between gap-6">
          <div>
            <p className="text-[11px] font-black tracking-[5px] text-pink-500">
              {user.role === "admin" ? "ADMINISTRATOR" : "MUSICA MEMBER"}
            </p>
            <h2
              className="mt-2 truncate font-black leading-[1.1]"
              style={{ fontSize: "clamp(2.6rem, 7vw, 5.5rem)", textShadow: "4px 4px 0 #ec4899" }}
            >
              سلام {firstName}!
            </h2>
            <p className={`mt-2 truncate text-base font-bold ${muted}`} dir="ltr">
              {user.email}
            </p>
          </div>

          <div className="flex flex-wrap gap-4">
            {[
              { n: user.playlist?.length ?? 0, l: "در پلی‌لیست", icon: FiMusic, r: -3, c: "bg-pink-500 text-black" },
              { n: counts.fav, l: "علاقه‌مندی", icon: FiHeart, r: 2, c: dark ? "bg-white text-black" : "bg-black text-white" },
              { n: counts.hist, l: "در تاریخچه", icon: FiClock, r: -2, c: "bg-pink-300 text-black" },
            ].map((s) => (
              <motion.div
                key={s.l}
                whileHover={{ rotate: 0, scale: 1.06 }}
                style={{ rotate: s.r }}
                className={`flex min-w-[130px] items-center gap-3 border-4 border-black px-4 py-3 shadow-[5px_5px_0_#000] ${s.c}`}
              >
                <s.icon size={22} />
                <div>
                  <p className="text-3xl font-black leading-none tabular-nums">{s.n}</p>
                  <p className="text-[11px] font-black">{s.l}</p>
                </div>
              </motion.div>
            ))}
          </div>

          {/* بارکد */}
          <div dir="ltr" className="flex h-10 items-end overflow-hidden opacity-70">
            {barcode.map((b, i) => (
              <span
                key={i}
                className={`h-full ${dark ? "bg-white" : "bg-black"}`}
                style={{ width: b.w, marginRight: b.gap }}
              />
            ))}
          </div>
        </div>
      </motion.section>

      {/* تب‌ها */}
      <div className="mb-8 flex flex-wrap gap-4">
        {tabs.map(({ id, label, icon: Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`flex items-center gap-2 border-4 px-6 py-3 text-sm font-black transition hover:translate-x-[2px] hover:translate-y-[2px] ${active
                  ? "-rotate-1 border-black bg-pink-500 text-black shadow-[5px_5px_0_#000]"
                  : `${bd} ${panel} shadow-[5px_5px_0_#ec4899]`
                }`}
            >
              <Icon size={17} /> {label}
            </button>
          );
        })}
      </div>


      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -12 }}
          transition={{ duration: 0.2 }}
        >
          {/* اطلاعات شخصی */}
          {activeTab === "profile" && (
            <section className={`border-4 p-6 sm:p-9 ${bd} ${hard} ${panel}`}>
              <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-2xl font-black">اطلاعات شخصی</h3>
                {!editMode && (
                  <button type="button" onClick={() => setEditMode(true)} className={btnPlain}>
                    <FiEdit3 /> ویرایش
                  </button>
                )}
              </div>

              <div className="grid gap-6 md:grid-cols-2">
                <Field label="نام و نام خانوادگی">
                  <input
                    value={name}
                    disabled={!editMode}
                    onChange={(e) => setName(e.target.value)}
                    className={inputStyle}
                  />
                </Field>
                <Field label="ایمیل">
                  <input
                    value={email}
                    dir="ltr"
                    disabled={!editMode}
                    onChange={(e) => setEmail(e.target.value)}
                    className={inputStyle}
                  />
                </Field>
              </div>

              {editMode && (
                <div className="mt-8 flex flex-wrap gap-3">
                  <button type="button" onClick={handleUpdateProfile} disabled={loading} className={btnPink}>
                    <FiCheck /> {loading ? "در حال ذخیره…" : "ذخیره تغییرات"}
                  </button>
                  <button type="button" onClick={cancelEdit} disabled={loading} className={btnPlain}>
                    <FiX /> انصراف
                  </button>
                </div>
              )}
            </section>
          )}

          {/* پلی‌لیست */}
          {activeTab === "playlist" && <Playlists />}

          {/* امنیت */}
          {activeTab === "settings" && (
            <div className="grid gap-8 lg:grid-cols-2">
              <section className={`border-4 p-6 sm:p-9 ${bd} ${hard} ${panel}`}>
                <div className="mb-5 flex items-center gap-3">
                  <span className="flex h-12 w-12 items-center justify-center border-4 border-black bg-pink-500 text-xl text-black">
                    <FiKey />
                  </span>
                  <div>
                    <h3 className="text-2xl font-black leading-tight">تغییر رمز عبور</h3>
                    <p className={`text-xs font-bold ${muted}`}>بعد از تغییر، دوباره وارد می‌شوی.</p>
                  </div>
                </div>

                {!showPasswordForm ? (
                  <button type="button" onClick={() => setShowPasswordForm(true)} className={btnPink}>
                    <FiLock /> تغییر رمز
                  </button>
                ) : (
                  <form onSubmit={handleChangePassword} className="space-y-5">
                    <Field label="رمز فعلی">
                      <input
                        type="password"
                        dir="ltr"
                        autoComplete="current-password"
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        className={inputStyle}
                      />
                    </Field>
                    <Field label="رمز جدید (حداقل ۸ کاراکتر)">
                      <input
                        type="password"
                        dir="ltr"
                        autoComplete="new-password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        className={inputStyle}
                      />
                    </Field>
                    <Field label="تکرار رمز جدید">
                      <input
                        type="password"
                        dir="ltr"
                        autoComplete="new-password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        className={inputStyle}
                      />
                    </Field>

                    <div className="flex flex-wrap gap-3 pt-1">
                      <button type="submit" disabled={loading} className={btnPink}>
                        <FiCheck /> {loading ? "در حال تغییر…" : "ثبت رمز جدید"}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setShowPasswordForm(false);
                          setCurrentPassword("");
                          setNewPassword("");
                          setConfirmPassword("");
                        }}
                        className={btnPlain}
                      >
                        <FiX /> انصراف
                      </button>
                    </div>
                  </form>
                )}
              </section>

              <section className={`border-4 border-red-500 p-6 shadow-[6px_6px_0_#ef4444] sm:p-9 ${panel}`}>
                <div className="mb-5 flex items-center gap-3">
                  <span className="flex h-12 w-12 items-center justify-center border-4 border-black bg-red-500 text-xl text-white">
                    <FiLogOut />
                  </span>
                  <div>
                    <h3 className="text-2xl font-black leading-tight">خروج از حساب</h3>
                    <p className={`text-xs font-bold ${muted}`}>نشست فعلی روی این دستگاه بسته می‌شود.</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={loading}
                  className="inline-flex items-center gap-2 border-4 border-black bg-red-500 px-6 py-3 text-sm font-black text-white shadow-[5px_5px_0_#000] transition hover:translate-x-[3px] hover:translate-y-[3px] hover:shadow-[2px_2px_0_#000] disabled:opacity-50"
                >
                  <FiLogOut /> {loading ? "در حال خروج…" : "خروج از Musica"}
                </button>
              </section>
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </main>
  );
}

export default UserProfile;