import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  Hash,
  LockKeyhole,
  Mail,
  Phone,
  School,
  UserRound,
} from "lucide-react";
import UnifiedAuthLayout from "../../components/auth/UnifiedAuthLayout";
import { MOBILE_HINT, MOBILE_PLACEHOLDER, emailError, mobileError, sanitizeMobile } from "../../utils/formValidation";
import {
  STUDENT_SPECIALTIES,
  UNIVERSITIES,
  UNIVERSITY_ID_PATTERN,
  coursesForSpecialty,
  isStudentEmailTaken,
  isUniversityIdTaken,
  registerStudent,
} from "../../services/studentRegistrations";
import { joinCourses, splitCourses } from "../../services/studentCourses";

// Same layout as the training-provider registration: data sections first, then the login account.
const STEPS = [
  { key: "university", label: "البيانات الجامعية" },
  { key: "course", label: "التخصص والمساق" },
];

const initialForm = {
  fullName: "",
  university: UNIVERSITIES.length === 1 ? UNIVERSITIES[0] : "",
  universityId: "",
  specialty: "",
  course: "",
  email: "",
  phone: "",
  password: "",
  confirmPassword: "",
};

const control =
  "h-11 w-full rounded-lg border border-[#D7DFEB] bg-white px-3.5 text-[13px] text-[#172338] outline-none transition placeholder:text-[#9AA6B7] focus:border-[#103B9B] focus:ring-2 focus:ring-[#103B9B]/10 disabled:cursor-not-allowed disabled:bg-[#F8FAFC] disabled:text-[#94A3B8]";

function universityIdError(university, universityId) {
  const id = String(universityId || "").trim();
  if (!id) return "الرقم الجامعي مطلوب.";
  if (!UNIVERSITY_ID_PATTERN.test(id)) return "الرقم الجامعي يتكون من أرقام فقط (6 إلى 12 رقماً).";
  if (university && isUniversityIdTaken(university, id)) return "هذا الرقم الجامعي مسجل مسبقاً في هذه الجامعة.";
  return "";
}

