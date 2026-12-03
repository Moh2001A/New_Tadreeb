import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Building2,
  Mail,
  MapPin,
  Phone,
  BriefcaseBusiness,
  UserRound,
  Users,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import AuthLayout from "./AuthLayout";
import { registerProviderOrganization } from "../../services/providerOrganization";

const initial = {
  name: "",
  type: "",
  location: "",
  phone: "",
  email: "",
  supervisor: "",
  seats: "0",
};

const control =
  "h-10 w-full rounded-[8px] border border-[#CBD5E1] bg-white px-3.5 text-[13px] text-[#1E293B] outline-none transition placeholder:text-[#94A3B8] focus:border-[#09379A] focus:ring-2 focus:ring-[#09379A]/10";

const fields = [
  { key: "name", label: "اسم جهة التدريب", placeholder: "مثال: شركة أو مؤسسة", required: true, icon: Building2, span: true },
  { key: "type", label: "نوع النشاط", placeholder: "مثال: صحي، تقني، تعليمي", required: true, icon: BriefcaseBusiness },
  { key: "location", label: "موقع الجهة", placeholder: "المدينة / المنطقة", required: true, icon: MapPin },
  { key: "email", label: "البريد الإلكتروني الرسمي", placeholder: "name@company.ps", required: true, icon: Mail, span: true, dir: "ltr" },
  { key: "phone", label: "رقم الهاتف", placeholder: "059XXXXXXXX", required: true, icon: Phone, dir: "ltr" },
  { key: "supervisor", label: "اسم المشرف الميداني", placeholder: "اختياري", required: false, icon: UserRound },
  { key: "seats", label: "الطاقة الاستيعابية", placeholder: "عدد المتدربين", required: false, icon: Users, type: "number" },
];

export default function Register() {
  const navigate = useNavigate();
  const [form, setForm] = useState(initial);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const updateField = (key, value) => {
    setForm((current) => ({ ...current, [key]: value }));
    setError("");
  };

  const submit = (event) => {
    event.preventDefault();
    setError("");

    const requiredKeys = ["name", "type", "location", "phone", "email"];
    if (requiredKeys.some((key) => !String(form[key] || "").trim())) {
      setError("يرجى تعبئة جميع الحقول المطلوبة.");
      return;
    }

    const email = form.email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("يرجى إدخال بريد إلكتروني رسمي صحيح.");
      return;
    }

    const seats = Number(form.seats || 0);
    if (!Number.isInteger(seats) || seats < 0) {
      setError("الطاقة الاستيعابية يجب أن تكون رقمًا صحيحًا غير سالب.");
      return;
    }

    setSubmitting(true);
    try {
      registerProviderOrganization({
        ...form,
        name: form.name.trim(),
        type: form.type.trim(),
        location: form.location.trim(),
        phone: form.phone.trim(),
        email,
        supervisor: form.supervisor.trim(),
        seats,
        capacity: seats,
        students: 0,
      });
      setDone(true);
    } catch (submitError) {
      setError(submitError.message || "تعذر إرسال طلب التسجيل.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout>
      {done ? (
        <section className="rounded-2xl border border-[#BBE7C9] bg-[#F0FDF4] p-6 text-right sm:p-7">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-[#15803D]">
            <CheckCircle2 size={27} />
          </div>
          <h1 className="mt-4 text-[22px] font-bold text-[#166534]">تم إرسال طلب التسجيل</h1>
          <p className="mt-2 text-[13px] leading-7 text-[#475569]">
            استلمنا بيانات الجهة بنجاح. سيبقى الطلب بانتظار مراجعة واعتماد إدارة التدريب الميداني قبل تفعيل صلاحية نشر الفرص واستقبال طلبات الطلبة.
          </p>
          <button
            type="button"
            onClick={() => navigate("/training-provider/login", { replace: true })}
            className="mt-5 flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#09379A] text-[13px] font-bold text-white transition hover:bg-[#082F82]"
          >
            الانتقال إلى تسجيل الدخول <ArrowLeft size={16} />
          </button>
        </section>
      ) : (
        <>
          <header className="mb-4 text-right">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl border border-[#C9D7F0] bg-[#E7EDF8] text-[#09379A] shadow-sm">
              <Building2 size={27} strokeWidth={2.2} />
            </div>
            <h1 className="text-[25px] font-bold leading-tight text-[#121F36] sm:text-[27px]">
              تسجيل جهة تدريب جديدة
            </h1>
            <p className="mt-1.5 text-[12px] leading-6 text-[#64748B]">
              أدخل البيانات الأساسية لإرسال طلب اعتماد الجهة إلى إدارة التدريب الميداني.
            </p>
          </header>

          <form onSubmit={submit} noValidate className="space-y-3.5">
            <div className="grid grid-cols-1 gap-x-4 gap-y-3 sm:grid-cols-2">
              {fields.map(({ key, label, placeholder, required, icon: Icon, span, dir, type }) => (
                <label
                  key={key}
                  htmlFor={`provider-${key}`}
                  className={`block min-w-0 text-right text-[12px] font-semibold text-[#334155] ${span ? "sm:col-span-2" : ""}`}
                >
                  <span className="mb-1.5 block">
                    {label}
                    {required && <span className="mr-1 text-red-600">*</span>}
                  </span>
                  <span className="relative block">
                    <input
                      id={`provider-${key}`}
                      name={key}
                      type={type || (key === "email" ? "email" : key === "phone" ? "tel" : "text")}
                      min={key === "seats" ? 0 : undefined}
                      required={required}
                      dir={dir || "rtl"}
                      value={form[key]}
                      onChange={(event) => updateField(key, event.target.value)}
                      placeholder={placeholder}
                      className={`${control} ${dir === "ltr" ? "pl-10 text-right" : "pr-10"}`}
                    />
                    <Icon
                      size={16}
                      className={`pointer-events-none absolute top-3 text-[#94A3B8] ${dir === "ltr" ? "left-3.5" : "right-3.5"}`}
                    />
                  </span>
                </label>
              ))}
            </div>

            <div className="flex items-start gap-2 rounded-lg border border-[#DCE7F8] bg-[#F5F8FF] px-3.5 py-2.5">
              <AlertCircle size={16} className="mt-0.5 shrink-0 text-[#315DA8]" />
              <p className="text-[11px] leading-5 text-[#475569]">
                إرسال الطلب لا يعني اعتماد الجهة تلقائيًا. ستراجع الإدارة البيانات قبل تفعيل حساب الجهة.
              </p>
            </div>

            {error && (
              <p role="alert" className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[12px] text-red-700">
                <AlertCircle size={15} className="shrink-0" />
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#09379A] text-[13px] font-bold text-white shadow-sm transition hover:bg-[#082F82] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? "جارٍ إرسال الطلب..." : "إرسال طلب التسجيل"}
              <ArrowLeft size={17} />
            </button>

            <p className="text-center text-[12px] text-[#64748B]">
              لديك حساب بالفعل؟{" "}
              <Link to="/training-provider/login" className="font-bold text-[#09379A] hover:underline">
                تسجيل الدخول
              </Link>
            </p>
          </form>
        </>
      )}
    </AuthLayout>
  );
}
