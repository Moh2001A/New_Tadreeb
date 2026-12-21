import { useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { BookOpen, Camera, CheckCircle2, Eye, EyeOff, Info, Pencil, Settings, Trash2, UserRound } from "lucide-react";
import { getCurrentUser, updateMyContact } from "../../api/auth";
import Header from "../../components/student/Header";
import Sidebar from "../../components/student/Sidebar";
import AcademicFooter from "../../components/shared/AcademicFooter";
import ImageCropModal from "../../components/shared/ImageCropModal";
import { coursesOfStudent } from "../../services/studentCourses";
import { initialsOf, saveStudentPhoto, useStudentPhoto } from "../../services/studentPhoto";
import { changeStudentPassword, isStudentEmailTaken } from "../../services/studentRegistrations";
import { toast } from "../../services/toast";
import { MOBILE_HINT, MOBILE_PLACEHOLDER, emailError, mobileError, sanitizeMobile } from "../../utils/formValidation";
import RegisteredCourses from "./Courses";

const TABS = [
  ["info", "البيانات الشخصية", UserRound],
  ["courses", "المساقات المسجلة", BookOpen],
  ["settings", "الإعدادات", Settings],
];
const PHOTO_TYPES = ["image/png", "image/jpeg", "image/webp"];
const PHOTO_LIMIT = 5 * 1024 * 1024;

/** The student's profile: photo, account details, registered courses and account settings. */
export default function Profile() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const tab = TABS.some(([id]) => id === params.get("tab")) ? params.get("tab") : "info";
  const user = getCurrentUser();

  return (
    <div dir="rtl" className="flex h-dvh w-full overflow-hidden bg-[#F8FAFC] font-['Cairo'] text-[#172033]">
      <Sidebar />
      <div className="flex h-dvh min-w-0 flex-1 flex-col overflow-hidden">
        <Header />
        <main className="min-h-0 flex-1 overflow-y-auto student-page-main px-4 pb-8 pt-5 sm:px-5 sm:pt-6 md:px-6 md:pt-7 xl:px-[40px] xl:pb-[40px] xl:pt-[14px]">
          <div className="mx-auto w-full max-w-[1240px]">
            <nav className="mb-5 flex items-center gap-2 text-[12px] text-[#94A3B8] student-page-breadcrumb tadreeb-page-breadcrumb">
              <button onClick={() => navigate("/student/dashboard")} className="bg-transparent p-0 text-inherit">
                الرئيسية
              </button>
              <span>›</span>
              <span className="font-semibold text-[#64748B]">الملف الشخصي</span>
            </nav>
            <header className="mb-6 text-right">
              <h1 className="m-0 text-[24px] font-bold leading-[1.4] text-[#172033] sm:text-[28px]">الملف الشخصي</h1>
              <p className="mt-2 text-[14px] text-[#94A3B8]">صورتك وبياناتك ومساقاتك وإعدادات حسابك.</p>
            </header>

            <PhotoCard user={user} />

            <div role="tablist" aria-label="أقسام الملف الشخصي" className="mb-4 flex gap-1.5 sm:gap-2">
              {TABS.map(([id, label, Icon]) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={tab === id}
                  onClick={() => setParams({ tab: id }, { replace: true })}
                  className={`inline-flex h-9 flex-auto items-center justify-center gap-1 whitespace-nowrap rounded-lg border border-[#103B9B] px-1.5 text-[11px] font-semibold sm:h-10 sm:flex-none sm:gap-2 sm:px-4 sm:text-[12px] ${
                    tab === id ? "bg-[#103B9B] text-white" : "bg-white text-[#103B9B] hover:bg-[#F0F4FF]"
                  }`}
                >
                  <Icon className="hidden h-3.5 w-3.5 shrink-0 min-[350px]:block sm:h-4 sm:w-4" aria-hidden="true" />
                  {label}
                </button>
              ))}
            </div>

            {tab === "info" && <PersonalInfo user={user} />}
            {tab === "courses" && <RegisteredCourses />}
            {tab === "settings" && <PasswordSettings user={user} />}
            <AcademicFooter audience="student" />
          </div>
        </main>
      </div>
    </div>
  );
}

