import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Camera, Info, Trash2, UserRound } from "lucide-react";
import Header from "../../components/student/Header";
import Sidebar from "../../components/student/Sidebar";
import { getCurrentUser } from "../../api/auth";
import { fetchProfile } from "../../api/student";

const PHOTO_KEY = "tadreeb-student-profile-photo-v1";
const PHOTO_EVENT = "student-profile-photo-updated";

function getStoredPhoto(userKey) {
  try {
    return localStorage.getItem(`${PHOTO_KEY}:${userKey}`) || "";
  } catch {
    return "";
  }
}

export default function Profile() {
  const navigate = useNavigate();
  const fileRef = useRef(null);
  const user = getCurrentUser();
  const userKey = user?.id || user?.username || "student";

  const [photo, setPhoto] = useState(() => getStoredPhoto(userKey));
  const [studentName, setStudentName] = useState(
    user?.full_name || user?.username || "الطالب"
  );
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    fetchProfile()
      .then((data) => {
        if (!active) return;
        setStudentName(
          data?.full_name ||
            data?.student_name ||
            user?.full_name ||
            user?.username ||
            "الطالب"
        );
      })
      .catch(() => {
        // Keep the locally available account name if the API is unavailable.
      });

    return () => {
      active = false;
    };
  }, [user?.id, user?.username, user?.full_name]);

  const handlePhotoChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!["image/jpeg", "image/png"].includes(file.type)) {
      setError("يرجى اختيار صورة بصيغة JPG أو PNG فقط.");
      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("حجم الصورة يجب ألا يتجاوز 5 ميجابايت.");
      event.target.value = "";
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const image = String(reader.result || "");
      try {
        localStorage.setItem(`${PHOTO_KEY}:${userKey}`, image);
        setPhoto(image);
        window.dispatchEvent(
          new CustomEvent(PHOTO_EVENT, { detail: { userKey, photo: image } })
        );
        setError("");
        setMessage("تم تحديث الصورة الشخصية بنجاح.");
      } catch {
        setError("تعذر حفظ الصورة على هذا الجهاز. جرّب صورة أصغر.");
      }
    };
    reader.onerror = () =>
      setError("تعذر قراءة الصورة. يرجى المحاولة مرة أخرى.");
    reader.readAsDataURL(file);
    event.target.value = "";
  };

  const handleRemovePhoto = () => {
    try {
      localStorage.removeItem(`${PHOTO_KEY}:${userKey}`);
      setPhoto("");
      window.dispatchEvent(
        new CustomEvent(PHOTO_EVENT, { detail: { userKey, photo: "" } })
      );
      setError("");
      setMessage("تم حذف الصورة الشخصية.");
    } catch {
      setError("تعذر حذف الصورة. يرجى المحاولة مرة أخرى.");
    }
  };

  return (
    <div
      dir="rtl"
      className="flex h-dvh w-full overflow-hidden bg-[#F8FAFC] font-['Cairo'] text-[#1E293B]"
    >
      <Sidebar />

      <div className="flex h-dvh min-w-0 flex-1 flex-col overflow-hidden bg-[#F8FAFC]">
        <div className="relative shrink-0">
          <Header />
        </div>

        <main className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto px-4 pb-8 pt-5 sm:px-6 sm:pt-6 xl:px-10 xl:pb-10 student-page-main">
          <div className="mx-auto w-full max-w-[1240px]">
            <nav
              aria-label="مسار التنقل"
              className="flex items-center gap-2 text-[12px] text-[#64748B] student-page-breadcrumb tadreeb-page-breadcrumb"
            >
              <button data-tadreeb-motion="button"
                type="button"
                onClick={() => navigate("/student/dashboard")}
                className="transition hover:text-[#103B9B]"
              >
                الرئيسية
              </button>
              <span>›</span>
              <span className="font-semibold text-[#64748B]">
                الملف الشخصي
              </span>
            </nav>

            <header className="mt-7 text-right">
              <h1 className="m-0 text-[25px] font-bold leading-tight text-[#172338] sm:text-[28px]">
                الملف الشخصي
              </h1>
              <p className="mt-5 text-[13px] leading-6 text-[#64748B]">
                بياناتك الأساسية مرتبطة ببوابتك الجامعية
              </p>
            </header>

            {message && (
              <p
                role="status"
                className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-[12px] text-emerald-700"
              >
                {message}
              </p>
            )}

            {error && (
              <p
                role="alert"
                className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-[12px] text-red-700"
              >
                {error}
              </p>
            )}

            <section className="mt-6 rounded-[13px] border border-[#E0E5EC] bg-white px-5 py-7 shadow-[0_1px_2px_rgba(15,23,42,0.02)] sm:px-8 sm:py-8">
              <h2 className="m-0 text-right text-[17px] font-bold text-[#263244]">
                الصورة الشخصية
              </h2>

              {/* In RTL, the first item stays on the right: photo right, details left. */}
              <div className="mt-6 flex flex-col items-center gap-6 sm:flex-row sm:items-center sm:gap-8">
                <div className="flex h-[140px] w-[140px] shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#E5EAF1] text-[#9AA8BA]">
                  {photo ? (
                    <img
                      src={photo}
                      alt={`الصورة الشخصية لـ ${studentName}`}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <UserRound size={62} strokeWidth={1.7} />
                  )}
                </div>

                <div className="flex min-w-0 flex-1 flex-col items-center gap-4 text-center sm:items-start sm:text-right">
                  <p className="m-0 text-[13px] leading-7 text-[#7B8797]">
                    ارفع صورة شخصية واضحة بخلفية بيضاء
                  </p>
                  <p className="m-0 text-[11px] leading-6 text-[#94A3B8]">
                    الصيغ المسموحة: JPG أو PNG - الحد الأقصى 5 ميجابايت
                  </p>

                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/jpeg,image/png"
                    className="hidden"
                    onChange={handlePhotoChange}
                  />

                  <div className="flex flex-wrap items-center justify-center gap-3 sm:justify-start">
                    <button data-tadreeb-motion="button"
                      type="button"
                      onClick={() => fileRef.current?.click()}
                      className="inline-flex h-[43px] items-center justify-center gap-2 rounded-[10px] bg-[#103B9B] px-5 text-[12px] font-semibold text-white transition hover:bg-[#0B3286]"
                    >
                      <Camera size={16} />
                      تغيير الصورة
                    </button>
                    <button data-tadreeb-motion="button"
                      type="button"
                      onClick={handleRemovePhoto}
                      disabled={!photo}
                      className="inline-flex h-[43px] items-center justify-center gap-2 rounded-[10px] border border-[#B4232D] bg-white px-5 text-[12px] font-semibold text-[#B4232D] transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <Trash2 size={15} />
                      حذف الصورة
                    </button>
                  </div>
                </div>
              </div>
            </section>

            <section className="mt-5 flex items-center gap-3 rounded-[11px] border border-[#E5E9FF] bg-[#F0F2FF] px-4 py-4 text-[#244A9B] sm:px-5">
              <Info size={18} className="shrink-0" />
              <p className="m-0 text-[11px] leading-6 sm:text-[12px]">
                الاسم والتخصص وبقية البيانات تُدار من بوابتك الجامعية، ولا تُعرض هنا.
              </p>
            </section>
          </div>
        </main>
      </div>
    </div>
  );
}
