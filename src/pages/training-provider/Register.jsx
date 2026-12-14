import { useState } from "react";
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
import SpecialtyChips from "../../components/shared/SpecialtyChips";
import FileDropZone from "../../components/shared/FileDropZone";
import { PROVIDER_SPECIALTIES } from "../../constants/providerSpecialties";
import { emailError, mobileError, MOBILE_HINT, MOBILE_PLACEHOLDER, sanitizeMobile } from "../../utils/formValidation";

const SPECIALTIES = PROVIDER_SPECIALTIES;

// The four data-entry sections of the first step, in page order.
const STEPS = [
  { key: "organization", label: "بيانات الجهة" },
  { key: "contact", label: "المشرف والتواصل" },
  { key: "specialties", label: "التخصصات" },
  { key: "documents", label: "الوثائق" },
];

const ENTITY_TYPES = ["شركة", "مؤسسة", "جهة حكومية", "مستشفى أو مركز صحي", "جمعية أو مؤسسة أهلية", "مصنع", "أخرى"];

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

const control =
  "h-11 w-full rounded-[8px] border border-[#D7DFEB] bg-white px-3.5 text-[13px] text-[#172338] outline-none transition placeholder:text-[#9AA6B7] focus:border-[#103B9B] focus:ring-2 focus:ring-[#103B9B]/10";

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

  const [accountStep, setAccountStep] = useState(false);
  const [activeStep, setActiveStep] = useState("organization");

  const stepDone = {
    organization: Boolean(
      form.name.trim() &&
      form.type &&
      form.city.trim() &&
      Number.isInteger(Number(form.seats)) &&
      Number(form.seats) >= 1,
    ),
    contact: Boolean(form.supervisor.trim()) && !mobileError(form.supervisorPhone),
    specialties: specializations.length > 0,
    documents: Boolean(document),
  };

  const updateField = (key, value) => {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: "", general: "" }));
  };

  const changeSpecialties = (next) => {
    setSpecializations(next);
    setErrors((current) => ({ ...current, specializations: "" }));
  };

  const handleDocument = (file) => {
    if (!file) return;
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      setErrors((current) => ({ ...current, document: "يرجى اختيار ملف بصيغة PDF فقط." }));
      setDocument(null);
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setErrors((current) => ({ ...current, document: "حجم الملف يجب ألا يتجاوز 5 ميجابايت." }));
      setDocument(null);
      return;
    }
    setDocument(file);
    setErrors((current) => ({ ...current, document: "" }));
  };

  const validate = (includeAccount = true) => {
    const next = {};
    const email = form.email.trim().toLowerCase();

    if (!form.name.trim()) next.name = "اسم الجهة مطلوب.";
    if (!form.type) next.type = "يرجى تحديد نوع الجهة.";
    if (!form.city.trim()) next.city = "المدينة أو المنطقة مطلوبة.";
    if (!form.seats || !Number.isInteger(Number(form.seats)) || Number(form.seats) < 1)
      next.seats = "أدخل عدداً صحيحاً للمقاعد المتاحة.";
    if (!form.supervisor.trim()) next.supervisor = "اسم المشرف الميداني مطلوب.";
    const phoneProblem = mobileError(form.supervisorPhone);
    if (phoneProblem) next.supervisorPhone = phoneProblem;
    if (includeAccount) {
      const emailProblem = emailError(email);
      if (emailProblem) next.email = emailProblem;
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
    const first = Object.keys(next)[0];
    if (first)
      requestAnimationFrame(() =>
        window.document
          .querySelector(`[data-field="${first}"]`)
          ?.scrollIntoView({ behavior: "smooth", block: "center" }),
      );
    return Object.keys(next).length === 0;
  };

  const submit = async (event) => {
    event.preventDefault();
    if (!validate(accountStep)) return;
    if (!accountStep) {
      setAccountStep(true);
      return;
    }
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
        phone: sanitizeMobile(form.supervisorPhone),
        contact_phone: sanitizeMobile(form.supervisorPhone),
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
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#DCFCE7] text-[#15803D]">
            <CheckCircle2 size={30} />
          </div>
          <h1 className="mt-5 text-[25px] font-bold text-[#172338]">تم إرسال طلب التسجيل بنجاح</h1>
          <p className="mt-2 text-[13px] leading-7 text-[#64748B]">
            وصل طلب انضمام <strong className="text-[#172338]">{createdOrganization.name}</strong> إلى إدارة التدريب
            الميداني، وسيبقى الحساب بانتظار مراجعة البيانات واعتماد الجهة.
          </p>
          <div className="mt-5 rounded-xl border border-[#DCE7F8] bg-[#F5F8FF] p-4 text-[12px] leading-6 text-[#475569]">
            <p className="m-0">
              البريد الإلكتروني:{" "}
              <b dir="ltr" className="text-[#172338]">
                {form.email}
              </b>
            </p>
            <p className="m-0 mt-1">
              رقم الطلب:{" "}
              <b dir="ltr" className="text-[#172338]">
                ORG-{createdOrganization.id}
              </b>
            </p>
            <p className="m-0 mt-1">
              الحالة: <b className="text-[#A16207]">بانتظار الاعتماد</b>
            </p>
          </div>
          <p className="mt-4 text-[12px] leading-6 text-[#64748B]">
            ستتمكن من تسجيل الدخول واستخدام خدمات جهة التدريب بعد اعتماد الطلب من الإدارة.
          </p>
          <button
            type="button"
            onClick={() => navigate("/training-provider/login", { replace: true })}
            data-tadreeb-motion="button"
            className="mt-5 flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#103B9B] text-[13px] font-bold text-white transition hover:bg-[#0B3286]"
          >
            العودة إلى تسجيل الدخول <ArrowLeft size={16} />
          </button>
        </section>
      </ProviderRegisterLayout>
    );
  }

  return (
    <ProviderRegisterLayout>
      {/* Title and progress stay pinned while only the form scrolls beneath them. */}
      <div className="sticky -top-6 z-20 -mx-2 -mt-6 mb-1 bg-white px-2 pt-8 lg:-top-8 lg:-mt-8 lg:pt-10 shadow-[0_10px_12px_-12px_rgba(15,23,42,0.25)]">
        <header className="mb-4 text-right">
          <h1 className="m-0 text-[26px] font-bold sm:text-[30px]">
            {accountStep ? "إنشاء حساب الدخول" : "تسجيل جهة تدريب جديدة"}
          </h1>
          <p className="m-0 mt-[6px] text-[13px] text-[#64748B]">
            {accountStep
              ? "أدخل بيانات الدخول لإكمال إرسال طلب التسجيل."
              : "املأ بيانات مؤسستك لإرسال طلب الانضمام إلى بوابة التدريب الميداني. ستراجع الإدارة الطلب قبل تفعيل الحساب."}
          </p>
        </header>
        <StepProgress
          steps={STEPS}
          done={accountStep ? Object.fromEntries(STEPS.map((step) => [step.key, true])) : stepDone}
          active={accountStep ? "" : activeStep}
          accountStep={accountStep}
        />
      </div>
      <form
        onSubmit={submit}
        noValidate
        className="space-y-4 pt-3 [&_input]:scroll-mt-48 [&_select]:scroll-mt-48 [&_textarea]:scroll-mt-48 [&_button]:scroll-mt-48"
      >
        {!accountStep ? (
          <>
            <FormSection
              title="بيانات الجهة"
              step={1}
              done={stepDone.organization}
              onFocus={() => setActiveStep("organization")}
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field name="name" label="اسم الجهة" required error={errors.name} className="sm:col-span-2">
                  <IconInput
                    icon={Building2}
                    value={form.name}
                    onChange={(v) => updateField("name", v)}
                    placeholder="اكتب اسم الجهة"
                    error={errors.name}
                  />
                </Field>
                <Field name="type" label="نوع الجهة" required error={errors.type}>
                  <select
                    value={form.type}
                    onChange={(e) => updateField("type", e.target.value)}
                    className={fieldClass(errors.type)}
                  >
                    <option value="">اختر النوع</option>
                    {ENTITY_TYPES.map((t) => (
                      <option key={t}>{t}</option>
                    ))}
                  </select>
                </Field>
                <Field name="city" label="الموقع" required error={errors.city}>
                  <IconInput
                    icon={MapPin}
                    value={form.city}
                    onChange={(v) => updateField("city", v)}
                    placeholder="المدينة / المنطقة"
                    error={errors.city}
                  />
                </Field>
                <Field name="seats" label="عدد المقاعد المتاحة للطلبة" required error={errors.seats}>
                  <IconInput
                    icon={Users}
                    type="number"
                    value={form.seats}
                    onChange={(v) => updateField("seats", v)}
                    placeholder="0"
                    error={errors.seats}
                  />
                </Field>
                <Field label="رقم السجل التجاري أو الترخيص">
                  <IconInput
                    icon={BriefcaseBusiness}
                    value={form.registrationNumber}
                    onChange={(v) => updateField("registrationNumber", v)}
                    placeholder="اختياري"
                  />
                </Field>
                <Field label="نبذة عن الجهة" className="sm:col-span-2">
                  <textarea
                    value={form.description}
                    onChange={(e) => updateField("description", e.target.value)}
                    placeholder="مجال العمل وطبيعة التدريب الذي تقدمه للطلبة..."
                    className={`${fieldClass()} !h-20 resize-y py-3`}
                  />
                </Field>
              </div>
            </FormSection>
            <FormSection
              title="المشرف الميداني وبيانات التواصل"
              step={2}
              done={stepDone.contact}
              onFocus={() => setActiveStep("contact")}
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field name="supervisor" label="اسم المشرف الميداني" required error={errors.supervisor}>
                  <IconInput
                    icon={UserRound}
                    value={form.supervisor}
                    onChange={(v) => updateField("supervisor", v)}
                    placeholder="الاسم"
                    error={errors.supervisor}
                  />
                </Field>
                <Field
                  label="رقم الجوال"
                  required
                  error={errors.supervisorPhone}
                  hint={!errors.supervisorPhone ? MOBILE_HINT : ""}
                  name="supervisorPhone"
                >
                  <IconInput
                    icon={Phone}
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    dir="ltr"
                    value={form.supervisorPhone}
                    onChange={(v) => updateField("supervisorPhone", sanitizeMobile(v))}
                    onBlur={() => {
                      const problem = form.supervisorPhone ? mobileError(form.supervisorPhone) : "";
                      setErrors((c) => ({ ...c, supervisorPhone: problem }));
                    }}
                    placeholder={MOBILE_PLACEHOLDER}
                    error={errors.supervisorPhone}
                    valid={!mobileError(form.supervisorPhone)}
                  />
                </Field>
              </div>
            </FormSection>
            <FormSection
              title="التخصصات المقبولة"
              step={3}
              done={stepDone.specialties}
              onFocus={() => setActiveStep("specialties")}
            >
              <div data-field="specializations">
                <SpecialtyChips
                  options={SPECIALTIES}
                  value={specializations}
                  onChange={changeSpecialties}
                  error={errors.specializations}
                  ariaLabel="التخصصات المقبولة"
                />
              </div>
              <p className="mt-3 text-[12px] text-[#64748B]">
                {specializations.length
                  ? `تم اختيار ${specializations.length} من ${SPECIALTIES.length} تخصصات.`
                  : "يمكنك اختيار أكثر من تخصص."}
              </p>
              {errors.specializations && <ErrorText>{errors.specializations}</ErrorText>}
            </FormSection>
            <FormSection title="الوثائق" step={4} done={stepDone.documents} onFocus={() => setActiveStep("documents")}>
              <div data-field="document" onFocusCapture={() => setActiveStep("documents")}>
                <FileDropZone
                  accept="application/pdf,.pdf"
                  onFile={handleDocument}
                  icon={FileUp}
                  title="رفع وثيقة تثبت نشاط الجهة (سجل أو ترخيص)"
                  hint="PDF حتى 5 MB"
                  buttonLabel={document ? "استبدال الملف" : "اختيار ملف"}
                  error={errors.document}
                />
              </div>
              {document && (
                <div className="mt-2 flex items-center gap-2 rounded-lg border border-[#B9E7C8] bg-[#F0FDF4] px-3 py-2 text-[12px] text-[#166534]">
                  <FileCheck2 size={16} />
                  <span className="min-w-0 flex-1 truncate" dir="auto">
                    {document.name}
                  </span>
                  <span className="shrink-0 text-[11px] text-[#15803D]">
                    {(document.size / 1024 / 1024).toFixed(2)} MB
                  </span>
                  <button
                    type="button"
                    aria-label="إزالة الملف"
                    onClick={() => setDocument(null)}
                    className="rounded p-1 hover:bg-white"
                  >
                    <X size={16} />
                  </button>
                </div>
              )}
              {errors.document && <ErrorText>{errors.document}</ErrorText>}
            </FormSection>
            <label className="flex items-start gap-2 text-[12px] text-[#334155]">
              <input
                type="checkbox"
                checked={acceptedTerms}
                onChange={(e) => {
                  setAcceptedTerms(e.target.checked);
                  setErrors((c) => ({ ...c, terms: "" }));
                }}
                className="mt-1 h-4 w-4 accent-[#103B9B]"
              />
              أوافق على شروط استقبال المتدربين وسياسة حماية البيانات.
            </label>
            {errors.terms && <ErrorText>{errors.terms}</ErrorText>}
          </>
        ) : (
          <FormSection title="حساب الدخول">
            <div className="space-y-4">
              <Field label="البريد الإلكتروني للجهة" required error={errors.email} name="email">
                <IconInput
                  icon={Mail}
                  type="email"
                  dir="ltr"
                  value={form.email}
                  onBlur={() => {
                    const problem = form.email ? emailError(form.email) : "";
                    setErrors((c) => ({ ...c, email: problem }));
                  }}
                  onChange={(v) => updateField("email", v)}
                  placeholder="name@company.ps"
                  error={errors.email}
                />
              </Field>
              <Field name="password" label="كلمة المرور" required error={errors.password}>
                <PasswordInput
                  value={form.password}
                  onChange={(v) => updateField("password", v)}
                  visible={showPassword}
                  toggle={() => setShowPassword((v) => !v)}
                  placeholder="8 أحرف على الأقل"
                  error={errors.password}
                />
              </Field>
              <Field name="confirmPassword" label="تأكيد كلمة المرور" required error={errors.confirmPassword}>
                <PasswordInput
                  value={form.confirmPassword}
                  onChange={(v) => updateField("confirmPassword", v)}
                  visible={showConfirm}
                  toggle={() => setShowConfirm((v) => !v)}
                  placeholder="أعد كتابة كلمة المرور"
                  error={errors.confirmPassword}
                />
              </Field>
            </div>
          </FormSection>
        )}
        {errors.general && <ErrorText>{errors.general}</ErrorText>}
        <button
          type="submit"
          disabled={submitting}
          data-tadreeb-motion="button"
          className="flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-[#103B9B] text-[14px] font-bold text-white transition motion-safe:hover:-translate-y-px hover:shadow-md hover:bg-[#0B3286] disabled:opacity-60"
        >
          {submitting ? "جارٍ إرسال الطلب..." : "إرسال طلب التسجيل"}
          <ArrowLeft size={17} />
        </button>
        {accountStep && (
          <button
            type="button"
            onClick={() => setAccountStep(false)}
            className="w-full rounded-lg border py-2 text-[13px]"
          >
            العودة إلى بيانات الجهة
          </button>
        )}
        <p className="text-center text-[12px] text-[#64748B]">
          لديك حساب؟{" "}
          <Link to="/training-provider/login" className="font-bold text-[#103B9B] hover:underline">
            تسجيل الدخول
          </Link>
        </p>
      </form>
    </ProviderRegisterLayout>
  );
}

