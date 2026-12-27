import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { saveNewPassword } from "../../api/auth";
import UnifiedAuthLayout from "../../components/auth/UnifiedAuthLayout";

import { ArrowLeft, CheckCircle2, Eye, EyeOff, LockKeyhole } from "lucide-react";

export default function ResetPassword() {
  const navigate = useNavigate();

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [form, setForm] = useState({
    password: "",
    confirmPassword: "",
  });

  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  const passwordChecks = useMemo(() => {
    return {
      length: form.password.length >= 8,
      number: /\d/.test(form.password),
    };
  }, [form.password]);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    setError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!form.password || !form.confirmPassword) {
      setError("يرجى إدخال كلمة المرور وتأكيدها.");
      return;
    }

    if (!passwordChecks.length) {
      setError("يجب أن تتكون كلمة المرور من 8 أحرف على الأقل.");
      return;
    }

    if (!passwordChecks.number) {
      setError("يجب أن تحتوي كلمة المرور على رقم واحد على الأقل.");
      return;
    }

    if (form.password !== form.confirmPassword) {
      setError("كلمتا المرور غير متطابقتين.");
      return;
    }

    setError("");
    try {
      await saveNewPassword(form.password);
      setSaved(true);
    } catch (problem) {
      setError(problem.message);
    }
  };

  return (
    <UnifiedAuthLayout activeRole="student" mode="recovery" centered>
      {!saved ? (
        <>
          <header className="mb-7 text-right">
            <h1 className="text-[28px] font-bold leading-tight text-[#172338] sm:text-[32px]">
              إعادة تعيين كلمة المرور
            </h1>
            <p className="mt-2 text-[13px] leading-6 text-[#64748B]">اختر كلمة مرور جديدة قوية لحسابك</p>
          </header>

          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            <PasswordField
              name="password"
              label="كلمة المرور الجديدة"
              placeholder="أدخل كلمة المرور الجديدة"
              value={form.password}
              onChange={handleChange}
              visible={showPassword}
              onToggle={() => setShowPassword((previous) => !previous)}
            />
            <PasswordField
              name="confirmPassword"
              label="تأكيد كلمة المرور"
              placeholder="أعد كتابة كلمة المرور"
              value={form.confirmPassword}
              onChange={handleChange}
              visible={showConfirmPassword}
              onToggle={() => setShowConfirmPassword((previous) => !previous)}
            />

            <div className="space-y-2">
              <PasswordRequirement valid={passwordChecks.length} text="8 أحرف على الأقل" />
              <PasswordRequirement valid={passwordChecks.number} text="تحتوي على رقم" />
            </div>

            {error && (
              <p role="alert" className="m-0 rounded-lg bg-[#FEF2F2] px-3 py-2 text-[12px] leading-6 text-[#DC2626]">
                {error}
              </p>
            )}

            <button data-tadreeb-motion="button" type="submit" className={mainButton}>
              حفظ كلمة المرور
              <ArrowLeft size={17} />
            </button>
          </form>
        </>
      ) : (
        <div className="text-center">
          <div className="mx-auto flex h-[72px] w-[72px] items-center justify-center rounded-full bg-[#DCFCE7] text-[#15803D]">
            <CheckCircle2 size={37} />
          </div>
          <h1 className="mt-6 text-[28px] font-bold text-[#172338] sm:text-[32px]">تم تغيير كلمة المرور</h1>
          <p className="mt-2 text-[13px] leading-7 text-[#64748B]">
            تم حفظ كلمة المرور الجديدة بنجاح، يمكنك الآن تسجيل الدخول.
          </p>
          <button
            data-tadreeb-motion="button"
            type="button"
            onClick={() => navigate("/")}
            className={`mt-6 ${mainButton}`}
          >
            الانتقال إلى تسجيل الدخول
            <ArrowLeft size={17} />
          </button>
        </div>
      )}
    </UnifiedAuthLayout>
  );
}

const mainButton =
  "flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#103B9B] text-[14px] font-bold text-white shadow-sm transition hover:bg-[#0A2C78]";

function PasswordField({ name, label, placeholder, value, onChange, visible, onToggle }) {
  return (
    <div>
      <label htmlFor={name} className="mb-2 block text-[13px] font-semibold text-[#172338]">
        {label} <span className="text-red-600">*</span>
      </label>
      <div className="relative">
        <input
          id={name}
          name={name}
          dir="ltr"
          type={visible ? "text" : "password"}
          autoComplete="new-password"
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          className="h-11 w-full rounded-lg border border-[#CBD5E1] bg-white px-11 text-right text-[14px] outline-none placeholder:text-[#94A3B8] focus:border-[#103B9B] focus:ring-2 focus:ring-[#103B9B]/10"
        />
        <LockKeyhole size={18} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#475569]" />
        <button
          data-tadreeb-motion="button"
          type="button"
          onClick={onToggle}
          aria-label={visible ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
          className="absolute left-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-[#64748B] hover:bg-[#F1F5F9]"
        >
          {visible ? <EyeOff size={19} /> : <Eye size={19} />}
        </button>
      </div>
    </div>
  );
}

function PasswordRequirement({ valid, text }) {
  return (
    <p className={`m-0 flex items-center gap-2 text-[12px] ${valid ? "text-[#15803D]" : "text-[#64748B]"}`}>
      <CheckCircle2 size={15} className={valid ? "" : "text-[#94A3B8]"} />
      {text}
    </p>
  );
}
