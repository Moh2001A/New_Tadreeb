
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
} from "lucide-react";

import {
  HOME_BY_ROLE,
  login,
  logout,
} from "../../api/auth";

import UnifiedAuthLayout from "../../components/auth/UnifiedAuthLayout";

export default function Login() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    email: "",
    password: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));

    setErrors((current) => ({
      ...current,
      [name]: "",
      form: "",
    }));
  };

  const submit = async (event) => {
    event.preventDefault();

    const nextErrors = {};

    if (!form.email.trim()) {
      nextErrors.email = "هذا الحقل مطلوب";
    } else if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())
    ) {
      nextErrors.email = "يرجى إدخال بريد إلكتروني صحيح";
    }

    if (!form.password.trim()) {
      nextErrors.password = "هذا الحقل مطلوب";
    }

    setErrors(nextErrors);

    if (Object.keys(nextErrors).length) return;

    setSubmitting(true);

    try {
      const user = await login(
        form.email.trim(),
        form.password
      );

      if (user.role !== "provider") {
        logout();

        setErrors({
          form: "هذا الحساب ليس حساب جهة تدريب. استخدم بوابة الدخول الخاصة بدورك.",
        });

        return;
      }

      navigate(HOME_BY_ROLE.provider, {
        replace: true,
      });

    } catch (error) {
      setErrors({
        form:
          error.message ||
          "تعذر تسجيل الدخول. تحقق من بياناتك.",
      });

    } finally {
      setSubmitting(false);
    }
  };

  return (
    <UnifiedAuthLayout
      activeRole="provider"
      subtitle="اختر دورك ثم أدخل بياناتك للمتابعة"
    >
      <form
        onSubmit={submit}
        noValidate
        className="space-y-4"
      >

        {/* Email */}
        <div>
          <label
            htmlFor="provider-email"
            className="mb-2 block text-[13px] font-semibold text-[#172338]"
          >
            البريد الإلكتروني للجهة
            <span className="mr-1 text-red-600">*</span>
          </label>

          <div className="relative">
            <input
              id="provider-email"
              name="email"
              type="email"
              dir="ltr"
              value={form.email}
              onChange={handleChange}
              placeholder="name@company.ps"
              autoComplete="username"
              className={`h-11 w-full rounded-[7px] border bg-white pl-11 pr-4 text-right text-[14px] outline-none transition focus:border-[#103B9B] focus:ring-2 focus:ring-[#103B9B]/10 ${
                errors.email
                  ? "border-red-500"
                  : "border-[#CBD5E1]"
              }`}
            />

            <Mail
              size={19}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#475569]"
            />
          </div>

          {errors.email && (
            <ErrorMessage>{errors.email}</ErrorMessage>
          )}
        </div>

        {/* Password */}
        <div>
          <label
            htmlFor="provider-password"
            className="mb-2 block text-[13px] font-semibold text-[#172338]"
          >
            كلمة المرور
            <span className="mr-1 text-red-600">*</span>
          </label>

          <div className="relative">
            <input
              id="provider-password"
              name="password"
              dir="ltr"
              type={showPassword ? "text" : "password"}
              value={form.password}
              onChange={handleChange}
              placeholder="أدخل كلمة المرور"
              autoComplete="current-password"
              className={`h-11 w-full rounded-[7px] border bg-white px-11 text-right text-[14px] outline-none transition focus:border-[#103B9B] focus:ring-2 focus:ring-[#103B9B]/10 ${
                errors.password
                  ? "border-red-500"
                  : "border-[#CBD5E1]"
              }`}
            />

            <LockKeyhole
              size={18}
              className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[#475569]"
            />

            <button
              type="button"
              onClick={() =>
                setShowPassword((value) => !value)
              }
              aria-label={
                showPassword
                  ? "إخفاء كلمة المرور"
                  : "إظهار كلمة المرور"
              }
              className="absolute left-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-md text-[#64748B] hover:bg-[#F1F5F9]"
            >
              {showPassword ? (
                <EyeOff size={19} />
              ) : (
                <Eye size={19} />
              )}
            </button>
          </div>

          {errors.password && (
            <ErrorMessage>{errors.password}</ErrorMessage>
          )}
        </div>

        {/* Remember and Forgot Password */}
        <div className="flex items-center justify-between gap-3 text-[12px]">
          <label className="flex cursor-pointer items-center gap-2 text-[#334155]">
            <input
              type="checkbox"
              checked={remember}
              onChange={(event) =>
                setRemember(event.target.checked)
              }
              className="h-4 w-4 accent-[#103B9B]"
            />
            تذكرني
          </label>

          <button
            type="button"
            onClick={() =>
              navigate("/training-provider/forgot-password")
            }
            className="font-semibold text-[#103B9B] hover:underline"
          >
            نسيت كلمة المرور؟
          </button>
        </div>

        {/* General Error */}
        {errors.form && (
          <p
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-[12px] leading-6 text-red-700"
          >
            {errors.form}
          </p>
        )}

        {/* Login + Registration Link */}
        <div className="space-y-2">

          <button
            type="submit"
            disabled={submitting}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-[8px] bg-[#103B9B] text-[14px] font-bold text-white shadow-sm transition hover:bg-[#0B3286] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting
              ? "جارٍ تسجيل الدخول..."
              : "تسجيل الدخول"}

            <ArrowLeft size={17} />
          </button>

          <p className="text-center text-[12px] text-[#64748B]">
            جهة جديدة؟

            <button
              type="button"
              onClick={() =>
                navigate("/training-provider/register")
              }
              className="mr-1 font-bold text-[#103B9B] hover:underline"
            >
              سجّل جهة التدريب
            </button>
          </p>

        </div>
      </form>
    </UnifiedAuthLayout>
  );
}

function ErrorMessage({ children }) {
  if (!children) return null;

  return (
    <p className="mt-2 flex items-center gap-1 text-[12px] text-red-600">
      <AlertCircle size={13} />
      {children}
    </p>
  );
}
