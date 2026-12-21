import { useEffect, useState } from "react";
import { Building2, Eye, EyeOff, Pencil, Trash2, X } from "lucide-react";
import OffersPicker from "../../components/shared/OffersPicker";
import SpecialtyChips from "../../components/shared/SpecialtyChips";
import { ORGANIZATION_TYPES } from "../../constants/organizationTypes";
import { PROVIDER_SPECIALTIES, canonicalSpecialty } from "../../constants/providerSpecialties";
import { offersText } from "../../services/providerOffers";
import {
  deleteSuggestedOrganization,
  saveSuggestedOrganization,
  toggleSuggestedOrganization,
} from "../../services/suggestedOrganizations";
import { MOBILE_HINT, MOBILE_PLACEHOLDER, mobileError, sanitizeMobile } from "../../utils/formValidation";

const BLANK = {
  name: "",
  type: "",
  location: "",
  phone: "",
  contactPerson: "",
  field: "",
  note: "",
  offers: [],
  specializations: [],
};
const control =
  "mt-2 h-[44px] w-full rounded-lg border bg-white px-4 text-[12px] font-normal outline-none focus:border-[#103B9B]";
const smallButton = "inline-flex h-9 items-center gap-1.5 rounded-lg border bg-white px-3 text-[12px] transition";