export default function StudentRegister() {
  const navigate = useNavigate();
  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState({});
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [created, setCreated] = useState(null);
  const [accountStep, setAccountStep] = useState(false);
  const [activeStep, setActiveStep] = useState("university");

  const courses = coursesForSpecialty(form.specialty);
  const stepDone = {
    university: Boolean(
      form.fullName.trim() && form.university && !universityIdError(form.university, form.universityId),
    ),
    course: Boolean(form.specialty && form.course),
  };

  const updateField = (key, value) => {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: "", general: "" }));
  };

  // The course list depends on the specialty: reset the course, and pick it when there is only one.
  const changeSpecialty = (specialty) => {
    const options = coursesForSpecialty(specialty);
    setForm((current) => ({ ...current, specialty, course: options.length === 1 ? options[0] : "" }));
    setErrors((current) => ({ ...current, specialty: "", course: "", general: "" }));
  };

  // Several courses can be taken in the same semester; they are kept in the list's order.
  const toggleCourse = (course) => {
    const chosen = splitCourses(form.course);
    updateField(
      "course",
      joinCourses(courses.filter((item) => (item === course ? !chosen.includes(item) : chosen.includes(item)))),
    );
  };

  // Changing the university re-checks the ID, since IDs are unique per university.
  const changeUniversity = (university) => {
    setForm((current) => ({ ...current, university }));
    setErrors((current) => ({
      ...current,
      university: "",
      universityId: form.universityId ? universityIdError(university, form.universityId) : "",
    }));
  };

  const validate = (includeAccount = true) => {
    const next = {};
    const name = form.fullName.trim();
    if (!name) next.fullName = "الاسم مطلوب.";
    else if (name.split(/\s+/).length < 3) next.fullName = "اكتب اسمك الثلاثي أو الرباعي كما في الجامعة.";
    if (!form.university) next.university = "يرجى اختيار الجامعة.";
    const idProblem = universityIdError(form.university, form.universityId);
    if (idProblem) next.universityId = idProblem;
    if (!form.specialty) next.specialty = "يرجى اختيار التخصص.";
    if (!form.course) next.course = "يرجى اختيار المساق.";
    if (!acceptedTerms) next.terms = "يجب الإقرار بصحة البيانات قبل المتابعة.";
    if (includeAccount) {
      const email = form.email.trim().toLowerCase();
      const emailProblem = emailError(email);
      if (emailProblem) next.email = emailProblem;
      else if (isStudentEmailTaken(email)) next.email = "هذا البريد الإلكتروني مستخدم في حساب آخر.";
      const phoneProblem = mobileError(form.phone);
      if (phoneProblem) next.phone = phoneProblem;
      if (!form.password) next.password = "كلمة المرور مطلوبة.";
      else if (form.password.length < 8) next.password = "يجب ألا تقل كلمة المرور عن 8 أحرف.";
      if (!form.confirmPassword) next.confirmPassword = "يرجى تأكيد كلمة المرور.";
      else if (form.password !== form.confirmPassword) next.confirmPassword = "كلمتا المرور غير متطابقتين.";
    }
    setErrors(next);
    const first = Object.keys(next)[0];
    if (first)
      requestAnimationFrame(() =>
        document.querySelector(`[data-field="${first}"]`)?.scrollIntoView({ behavior: "smooth", block: "center" }),
      );
    return Object.keys(next).length === 0;
  };

  const submit = (event) => {
    event.preventDefault();
    if (!validate(accountStep)) return;
    if (!accountStep) {
      setAccountStep(true);
      return;
    }
    setSubmitting(true);
    try {
      setCreated(
        registerStudent({
          fullName: form.fullName,
          university: form.university,
          universityId: form.universityId,
          specialty: form.specialty,
          course: form.course,
          email: form.email,
          phone: form.phone,
          password: form.password,
        }),
      );
    } catch (error) {
      setErrors((current) => ({ ...current, general: error.message || "تعذر إرسال طلب التسجيل. حاول مرة أخرى." }));
    } finally {
      setSubmitting(false);
    }
  };

  if (created) {
    return (
      <UnifiedAuthLayout activeRole="student" mode="register">
        <section className="mx-auto mt-8 max-w-[620px] rounded-2xl border border-[#B9E7C8] bg-white p-6 text-right shadow-sm sm:mt-12 sm:p-9">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#DCFCE7] text-[#15803D]">
            <CheckCircle2 size={30} />
          </div>
          <h1 className="mt-5 text-[24px] font-bold text-[#172338]">تم إرسال طلب التسجيل بنجاح</h1>
          <p className="mt-2 text-[13px] leading-7 text-[#64748B]">
            وصل طلبك إلى المشرف الأكاديمي، وسيبقى الحساب بانتظار مراجعة البيانات والموافقة عليه.
          </p>
          <div className="mt-5 rounded-xl border border-[#DCE7F8] bg-[#F5F8FF] p-4 text-[12px] leading-6 text-[#475569]">
            <p className="m-0">
              الاسم: <b className="text-[#172338]">{created.fullName}</b>
            </p>
            <p className="m-0 mt-1">
              الرقم الجامعي:{" "}
              <b dir="ltr" className="text-[#172338]">
                {created.universityId}
              </b>
            </p>
            <p className="m-0 mt-1">
              التخصص والمساق:{" "}
              <b className="text-[#172338]">
                {created.specialty} · {created.course}
              </b>
            </p>
            <p className="m-0 mt-1">
              الحالة: <b className="text-[#A16207]">بانتظار موافقة المشرف</b>
            </p>
          </div>
          <p className="mt-4 text-[12px] leading-6 text-[#64748B]">
            بعد الموافقة سجّل الدخول برقمك الجامعي وكلمة المرور التي اخترتها. سنرسل إشعار القبول إلى بريدك{" "}
            <b dir="ltr" className="text-[#172338]">
              {created.email}
            </b>
            .
          </p>
          <button
            type="button"
            onClick={() => navigate("/student/login", { replace: true })}
            data-tadreeb-motion="button"
            className="mt-5 flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#103B9B] text-[13px] font-bold text-white transition hover:bg-[#0A2C78]"
          >
            العودة إلى تسجيل الدخول <ArrowLeft size={16} />
          </button>
        </section>
      </UnifiedAuthLayout>
    );
  }

  return (
    <UnifiedAuthLayout activeRole="student" mode="register">
      {/* Title and progress stay pinned while only the form scrolls beneath them. */}
      <div className="sticky -top-6 z-20 -mx-2 -mt-6 mb-1 bg-white px-2 pt-8 lg:-top-8 lg:-mt-8 lg:pt-10 shadow-[0_10px_12px_-12px_rgba(15,23,42,0.25)]">
        <header className="mb-4 text-right">
          <h1 className="m-0 text-[24px] font-bold sm:text-[28px]">
            {accountStep ? "إنشاء حساب الدخول" : "تسجيل طالب جديد"}
          </h1>
          <p className="m-0 mt-[6px] text-[13px] text-[#64748B]">
            {accountStep
              ? "أدخل بريدك الإلكتروني واختر كلمة مرور لإكمال إرسال طلب التسجيل."
              : "املأ بياناتك الجامعية لإرسال طلب الانضمام إلى بوابة التدريب الميداني. سيراجع المشرف الأكاديمي الطلب قبل تفعيل الحساب."}
          </p>
        </header>
        <StepProgress
          steps={STEPS}
          done={accountStep ? { university: true, course: true } : stepDone}
          active={accountStep ? "" : activeStep}
          accountStep={accountStep}
        />
      </div>
      <form
        onSubmit={submit}
        noValidate
        className="space-y-4 pt-3 [&_input]:scroll-mt-48 [&_select]:scroll-mt-48 [&_button]:scroll-mt-48"
      >
        {!accountStep ? (
          <>
            <FormSection
              title="البيانات الجامعية"
              step={1}
              done={stepDone.university}
              onFocus={() => setActiveStep("university")}
            >
              <div className="grid grid-cols-1 gap-4">
                <Field name="fullName" label="الاسم" required error={errors.fullName}>
                  <IconInput
                    icon={UserRound}
                    value={form.fullName}
                    onChange={(v) => updateField("fullName", v)}
                    placeholder="الاسم الرباعي كما في الجامعة"
                    error={errors.fullName}
                  />
                </Field>
                <Field name="university" label="الجامعة" required error={errors.university}>
                  <IconSelect
                    icon={School}
                    value={form.university}
                    onChange={changeUniversity}
                    placeholder="اختر الجامعة"
                    options={UNIVERSITIES}
                    error={errors.university}
                  />
                </Field>
                <Field
                  name="universityId"
                  label="الرقم الجامعي"
                  required
                  error={errors.universityId}
                  hint={!errors.universityId ? "يجب ألا يكون الرقم مسجلاً مسبقاً في نفس الجامعة." : ""}
                >
                  <IconInput
                    icon={Hash}
                    inputMode="numeric"
                    maxLength={12}
                    dir="ltr"
                    value={form.universityId}
                    onChange={(v) => updateField("universityId", v.replace(/\D/g, ""))}
                    onBlur={() =>
                      setErrors((c) => ({
                        ...c,
                        universityId: form.universityId ? universityIdError(form.university, form.universityId) : "",
                      }))
                    }
                    placeholder="أدخل رقمك الجامعي"
                    error={errors.universityId}
                    valid={Boolean(form.university) && !universityIdError(form.university, form.universityId)}
                  />
                </Field>
              </div>
            </FormSection>
            <FormSection title="التخصص والمساق" step={2} done={stepDone.course} onFocus={() => setActiveStep("course")}>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field name="specialty" label="التخصص" required error={errors.specialty}>
                  <IconSelect
                    icon={GraduationCap}
                    value={form.specialty}
                    onChange={changeSpecialty}
                    placeholder="اختر التخصص"
                    options={STUDENT_SPECIALTIES}
                    error={errors.specialty}
                  />
                </Field>
                <Field
                  name="course"
                  label="المساق"
                  required
                  error={errors.course}
                  hint={
                    errors.course
                      ? ""
                      : !form.specialty
                        ? "اختر التخصص أولاً لتظهر مساقاته."
                        : courses.length > 1
                          ? "يمكنك اختيار أكثر من مساق في نفس الفصل."
                          : ""
                  }
                >
                  {courses.length > 1 ? (
                    <div role="group" aria-label="المساق" className="flex flex-wrap gap-2">
                      {courses.map((course) => {
                        const checked = splitCourses(form.course).includes(course);
                        return (
                          <label
                            key={course}
                            className={`flex h-11 flex-auto cursor-pointer items-center gap-2 whitespace-nowrap rounded-lg border px-3 text-[13px] transition ${
                              checked
                                ? "border-[#103B9B] bg-[#EEF3FF] font-semibold text-[#103B9B]"
                                : errors.course
                                  ? "border-red-400 bg-white text-[#172338]"
                                  : "border-[#D7DFEB] bg-white text-[#172338] hover:border-[#103B9B]"
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleCourse(course)}
                              className="h-4 w-4 shrink-0 accent-[#103B9B]"
                            />
                            {course}
                          </label>
                        );
                      })}
                    </div>
                  ) : (
                    <IconSelect
                      icon={BookOpen}
                      value={form.course}
                      onChange={(v) => updateField("course", v)}
                      placeholder={form.specialty ? "اختر المساق" : "اختر التخصص أولاً"}
                      options={courses}
                      disabled={!form.specialty}
                      error={errors.course}
                    />
                  )}
                </Field>
              </div>
            </FormSection>
            <div data-field="terms">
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
                أقر بأن البيانات المدخلة صحيحة ومطابقة لسجلي في الجامعة.
              </label>
              {errors.terms && <ErrorText>{errors.terms}</ErrorText>}
            </div>
          </>
        ) : (
          <FormSection title="حساب الدخول">
            <div className="space-y-4">
              <Field
                label="البريد الإلكتروني"
                required
                error={errors.email}
                name="email"
                hint={!errors.email ? "يفضّل بريد Gmail؛ سنرسل عليه إشعار قبول الحساب والتنبيهات." : ""}
              >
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
                  placeholder="name@gmail.com"
                  error={errors.email}
                />
              </Field>
              <Field
                name="phone"
                label="رقم الهاتف"
                required
                error={errors.phone}
                hint={!errors.phone ? MOBILE_HINT : ""}
              >
                <IconInput
                  icon={Phone}
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  dir="ltr"
                  value={form.phone}
                  onChange={(v) => updateField("phone", sanitizeMobile(v))}
                  onBlur={() => {
                    const problem = form.phone ? mobileError(form.phone) : "";
                    setErrors((c) => ({ ...c, phone: problem }));
                  }}
                  placeholder={MOBILE_PLACEHOLDER}
                  error={errors.phone}
                  valid={!mobileError(form.phone)}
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
              <p className="m-0 text-[11px] leading-5 text-[#64748B]">
                ستسجّل الدخول لاحقاً برقمك الجامعي{" "}
                <b dir="ltr" className="text-[#172338]">
                  {form.universityId}
                </b>{" "}
                وكلمة المرور هذه.
              </p>
            </div>
          </FormSection>
        )}
        {errors.general && <ErrorText>{errors.general}</ErrorText>}
        <button
          type="submit"
          disabled={submitting}
          data-tadreeb-motion="button"
          className="flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-[#103B9B] text-[14px] font-bold text-white transition motion-safe:hover:-translate-y-px hover:shadow-md hover:bg-[#0A2C78] disabled:opacity-60"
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
            العودة إلى البيانات الجامعية
          </button>
        )}
        <p className="text-center text-[12px] text-[#64748B]">
          لديك حساب؟{" "}
          <Link to="/student/login" className="font-bold text-[#103B9B] hover:underline">
            تسجيل الدخول
          </Link>
        </p>
      </form>
    </UnifiedAuthLayout>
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
      <div className="grid grid-cols-2 gap-1.5">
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
                className={`m-0 mt-1.5 truncate text-[11px] font-semibold transition-colors ${isDone ? "text-[#103B9B]" : isActive ? "text-[#4466B5]" : "text-[#94A3B8]"}`}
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
          اكتملت البيانات الجامعية — الخطوة الأخيرة: إنشاء حساب الدخول.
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

function IconSelect({ icon: Icon, value, onChange, placeholder, options, error, disabled }) {
  return (
    <div className="relative">
      <select
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={!!error}
        className={`${fieldClass(error)} pr-10 text-right ${value ? "" : "text-[#9AA6B7]"}`}
      >
        <option value="">{placeholder}</option>
        {options.map((option) => (
          <option key={option} value={option} className="text-[#172338]">
            {option}
          </option>
        ))}
      </select>
      <Icon size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#94A3B8]" />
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
        <p className="mt-1.5 text-[11px] leading-5 text-[#64748B]">{hint}</p>
      ) : null}
    </div>
  );
}

function fieldClass(error) {
  return `${control} ${error ? "border-red-400 focus:border-red-500 focus:ring-red-100" : ""}`;
}

function ErrorText({ children }) {
  return (
    <p className="mt-1.5 flex items-center gap-1 text-[11px] leading-5 text-red-600">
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
        className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-[#64748B] transition hover:bg-[#F1F5F9]"
      >
        {visible ? <EyeOff size={16} /> : <Eye size={16} />}
      </button>
    </div>
  );
}