function StepProgress({ steps, done, active, accountStep }) {
  const completed = steps.filter((step) => done[step.key]).length;
  return (
    <div
      className="pb-3"
      role="progressbar"
      aria-label="تقدم تعبئة الطلب"
      aria-valuemin={0}
      aria-valuemax={steps.length}
      aria-valuenow={completed}
    >
      <div className="grid grid-cols-4 gap-1.5">
        {steps.map((step, index) => {
          const isDone = done[step.key];
          const isActive = active === step.key;
          return (
            <div key={step.key} className="min-w-0">
              <div className="h-1.5 overflow-hidden rounded-full bg-[#DCE7F8]">
                <span
                  className={`block h-full rounded-full transition-all duration-500 ease-out ${isDone ? "w-full bg-[#103B9B]" : isActive ? "w-1/2 bg-[#6F8FD8]" : "w-0 bg-[#103B9B]"}`}
                />
              </div>
              <p
                className={`m-0 mt-1.5 truncate text-[10px] font-semibold transition-colors sm:text-[11px] ${isDone ? "text-[#103B9B]" : isActive ? "text-[#4466B5]" : "text-[#94A3B8]"}`}
              >
                {isDone ? "✓ " : `${index + 1}. `}
                {step.label}
              </p>
            </div>
          );
        })}
      </div>
      {accountStep && (
        <p className="m-0 mt-2 text-[11px] font-semibold text-[#15803D]">
          اكتملت بيانات الجهة — الخطوة الأخيرة: إنشاء حساب الدخول.
        </p>
      )}
    </div>
  );
}

