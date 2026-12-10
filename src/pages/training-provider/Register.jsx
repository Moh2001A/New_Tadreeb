import { useRef, useState } from "react";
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
  "الهيدروليك والنيوماتك", "إلكترونيات صناعية وتحكم", "التصميم والمونتاج",
  "تصميم جرافيكي للفضائيات", "البرمجيات وقواعد البيانات",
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
  const documentInputRef = useRef(null);
  const [form, setForm] = useState(initialForm);
  const [specializations, setSpecializations] = useState([]);
  const [document, setDocument] = useState(null);
  const [errors, setErrors] = useState({});
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [createdOrganization, setCreatedOrganization] = useState(null);

  const [accountStep, setAccountStep] = useState(false);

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
    if (!file) return;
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

  const validate = (includeAccount = true) => {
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
    if (includeAccount) {
    if (!email) next.email = "البريد الإلكتروني مطلوب.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) next.email = "يرجى إدخال بريد إلكتروني صحيح.";
    else if (findOrganizationByEmail(email)) next.email = "هذا البريد مرتبط بجهة تدريب مسجلة مسبقاً.";
    if (!form.password) next.password = "كلمة المرور مطلوبة.";
    else if (form.password.length < 8) next.password = "يجب ألا تقل كلمة المرور عن 8 أحرف.";
    if (!form.confirmPassword) next.confirmPassword = "يرجى تأكيد كلمة المرور.";
    else if (form.password !== form.confirmPassword) next.confirmPassword = "كلمتا المرور غير متطابقتين.";
    }
    if (!specializations.length) next.specializations = "اختر تخصصاً واحداً على الأقل.";
    if (!document) next.document = "يرجى إرفاق وثيقة تثبت نشاط الجهة.";
    if (!acceptedTerms) next.terms = "يجب الموافقة على شروط استقبال المتدربين وسياسة حماية البيانات.";

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const submit = async (event) => {
    event.preventDefault();
    if (!validate(accountStep)) return;
    if (!accountStep) { setAccountStep(true); return; }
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
        documentFile: document || null,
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
      <header className="mb-4 text-right">
        <h1 className="m-0 text-[26px] font-bold sm:text-[30px]">{accountStep ? "إنشاء حساب الدخول" : "تسجيل جهة تدريب جديدة"}</h1>
        <p className="m-0 mt-[6px] text-[13px] text-[#64748B]">{accountStep ? "أدخل بيانات الدخول لإكمال إرسال طلب التسجيل." : "املأ بيانات مؤسستك لإرسال طلب الانضمام إلى بوابة التدريب الميداني. ستراجع الإدارة الطلب قبل تفعيل الحساب."}</p>
      </header>
      <div className="mb-4 grid grid-cols-3 gap-1" aria-hidden="true">{[0,1,2].map(i => <span key={i} className={`h-1.5 rounded-sm ${!accountStep || i < 2 ? "bg-[#103B9B]" : "bg-[#DCE7F8]"}`} />)}</div>
      <form onSubmit={submit} noValidate className="space-y-4">
        {!accountStep ? <>
        <FormSection title="بيانات الجهة">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="اسم الجهة" required error={errors.name} className="sm:col-span-2"><IconInput icon={Building2} value={form.name} onChange={v=>updateField("name",v)} placeholder="اكتب اسم الجهة" error={errors.name}/></Field>
            <Field label="نوع الجهة" required error={errors.type}><select value={form.type} onChange={e=>updateField("type",e.target.value)} className={fieldClass(errors.type)}><option value="">اختر النوع</option>{ENTITY_TYPES.map(t=><option key={t}>{t}</option>)}</select></Field>
            <Field label="الموقع" required error={errors.city}><IconInput icon={MapPin} value={form.city} onChange={v=>updateField("city",v)} placeholder="المدينة / المنطقة" error={errors.city}/></Field>
            <Field label="عدد المقاعد المتاحة للطلبة" required error={errors.seats}><IconInput icon={Users} type="number" value={form.seats} onChange={v=>updateField("seats",v)} placeholder="0" error={errors.seats}/></Field>
            <Field label="رقم السجل التجاري أو الترخيص"><IconInput icon={BriefcaseBusiness} value={form.registrationNumber} onChange={v=>updateField("registrationNumber",v)} placeholder="اختياري"/></Field>
            <Field label="نبذة عن الجهة" className="sm:col-span-2"><textarea value={form.description} onChange={e=>updateField("description",e.target.value)} placeholder="مجال العمل وطبيعة التدريب الذي تقدمه للطلبة..." className={`${fieldClass()} !h-20 resize-y py-3`}/></Field>
          </div>
        </FormSection>
        <FormSection title="المشرف الميداني وبيانات التواصل"><div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="اسم المشرف الميداني" required error={errors.supervisor}><IconInput icon={UserRound} value={form.supervisor} onChange={v=>updateField("supervisor",v)} placeholder="الاسم" error={errors.supervisor}/></Field>
          <Field label="رقم الهاتف" required error={errors.supervisorPhone}><IconInput icon={Phone} type="tel" value={form.supervisorPhone} onChange={v=>updateField("supervisorPhone",v)} placeholder="05XXXXXXXX" error={errors.supervisorPhone}/></Field>
        </div></FormSection>
        <FormSection title="التخصصات المقبولة"><div className="flex flex-wrap gap-2">{SPECIALTIES.map(t=><button type="button" key={t} aria-pressed={specializations.includes(t)} onClick={()=>toggleSpecialty(t)} data-tadreeb-motion="button" className={`rounded-full border px-3 py-2 text-[12px] transition motion-safe:hover:-translate-y-px ${specializations.includes(t)?"border-[#103B9B] bg-[#103B9B] text-white":"border-[#DCE3ED] bg-[#EEF2F7] text-[#526174] hover:border-[#103B9B]"}`}>{t}</button>)}</div><p className="mt-3 text-[12px] text-[#64748B]">يمكنك اختيار أكثر من تخصص.</p>{errors.specializations && <ErrorText>{errors.specializations}</ErrorText>}</FormSection>
        <FormSection title="الوثائق"><div className="flex flex-wrap items-center gap-3 rounded-xl border-2 border-dashed border-[#DCE3ED] bg-[#F8FAFC] p-4"><span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#EAF0FB] text-[#103B9B]"><FileUp size={20}/></span><div className="min-w-0 flex-1"><p className="text-[13px] font-bold">رفع وثيقة تثبت نشاط الجهة (سجل أو ترخيص)</p><p className="text-[11px] text-[#64748B]">PDF حتى 5 MB</p></div><button type="button" onClick={()=>documentInputRef.current?.click()} className="cursor-pointer rounded-lg border border-[#DCE3ED] bg-white px-4 py-2 text-[13px] font-bold hover:bg-[#EEF2F7] focus-visible:ring-2 focus-visible:ring-[#103B9B]">اختيار ملف</button><input ref={documentInputRef} type="file" accept="application/pdf,.pdf" hidden tabIndex={-1} onChange={e=>{handleDocument(e); e.target.value="";}}/></div>{document && <div className="mt-2 flex items-center gap-2 text-[12px]"><FileCheck2 size={16}/><span className="min-w-0 flex-1 truncate">{document.name}</span><button type="button" aria-label="إزالة الملف" onClick={()=>setDocument(null)}><X size={16}/></button></div>}{errors.document && <ErrorText>{errors.document}</ErrorText>}</FormSection>
        <label className="flex items-start gap-2 text-[12px] text-[#334155]"><input type="checkbox" checked={acceptedTerms} onChange={e=>{setAcceptedTerms(e.target.checked);setErrors(c=>({...c,terms:""}));}} className="mt-1 h-4 w-4 accent-[#103B9B]"/>أوافق على شروط استقبال المتدربين وسياسة حماية البيانات.</label>{errors.terms && <ErrorText>{errors.terms}</ErrorText>}
        </> : <FormSection title="حساب الدخول"><div className="space-y-4"><Field label="البريد الإلكتروني للجهة" required error={errors.email}><IconInput icon={Mail} type="email" value={form.email} onChange={v=>updateField("email",v)} placeholder="name@company.ps" error={errors.email}/></Field><Field label="كلمة المرور" required error={errors.password}><PasswordInput value={form.password} onChange={v=>updateField("password",v)} visible={showPassword} toggle={()=>setShowPassword(v=>!v)} placeholder="8 أحرف على الأقل" error={errors.password}/></Field><Field label="تأكيد كلمة المرور" required error={errors.confirmPassword}><PasswordInput value={form.confirmPassword} onChange={v=>updateField("confirmPassword",v)} visible={showConfirm} toggle={()=>setShowConfirm(v=>!v)} placeholder="أعد كتابة كلمة المرور" error={errors.confirmPassword}/></Field></div></FormSection>}
        {errors.general && <ErrorText>{errors.general}</ErrorText>}
        <button type="submit" disabled={submitting} data-tadreeb-motion="button" className="flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-[#103B9B] text-[14px] font-bold text-white transition motion-safe:hover:-translate-y-px hover:shadow-md hover:bg-[#0B3286] disabled:opacity-60">{submitting ? "جارٍ إرسال الطلب..." : "إرسال طلب التسجيل"}<ArrowLeft size={17}/></button>
        {accountStep && <button type="button" onClick={()=>setAccountStep(false)} className="w-full rounded-lg border py-2 text-[13px]">العودة إلى بيانات الجهة</button>}
        <p className="text-center text-[12px] text-[#64748B]">لديك حساب؟ <Link to="/training-provider/login" className="font-bold text-[#103B9B] hover:underline">تسجيل الدخول</Link></p>
      </form>
    </ProviderRegisterLayout>
  );
}

function FormSection({title,children}) { return <section className="rounded-xl border border-[#E0E7F0] bg-white p-5"><h2 className="mb-4 border-b border-[#E0E7F0] pb-3 text-[16px] font-bold text-[#103B9B]">{title}</h2>{children}</section>; }
function IconInput({icon:Icon,value,onChange,placeholder,error,type="text"}) { return <div className="relative"><input type={type} min={type==="number"?1:undefined} value={value} onChange={e=>onChange(e.target.value)} placeholder={placeholder} className={`${fieldClass(error)} pr-10 text-right`}/><Icon size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#94A3B8]"/></div>; }

function Field({ label, required, error, className = "", children }) {
  return (
    <div className={`min-w-0 text-right ${className}`}>
      <label className="mb-1.5 block text-[13px] font-medium text-[#334155]">{label}{required && <span className="mr-1 text-red-600">*</span>}</label>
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
