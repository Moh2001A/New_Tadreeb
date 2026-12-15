import { useEffect, useRef, useState } from "react";
import { Page, primary, btn, Modal } from "./ProviderPageUI";
import { useNavigate, useLocation } from "react-router-dom";
import {
  AlertCircle,
  Building2,
  Check,
  CheckCircle2,
  Download,
  FileText,
  Camera,
  Image as ImageIcon,
  Pencil,
  LockKeyhole,
  RefreshCw,
  Send,
  X,
} from "lucide-react";

import {
  DEFAULT_DOCUMENTS,
  DEFAULT_STAGES,
  SPECIALTIES,
  PROFILE_EVENT,
  getProviderProfile,
  getRenewalRequests,
  saveProviderProfile,
  saveRenewalRequest,
  resubmitProviderAccreditation,
} from "./providerProfileStore";
import {
  getActiveProviderOrganization,
  getProviderRegistrationDocument,
  PROVIDER_ORGANIZATION_EVENT,
} from "../../services/providerOrganization";
import { ORGANIZATIONS_EVENT } from "../admin/trainingOrganizationsStore";
import SpecialtyChips from "../../components/shared/SpecialtyChips";
import FileDropZone from "../../components/shared/FileDropZone";
import ImageCropModal from "../../components/shared/ImageCropModal";
import { emailError, mobileError, MOBILE_HINT, MOBILE_PLACEHOLDER, sanitizeMobile } from "../../utils/formValidation";

const inputStyle =
  "h-[47px] w-full rounded-lg border border-[#E0E7F2] bg-white px-4 text-[13px] outline-none focus:border-[#103B9B] focus:ring-2 focus:ring-[#103B9B]/10";

