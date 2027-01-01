import { useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { LockKeyhole, Eye, EyeOff, Check, AlertCircle } from "lucide-react";
import { saveNewPassword } from "../../api/auth";
import AuthLayout from "./AuthLayout";

export default function ResetPassword() {
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [errors, setErrors] = useState({});
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    const nextErrors = {};
    if (!password) nextErrors.password = "هذا الحقل مطلوب";
    else if (password.length < 8) nextErrors.password = "يجب ألا تقل كلمة المرور عن 8 أحرف";
    if (!confirmPassword) nextErrors.confirmPassword = "يرجى تأكيد كلمة المرور";
    else if (password !== confirmPassword) nextErrors.confirmPassword = "كلمتا المرور غير متطابقتين";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    try {
      await saveNewPassword(password);
      setSuccess(true);
    } catch (error) {
      setErrors({ general: error.message });
    }
  };

  return (
    <AuthLayout>
      <div>
        <header className="mb-7 text-right">
          <h1 className="text-[28px] font-bold leading-tight text-[#172338] sm:text-[32px]">كلمة مرور جديدة</h1>
          <p className="mt-2 text-[13px] leading-6 text-[#64748B]">اختر كلمة مرور قوية لا تقل عن 8 أحرف.</p>
        </header>

        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          <PasswordField
            label="كلمة المرور الجديدة"
            value={password}
            onChange={(value) => {
              setPassword(value);
              setErrors((current) => ({ ...current, password: "", general: "" }));
            }}
            visible={showPassword}
            toggle={() => setShowPassword((value) => !value)}
            error={errors.password}
            placeholder="أدخل كلمة المرور الجديدة"
          />
          <PasswordField
            label="تأكيد كلمة المرور"
            value={confirmPassword}
            onChange={(value) => {
              setConfirmPassword(value);
              setErrors((current) => ({ ...current, confirmPassword: "", general: "" }));
            }}
            visible={showConfirm}
            toggle={() => setShowConfirm((value) => !value)}
            error={errors.confirmPassword}
            placeholder="أعد كتابة كلمة المرور"
          />

          {errors.general && (
            <p
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-[12px] leading-6 text-amber-700"
            >
              <AlertCircle size={15} className="mt-1 shrink-0" />
              {errors.general}
            </p>
          )}

          <button
            type="submit"
            data-tadreeb-motion="button"
            className="h-11 w-full rounded-lg bg-[#103B9B] text-[14px] font-bold text-white transition hover:bg-[#0A2C78]"
          >
            حفظ كلمة المرور
          </button>
          <button
            type="button"
            onClick={() => navigate("/training-provider/login")}
            className="h-11 w-full rounded-lg border border-[#D7DFEB] text-[13px] font-semibold text-[#334155] transition hover:bg-[#F8FAFC]"
          >
            إلغاء
          </button>
        </form>
      </div>

      {success &&
        createPortal(
          <div
            className="fixed inset-0 z-[120] flex items-center justify-center bg-[#0F172A]/50 p-4"
            role="presentation"
          >
            <section
              role="dialog"
              aria-modal="true"
              aria-labelledby="provider-password-success-title"
              dir="rtl"
              className="w-full max-w-[480px] rounded-2xl bg-white p-5 text-right shadow-2xl sm:p-6"
            >
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#15803D] text-white">
                  <Check size={25} />
                </div>
                <div className="min-w-0 flex-1 [overflow-wrap:anywhere]">
                  <h2
                    id="provider-password-success-title"
                    className="m-0 text-[18px] font-bold leading-7 text-[#172033]"
                  >
                    تم تغيير كلمة المرور
                  </h2>
                  <p className="m-0 mt-1 text-[13px] leading-7 text-[#64748B]">
                    يمكنك الآن تسجيل الدخول باستخدام كلمة المرور الجديدة.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => navigate("/training-provider/login", { replace: true })}
                data-tadreeb-motion="button"
                className="ms-auto mt-5 block h-11 w-full sm:w-fit rounded-lg bg-[#103B9B] px-7 text-[13px] font-bold text-white transition hover:bg-[#0A2C78]"
              >
                تسجيل الدخول
              </button>
            </section>
          </div>,
          document.body,
        )}
    </AuthLayout>
  );
}

function PasswordField({ label, value, onChange, visible, toggle, error, placeholder }) {
  return (
    <div>
      <label className="mb-2 block text-[13px] font-semibold text-[#172338]">
        {label}
        <span className="mr-1 text-red-600">*</span>
      </label>
      <div className="relative">
        <input
          type={visible ? "text" : "password"}
          dir="rtl"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          autoComplete="new-password"
          className={`h-11 w-full rounded-lg border bg-white pl-11 pr-11 text-right text-[14px] outline-none transition focus:border-[#103B9B] focus:ring-2 focus:ring-[#103B9B]/10 ${error ? "border-red-500" : "border-[#CBD5E1]"}`}
        />
        <LockKeyhole
          size={18}
          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#64748B]"
        />
        <button
          type="button"
          onClick={toggle}
          aria-label={visible ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
          className="absolute right-1.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-[#64748B] transition hover:bg-[#F1F5F9]"
        >
          {visible ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </div>
      {error && (
        <p className="mt-2 flex items-center gap-1 text-[12px] text-red-600">
          <AlertCircle size={13} />
          {error}
        </p>
      )}
    </div>
  );
}
