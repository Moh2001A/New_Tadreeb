import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { AlertCircle, ArrowLeft, Eye, EyeOff, LockKeyhole, UserRound } from "lucide-react";
import { setActiveStudentId } from "../../services/studentTrainingEligibility";
import { getUniversityStudentRecord } from "../../services/universityStudentService";
import { HOME_BY_ROLE, login, logout } from "../../api/auth";
import UnifiedAuthLayout from "../../components/auth/UnifiedAuthLayout";
import { readText, removeKey, writeText } from "../../services/storage";

const REMEMBERED_ID_KEY = "tadreeb-student-remembered-id";

export default function Login() {
  const navigate = useNavigate();
  const [form, setForm] = useState(() => ({ studentId: readText(REMEMBERED_ID_KEY) || "", password: "" }));
  const [remember, setRemember] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [showNotRegistered, setShowNotRegistered] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    const id = form.studentId.trim();

    if (!id || !form.password.trim()) {
      setError("يرجى إدخال الرقم الجامعي وكلمة المرور.");
      return;
    }
    // Students sign in with the university ID only, never with the email.
    if (!/^\d+$/.test(id)) {
      setError("أدخل رقمك الجامعي (أرقام فقط)، فلا يمكن الدخول بالبريد الإلكتروني.");
      return;
    }

    setSubmitting(true);
    setError("");

    try {
      const user = await login(id, form.password);

      if (user.role !== "student") {
        logout();
        setError("هذا الحساب ليس حساب طالب. استخدم بوابة الدخول الخاصة بدورك.");
        return;
      }

      // Verify course registration separately from training/application status.
      const universityRecord = await getUniversityStudentRecord(user.username || id);

      if (!universityRecord.isTrainingCourseRegistered) {
        // Do not leave an authenticated session for a student who cannot access this portal.
        logout();
        setShowNotRegistered(true);
        return;
      }

      // Only the university ID is remembered, never the password.
      if (remember) writeText(REMEMBERED_ID_KEY, id);
      else removeKey(REMEMBERED_ID_KEY);

      setActiveStudentId(user.username || id);
      navigate(HOME_BY_ROLE.student);
    } catch (err) {
      logout();
      setError(err.message || "تعذر تسجيل الدخول. تحقق من بياناتك.");
    } finally {
      setSubmitting(false);
    }
  };

  const returnToUniversity = () => {
    // Close the modal and reset the login form before opening the university portal.
    setShowNotRegistered(false);
    setForm({ studentId: "", password: "" });
    setError("");
    setShowPassword(false);

    // Open the university portal in a new tab while keeping Tadreeb on the login page.
    window.open("https://gate.cis.edu.ps/student/", "_blank", "noopener,noreferrer");
  };

  return (
    <>
      <UnifiedAuthLayout activeRole="student" subtitle="اختر دورك ثم أدخل بياناتك للمتابعة">
        <form onSubmit={submit} noValidate className="space-y-5">
          <div>
            <label htmlFor="studentId" className="mb-2 block text-[13px] font-semibold">
              الرقم الجامعي <span className="text-red-600">*</span>
            </label>
            <div className="relative">
              <input
                id="studentId"
                name="studentId"
                dir="ltr"
                inputMode="numeric"
                autoComplete="username"
                value={form.studentId}
                onChange={(event) => {
                  setForm((current) => ({ ...current, studentId: event.target.value }));
                  setError("");
                }}
                placeholder="أدخل رقمك الجامعي"
                className="h-11 w-full rounded-lg border border-[#CBD5E1] bg-white pl-4 pr-11 text-right text-[14px] outline-none placeholder:text-[#94A3B8] focus:border-[#103B9B] focus:ring-2 focus:ring-[#103B9B]/10"
              />
              <UserRound size={19} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#475569]" />
            </div>
          </div>

          <div>
            <label htmlFor="student-password" className="mb-2 block text-[13px] font-semibold">
              كلمة المرور <span className="text-red-600">*</span>
            </label>
            <div className="relative">
              <input
                id="student-password"
                dir="ltr"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                value={form.password}
                onChange={(event) => {
                  setForm((current) => ({ ...current, password: event.target.value }));
                  setError("");
                }}
                placeholder="كلمة مرور بوابتك الجامعية"
                className="h-11 w-full rounded-lg border border-[#CBD5E1] bg-white px-11 text-right text-[14px] outline-none placeholder:text-[#94A3B8] focus:border-[#103B9B] focus:ring-2 focus:ring-[#103B9B]/10"
              />
              <LockKeyhole size={18} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#475569]" />
              <button
                data-tadreeb-motion="button"
                type="button"
                aria-label={showPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
                onClick={() => setShowPassword((value) => !value)}
                className="absolute left-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-[#64748B] hover:bg-[#F1F5F9]"
              >
                {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 text-[12px]">
            <label className="flex cursor-pointer items-center gap-2 text-[#334155]">
              <input
                type="checkbox"
                checked={remember}
                onChange={(event) => setRemember(event.target.checked)}
                className="h-4 w-4 accent-[#103B9B]"
              />
              تذكرني
            </label>
            <button
              type="button"
              onClick={() => navigate("/forgot-password")}
              className="font-semibold text-[#103B9B] transition hover:underline"
            >
              نسيت كلمة المرور؟
            </button>
          </div>

          <button
            data-tadreeb-motion="button"
            type="submit"
            disabled={submitting}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#103B9B] text-[14px] font-bold text-white shadow-sm transition hover:bg-[#0A2C78] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? "جارٍ التحقق..." : "تسجيل الدخول"}
            <ArrowLeft size={17} />
          </button>

          {/* Same as the training-provider login: new students send a registration request first. */}
          <p className="text-center text-[12px] text-[#64748B]">
            طالب جديد؟{" "}
            <button
              type="button"
              onClick={() => navigate("/student/register")}
              className="font-bold text-[#103B9B] transition hover:underline"
            >
              تسجيل طالب جديد
            </button>
          </p>

          {error && (
            <div
              role="alert"
              aria-live="polite"
              className="flex items-start gap-3 rounded-xl border border-[#F0C7C7] bg-[#FFF8F8] px-3.5 py-2.5 text-right animate-in fade-in slide-in-from-top-1 duration-200"
            >
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#FCE8E8] text-[#B4232D]">
                <AlertCircle size={17} strokeWidth={2} />
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="text-[12px] font-bold leading-5 text-[#B4232D]">تعذر تسجيل الدخول</h3>
                <p className="mt-0.5 text-[11px] leading-5 text-[#64748B]">{error}</p>
              </div>
            </div>
          )}
        </form>
      </UnifiedAuthLayout>

      {showNotRegistered && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#0F172A]/45 p-4 backdrop-blur-[2px]"
          role="presentation"
        >
          <section
            dir="rtl"
            role="dialog"
            aria-modal="true"
            aria-labelledby="not-registered-title"
            aria-describedby="not-registered-description"
            className="w-full max-w-[480px] rounded-2xl bg-white p-5 text-right shadow-2xl sm:p-6"
          >
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#FEF3C7] text-[#B45309]">
                <LockKeyhole size={23} />
              </div>
              <div className="min-w-0 flex-1 [overflow-wrap:anywhere]">
                <h2 id="not-registered-title" className="m-0 text-[18px] font-bold leading-7 text-[#172033]">
                  غير مسجّل في مساق التدريب
                </h2>

                <p id="not-registered-description" className="m-0 mt-1 text-[13px] leading-7 text-[#64748B]">
                  موقع التدريب الميداني متاح فقط للمسجلين في مساق التدريب في بوابتك الجامعية.{" "}
                </p>
              </div>
            </div>

            <button
              data-tadreeb-motion="button"
              type="button"
              onClick={returnToUniversity}
              className="ms-auto mt-5 flex h-11 w-full sm:w-fit items-center justify-center gap-2 rounded-lg bg-[#103B9B] px-6 text-[13px] font-semibold text-white transition hover:bg-[#0A2C78] focus:outline-none focus:ring-4 focus:ring-[#103B9B]/20"
            >
              العودة لبوابة الجامعة
              <ArrowLeft size={17} />
            </button>
          </section>
        </div>
      )}
    </>
  );
}
