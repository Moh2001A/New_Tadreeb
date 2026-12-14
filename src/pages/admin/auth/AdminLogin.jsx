import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Eye, EyeOff, LockKeyhole, UserRound } from "lucide-react";
import { HOME_BY_ROLE, login, logout } from "../../../api/auth";
import UnifiedAuthLayout from "../../../components/auth/UnifiedAuthLayout";

// بيانات حساب الأدمن التجريبي الوحيد.
const ADMIN_EMPLOYEE_NUMBER = "20261001";
const ADMIN_PASSWORD = "Admin@2026";

export default function AdminLogin() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ identifier: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    const next = {};
    if (!form.identifier.trim()) next.identifier = "هذا الحقل مطلوب";
    if (!form.password) next.password = "هذا الحقل مطلوب";
    setErrors(next);
    if (Object.keys(next).length) return;
    setSubmitting(true);
    try {
      // قبول رقم وظيفي واحد فقط في واجهة الأدمن، سواء في وضع العرض أو عند ربط الخادم.
      if (form.identifier.trim() !== ADMIN_EMPLOYEE_NUMBER || form.password !== ADMIN_PASSWORD) {
        logout();
        setErrors({
          form: "تعذر تسجيل الدخول. الرقم الوظيفي أو كلمة المرور غير صحيحة. تحقق من بياناتك ثم أعد المحاولة.",
        });
        return;
      }
      const user = await login(ADMIN_EMPLOYEE_NUMBER, ADMIN_PASSWORD);
      if (user.role !== "coordinator" || String(user.username) !== ADMIN_EMPLOYEE_NUMBER) {
        logout();
        setErrors({
          form: "تعذر تسجيل الدخول. الرقم الوظيفي أو كلمة المرور غير صحيحة. تحقق من بياناتك ثم أعد المحاولة.",
        });
        return;
      }
      navigate(HOME_BY_ROLE.coordinator, { replace: true });
    } catch {
      logout();
      setErrors({
        form: "تعذر تسجيل الدخول. الرقم الوظيفي أو كلمة المرور غير صحيحة. تحقق من بياناتك ثم أعد المحاولة.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <UnifiedAuthLayout activeRole="supervisor">
      <form onSubmit={submit} noValidate className="space-y-5">
        <div>
          <label htmlFor="admin-identifier" className="mb-2 block text-[13px] font-semibold">
            الرقم الوظيفي <span className="text-red-600">*</span>
          </label>
          <div className="relative">
            <input
              id="admin-identifier"
              dir="auto"
              autoComplete="username"
              value={form.identifier}
              onChange={(e) => {
                setForm({ ...form, identifier: e.target.value });
                setErrors((p) => ({ ...p, identifier: "", form: "" }));
              }}
              placeholder="أدخل الرقم الوظيفي"
              className={`h-11 w-full rounded-[7px] border bg-white pr-11 pl-4 text-right text-[13px] outline-none focus:border-[#103B9B] ${errors.identifier ? "border-red-500" : "border-[#CBD5E1]"}`}
            />
            <UserRound size={18} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#64748B]" />
          </div>
          {errors.identifier && <p className="mt-1 text-[11px] text-red-600">{errors.identifier}</p>}
        </div>
        <div>
          <label htmlFor="admin-password" className="mb-2 block text-[13px] font-semibold">
            كلمة المرور <span className="text-red-600">*</span>
          </label>
          <div className="relative">
            <input
              id="admin-password"
              dir="ltr"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              value={form.password}
              onChange={(e) => {
                setForm({ ...form, password: e.target.value });
                setErrors((p) => ({ ...p, password: "", form: "" }));
              }}
              placeholder="أدخل كلمة المرور"
              className={`h-11 w-full rounded-[7px] border bg-white px-11 text-right text-[13px] outline-none focus:border-[#103B9B] ${errors.password ? "border-red-500" : "border-[#CBD5E1]"}`}
            />
            <LockKeyhole size={18} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#64748B]" />
            <button
              type="button"
              aria-label={showPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
              onClick={() => setShowPassword((v) => !v)}
              className="absolute left-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-md text-[#64748B] hover:bg-[#F1F5F9]"
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
          {errors.password && <p className="mt-1 text-[11px] text-red-600">{errors.password}</p>}
        </div>
        {errors.form && (
          <p
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-[12px] leading-6 text-red-700"
          >
            {errors.form}
          </p>
        )}
        <button
          type="submit"
          disabled={submitting}
          className="flex h-11 w-full items-center justify-center gap-2 rounded-[8px] bg-[#103B9B] text-[14px] font-bold text-white shadow-sm transition hover:bg-[#0B3286] disabled:opacity-60"
        >
          {submitting ? "جارٍ تسجيل الدخول..." : "تسجيل الدخول"}
          <ArrowLeft size={17} />
        </button>
      </form>
    </UnifiedAuthLayout>
  );
}