function Message({ ok, children }) {
  const Icon = ok ? CheckCircle2 : Info;
  return (
    <p
      role={ok ? "status" : "alert"}
      className={`m-0 flex items-start gap-2 rounded-lg p-3 text-[12px] leading-6 ${
        ok ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700"
      }`}
    >
      <Icon size={16} className="mt-1 shrink-0" />
      {children}
    </p>
  );
}

function PhotoCard({ user }) {
  const photo = useStudentPhoto(user);
  const input = useRef(null);
  const [cropSrc, setCropSrc] = useState("");
  const [error, setError] = useState("");

  const pick = (file) => {
    if (!file) return;
    setError("");
    if (!PHOTO_TYPES.includes(file.type) || file.size > PHOTO_LIMIT) {
      setError("يُسمح بصور PNG أو JPG أو WebP بحجم لا يتجاوز 5 ميجابايت.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setCropSrc(String(reader.result || ""));
    reader.onerror = () => setError("تعذرت قراءة الصورة. جرّب ملفاً آخر.");
    reader.readAsDataURL(file);
  };
  const save = (data) => {
    setCropSrc("");
    try {
      saveStudentPhoto(user, data);
      toast({ title: data ? "تم حفظ صورتك الشخصية" : "تمت إزالة الصورة", tone: "success" });
    } catch (problem) {
      setError(problem.message);
    }
  };

  return (
    <section className="mb-5 rounded-xl border border-[#E2E8F0] bg-white p-5 sm:p-6">
      <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:text-right">
        <div className="relative shrink-0">
          {/* The photo itself is the button; the camera only shows that it can be changed. */}
          <button
            type="button"
            onClick={() => input.current?.click()}
            aria-label={photo ? "تغيير الصورة الشخصية" : "إضافة صورة شخصية"}
            title={photo ? "تغيير الصورة" : "إضافة صورة"}
            className="group relative block rounded-full outline-none focus-visible:ring-4 focus-visible:ring-[#103B9B]/25"
          >
            <span className="flex h-[104px] w-[104px] items-center justify-center overflow-hidden rounded-full border border-[#103B9B]/20 bg-[#EAF0FC] text-[32px] font-bold text-[#103B9B] transition group-hover:brightness-95">
              {photo ? (
                <img src={photo} alt="" className="h-full w-full object-cover" />
              ) : (
                initialsOf(user?.full_name) || <UserRound size={40} />
              )}
            </span>
            <span className="absolute bottom-0 left-0 flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-[#103B9B] text-white shadow group-hover:bg-[#0A2C78]">
              <Camera size={16} aria-hidden="true" />
            </span>
          </button>
          <input
            ref={input}
            type="file"
            accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
            className="hidden"
            onChange={(event) => {
              pick(event.target.files?.[0]);
              event.target.value = "";
            }}
          />
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="m-0 text-[18px] font-bold leading-7 [overflow-wrap:anywhere]">{user?.full_name || "طالب"}</h2>
          <p className="m-0 mt-1 text-[13px] text-[#64748B]">{user?.specialization_name || "—"}</p>
          {photo && (
            <button
              type="button"
              onClick={() => save("")}
              className="mt-3 inline-flex h-9 items-center gap-2 rounded-lg border border-[#FECACA] bg-white px-4 text-[12px] text-[#B91C1C] hover:bg-[#FEF2F2]"
            >
              <Trash2 size={15} /> إزالة الصورة
            </button>
          )}
        </div>
      </div>
      {error && (
        <div className="mt-4">
          <Message>{error}</Message>
        </div>
      )}
      {cropSrc && (
        <ImageCropModal
          src={cropSrc}
          aspect={1}
          outputWidth={320}
          title="اقتصاص الصورة الشخصية"
          circleGuide
          onCancel={() => setCropSrc("")}
          onConfirm={save}
        />
      )}
    </section>
  );
}

function PersonalInfo({ user }) {
  const id = String(user?.university_id || user?.username || "");
  return (
    <section className="rounded-xl border border-[#E2E8F0] bg-white p-5 sm:p-6">
      <dl className="m-0 grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-2">
        <InfoRow label="الاسم الكامل" value={user?.full_name} />
        <InfoRow label="الرقم الجامعي" value={id} />
        <EditableRow
          label="البريد الإلكتروني"
          initial={user?.email}
          type="email"
          placeholder="name@gmail.com"
          clean={(value) => value.trim().toLowerCase()}
          check={(email) =>
            emailError(email) ||
            (isStudentEmailTaken(email, user?.id) ? "هذا البريد الإلكتروني مستخدم في حساب آخر." : "")
          }
          save={(email) => updateMyContact({ email })}
          savedMessage="تم حفظ البريد الإلكتروني"
        />
        <InfoRow label="الجامعة" value={user?.university} />
        <InfoRow label="التخصص" value={user?.specialization_name} />
        <InfoRow label="المساقات المسجلة" value={coursesOfStudent(id).join("، ")} />
        <EditableRow
          label="رقم الهاتف"
          initial={user?.phone}
          type="tel"
          inputMode="numeric"
          maxLength={10}
          placeholder={MOBILE_PLACEHOLDER}
          hint={MOBILE_HINT}
          clean={sanitizeMobile}
          check={mobileError}
          save={(phone) => updateMyContact({ phone })}
          savedMessage="تم حفظ رقم الهاتف"
        />
      </dl>
    </section>
  );
}

function InfoRow({ label, value }) {
  return (
    <div className="min-w-0">
      <dt className="text-[12px] text-[#64748B]">{label}</dt>
      <dd className="m-0 mt-1 text-[14px] font-semibold [overflow-wrap:anywhere]">{value || "—"}</dd>
    </div>
  );
}

/** A detail the student can change: the pencil turns it into an input with save and cancel. */
function EditableRow({ label, initial, hint, clean, check, save, savedMessage, ...inputProps }) {
  const [value, setValue] = useState(initial || "");
  // null = showing the value; a string = the text being typed.
  const [draft, setDraft] = useState(null);
  const [error, setError] = useState("");

  const submit = (event) => {
    event.preventDefault();
    const next = clean(draft);
    const problem = check(next);
    if (problem) return setError(problem);
    try {
      if (next !== value) {
        save(next);
        toast({ title: savedMessage, tone: "success" });
      }
      setValue(next);
      setDraft(null);
    } catch (failure) {
      setError(failure.message);
    }
  };

  if (draft === null) {
    return (
      <div className="min-w-0">
        <dt className="text-[12px] text-[#64748B]">{label}</dt>
        <dd className="m-0 mt-1 flex items-center gap-1.5 text-[14px] font-semibold">
          <span dir="ltr" className="min-w-0 [overflow-wrap:anywhere]">
            {value || "—"}
          </span>
          <button
            type="button"
            aria-label={`تعديل ${label}`}
            title={`تعديل ${label}`}
            onClick={() => {
              setDraft(value);
              setError("");
            }}
            className="-my-1.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#103B9B] hover:bg-[#EAF0FC]"
          >
            <Pencil size={15} aria-hidden="true" />
          </button>
        </dd>
      </div>
    );
  }

  return (
    <div className="min-w-0">
      <dt className="text-[12px] text-[#64748B]">{label}</dt>
      <dd className="m-0 mt-1">
        <form onSubmit={submit} noValidate className="flex flex-wrap items-center gap-2">
          <input
            {...inputProps}
            autoFocus
            dir="ltr"
            aria-label={label}
            aria-invalid={Boolean(error)}
            value={draft}
            onChange={(event) => {
              setDraft(inputProps.type === "tel" ? clean(event.target.value) : event.target.value);
              setError("");
            }}
            className={`h-10 min-w-0 rounded-lg border bg-white px-3 text-right text-[14px] outline-none focus:border-[#103B9B] focus:ring-2 focus:ring-[#103B9B]/10 ${
              inputProps.type === "tel" ? "w-[150px]" : "w-full max-w-[300px]"
            } ${error ? "border-red-500" : "border-[#CBD5E1]"}`}
          />
          <button
            type="submit"
            className="h-10 rounded-lg bg-[#103B9B] px-4 text-[12px] font-semibold text-white hover:bg-[#0A2C78]"
          >
            حفظ
          </button>
          <button
            type="button"
            onClick={() => setDraft(null)}
            className="h-10 rounded-lg border border-[#D7DFEB] bg-white px-4 text-[12px] text-[#334155] hover:bg-[#F8FAFC]"
          >
            إلغاء
          </button>
        </form>
        {(error || hint) && (
          <p
            role={error ? "alert" : undefined}
            className={`m-0 mt-1.5 text-[12px] ${error ? "text-red-600" : "text-[#64748B]"}`}
          >
            {error || hint}
          </p>
        )}
      </dd>
    </div>
  );
}

const EMPTY = { current: "", next: "", confirm: "" };
const PASSWORD_FIELDS = [
  ["current", "كلمة المرور الحالية", "current-password"],
  ["next", "كلمة المرور الجديدة", "new-password"],
  ["confirm", "تأكيد كلمة المرور الجديدة", "new-password"],
];

function PasswordSettings({ user }) {
  const [form, setForm] = useState(EMPTY);
  const [visible, setVisible] = useState({});
  const [errors, setErrors] = useState({});
  const [saved, setSaved] = useState(false);

  const submit = (event) => {
    event.preventDefault();
    setSaved(false);
    const next = {};
    if (!form.current) next.current = "أدخل كلمة المرور الحالية.";
    if (!form.next) next.next = "أدخل كلمة المرور الجديدة.";
    else if (form.next.length < 8) next.next = "يجب ألا تقل كلمة المرور عن 8 أحرف.";
    else if (form.next === form.current) next.next = "اختر كلمة مرور مختلفة عن الحالية.";
    if (!form.confirm) next.confirm = "أعد كتابة كلمة المرور الجديدة.";
    else if (form.confirm !== form.next) next.confirm = "كلمتا المرور غير متطابقتين.";
    if (!Object.keys(next).length) {
      try {
        changeStudentPassword(user?.id, form.current, form.next);
        setForm(EMPTY);
        setVisible({});
        setSaved(true);
      } catch (error) {
        next[error.field || "general"] = error.message;
      }
    }
    setErrors(next);
  };

  return (
    <section className="rounded-xl border border-[#E2E8F0] bg-white p-5 sm:p-6">
      <h2 className="m-0 text-[16px] font-bold">تغيير كلمة المرور</h2>
      <p className="m-0 mt-1 text-[12px] leading-6 text-[#64748B]">
        اكتب كلمة المرور الحالية، ثم الجديدة (8 أحرف على الأقل).
      </p>
      <form onSubmit={submit} noValidate className="mt-5 max-w-[440px] space-y-4">
        {PASSWORD_FIELDS.map(([key, label, autoComplete]) => (
          <div key={key}>
            <label htmlFor={`password-${key}`} className="mb-2 block text-[13px] font-semibold">
              {label} <span className="text-red-600">*</span>
            </label>
            <div className="relative">
              <input
                id={`password-${key}`}
                type={visible[key] ? "text" : "password"}
                dir="ltr"
                autoComplete={autoComplete}
                aria-invalid={Boolean(errors[key])}
                value={form[key]}
                onChange={(event) => {
                  setForm((value) => ({ ...value, [key]: event.target.value }));
                  setErrors((value) => ({ ...value, [key]: "", general: "" }));
                  setSaved(false);
                }}
                className={`h-11 w-full rounded-lg border bg-white pl-11 pr-4 text-right text-[14px] outline-none focus:border-[#103B9B] focus:ring-2 focus:ring-[#103B9B]/10 ${
                  errors[key] ? "border-red-500" : "border-[#CBD5E1]"
                }`}
              />
              <button
                type="button"
                aria-label={`${visible[key] ? "إخفاء" : "إظهار"} ${label}`}
                onClick={() => setVisible((value) => ({ ...value, [key]: !value[key] }))}
                className="absolute left-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-[#64748B] hover:bg-[#F1F5F9]"
              >
                {visible[key] ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            {errors[key] && (
              <p role="alert" className="m-0 mt-1.5 text-[12px] text-red-600">
                {errors[key]}
              </p>
            )}
          </div>
        ))}
        {errors.general && <Message>{errors.general}</Message>}
        {saved && <Message ok>تم تغيير كلمة المرور. استخدم الجديدة في المرة القادمة.</Message>}
        <button
          type="submit"
          className="inline-flex h-11 items-center justify-center rounded-lg bg-[#103B9B] px-6 text-[13px] font-semibold text-white transition hover:bg-[#0A2C78]"
        >
          حفظ كلمة المرور
        </button>
      </form>
    </section>
  );
}