function Dialog({ title, onClose, children, width = "max-w-[720px]" }) {
  useEffect(() => {
    const onKey = (event) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-[#0F172A]/45 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        dir="rtl"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`max-h-[92dvh] w-full overflow-y-auto rounded-xl bg-white p-5 shadow-2xl sm:p-6 ${width}`}
      >
        <header className="mb-5 flex items-center justify-between gap-3">
          <h2 className="m-0 text-[18px] font-bold text-[#172033]">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#F1F4F8] text-[#64748B]"
          >
            <X size={18} />
          </button>
        </header>
        {children}
      </section>
    </div>
  );
}

function Field({ label, required, error, hint, className = "", children }) {
  return (
    <div className={className}>
      <label className="block text-[12px] font-semibold text-[#172033]">
        {label}
        {required && <span className="mr-1 text-red-600">*</span>}
        {children}
      </label>
      {error ? <ErrorText>{error}</ErrorText> : hint && <p className="m-0 mt-1 text-[11px] text-[#64748B]">{hint}</p>}
    </div>
  );
}

function ErrorText({ children }) {
  return (
    <p role="alert" className="m-0 mt-1 text-[11px] text-red-600">
      {children}
    </p>
  );
}

/** The supervisor's form: suggest an organization, or edit one from the list. */
export function SuggestionEditor({ item, onClose, onSaved }) {
  const [form, setForm] = useState(() => ({
    ...BLANK,
    ...item,
    specializations: (item?.specializations || []).map(canonicalSpecialty),
  }));
  const [errors, setErrors] = useState({});
  const update = (key, value) => {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: "", general: "" }));
  };
  const style = (key) => `${control} ${errors[key] ? "border-red-400" : "border-[#DCE3EC]"}`;
  // A student may have written a type that is not in the list.
  const types =
    form.type && !ORGANIZATION_TYPES.includes(form.type) ? [form.type, ...ORGANIZATION_TYPES] : ORGANIZATION_TYPES;

  const submit = (event) => {
    event.preventDefault();
    const next = {};
    if (!form.name.trim()) next.name = "اسم الجهة مطلوب.";
    if (!form.type) next.type = "اختر نوع الجهة.";
    if (!form.location.trim()) next.location = "الموقع مطلوب.";
    const phoneProblem = mobileError(form.phone, { required: false });
    if (phoneProblem) next.phone = phoneProblem;
    if (!form.offers.length) next.offers = "اختر واحداً على الأقل.";
    if (!form.specializations.length) next.specializations = "اختر تخصصاً واحداً على الأقل.";
    if (Object.keys(next).length) {
      setErrors(next);
      return;
    }
    try {
      onSaved(
        saveSuggestedOrganization({
          ...form,
          name: form.name.trim(),
          location: form.location.trim(),
          contactPerson: form.contactPerson.trim(),
          field: form.field.trim(),
          note: form.note.trim(),
        }),
      );
    } catch (error) {
      setErrors({ general: error.message });
    }
  };

  return (
    <Dialog title={item ? "تعديل جهة مقترحة" : "اقتراح جهة"} onClose={onClose}>
      <form onSubmit={submit} noValidate>
        <p className="m-0 mb-5 text-[12px] leading-6 text-[#64748B]">
          تظهر هذه البيانات لطلاب التخصصات المختارة في صفحة «جهات مقترحة»، ليتواصلوا مع الجهة ويقدّموا اقتراحهم.
        </p>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="اسم الجهة" required error={errors.name} className="sm:col-span-2">
            <input className={style("name")} value={form.name} onChange={(e) => update("name", e.target.value)} />
          </Field>
          <Field label="نوع الجهة" required error={errors.type}>
            <select className={style("type")} value={form.type} onChange={(e) => update("type", e.target.value)}>
              <option value="">اختر النوع</option>
              {types.map((type) => (
                <option key={type}>{type}</option>
              ))}
            </select>
          </Field>
          <Field label="الموقع" required error={errors.location}>
            <input
              className={style("location")}
              placeholder="المدينة / المنطقة"
              value={form.location}
              onChange={(e) => update("location", e.target.value)}
            />
          </Field>
          <Field label="رقم التواصل (اختياري)" error={errors.phone} hint={MOBILE_HINT}>
            <input
              dir="ltr"
              inputMode="numeric"
              maxLength={10}
              placeholder={MOBILE_PLACEHOLDER}
              className={`${style("phone")} text-right`}
              value={form.phone}
              onChange={(e) => update("phone", sanitizeMobile(e.target.value))}
            />
          </Field>
          <Field label="مسؤول التواصل (اختياري)">
            <input
              className={style("contactPerson")}
              value={form.contactPerson}
              onChange={(e) => update("contactPerson", e.target.value)}
            />
          </Field>
          <Field label="القسم أو المجال (اختياري)" className="sm:col-span-2">
            <input
              className={style("field")}
              placeholder="مثال: قسم الصيانة"
              value={form.field}
              onChange={(e) => update("field", e.target.value)}
            />
          </Field>
        </div>
        <div className="mt-5">
          <p className="m-0 mb-2 text-[12px] font-semibold text-[#172033]">
            ماذا تقدّم الجهة للطلبة؟<span className="mr-1 text-red-600">*</span>
          </p>
          <OffersPicker value={form.offers} onChange={(value) => update("offers", value)} error={errors.offers} />
          {errors.offers && <ErrorText>{errors.offers}</ErrorText>}
        </div>
        <div className="mt-5">
          <p className="m-0 mb-2 text-[12px] font-semibold text-[#172033]">
            التخصصات المناسبة<span className="mr-1 text-red-600">*</span>
          </p>
          <SpecialtyChips
            options={PROVIDER_SPECIALTIES}
            value={form.specializations}
            onChange={(value) => update("specializations", value)}
            error={errors.specializations}
          />
          {errors.specializations && <ErrorText>{errors.specializations}</ErrorText>}
        </div>
        <Field label="ملاحظة للطلاب (اختياري)" className="mt-5">
          <textarea
            rows={3}
            className={`${style("note")} !h-auto resize-y py-3`}
            value={form.note}
            onChange={(e) => update("note", e.target.value)}
          />
        </Field>
        {errors.general && (
          <p role="alert" className="mb-0 mt-4 rounded-lg bg-red-50 p-3 text-[12px] text-red-700">
            {errors.general}
          </p>
        )}
        <div className="mt-6 flex flex-wrap gap-2">
          <button
            type="submit"
            className="h-[42px] rounded-lg bg-[#103B9B] px-6 text-[12px] font-semibold text-white transition hover:bg-[#0A2C78]"
          >
            {item ? "حفظ التعديل" : "إضافة الجهة"}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="h-[42px] rounded-lg border border-[#D7DFEA] px-5 text-[12px] text-[#334155]"
          >
            إلغاء
          </button>
        </div>
      </form>
    </Dialog>
  );
}