function FormSection({ title, step, done, onFocus, children }) {
  return (
    <section
      onFocusCapture={onFocus}
      onPointerDownCapture={onFocus}
      className={`rounded-xl border bg-white p-5 transition-colors ${done ? "border-[#C9D7F2]" : "border-[#E0E7F0]"}`}
    >
      <h2 className="mb-4 flex items-center gap-2 border-b border-[#E0E7F0] pb-3 text-[16px] font-bold text-[#103B9B]">
        {step && (
          <span
            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] transition-colors ${done ? "bg-[#103B9B] text-white" : "bg-[#EAF0FC] text-[#103B9B]"}`}
          >
            {done ? <CheckCircle2 size={14} /> : step}
          </span>
        )}
        {title}
      </h2>
      {children}
    </section>
  );
}
function IconInput({
  icon: Icon,
  value,
  onChange,
  onBlur,
  placeholder,
  error,
  valid,
  type = "text",
  inputMode,
  maxLength,
  dir,
}) {
  return (
    <div className="relative">
      <input
        type={type}
        inputMode={inputMode}
        maxLength={maxLength}
        dir={dir}
        min={type === "number" ? 1 : undefined}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onBlur}
        placeholder={placeholder}
        aria-invalid={!!error}
        className={`${fieldClass(error)} pr-10 text-right ${valid && value ? "!border-[#86C9A0]" : ""}`}
      />
      <Icon size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#94A3B8]" />
      {valid && value ? (
        <CheckCircle2
          size={16}
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#16A34A]"
        />
      ) : null}
    </div>
  );
}

function Field({ label, required, error, hint, name, className = "", children }) {
  return (
    <div data-field={name} className={`min-w-0 text-right ${className}`}>
      <label className="mb-1.5 block text-[13px] font-medium text-[#334155]">
        {label}
        {required && <span className="mr-1 text-red-600">*</span>}
      </label>
      {children}
      {error ? (
        <ErrorText>{error}</ErrorText>
      ) : hint ? (
        <p className="mt-1.5 text-[10px] leading-5 text-[#64748B]">{hint}</p>
      ) : null}
    </div>
  );
}

function fieldClass(error) {
  return `${control} ${error ? "border-red-400 focus:border-red-500 focus:ring-red-100" : ""}`;
}

function ErrorText({ children }) {
  return (
    <p className="mt-1.5 flex items-center gap-1 text-[10px] leading-5 text-red-600">
      <AlertCircle size={12} />
      {children}
    </p>
  );
}

function PasswordInput({ value, onChange, visible, toggle, placeholder, error }) {
  return (
    <div className="relative">
      <input
        type={visible ? "text" : "password"}
        dir="ltr"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoComplete="new-password"
        className={`${fieldClass(error)} pl-10 text-left`}
      />
      <LockKeyhole size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#94A3B8]" />
      <button
        type="button"
        onClick={toggle}
        aria-label={visible ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
        className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-md text-[#64748B] transition hover:bg-[#F1F5F9]"
      >
        {visible ? <EyeOff size={16} /> : <Eye size={16} />}
      </button>
    </div>
  );
}
