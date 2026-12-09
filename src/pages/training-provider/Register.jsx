import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  CheckCircle2,
  FileCheck2,
  FileUp,
  LockKeyhole,
  MapPin,
  Phone,
  UserRound,
  Users,
  BriefcaseBusiness,
  Mail,
  Eye,
  EyeOff,
  X,
} from "lucide-react";
import ProviderRegisterLayout from "./ProviderRegisterLayout";
import { registerProviderOrganization } from "../../services/providerOrganization";
import { findOrganizationByEmail } from "../admin/trainingOrganizationsStore";

const SPECIALTIES = [
  "الهندسة والأتمتة",
  "الإلكترونيات الصناعية والتحكم",
  "الهيدروليك والميكانيك",
  "التصميم والمونتاج",
  "البرمجيات وقواعد البيانات",
  "التصميم الجرافيكي والوسائط",
  "إدارة الأعمال والمحاسبة",
  "الصحة والعلوم الطبية",
  "التعليم والتدريب",
  "أخرى",
];

const ENTITY_TYPES = [
  "شركة",
  "مؤسسة",
  "جهة حكومية",
  "مستشفى أو مركز صحي",
  "جمعية أو مؤسسة أهلية",
  "مصنع",
  "أخرى",
];

const initialForm = {
  name: "",
  type: "",
  city: "",
  address: "",
  registrationNumber: "",
  seats: "",
  description: "",
  supervisor: "",
  supervisorPhone: "",
  supervisorEmail: "",
  email: "",
  password: "",
  confirmPassword: "",
};

const control = "h-11 w-full rounded-[8px] border border-[#D7DFEB] bg-white px-3.5 text-[13px] text-[#172338] outline-none transition placeholder:text-[#9AA6B7] focus:border-[#103B9B] focus:ring-2 focus:ring-[#103B9B]/10";

