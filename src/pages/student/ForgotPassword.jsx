import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { UserRound, ArrowLeft, RefreshCw, CheckCircle2, AlertCircle } from "lucide-react";
import { requestPasswordReset } from "../../api/auth";
import UnifiedAuthLayout from "../../components/auth/UnifiedAuthLayout";
import { UNIVERSITY_ID_PATTERN } from "../../services/studentRegistrations";

export default function ForgotPassword() {
  const navigate = useNavigate();
  const [studentId, setStudentId] = useState("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [resendMessage, setResendMessage] = useState("");

  const handleSubmit = async (event) => {
    event.preventDefault();
    const id = studentId.trim();
    if (!id) return setError("هذا الحقل مطلوب");
    if (!UNIVERSITY_ID_PATTERN.test(id)) return setError("يرجى إدخال رقم جامعي صحيح (أرقام فقط)");

    setError("");
    setSubmitting(true);
    try {
      await requestPasswordReset(id);
      setStudentId(id);
      setSent(true);
    } catch (requestError) {
      setError(requestError.message || "تعذر إرسال رابط إعادة التعيين. حاول مرة أخرى.");
    } finally {
      setSubmitting(false);
    }
  };

  const resend = async () => {
    setResendMessage("");
    try {
      await requestPasswordReset(studentId);
      setResendMessage("تمت إعادة طلب إرسال الرابط في الوضع التجريبي.");
    } catch (requestError) {
      setResendMessage(requestError.message || "تعذرت إعادة المحاولة حالياً.");
    }
  };

  return (
    <UnifiedAuthLayout activeRole="student" mode="recovery">
      {!sent ? (
        <>
          <header className="mb-7 text-right">
            <h1 className="text-[28px] font-bold leading-tight text-[#172338] sm:text-[32px]">نسيت كلمة المرور؟</h1>
            <p className="mt-2 text-[13px] leading-6 text-[#64748B]">
              أدخل رقمك الجامعي وسنرسل رابط إعادة التعيين إلى بريدك المسجل.
            </p>
          </header>

          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            <div>
              <label htmlFor="student-reset-id" className="mb-2 block text-[13px] font-semibold text-[#172338]">
                الرقم الجامعي <span className="mr-1 text-red-600">*</span>
              </label>
              <div className="relative">
                <input
                  id="student-reset-id"
                  type="text"
                  inputMode="numeric"
                  dir="ltr"
                  value={studentId}
                  onChange={(event) => {
                    setStudentId(event.target.value);
                    setError("");
                  }}
                  placeholder="أدخل رقمك الجامعي"
                  autoComplete="username"
                  className={`h-11 w-full rounded-lg border bg-white pl-4 pr-11 text-right text-[14px] outline-none transition focus:border-[#103B9B] focus:ring-2 focus:ring-[#103B9B]/10 ${error ? "border-red-500" : "border-[#CBD5E1]"}`}
                />
                <UserRound
                  size={19}
                  className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[#64748B]"
                />
              </div>
              {error && <ErrorMessage>{error}</ErrorMessage>}
            </div>

            <button
              type="submit"
              disabled={submitting}
              data-tadreeb-motion="button"
              className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#103B9B] text-[14px] font-bold text-white transition hover:bg-[#0A2C78] disabled:opacity-60"
            >
              {submitting ? "جارٍ إرسال الرابط..." : "إرسال الرابط"}
            </button>
            <button
              type="button"
              onClick={() => navigate("/student/login")}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-[#D7DFEB] bg-white text-[13px] font-semibold text-[#334155] transition hover:border-[#AFC1E2] hover:bg-[#F8FAFC]"
            >
              العودة لتسجيل الدخول <ArrowLeft size={16} />
            </button>
          </form>
        </>
      ) : (
        <div className="text-center">
          <div className="mx-auto flex h-[72px] w-[72px] items-center justify-center rounded-full bg-[#DCFCE7] text-[#15803D]">
            <CheckCircle2 size={37} />
          </div>
          <h1 className="mt-6 text-[28px] font-bold text-[#172338] sm:text-[32px]">تحقق من بريدك</h1>
          <p className="mt-2 text-[13px] leading-7 text-[#64748B]">
            إذا كان رقمك الجامعي مسجلاً لدينا، فسيتم إرسال رابط إعادة التعيين إلى البريد الذي سجّلت به.
          </p>
          <p className="mt-3 break-all text-[13px] font-semibold text-[#103B9B]" dir="ltr">
            {studentId}
          </p>
          <div className="mt-6 rounded-lg border border-[#E1E7F0] bg-[#F8FAFC] p-3 text-[11px] leading-6 text-[#64748B]">
            هذه محاكاة لواجهة استعادة كلمة المرور؛ لن يصل بريد فعلي قبل ربط خدمة إرسال البريد.
          </div>
          <button
            type="button"
            onClick={resend}
            className="mt-5 flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-[#D7DFEB] text-[13px] font-semibold text-[#103B9B] transition hover:bg-[#F8FAFC]"
          >
            <RefreshCw size={16} />
            إعادة إرسال الرابط
          </button>
          {resendMessage && (
            <p role="status" className="mt-2 text-[11px] leading-5 text-[#64748B]">
              {resendMessage}
            </p>
          )}
          <button
            type="button"
            onClick={() => navigate("/student/login")}
            className="mt-5 text-[13px] font-semibold text-[#103B9B] hover:underline"
          >
            العودة لتسجيل الدخول
          </button>
        </div>
      )}
    </UnifiedAuthLayout>
  );
}

function ErrorMessage({ children }) {
  return (
    <p className="mt-2 flex items-center gap-1 text-[12px] text-red-600">
      <AlertCircle size={13} />
      {children}
    </p>
  );
}