function Card({ title, children, className = "" }) {
  return (
    <section className={`min-w-0 rounded-xl border border-[#E0E7F2] bg-white p-4 sm:p-6 ${className}`}>
      <h2 className="mb-4 border-b border-[#E0E7F2] pb-4 text-[16px] font-bold text-[#0A2C78]">{title}</h2>
      {children}
    </section>
  );
}
function Info({ label, value, ltr = false }) {
  // min-w-0 + overflow-wrap:anywhere keep long values (emails, websites) inside the card on phones.
  return (
    <div className="min-w-0 text-right">
      <p className="text-[12px] text-[#64748B]">{label}</p>
      <p
        dir={ltr && value ? "ltr" : undefined}
        className={`mt-1 text-[13px] font-semibold text-[#172033] [overflow-wrap:anywhere] ${ltr ? "text-right" : ""}`}
      >
        {value || "—"}
      </p>
    </div>
  );
}
function Field({ label, field, value, onChange, onBlur, error, required, type = "text", hint, valid, ...inputProps }) {
  return (
    <div className="min-w-0">
      <label htmlFor={`profile-${field}`} className="mb-2 block text-[13px] font-semibold">
        {label}
        {required && <span className="mr-1 text-red-600">*</span>}
      </label>
      <div className="relative">
        <input
          id={`profile-${field}`}
          type={type}
          value={value}
          onChange={(e) => onChange(field, e.target.value)}
          onBlur={onBlur}
          aria-invalid={!!error}
          className={`${inputStyle} ${error ? "!border-red-500" : valid ? "!border-[#86C9A0]" : ""} ${inputProps.dir === "ltr" ? "text-right" : ""}`}
          {...inputProps}
        />
        {valid && !error && (
          <CheckCircle2
            size={16}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-green-600"
          />
        )}
      </div>
      {error ? (
        <p role="alert" className="mt-1 flex items-center gap-1 text-[11px] text-red-600">
          <AlertCircle size={13} />
          {error}
        </p>
      ) : hint ? (
        <p className="mt-1 text-[11px] text-[#64748B]">{hint}</p>
      ) : null}
    </div>
  );
}
function Dialog({ children, onClose, width = "max-w-[720px]" }) {
  useEffect(() => {
    const handler = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);
  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[#0F172A]/50 px-4 py-5"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        dir="rtl"
        className={`${width} max-h-[94dvh] w-full overflow-y-auto rounded-xl bg-white p-6 text-right shadow-2xl sm:p-8`}
      >
        {children}
      </div>
    </div>
  );
}
function ActionModalFooter({ onClose, onSubmit, action, icon: Icon = Check, danger = false }) {
  return (
    <div className="mt-6 flex flex-wrap items-center gap-3">
      <button
        type="button"
        onClick={onSubmit}
        className={`flex h-[44px] items-center gap-2 rounded-lg px-5 text-[13px] font-semibold text-white ${danger ? "bg-[#C91C1C]" : "bg-[#103B9B]"}`}
      >
        <Icon size={17} />
        {action}
      </button>
      <button
        type="button"
        onClick={onClose}
        className="h-[44px] rounded-lg border border-[#E0E7F2] px-5 text-[13px] hover:bg-[#F8FAFC]"
      >
        إلغاء
      </button>
    </div>
  );
}
function EditModal({ profile, onClose, onSaved }) {
  const [draft, setDraft] = useState(() => ({ ...profile, specialties: [...profile.specialties] }));
  const [errors, setErrors] = useState({});
  const [cropSrc, setCropSrc] = useState("");
  const update = (key, value) => {
    const next = ["phone", "contactPhone"].includes(key)
      ? sanitizeMobile(value)
      : key === "email"
        ? value.trim()
        : value;
    setDraft((p) => ({ ...p, [key]: next }));
    setErrors((p) => ({ ...p, [key]: "" }));
  };
  const checkField = (key) => () => {
    const value = draft[key];
    const problem =
      key === "email"
        ? value
          ? emailError(value)
          : ""
        : key === "phone" || key === "contactPhone"
          ? value
            ? mobileError(value)
            : ""
          : "";
    setErrors((p) => ({ ...p, [key]: problem }));
  };
  // The logo is cropped to a square and stored as a compact JPEG, so any image size up to 5 MB is fine.
  const chooseLogo = (file) => {
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type) || file.size > 5 * 1024 * 1024) {
      setErrors((p) => ({ ...p, logo: "يُسمح بصور PNG أو JPG أو WebP بحجم لا يتجاوز 5 ميجابايت" }));
      return;
    }
    setErrors((p) => ({ ...p, logo: "" }));
    const reader = new FileReader();
    reader.onload = () => setCropSrc(String(reader.result || ""));
    reader.readAsDataURL(file);
  };
  const submit = async (e) => {
    e.preventDefault();
    const next = {};
    if (!draft.name.trim()) next.name = "هذا الحقل مطلوب";
    if (!draft.activity.trim()) next.activity = "هذا الحقل مطلوب";
    if (!draft.location.trim()) next.location = "هذا الحقل مطلوب";
    const emailProblem = emailError(draft.email);
    if (emailProblem) next.email = emailProblem;
    const phoneProblem = mobileError(draft.phone);
    if (phoneProblem) next.phone = phoneProblem;
    const contactPhoneProblem = mobileError(draft.contactPhone, { required: false });
    if (contactPhoneProblem) next.contactPhone = contactPhoneProblem;
    const year = String(draft.established || "").trim();
    if (year && (!/^\d{4}$/.test(year) || Number(year) < 1900 || Number(year) > new Date().getFullYear()))
      next.established = `أدخل سنة صحيحة بين 1900 و${new Date().getFullYear()}`;
    const website = String(draft.website || "").trim();
    if (website && !/^(https?:\/\/)?[\w-]+(\.[\w-]+)+([/?#]\S*)?$/i.test(website))
      next.website = "صيغة الموقع الإلكتروني غير صحيحة (مثال: www.company.ps)";
    if (!draft.capacity || !Number.isInteger(Number(draft.capacity)) || Number(draft.capacity) < 1)
      next.capacity = "أدخل عددًا صحيحًا أكبر من صفر";
    if (!draft.bio.trim()) next.bio = "هذا الحقل مطلوب";
    if (!draft.specialties.length) next.specialties = "اختر تخصصًا واحدًا على الأقل";
    setErrors(next);
    const first = Object.keys(next)[0];
    if (first) {
      requestAnimationFrame(() =>
        document.getElementById(`profile-${first}`)?.scrollIntoView({ behavior: "smooth", block: "center" }),
      );
      return;
    }
    try {
      const result = await saveProviderProfile({
        ...draft,
        name: draft.name.trim(),
        email: draft.email.trim().toLowerCase(),
        phone: sanitizeMobile(draft.phone),
        contactPhone: sanitizeMobile(draft.contactPhone),
        website: website,
        capacity: Number(draft.capacity),
      });
      onSaved(result, null);
    } catch {
      setErrors((p) => ({ ...p, submit: "تعذر حفظ البيانات في المتصفح" }));
    }
  };
  return (
    <Modal title="تعديل ملف الجهة" wide onClose={onClose}>
      <span className="mb-4 flex h-[48px] w-[48px] items-center justify-center rounded-full bg-[#E7EDF8] text-[#103B9B]">
        <Building2 size={24} />
      </span>

      <p className="mt-2 text-[13px] text-[#64748B]">ستظهر هذه البيانات للطلاب عند الاطلاع على فرص جهتكم.</p>
      <form onSubmit={submit} noValidate className="mt-6 space-y-5">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="اسم الجهة" field="name" required value={draft.name} onChange={update} error={errors.name} />
          <Field
            label="نوع النشاط"
            field="activity"
            required
            value={draft.activity}
            onChange={update}
            error={errors.activity}
          />
          <Field
            label="الموقع"
            field="location"
            required
            value={draft.location}
            onChange={update}
            error={errors.location}
          />
          <Field
            label="سنة التأسيس"
            field="established"
            inputMode="numeric"
            maxLength={4}
            placeholder="مثال: 2008"
            value={draft.established || ""}
            onChange={(k, v) => update(k, v.replace(/\D/g, "").slice(0, 4))}
            error={errors.established}
          />
          <Field
            label="رقم السجل التجاري أو الترخيص"
            field="registrationNumber"
            value={draft.registrationNumber || ""}
            onChange={update}
          />
          <Field
            label="البريد الإلكتروني"
            field="email"
            required
            type="email"
            dir="ltr"
            autoComplete="email"
            placeholder="name@company.ps"
            value={draft.email}
            onChange={update}
            onBlur={checkField("email")}
            error={errors.email}
            valid={!!draft.email && !emailError(draft.email)}
          />
          <Field
            label="الموقع الإلكتروني"
            field="website"
            dir="ltr"
            placeholder="www.company.ps"
            value={draft.website || ""}
            onChange={update}
            error={errors.website}
          />
          <Field label="مسؤول التواصل" field="contactName" value={draft.contactName || ""} onChange={update} />
          <Field
            label="جوال مسؤول التواصل"
            field="contactPhone"
            type="tel"
            dir="ltr"
            inputMode="numeric"
            maxLength={10}
            placeholder={MOBILE_PLACEHOLDER}
            value={draft.contactPhone || ""}
            onChange={update}
            onBlur={checkField("contactPhone")}
            error={errors.contactPhone}
            hint={MOBILE_HINT}
            valid={!!draft.contactPhone && !mobileError(draft.contactPhone)}
          />
          <Field
            label="رقم الجوال"
            field="phone"
            required
            type="tel"
            dir="ltr"
            inputMode="numeric"
            maxLength={10}
            placeholder={MOBILE_PLACEHOLDER}
            value={draft.phone}
            onChange={update}
            onBlur={checkField("phone")}
            error={errors.phone}
            hint={MOBILE_HINT}
            valid={!!draft.phone && !mobileError(draft.phone)}
          />
          <Field
            label="الطاقة الاستيعابية (متدربون)"
            field="capacity"
            required
            type="number"
            value={draft.capacity}
            onChange={update}
            error={errors.capacity}
          />
        </div>
        <div>
          <p className="mb-2 block text-[13px] font-semibold">شعار الجهة</p>
          <FileDropZone
            accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
            onFile={chooseLogo}
            icon={ImageIcon}
            error={errors.logo}
            preview={
              draft.logoData ? (
                <img src={draft.logoData} alt="شعار الجهة الحالي" className="h-full w-full object-contain" />
              ) : null
            }
            title={draft.logoData ? "تم اختيار الشعار" : "لم يتم اختيار ملف"}
            hint="JPG أو PNG أو WebP حتى 5 ميجابايت — يُقتص بشكل مربع قبل الحفظ"
            buttonLabel={draft.logoData ? "تغيير الشعار" : "رفع شعار"}
          />
          {draft.logoData && (
            <button
              type="button"
              onClick={() => setDraft((p) => ({ ...p, logoData: "", logoName: "" }))}
              className="mt-2 text-[11px] font-semibold text-red-600 hover:underline"
            >
              إزالة الشعار
            </button>
          )}
          {errors.logo && <p className="mt-1 text-[11px] text-red-600">{errors.logo}</p>}
        </div>
        <div>
          <label htmlFor="provider-bio" className="mb-2 block text-[13px] font-semibold">
            نبذة عن الجهة <span className="text-red-600">*</span>
          </label>
          <textarea
            id="provider-bio"
            rows={4}
            value={draft.bio}
            onChange={(e) => update("bio", e.target.value)}
            className={`${inputStyle} h-auto min-h-[120px] py-3 ${errors.bio ? "!border-red-500" : ""}`}
          />
          {errors.bio && (
            <p role="alert" className="mt-1 text-[11px] text-red-600">
              {errors.bio}
            </p>
          )}
        </div>
        <div id="profile-specialties">
          <p className="mb-3 text-[13px] font-semibold">
            التخصصات المقبولة <span className="text-red-600">*</span>
          </p>
          <SpecialtyChips
            options={SPECIALTIES}
            value={draft.specialties}
            onChange={(next) => {
              setDraft((p) => ({ ...p, specialties: next }));
              setErrors((p) => ({ ...p, specialties: "" }));
            }}
            error={errors.specialties}
            ariaLabel="التخصصات المقبولة"
          />
          <p className="mt-2 text-[11px] text-[#64748B]">
            {draft.specialties.length
              ? `تم اختيار ${draft.specialties.length} من ${SPECIALTIES.length} تخصصات.`
              : "يمكنك اختيار أكثر من تخصص."}
          </p>
          {errors.specialties && (
            <p role="alert" className="mt-2 text-[11px] text-red-600">
              {errors.specialties}
            </p>
          )}
        </div>
        {errors.submit && (
          <p role="alert" className="text-[12px] text-red-600">
            {errors.submit}
          </p>
        )}
        <ActionModalFooter onClose={onClose} onSubmit={submit} action="حفظ التعديلات" />
      </form>
      {cropSrc && (
        <ImageCropModal
          src={cropSrc}
          aspect={1}
          outputWidth={400}
          title="اقتصاص شعار الجهة"
          circleGuide
          onCancel={() => setCropSrc("")}
          onConfirm={(data) => {
            setDraft((p) => ({ ...p, logoData: data, logoName: "logo.jpg" }));
            setCropSrc("");
          }}
        />
      )}
    </Modal>
  );
}
function RenewalModal({ onClose, onSaved }) {
  const [documentName, setDocumentName] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");
  const submit = (e) => {
    e.preventDefault();
    if (!documentName.trim()) {
      setError("هذا الحقل مطلوب");
      return;
    }
    try {
      const data = saveRenewalRequest({ documentName, notes });
      onSaved(data);
    } catch {
      setError("تعذر حفظ الطلب في المتصفح");
    }
  };
  return (
    <Dialog onClose={onClose} width="max-w-[520px]">
      <span className="mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-[#FFE5DA] text-[#B93813]">
        <RefreshCw size={26} />
      </span>
      <h2 className="text-[16px] font-bold">تجديد الاعتماد</h2>
      <p className="mt-3 text-[13px] leading-7 text-[#64748B]">
        سيُرسل الطلب لمكتب التدريب الميداني في الكلية لمراجعته.
      </p>
      <form onSubmit={submit} noValidate className="mt-6">
        <label htmlFor="renew-document" className="mb-2 block text-[13px] font-semibold">
          مستند حديث (سجل تجاري أو ترخيص) <span className="text-red-600">*</span>
        </label>
        <input
          id="renew-document"
          value={documentName}
          onChange={(e) => {
            setDocumentName(e.target.value);
            setError("");
          }}
          placeholder="اسم المستند أو رقمه"
          aria-invalid={!!error}
          className={`${inputStyle} ${error ? "!border-red-500" : ""}`}
        />
        {error && (
          <p role="alert" className="mt-2 flex items-center gap-1 text-[11px] text-red-600">
            <AlertCircle size={13} />
            {error}
          </p>
        )}
        <label htmlFor="renew-notes" className="mb-2 mt-6 block text-[13px] font-semibold">
          ملاحظات (اختياري)
        </label>
        <textarea
          id="renew-notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={4}
          className={`${inputStyle} h-auto min-h-[115px] py-3`}
        />
        <ActionModalFooter onClose={onClose} onSubmit={submit} action="إرسال طلب التجديد" icon={Send} />
      </form>
    </Dialog>
  );
}
function LogoutModal({ onClose, onConfirm }) {
  return (
    <Dialog onClose={onClose} width="max-w-[520px]">
      <span className="mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-[#FFE5DA] text-[#B93813]">
        <LockKeyhole size={25} />
      </span>
      <h2 className="text-[16px] font-bold">تسجيل الخروج</h2>
      <p className="mt-3 text-[13px] leading-7 text-[#64748B]">هل تريد تسجيل الخروج من بوابة جهة التدريب؟</p>
      <ActionModalFooter onClose={onClose} onSubmit={onConfirm} action="تسجيل الخروج" danger />
    </Dialog>
  );
}
export default function Profile() {
  const navigate = useNavigate();
  const [mobile, setMobile] = useState(false);
  const [profile, setProfile] = useState(getProviderProfile);
  const [organization, setOrganization] = useState(getActiveProviderOrganization);
  const [tab, setTab] = useState("data");
  const location = useLocation();
  const [modal, setModal] = useState(location.state?.edit ? "edit" : null);
  const [notice, setNotice] = useState("");
  const [renewals, setRenewals] = useState(getRenewalRequests);
  const [logoPreview, setLogoPreview] = useState(null);
  // The logo is changed straight from the profile header: pick → crop square → saved on the profile.
  const logoInput = useRef(null);
  const [logoCrop, setLogoCrop] = useState("");
  const pickLogo = (file) => {
    if (!file) return;
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type) || file.size > 5 * 1024 * 1024) {
      setNotice("يُسمح بصور PNG أو JPG أو WebP بحجم لا يتجاوز 5 ميجابايت.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setLogoCrop(String(reader.result || ""));
    reader.readAsDataURL(file);
  };
  const saveLogo = async (data) => {
    setLogoCrop("");
    try {
      setProfile(await saveProviderProfile({ ...profile, logoData: data, logoName: "logo.jpg" }));
      setNotice("تم تحديث شعار الجهة.");
    } catch {
      setNotice("تعذر حفظ الشعار في المتصفح.");
    }
  };
  const statusLabel =
    organization?.status === "approved"
      ? "معتمدة"
      : organization?.status === "rejected"
        ? "مرفوضة"
        : "بانتظار الاعتماد";
  const statusClass =
    organization?.status === "approved"
      ? "bg-[#DCFCE7] text-[#15803D]"
      : organization?.status === "rejected"
        ? "bg-[#FEE2E2] text-[#DC2626]"
        : "bg-[#FFF0D9] text-[#B54708]";
  useEffect(() => {
    const reload = () => {
      setProfile(getProviderProfile());
      setOrganization(getActiveProviderOrganization());
      setRenewals(getRenewalRequests());
    };
    window.addEventListener(PROFILE_EVENT, reload);
    window.addEventListener(PROVIDER_ORGANIZATION_EVENT, reload);
    window.addEventListener(ORGANIZATIONS_EVENT, reload);
    return () => {
      window.removeEventListener(PROFILE_EVENT, reload);
      window.removeEventListener(PROVIDER_ORGANIZATION_EVENT, reload);
      window.removeEventListener(ORGANIZATIONS_EVENT, reload);
    };
  }, []);
  useEffect(
    () => () => {
      if (logoPreview) URL.revokeObjectURL(logoPreview);
    },
    [logoPreview],
  );
  const onSaved = (_value, file) => {
    if (file) setLogoPreview(URL.createObjectURL(file));
    setProfile(_value);
    setModal("saved");
  };
  const onRenewed = () => {
    setModal(null);
    setNotice("تم حفظ طلب التجديد تجريبيًا في المتصفح، ولم يُرسل للكلية بعد.");
  };
  const resubmit = () => {
    if (resubmitProviderAccreditation()) {
      setOrganization(getActiveProviderOrganization());
      setProfile(getProviderProfile());
      setNotice("تمت إعادة إرسال طلب الاعتماد إلى الإدارة.");
    }
  };
  const unavailable = (name) => setNotice(`صفحة «${name}» غير متاحة حاليًا.`);
  return (
    <>
      <Page
        title="ملف الجهة"
        subtitle="إدارة بيانات جهة التدريب التي تظهر للطلاب."
        action={
          tab === "accreditation" && (
            <button className={primary} onClick={() => setModal("renew")}>
              تجديد الاعتماد
            </button>
          )
        }
      >
        {/* Identity first: the logo (with its own change button), the name and the accreditation state. */}
        <section className="mb-5 flex items-center gap-4 rounded-xl border border-[#E0E7F2] bg-white p-4 sm:p-5">
          <div className="relative shrink-0">
            <span className="flex h-[72px] w-[72px] items-center justify-center overflow-hidden rounded-xl border border-[#E0E7F2] bg-[#E7EDF8] text-[#103B9B] sm:h-[88px] sm:w-[88px]">
              {logoPreview || profile.logoData ? (
                <img src={logoPreview || profile.logoData} alt="شعار الجهة" className="h-full w-full object-contain" />
              ) : (
                <Building2 size={32} />
              )}
            </span>
            <button
              type="button"
              onClick={() => logoInput.current?.click()}
              aria-label="تغيير شعار الجهة"
              title="تغيير الشعار"
              className="absolute -bottom-1.5 -left-1.5 flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-[#103B9B] text-white shadow hover:bg-[#0A2C78]"
            >
              <Camera size={15} />
            </button>
            <input
              ref={logoInput}
              type="file"
              accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={(e) => {
                pickLogo(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="m-0 text-[17px] font-bold leading-7 text-[#172033] [overflow-wrap:anywhere] sm:text-[20px]">
              {profile.name}
            </h2>
            <p className="m-0 mt-0.5 truncate text-[12px] text-[#64748B] sm:text-[13px]">
              {[profile.activity, profile.location].filter(Boolean).join(" · ")}
            </p>
            <span className={`mt-2 inline-flex rounded-full px-3 py-0.5 text-[11px] font-semibold ${statusClass}`}>
              ● {statusLabel}
            </span>
          </div>
        </section>
        <div className="mb-6 flex flex-wrap gap-2">
          {[
            ["data", "بيانات الجهة"],
            ["accreditation", "الاعتماد والمستندات"],
          ].map(([value, label]) => (
            <button
              key={value}
              onClick={() => setTab(value)}
              type="button"
              aria-pressed={tab === value}
              className={tab === value ? primary : btn}
            >
              {label}
            </button>
          ))}
        </div>
        {tab === "data" ? (
          <section className="min-w-0 rounded-xl border border-[#E0E7F2] bg-white p-4 sm:p-6">
            <div className="mb-4 flex items-center justify-between gap-3 border-b border-[#E0E7F2] pb-3">
              <h2 className="m-0 text-[16px] font-bold text-[#0A2C78]">بيانات الجهة</h2>
              <button
                type="button"
                onClick={() => setModal("edit")}
                aria-label="تعديل بيانات الجهة"
                title="تعديل"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#103B9B] text-[#103B9B] hover:bg-[#EEF3FF]"
              >
                <Pencil size={16} />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-x-4 gap-y-4 sm:gap-x-6 lg:grid-cols-3">
              <Info label="اسم الجهة" value={profile.name} />
              <Info label="نوع النشاط" value={profile.activity} />
              <Info label="الموقع" value={profile.location} />
              <Info label="سنة التأسيس" value={profile.established} />
              <Info label="رقم السجل التجاري أو الترخيص" value={profile.registrationNumber} />
              <div className="col-span-2 min-w-0 sm:col-span-1">
                <Info label="البريد الإلكتروني" value={profile.email} ltr />
              </div>
              <Info label="رقم الجوال" value={profile.phone} ltr />
              <div className="col-span-2 min-w-0 sm:col-span-1">
                <Info label="الموقع الإلكتروني" value={profile.website} ltr />
              </div>
              <Info label="مسؤول التواصل" value={profile.contactName} />
              <Info label="جوال مسؤول التواصل" value={profile.contactPhone} ltr />
              <Info label="الطاقة الاستيعابية" value={`${profile.capacity} متدربًا`} />
              <Info label="المتدربون الحاليون" value={profile.currentTrainees} />
              <Info label="المقاعد المتاحة" value={Math.max(0, profile.capacity - profile.currentTrainees)} />
            </div>
            <div className="mt-5 border-t border-[#E0E7F2] pt-4">
              <p className="m-0 text-[12px] text-[#64748B]">نبذة عن الجهة</p>
              <p className="m-0 mt-1 text-[13px] leading-7 [overflow-wrap:anywhere]">{profile.bio}</p>
            </div>
            <div className="mt-4 border-t border-[#E0E7F2] pt-4">
              <p className="m-0 mb-2 text-[12px] text-[#64748B]">التخصصات المقبولة</p>
              <div className="flex flex-wrap gap-2">
                {profile.specialties.map((value) => (
                  <span key={value} className="rounded-full bg-[#EAF0FC] px-3 py-1 text-[12px] text-[#103B9B]">
                    {value}
                  </span>
                ))}
              </div>
            </div>
          </section>
        ) : (
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1.6fr_1fr]">
            <div className="space-y-6">
              <Card title="حالة الاعتماد">
                <div
                  className={`flex items-center gap-4 rounded-xl border p-5 ${organization?.status === "approved" ? "border-[#93E4B5] bg-[#DCFCE7]" : organization?.status === "rejected" ? "border-red-200 bg-red-50" : "border-[#F5D7A5] bg-[#FFF8E8]"}`}
                >
                  <span
                    className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-full text-white ${organization?.status === "approved" ? "bg-[#14833D]" : organization?.status === "rejected" ? "bg-[#C81E1E]" : "bg-[#B7791F]"}`}
                  >
                    <CheckCircle2 size={27} />
                  </span>
                  <div>
                    <h3 className="text-[16px] font-bold">
                      {organization?.status === "approved"
                        ? "الجهة معتمدة للتدريب الميداني"
                        : organization?.status === "rejected"
                          ? "طلب اعتماد الجهة مرفوض"
                          : "طلب الاعتماد بانتظار مراجعة الإدارة"}
                    </h3>
                    <p className="mt-1 text-[12px] text-[#64748B]">
                      {organization?.reviewNote ||
                        (organization?.status === "approved"
                          ? "يمكن للجهة نشر فرص التدريب واستقبال الطلبات."
                          : "يمكنك استكمال بيانات الجهة، وستتاح صلاحية النشر بعد الاعتماد.")}
                    </p>
                  </div>
                </div>
                {organization?.status === "rejected" && (
                  <button
                    type="button"
                    onClick={resubmit}
                    className="mt-4 flex h-10 items-center gap-2 rounded-lg bg-[#103B9B] px-4 text-[12px] font-semibold text-white"
                  >
                    <Send size={15} />
                    إعادة تقديم طلب الاعتماد
                  </button>
                )}
              </Card>
              <Card title="المستندات">
                {organization?.documentId ? (
                  <div className="flex flex-wrap items-center justify-between gap-3 py-4">
                    <span className="flex items-center gap-3 text-[13px]">
                      <FileText size={21} />
                      {organization.documentName || "وثيقة التسجيل"}
                    </span>
                    <button
                      type="button"
                      className={btn}
                      onClick={async () => {
                        try {
                          const doc = await getProviderRegistrationDocument(organization.documentId);
                          if (!doc?.blob) throw new Error();
                          const url = URL.createObjectURL(doc.blob);
                          const a = document.createElement("a");
                          a.href = url;
                          a.download = doc.name || "document.pdf";
                          a.click();
                          setTimeout(() => URL.revokeObjectURL(url), 1000);
                        } catch {
                          setNotice("تعذر العثور على الوثيقة في هذا المتصفح.");
                        }
                      }}
                    >
                      تحميل
                    </button>
                  </div>
                ) : String(organization?.id) !== "1" ? (
                  <p className="py-5 text-[12px] leading-7 text-[#64748B]">
                    لم تُرفق مستندات اعتماد بهذه الجهة بعد. يمكن استكمالها عند تفعيل رفع المستندات وربطها بالخادم.
                  </p>
                ) : (
                  <div className="divide-y divide-[#E0E7F2]">
                    {DEFAULT_DOCUMENTS.map((doc) => (
                      <div key={doc.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                        <div className="flex items-center gap-3">
                          <span className="rounded-lg bg-[#E7EDF8] p-3 text-[#103B9B]">
                            <FileText size={21} />
                          </span>
                          <div>
                            <p className="text-[13px] font-bold">{doc.name}</p>
                            <p className="text-[11px] text-[#64748B]">
                              {doc.note} {doc.expiration}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setNotice("هذا المستند تجريبي، ولا يوجد ملف فعلي لتنزيله حاليًا.")}
                          className="flex items-center gap-2 rounded-lg border border-[#E0E7F2] px-4 py-2 text-[12px] hover:bg-[#F8FAFC]"
                        >
                          <Download size={16} />
                          تحميل
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
              {!!renewals.length && (
                <p className="text-[12px] text-[#64748B]">
                  لديك {renewals.length} طلب تجديد تجريبي محفوظ محليًا، ولم يُرسل إلى الكلية.
                </p>
              )}
            </div>
            <Card title="مراحل الاعتماد">
              <div className="divide-y divide-[#E0E7F2]">
                {DEFAULT_STAGES.slice(0, organization?.status === "approved" ? 4 : 2).map((stage, index) => (
                  <div key={stage.name} className="flex items-center gap-3 py-4">
                    <span
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg ${index === 0 ? "bg-[#DCFCE7] text-[#15803D]" : "bg-[#FFF0D9] text-[#B54708]"}`}
                    >
                      <Check size={20} />
                    </span>
                    <div>
                      <p className="text-[13px] font-bold">{stage.name}</p>
                      <p className="text-[11px] text-[#64748B]">{stage.date}</p>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        )}
      </Page>
      {modal === "saved" && (
        <Modal title="تمت العملية بنجاح" onClose={() => setModal(null)}>
          <p className="rounded-lg bg-green-100 p-3 text-green-800">تم حفظ بيانات الجهة بنجاح.</p>
          <div className="mt-5 text-center">
            <button className={btn} onClick={() => setModal(null)}>
              تم
            </button>
          </div>
        </Modal>
      )}
      {logoCrop && (
        <ImageCropModal
          src={logoCrop}
          aspect={1}
          outputWidth={400}
          title="اقتصاص شعار الجهة"
          circleGuide
          onCancel={() => setLogoCrop("")}
          onConfirm={saveLogo}
        />
      )}
      {modal === "edit" && <EditModal profile={profile} onClose={() => setModal(null)} onSaved={onSaved} />}
      {modal === "renew" && <RenewalModal onClose={() => setModal(null)} onSaved={onRenewed} />}
      {modal === "logout" && (
        <LogoutModal onClose={() => setModal(null)} onConfirm={() => navigate("/training-provider/login")} />
      )}
      {notice && (
        <div
          role="status"
          className="fixed bottom-5 left-5 z-[120] max-w-[440px] rounded-lg bg-[#172033] px-4 py-3 text-[12px] text-white shadow-xl"
        >
          {notice}
          <button onClick={() => setNotice("")} aria-label="إغلاق التنبيه" className="mr-4 text-white">
            <X size={15} />
          </button>
        </div>
      )}
    </>
  );
}