export default function Register() {
  const navigate = useNavigate();
  const [form, setForm] = useState(initialForm);
  const [specializations, setSpecializations] = useState([]);
  const [document, setDocument] = useState(null);
  const [errors, setErrors] = useState({});
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [createdOrganization, setCreatedOrganization] = useState(null);

  const selectedSpecialtiesLabel = useMemo(() => {
    if (!specializations.length) return "لم يتم اختيار تخصص بعد";
    return `${specializations.length} تخصصات مختارة`;
  }, [specializations]);

  const updateField = (key, value) => {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: "", general: "" }));
  };

  const toggleSpecialty = (value) => {
    setSpecializations((current) => current.includes(value)
      ? current.filter((item) => item !== value)
      : [...current, value]);
    setErrors((current) => ({ ...current, specializations: "" }));
  };

  const handleDocument = (event) => {
    const file = event.target.files?.[0] || null;
    if (!file) {
      setDocument(null);
      return;
    }
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      setErrors((current) => ({ ...current, document: "يرجى اختيار ملف بصيغة PDF فقط." }));
      event.target.value = "";
      setDocument(null);
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setErrors((current) => ({ ...current, document: "حجم الملف يجب ألا يتجاوز 5 ميجابايت." }));
      event.target.value = "";
      setDocument(null);
      return;
    }
    setDocument(file);
    setErrors((current) => ({ ...current, document: "" }));
  };

  const validate = () => {
    const next = {};
    const email = form.email.trim().toLowerCase();
    const phone = form.supervisorPhone.replace(/[\s()-]/g, "");

    if (!form.name.trim()) next.name = "اسم الجهة مطلوب.";
    if (!form.type) next.type = "يرجى تحديد نوع الجهة.";
    if (!form.city.trim()) next.city = "المدينة أو المنطقة مطلوبة.";
    if (!form.seats || !Number.isInteger(Number(form.seats)) || Number(form.seats) < 1) next.seats = "أدخل عدداً صحيحاً للمقاعد المتاحة.";
    if (!form.supervisor.trim()) next.supervisor = "اسم المشرف الميداني مطلوب.";
    if (!phone) next.supervisorPhone = "رقم الهاتف مطلوب.";
    else if (!/^\+?\d{8,15}$/.test(phone)) next.supervisorPhone = "يرجى إدخال رقم هاتف صحيح.";
    if (!email) next.email = "البريد الإلكتروني مطلوب.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) next.email = "يرجى إدخال بريد إلكتروني صحيح.";
    else if (findOrganizationByEmail(email)) next.email = "هذا البريد مرتبط بجهة تدريب مسجلة مسبقاً.";
    if (!form.password) next.password = "كلمة المرور مطلوبة.";
    else if (form.password.length < 8) next.password = "يجب ألا تقل كلمة المرور عن 8 أحرف.";
    if (!form.confirmPassword) next.confirmPassword = "يرجى تأكيد كلمة المرور.";
    else if (form.password !== form.confirmPassword) next.confirmPassword = "كلمتا المرور غير متطابقتين.";
    if (!specializations.length) next.specializations = "اختر تخصصاً واحداً على الأقل.";
    if (!document) next.document = "يرجى إرفاق وثيقة تثبت نشاط الجهة.";
    if (!acceptedTerms) next.terms = "يجب الموافقة على شروط استقبال المتدربين وسياسة حماية البيانات.";

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const submit = async (event) => {
    event.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    try {
      const organization = await registerProviderOrganization({
        name: form.name.trim(),
        type: form.type,
        city: form.city.trim(),
        address: form.address.trim(),
        location: [form.city.trim(), form.address.trim()].filter(Boolean).join(" - "),
        registrationNumber: form.registrationNumber.trim(),
        description: form.description.trim(),
        seats: Number(form.seats),
        capacity: Number(form.seats),
        supervisor: form.supervisor.trim(),
        contact_name: form.supervisor.trim(),
        phone: form.supervisorPhone.trim(),
        contact_phone: form.supervisorPhone.trim(),
        supervisorEmail: form.supervisorEmail.trim().toLowerCase(),
        email: form.email.trim().toLowerCase(),
        password: form.password,
        specializations,
        documentName: document?.name || "",
        documentType: document?.type || "application/pdf",
        documentSize: document?.size || 0,
        status: "pending",
        approvalStatus: "بانتظار الاعتماد",
        source: "self-registration",
        students: 0,
      });
      setCreatedOrganization(organization);
    } catch (error) {
      setErrors((current) => ({ ...current, general: error.message || "تعذر إرسال طلب التسجيل. حاول مرة أخرى." }));
    } finally {
      setSubmitting(false);
    }
  };

  if (createdOrganization) {
    return (
      <ProviderRegisterLayout>
        <section className="mx-auto mt-8 max-w-[620px] rounded-2xl border border-[#B9E7C8] bg-white p-6 text-right shadow-sm sm:mt-12 sm:p-9">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#DCFCE7] text-[#15803D]"><CheckCircle2 size={30} /></div>
          <h1 className="mt-5 text-[25px] font-bold text-[#172338]">تم إرسال طلب التسجيل بنجاح</h1>
          <p className="mt-2 text-[13px] leading-7 text-[#64748B]">وصل طلب انضمام <strong className="text-[#172338]">{createdOrganization.name}</strong> إلى إدارة التدريب الميداني، وسيبقى الحساب بانتظار مراجعة البيانات واعتماد الجهة.</p>
          <div className="mt-5 rounded-xl border border-[#DCE7F8] bg-[#F5F8FF] p-4 text-[12px] leading-6 text-[#475569]">
            <p className="m-0">البريد الإلكتروني: <b dir="ltr" className="text-[#172338]">{form.email}</b></p>
            <p className="m-0 mt-1">رقم الطلب: <b dir="ltr" className="text-[#172338]">ORG-{createdOrganization.id}</b></p>
            <p className="m-0 mt-1">الحالة: <b className="text-[#A16207]">بانتظار الاعتماد</b></p>
          </div>
          <p className="mt-4 text-[12px] leading-6 text-[#64748B]">ستتمكن من تسجيل الدخول واستخدام خدمات جهة التدريب بعد اعتماد الطلب من الإدارة.</p>
          <button type="button" onClick={() => navigate("/training-provider/login", { replace: true })} data-tadreeb-motion="button" className="mt-5 flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#103B9B] text-[13px] font-bold text-white transition hover:bg-[#0B3286]">
            العودة إلى تسجيل الدخول <ArrowLeft size={16} />
          </button>
        </section>
      </ProviderRegisterLayout>
    );
  }

  return (
    <ProviderRegisterLayout>
      <header className="mb-5 text-right">
        <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-[#D9E4F6] bg-[#EEF4FF] px-3 py-1 text-[11px] font-semibold text-[#103B9B]">
          <Building2 size={14} /> بوابة جهة التدريب
        </div>
        <h1 className="m-0 text-[25px] font-bold leading-tight text-[#172338] sm:text-[29px]">تسجيل جهة تدريب جديدة</h1>
        <p className="mt-1.5 text-[12px] leading-6 text-[#64748B]">املأ بيانات مؤسستك لإرسال طلب الانضمام إلى بوابة التدريب الميداني. ستراجع الإدارة الطلب قبل تفعيل الحساب.</p>
      </header>

      <nav aria-label="أقسام نموذج التسجيل" className="mb-5 grid grid-cols-2 gap-2 rounded-xl border border-[#E1E7F0] bg-white p-2 sm:grid-cols-4">
        {[
          ["01", "بيانات الجهة", "#provider-section-organization"],
          ["02", "بيانات التواصل", "#provider-section-contact"],
          ["03", "التخصصات والوثائق", "#provider-section-documents"],
          ["04", "حساب الدخول", "#provider-section-account"],
        ].map(([number, label, href]) => (
          <a key={number} href={href} className="flex min-w-0 items-center gap-2 rounded-lg px-2 py-2 text-right transition hover:bg-[#F3F6FC]">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#EAF0FB] text-[10px] font-bold text-[#103B9B]">{number}</span>
            <span className="text-[10px] font-semibold text-[#475569] sm:text-[11px]">{label}</span>
          </a>
        ))}
      </nav>

      <form onSubmit={submit} noValidate className="space-y-4">
        <FormSection id="provider-section-organization" number="01" title="بيانات الجهة" icon={Building2}>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="اسم الجهة" required error={errors.name} className="sm:col-span-2">
              <input id="provider-name" value={form.name} onChange={(e) => updateField("name", e.target.value)} placeholder="اكتب الاسم الرسمي للجهة" className={fieldClass(errors.name)} />
            </Field>
            <Field label="نوع الجهة" required error={errors.type}>
              <select value={form.type} onChange={(e) => updateField("type", e.target.value)} className={fieldClass(errors.type)}>
                <option value="">اختر نوع الجهة</option>
                {ENTITY_TYPES.map((type) => <option key={type} value={type}>{type}</option>)}
              </select>
            </Field>
            <Field label="المدينة / المنطقة" required error={errors.city}>
              <div className="relative"><input value={form.city} onChange={(e) => updateField("city", e.target.value)} placeholder="مثال: غزة" className={`${fieldClass(errors.city)} pr-10`} /><MapPin size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#94A3B8]" /></div>
            </Field>
            <Field label="العنوان التفصيلي">
              <input value={form.address} onChange={(e) => updateField("address", e.target.value)} placeholder="الحي، الشارع، أو أقرب معلم" className={fieldClass()} />
            </Field>
            <Field label="رقم السجل التجاري أو الترخيص">
              <input value={form.registrationNumber} onChange={(e) => updateField("registrationNumber", e.target.value)} placeholder="أدخل الرقم إن وجد" className={fieldClass()} />
            </Field>
            <Field label="عدد المقاعد المتاحة للطلبة" required error={errors.seats}>
              <div className="relative"><input type="number" min="1" value={form.seats} onChange={(e) => updateField("seats", e.target.value)} placeholder="مثال: 5" className={`${fieldClass(errors.seats)} pr-10`} /><Users size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#94A3B8]" /></div>
            </Field>
            <Field label="نبذة عن الجهة وطبيعة العمل" className="sm:col-span-2">
              <textarea rows={3} value={form.description} onChange={(e) => updateField("description", e.target.value)} placeholder="اكتب نبذة مختصرة عن مجال عمل الجهة وطبيعة التدريب الذي يمكن تقديمه للطلبة..." className="min-h-[94px] w-full resize-y rounded-[8px] border border-[#D7DFEB] bg-white px-3.5 py-3 text-[13px] leading-6 outline-none transition placeholder:text-[#9AA6B7] focus:border-[#103B9B] focus:ring-2 focus:ring-[#103B9B]/10" />
            </Field>
          </div>
        </FormSection>

        <FormSection id="provider-section-contact" number="02" title="المشرف الميداني وبيانات التواصل" icon={UserRound}>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="اسم المشرف الميداني" required error={errors.supervisor}>
              <div className="relative"><input value={form.supervisor} onChange={(e) => updateField("supervisor", e.target.value)} placeholder="اسم المشرف المسؤول" className={`${fieldClass(errors.supervisor)} pr-10`} /><UserRound size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#94A3B8]" /></div>
            </Field>
            <Field label="رقم هاتف المشرف" required error={errors.supervisorPhone}>
              <div className="relative"><input dir="ltr" value={form.supervisorPhone} onChange={(e) => updateField("supervisorPhone", e.target.value)} placeholder="059XXXXXXX" className={`${fieldClass(errors.supervisorPhone)} pl-10 text-left`} /><Phone size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#94A3B8]" /></div>
            </Field>
            <Field label="البريد الإلكتروني للمشرف (اختياري)" className="sm:col-span-2">
              <div className="relative"><input dir="ltr" type="email" value={form.supervisorEmail} onChange={(e) => updateField("supervisorEmail", e.target.value)} placeholder="supervisor@company.ps" className={`${fieldClass()} pl-10 text-left`} /><Mail size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#94A3B8]" /></div>
            </Field>
          </div>
        </FormSection>

        <FormSection id="provider-section-documents" number="03" title="التخصصات المقبولة والوثائق" icon={BriefcaseBusiness}>
          <div>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <label className="text-[12px] font-bold text-[#334155]">التخصصات التي يمكن للجهة استقبال طلبة فيها <span className="mr-1 text-red-600">*</span></label>
              <span className="text-[10px] text-[#64748B]">{selectedSpecialtiesLabel}</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {SPECIALTIES.map((specialty) => {
                const selected = specializations.includes(specialty);
                return (
                  <button key={specialty} type="button" onClick={() => toggleSpecialty(specialty)} aria-pressed={selected} className={`rounded-full border px-3 py-2 text-[11px] font-semibold transition ${selected ? "border-[#103B9B] bg-[#EAF0FB] text-[#103B9B] shadow-sm" : "border-[#DCE3ED] bg-[#F8FAFC] text-[#526174] hover:border-[#AFC1E2] hover:bg-[#F1F5FB]"}`}>
                    {selected ? "✓ " : "+ "}{specialty}
                  </button>
                );
              })}
            </div>
            {errors.specializations && <ErrorText>{errors.specializations}</ErrorText>}
          </div>

          <div className="mt-5">
            <label htmlFor="provider-document" className="mb-2 block text-[12px] font-bold text-[#334155]">وثيقة تثبت نشاط الجهة (سجل أو ترخيص) <span className="mr-1 text-red-600">*</span></label>
            <label htmlFor="provider-document" className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed px-4 py-5 text-center transition hover:border-[#103B9B] hover:bg-[#F8FAFF] ${errors.document ? "border-red-400 bg-red-50/40" : "border-[#BFCDE3] bg-[#F8FAFC]"}`}>
              <span className="mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-[#EAF0FB] text-[#103B9B]"><FileUp size={20} /></span>
              <span className="text-[12px] font-bold text-[#334155]">اضغط لاختيار ملف PDF</span>
              <span className="mt-1 text-[10px] text-[#64748B]">الحد الأقصى لحجم الملف 5 ميجابايت</span>
              <input id="provider-document" type="file" accept="application/pdf,.pdf" onChange={handleDocument} className="sr-only" />
            </label>
            {document && (
              <div className="mt-2 flex items-center justify-between gap-3 rounded-lg border border-[#DCE7F8] bg-white px-3 py-2.5">
                <div className="flex min-w-0 items-center gap-2 text-right"><FileCheck2 size={18} className="shrink-0 text-[#15803D]" /><div className="min-w-0"><p className="truncate text-[11px] font-semibold text-[#334155]">{document.name}</p><p className="text-[10px] text-[#64748B]">{(document.size / (1024 * 1024)).toFixed(2)} MB</p></div></div>
                <button type="button" onClick={() => setDocument(null)} aria-label="إزالة الملف" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-[#64748B] hover:bg-red-50 hover:text-red-600"><X size={16} /></button>
              </div>
            )}
            {errors.document && <ErrorText>{errors.document}</ErrorText>}
            <p className="mt-2 text-[10px] leading-5 text-[#64748B]">في النسخة التجريبية يتم حفظ اسم الملف وبياناته ضمن الطلب، أما تخزين الملف نفسه فيتم عند ربط خدمة الملفات.</p>
          </div>
        </FormSection>

        <FormSection id="provider-section-account" number="04" title="حساب الدخول" icon={LockKeyhole}>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="البريد الإلكتروني للجهة" required error={errors.email} className="sm:col-span-2">
              <div className="relative"><input dir="ltr" type="email" value={form.email} onChange={(e) => updateField("email", e.target.value)} placeholder="name@company.ps" autoComplete="email" className={`${fieldClass(errors.email)} pl-10 text-left`} /><Mail size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#94A3B8]" /></div>
            </Field>
            <Field label="كلمة المرور" required error={errors.password}>
              <PasswordInput value={form.password} onChange={(value) => updateField("password", value)} visible={showPassword} toggle={() => setShowPassword((value) => !value)} placeholder="8 أحرف على الأقل" error={errors.password} />
            </Field>
            <Field label="تأكيد كلمة المرور" required error={errors.confirmPassword}>
              <PasswordInput value={form.confirmPassword} onChange={(value) => updateField("confirmPassword", value)} visible={showConfirm} toggle={() => setShowConfirm((value) => !value)} placeholder="أعد كتابة كلمة المرور" error={errors.confirmPassword} />
            </Field>
          </div>
        </FormSection>

        <div className="rounded-xl border border-[#DCE7F8] bg-white px-4 py-3.5">
          <label className="flex cursor-pointer items-start gap-2.5 text-right">
            <input type="checkbox" checked={acceptedTerms} onChange={(e) => { setAcceptedTerms(e.target.checked); setErrors((current) => ({ ...current, terms: "" })); }} className="mt-1 h-4 w-4 shrink-0 accent-[#103B9B]" />
            <span className="text-[11px] leading-6 text-[#475569]">أوافق على شروط استقبال المتدربين وسياسة حماية البيانات، وأتعهد بصحة المعلومات والوثائق المقدمة.</span>
          </label>
          {errors.terms && <ErrorText>{errors.terms}</ErrorText>}
        </div>

        {errors.general && <p role="alert" className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-[12px] leading-6 text-red-700"><AlertCircle size={15} className="mt-1 shrink-0" />{errors.general}</p>}

        <div className="flex flex-col-reverse items-stretch justify-between gap-3 pb-2 sm:flex-row sm:items-center">
          <p className="m-0 text-center text-[12px] text-[#64748B] sm:text-right">لديك حساب بالفعل؟ <Link to="/training-provider/login" className="font-bold text-[#103B9B] hover:underline">تسجيل الدخول</Link></p>
          <button type="submit" disabled={submitting} data-tadreeb-motion="button" className="flex h-12 items-center justify-center gap-2 rounded-lg bg-[#103B9B] px-7 text-[13px] font-bold text-white shadow-sm transition hover:bg-[#0B3286] hover:shadow-md disabled:cursor-not-allowed disabled:opacity-60">
            {submitting ? "جارٍ إرسال الطلب..." : "إرسال طلب التسجيل"}<ArrowLeft size={17} />
          </button>
        </div>
      </form>
    </ProviderRegisterLayout>
  );
}

function FormSection({ id, number, title, icon: Icon, children }) {
  return (
    <section id={id} className="scroll-mt-5 rounded-xl border border-[#E0E7F0] bg-white p-4 shadow-[0_2px_10px_rgba(15,23,42,0.025)] sm:p-5">
      <div className="mb-4 flex items-center gap-3 border-b border-[#E8EDF4] pb-3">
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#EAF0FB] text-[#103B9B]"><Icon size={18} /></span>
        <div className="min-w-0"><p className="m-0 text-[10px] font-bold text-[#8A98AB]">القسم {number}</p><h2 className="m-0 mt-0.5 text-[14px] font-bold text-[#103B9B]">{title}</h2></div>
      </div>
      {children}
    </section>
  );
}

function Field({ label, required, error, className = "", children }) {
  return (
    <div className={`min-w-0 text-right ${className}`}>
      <label className="mb-1.5 block text-[11px] font-semibold text-[#334155]">{label}{required && <span className="mr-1 text-red-600">*</span>}</label>
      {children}
      {error && <ErrorText>{error}</ErrorText>}
    </div>
  );
}

function fieldClass(error) {
  return `${control} ${error ? "border-red-400 focus:border-red-500 focus:ring-red-100" : ""}`;
}

function ErrorText({ children }) {
  return <p className="mt-1.5 flex items-center gap-1 text-[10px] leading-5 text-red-600"><AlertCircle size={12} />{children}</p>;
}

function PasswordInput({ value, onChange, visible, toggle, placeholder, error }) {
  return (
    <div className="relative">
      <input type={visible ? "text" : "password"} dir="ltr" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} autoComplete="new-password" className={`${fieldClass(error)} pl-10 text-left`} />
      <LockKeyhole size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#94A3B8]" />
      <button type="button" onClick={toggle} aria-label={visible ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"} className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-md text-[#64748B] transition hover:bg-[#F1F5F9]">
        {visible ? <EyeOff size={16} /> : <Eye size={16} />}
      </button>
    </div>
  );
}
