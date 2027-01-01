import { useEffect, useId, useState } from "react";
import { Building2, ChevronDown, Eye, EyeOff, Merge, Pencil, Plus, Trash2 } from "lucide-react";
import AdminPageLayout from "../../components/admin/AdminPageLayout";
import Dialog from "../../components/admin/Dialog";
import MergeOrganizationDialog from "../../components/admin/MergeOrganizationDialog";
import { toast } from "../../services/toast";
import { useOneAtATime } from "../../utils/useOneAtATime";
import OffersPicker from "../../components/shared/OffersPicker";
import OrganizationCombobox from "../../components/shared/OrganizationCombobox";
import SearchFilterBox from "../../components/shared/SearchFilterBox";
import SpecialtyChips from "../../components/shared/SpecialtyChips";
import { ORGANIZATION_TYPES } from "../../constants/organizationTypes";
import { PROVIDER_SPECIALTIES, canonicalSpecialty } from "../../constants/providerSpecialties";
import { EXTERNAL_TRAINING_REQUESTS_EVENT } from "../../services/externalTrainingRequestsStore";
import { goesByName } from "../../services/organizationMatching";
import { offersText } from "../../services/providerOffers";
import {
  SUGGESTED_ORGANIZATIONS_EVENT,
  deleteSuggestedOrganization,
  getSuggestedOrganizations,
  hideSuggestedOrganization,
  mergeTargets,
  saveSuggestedOrganization,
  showSuggestedOrganization,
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
// The buttons of a card: one row, all of the same size.
const smallButton =
  "inline-flex h-9 min-w-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border px-1 text-[12px] font-semibold transition";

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

/**
 * The supervisor's form: suggest an organization, or edit one from the list.
 * `onExisting`: called when the supervisor, while adding, picks one that is already in the list.
 */
function SuggestionEditor({ item, onClose, onSaved, onExisting }) {
  const nameId = useId();
  const [listOpen, setListOpen] = useState(false);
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

  // The same organization may already be here under another name.
  const others = mergeTargets({ id: "", ...form });
  const similar = form.name.trim() || form.phone ? others.filter((row) => row.why) : [];
  const accounts = others.filter((row) => row.state === "registered");
  const account = !item && accounts.find((row) => goesByName(row, form.name));
  // Offered while a new name is typed; an organization with an account that is also suggested is listed once.
  const listed = others.filter((row) => row.state !== "registered");
  const existing = [
    ...listed,
    ...accounts.filter((row) => !listed.some((other) => goesByName(row, other.name) || goesByName(other, row.name))),
  ].map((row) => ({ ...row, hasAccount: row.hasAccount || row.state === "registered" }));

  const [saving, once] = useOneAtATime();
  const submit = async () => {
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
      await saveSuggestedOrganization({
        ...form,
        name: form.name.trim(),
        location: form.location.trim(),
        contactPerson: form.contactPerson.trim(),
        field: form.field.trim(),
        note: form.note.trim(),
      });
      onSaved();
    } catch (error) {
      setErrors({ general: error.message });
    }
  };

  return (
    <Dialog title={item ? "تعديل جهة مقترحة" : "إضافة جهة مقترحة"} onClose={onClose}>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          once(submit);
        }}
        noValidate
      >
        <p className="m-0 mb-5 text-[12px] leading-6 text-[#64748B]">
          تظهر هذه البيانات لطلاب التخصصات المختارة في صفحة «جهات مقترحة»، ليتواصلوا مع الجهة ويقدّموا اقتراحهم.
        </p>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="اسم الجهة" required error={errors.name} className="sm:col-span-2">
            {item ? (
              <input className={style("name")} value={form.name} onChange={(e) => update("name", e.target.value)} />
            ) : (
              <OrganizationCombobox
                id={nameId}
                value={form.name}
                onChange={(name) => update("name", name)}
                onPick={(row) => (row.state === "registered" ? update("name", row.name) : onExisting(row))}
                organizations={existing}
                open={listOpen}
                setOpen={setListOpen}
                listExact
                className={style("name")}
              />
            )}
            {account && !listOpen ? (
              <span className="mt-1.5 block text-[11px] font-normal leading-5 text-[#A16207]">
                «{account.name}» مسجّلة في البوابة وتنشر فرصها بنفسها، فلا حاجة لإضافتها.
              </span>
            ) : (
              similar.length > 0 &&
              !listOpen && (
                <span className="mt-1.5 block text-[11px] font-normal leading-5 text-[#A16207]">
                  قد تكون موجودة عندك: {similar.map((row) => row.name).join("، ")}. تأكد قبل الحفظ.
                </span>
              )
            )}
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
        <div className="mt-6 btn-row">
          <button
            type="button"
            onClick={onClose}
            className="h-[42px] rounded-lg border border-[#D7DFEA] px-5 text-[12px] text-[#334155]"
          >
            إلغاء
          </button>
          <button
            type="submit"
            disabled={saving}
            className="h-[42px] rounded-lg bg-[#103B9B] px-6 text-[12px] font-semibold text-white transition hover:bg-[#0A2C78]"
          >
            {!item ? "إضافة الجهة" : item.state === "pending" ? "حفظ وإظهار للطلاب" : "حفظ التعديل"}
          </button>
        </div>
      </form>
    </Dialog>
  );
}