/** The "جهات مقترحة" tab of the supervisor's organizations page. */
export default function SuggestedOrganizations({ items, onEdit }) {
  const [removing, setRemoving] = useState(null);

  if (!items.length)
    return (
      <section className="rounded-xl border border-[#E0E7F2] bg-white px-5 py-16 text-center">
        <span className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#EEF4FF] text-[#103B9B]">
          <Building2 size={22} />
        </span>
        <p className="m-0 text-[14px] font-bold text-[#334155]">لا توجد جهات مقترحة</p>
        <p className="mb-0 mt-1 text-[12px] leading-6 text-[#64748B]">
          أضف جهة من زر «اقتراح جهة»، أو اعتمد اقتراح طالب وأضف جهته من صفحة «طلبات اعتماد الفرص».
        </p>
      </section>
    );

  return (
    <>
      <p className="m-0 mb-3 text-[12px] leading-6 text-[#64748B]">
        تظهر هذه الجهات للطلاب، ومعها الجهات المعتمدة في البوابة تلقائياً.
      </p>
      <section className="overflow-hidden rounded-xl border border-[#E0E7F2] bg-white">
        {items.map((item) => (
          <article
            key={item.id}
            className="flex flex-col gap-4 border-b border-[#EEF1F6] p-4 last:border-0 sm:p-5 md:flex-row md:items-center md:justify-between"
          >
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="m-0 text-[15px] font-bold text-[#172033]">{item.name}</h2>
                <span className="rounded-lg bg-[#EEF4FF] px-2 py-0.5 text-[11px] text-[#16438F]">
                  {item.source === "student" ? "من اقتراح طالب" : "من المشرف"}
                </span>
                {item.hidden && (
                  <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] text-slate-600">
                    مخفية عن الطلاب
                  </span>
                )}
              </div>
              <p className="m-0 mt-1.5 text-[12px] leading-6 text-[#64748B]">
                {[item.type, item.location, offersText(item.offers)].filter(Boolean).join(" · ")}
              </p>
              <p className="m-0 text-[12px] leading-6 text-[#64748B]">
                {item.specializations.join("، ") || "كل التخصصات"}
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              <button
                type="button"
                onClick={() => toggleSuggestedOrganization(item.id)}
                className={`${smallButton} border-[#DCE4F1] text-[#103B9B] hover:bg-[#F4F7FC]`}
              >
                {item.hidden ? <Eye size={15} /> : <EyeOff size={15} />}
                {item.hidden ? "إظهار" : "إخفاء"}
              </button>
              <button
                type="button"
                onClick={() => onEdit(item)}
                className={`${smallButton} border-[#DCE4F1] text-[#334155] hover:bg-slate-50`}
              >
                <Pencil size={15} /> تعديل
              </button>
              <button
                type="button"
                onClick={() => setRemoving(item)}
                className={`${smallButton} border-[#FECACA] text-[#B91C1C] hover:bg-[#FEF2F2]`}
              >
                <Trash2 size={15} /> حذف
              </button>
            </div>
          </article>
        ))}
      </section>
      {removing && (
        <Dialog title="حذف جهة مقترحة" onClose={() => setRemoving(null)} width="max-w-[440px]">
          <p className="m-0 text-[13px] leading-7 text-[#64748B]">
            هل تريد حذف «{removing.name}» من الجهات المقترحة؟ لا يمكن التراجع عن الحذف، ويمكنك إخفاؤها بدلاً منه.
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                deleteSuggestedOrganization(removing.id);
                setRemoving(null);
              }}
              className="h-[42px] rounded-lg bg-[#B91C1C] px-5 text-[12px] font-semibold text-white hover:bg-[#991B1B]"
            >
              تأكيد الحذف
            </button>
            <button
              type="button"
              onClick={() => setRemoving(null)}
              className="h-[42px] rounded-lg border border-[#D7DFEA] px-5 text-[12px] text-[#334155]"
            >
              إلغاء
            </button>
          </div>
        </Dialog>
      )}
    </>
  );
}