const SOURCES = { admin: "من المشرف", student: "من طالب" };
const STATES = {
  pending: ["بانتظار قرارك", "bg-[#FFF3C4] text-[#A16207]"],
  shown: ["ظاهرة للطلاب", "bg-[#D1FAE5] text-[#047857]"],
  hidden: ["مخفية", "bg-slate-100 text-slate-600"],
};
const EMPTY = {
  all: "لا توجد جهات مقترحة",
  pending: "لا توجد جهات بانتظار قرارك",
  shown: "لا توجد جهات ظاهرة للطلاب",
  hidden: "لا توجد جهات مخفية",
};

const notSaved = (error) => toast({ title: "تعذّر حفظ التغيير", message: error.message, tone: "error" });

function SuggestionRow({ item, onEdit, onMerge, onRemove }) {
  const [label, tone] = STATES[item.state];
  const [saving, once] = useOneAtATime();
  // Phones show the name, the state and the type; the details and the buttons open on demand.
  const [open, setOpen] = useState(false);
  const more = open ? "" : "max-md:hidden";
  const change = (action) => once(() => action().catch(notSaved));
  // Only while deciding: an organization already in the list was checked once.
  const similar = item.state === "pending" && !item.knownId ? mergeTargets(item).filter((row) => row.why) : [];
  const contact = [item.contactPerson, item.phone].filter(Boolean);
  return (
    <article className="flex flex-col gap-4 border-b border-[#EEF1F6] p-4 last:border-0 sm:p-5 md:flex-row md:items-center md:justify-between">
      <div className="min-w-0">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <h2 className="m-0 min-w-0 text-[15px] font-bold text-[#172033] [overflow-wrap:anywhere]">{item.name}</h2>
            <span className={`rounded-lg px-2 py-0.5 text-[11px] ${tone}`}>{label}</span>
            <span className={`rounded-lg bg-[#EEF4FF] px-2 py-0.5 text-[11px] text-[#16438F] ${more}`}>
              {SOURCES[item.source]}
            </span>
            {item.hasAccount && (
              <span className={`rounded-lg bg-[#EEF4FF] px-2 py-0.5 text-[11px] text-[#16438F] ${more}`}>
                مسجّلة في البوابة
              </span>
            )}
          </div>
          <button
            type="button"
            aria-expanded={open}
            aria-label={`تفاصيل ${item.name}`}
            onClick={() => setOpen((value) => !value)}
            className="-my-1 inline-flex h-9 shrink-0 items-center gap-1 rounded-lg border border-[#DCE4F1] px-2.5 text-[12px] font-semibold text-[#103B9B] md:hidden"
          >
            التفاصيل <ChevronDown size={15} className={`transition-transform ${open ? "rotate-180" : ""}`} />
          </button>
        </div>
        <p className="m-0 mt-1.5 text-[12px] leading-6 text-[#64748B]">
          {[item.type, item.location, offersText(item.offers)].filter(Boolean).join(" · ")}
        </p>
        <div className={more}>
          <p className="m-0 text-[12px] leading-6 text-[#64748B]">{item.specializations.join("، ") || "كل التخصصات"}</p>
          {contact.length > 0 && (
            <p className="m-0 text-[12px] leading-6 text-[#64748B]">
              التواصل:{" "}
              {contact.map((value, index) => (
                <span key={value}>
                  {index > 0 && " · "}
                  <bdi>{value}</bdi>
                </span>
              ))}
            </p>
          )}
          {item.students?.length > 0 && (
            <p className="m-0 text-[12px] leading-6 text-[#64748B]">اقترحها: {item.students.join("، ")}</p>
          )}
          {item.aliases?.length > 0 && (
            <p className="m-0 text-[12px] leading-6 text-[#64748B]">أسماء أخرى: {item.aliases.join("، ")}</p>
          )}
          {similar.length > 0 && (
            <p className="m-0 text-[12px] leading-6 text-[#A16207]">
              قد تكون نفس جهة:{" "}
              {similar
                .map(
                  (row) =>
                    row.name +
                    (row.why === "phone" ? " (نفس رقم التواصل)" : "") +
                    (row.state === "registered" ? " (مسجّلة في البوابة)" : ""),
                )
                .join("، ")}
            </p>
          )}
          {item.knownId && (
            <p className="m-0 text-[12px] leading-6 text-[#A16207]">
              الجهة موجودة عندك، وهذا اقتراح لإضافة التخصص أو النوع المذكور إليها.
            </p>
          )}
        </div>
      </div>
      <div className={`grid shrink-0 auto-cols-fr grid-flow-col gap-2 max-sm:gap-1.5 md:auto-cols-[106px] ${more}`}>
        {item.state === "shown" ? (
          <button
            type="button"
            disabled={saving}
            onClick={() => change(() => hideSuggestedOrganization(item.id))}
            className={`${smallButton} border-[#DCE4F1] text-[#103B9B] hover:bg-[#F4F7FC]`}
          >
            <EyeOff size={15} /> إخفاء
          </button>
        ) : (
          <button
            type="button"
            disabled={saving}
            onClick={() => change(() => showSuggestedOrganization(item))}
            aria-label="إظهار للطلاب"
            className={`${smallButton} border-[#103B9B] bg-[#103B9B] text-white hover:bg-[#0A2C78]`}
          >
            <Eye size={15} />
            <span>
              إظهار<span className="max-sm:hidden"> للطلاب</span>
            </span>
          </button>
        )}
        {!item.knownId && (
          <button
            type="button"
            onClick={() => onEdit(item)}
            className={`${smallButton} border-[#DCE4F1] text-[#334155] hover:bg-slate-50`}
          >
            <Pencil size={15} /> تعديل
          </button>
        )}
        {!item.knownId && (
          <button
            type="button"
            onClick={() => onMerge(item)}
            className={`${smallButton} ${similar.length ? "border-[#E9C46A] text-[#A16207] hover:bg-[#FFFAEB]" : "border-[#DCE4F1] text-[#334155] hover:bg-slate-50"}`}
          >
            <Merge size={15} className="rotate-90" /> دمج
          </button>
        )}
        <button
          type="button"
          onClick={() => onRemove(item)}
          className={`${smallButton} border-[#FECACA] text-[#B91C1C] hover:bg-[#FEF2F2]`}
        >
          <Trash2 size={15} /> حذف
        </button>
      </div>
    </article>
  );
}

/** The supervisor's page: adds organizations and decides which ones the students see. */
export default function SuggestedOrganizations() {
  const [items, setItems] = useState(getSuggestedOrganizations);
  const [query, setQuery] = useState("");
  const [state, setState] = useState("all");
  // The form: null = closed, {} = a new organization, {item} = editing one.
  const [editor, setEditor] = useState(null);
  const [removing, setRemoving] = useState(null);
  const [merging, setMerging] = useState(null);

  useEffect(() => {
    const refresh = () => setItems(getSuggestedOrganizations());
    const names = [SUGGESTED_ORGANIZATIONS_EVENT, EXTERNAL_TRAINING_REQUESTS_EVENT, "storage"];
    names.forEach((name) => window.addEventListener(name, refresh));
    return () => names.forEach((name) => window.removeEventListener(name, refresh));
  }, []);

  const text = query.trim().toLocaleLowerCase();
  const shown = items.filter(
    (item) =>
      (state === "all" || item.state === state) &&
      [item.name, ...(item.aliases || []), item.type, item.location, ...item.specializations]
        .join(" ")
        .toLocaleLowerCase()
        .includes(text),
  );
  const count = (key) => items.filter((item) => item.state === key).length;

  return (
    <AdminPageLayout breadcrumb="الجهات المقترحة">
      <header className="mb-7 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="m-0 text-[24px] font-bold leading-[1.4] text-[#172033] sm:text-[28px]">الجهات المقترحة</h1>
          <p className="m-0 mt-[6px] text-[13px] leading-6 text-[#64748B]">
            جهات أضفتها أنت، أو كتبها الطلاب في اقتراح فرصة خارجية. لا يرى الطلاب إلا ما تُظهره.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setEditor({})}
          className="inline-flex h-11 items-center gap-2 rounded-lg bg-[#103B9B] px-5 text-[13px] font-semibold text-white transition hover:bg-[#0A2C78]"
        >
          <Plus size={17} /> إضافة جهة مقترحة
        </button>
      </header>

      <SearchFilterBox
        query={query}
        onQuery={setQuery}
        placeholder="ابحث باسم الجهة أو موقعها أو التخصص..."
        value={state}
        onChange={setState}
        items={[
          ["all", `الكل (${items.length})`],
          ...Object.entries(STATES).map(([key, [label]]) => [key, `${label} (${count(key)})`]),
        ]}
      />

      {shown.length ? (
        <section className="overflow-hidden rounded-xl border border-[#E0E7F2] bg-white">
          {shown.map((item) => (
            <SuggestionRow
              key={item.id}
              item={item}
              onEdit={(row) => setEditor({ item: row })}
              onMerge={setMerging}
              onRemove={setRemoving}
            />
          ))}
        </section>
      ) : (
        <section className="rounded-xl border border-[#E0E7F2] bg-white px-5 py-16 text-center">
          <span className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#EEF4FF] text-[#103B9B]">
            <Building2 size={22} />
          </span>
          <p className="m-0 text-[14px] font-bold text-[#334155]">
            {text ? "لا توجد جهات مطابقة لبحثك" : EMPTY[state]}
          </p>
          {!text && state === "all" && (
            <p className="mb-0 mt-1 text-[12px] leading-6 text-[#64748B]">
              أضف جهة من الزر، وستظهر هنا أيضاً الجهات التي يكتبها الطلاب في اقتراح فرصة خارجية.
            </p>
          )}
        </section>
      )}

      {editor && (
        <SuggestionEditor
          key={editor.item?.id || "new"}
          item={editor.item}
          onExisting={(row) => setEditor({ item: row })}
          onClose={() => setEditor(null)}
          onSaved={() => {
            setEditor(null);
            setQuery("");
            setState("all");
          }}
        />
      )}

      {merging && <MergeOrganizationDialog item={merging} onClose={() => setMerging(null)} />}

      {removing && (
        <Dialog title="حذف جهة مقترحة" onClose={() => setRemoving(null)} width="max-w-[440px]">
          <p className="m-0 text-[13px] leading-7 text-[#64748B]">
            {removing.knownId
              ? `هل تريد حذف هذا الاقتراح؟ تبقى «${removing.name}» في القائمة كما هي بدون التخصص أو النوع الجديد.`
              : `هل تريد حذف «${removing.name}» من الجهات المقترحة؟ لا يمكن التراجع عن الحذف.`}
            {removing.source === "student" && " طلب الطالب نفسه لا يتأثر."}
          </p>
          <div className="mt-6 btn-row">
            <button
              type="button"
              onClick={() => setRemoving(null)}
              className="h-[42px] rounded-lg border border-[#D7DFEA] px-5 text-[12px] text-[#334155]"
            >
              إلغاء
            </button>
            <button
              type="button"
              onClick={() => {
                deleteSuggestedOrganization(removing).catch(notSaved);
                setRemoving(null);
              }}
              className="h-[42px] rounded-lg bg-[#B91C1C] px-5 text-[12px] font-semibold text-white hover:bg-[#991B1B]"
            >
              تأكيد الحذف
            </button>
          </div>
        </Dialog>
      )}
    </AdminPageLayout>
  );
}
