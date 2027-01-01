import AcademicFooter from "../../components/shared/AcademicFooter";
import { useEffect, useMemo, useState } from "react";
import { activeKind, browsePath, getActiveCourse, tx } from "../../services/studentCourses";
import { selectOpportunity } from "./studentApplicationDraft";
import { useApi } from "../../api/useApi";
import { fetchApplyEligibility, fetchOpportunities } from "../../api/student";
import { useLocation, useNavigate } from "react-router-dom";
import { getCurrentUser } from "../../api/auth";
import { getUniversityStudentRecord } from "../../services/universityStudentService";
import {
  createExternalTrainingRequest,
  getStudentExternalTrainingRequest,
} from "../../services/externalTrainingRequestsStore";
import { MOBILE_HINT, MOBILE_PLACEHOLDER, mobileError, sanitizeMobile } from "../../utils/formValidation";

import {
  Search,
  SlidersHorizontal,
  MapPin,
  CalendarDays,
  Clock3,
  ArrowLeft,
  BriefcaseBusiness,
  Building2,
  Info,
  CheckCircle2,
  X,
  Send,
  ChevronDown,
  FileText,
} from "lucide-react";

import { knownOrganizations } from "../../services/suggestedOrganizations";
import OrganizationNameInput from "../../components/student/OrganizationNameInput";
import Header from "../../components/student/Header";
import Sidebar from "../../components/student/Sidebar";

const TYPE_FILTERS = ["الكل", "حضوري", "عن بعد"];
// An opportunity whose seats are all taken stays in the list as a closed one.
const STATE_FILTERS = [
  ["all", "الكل"],
  ["open", "المفتوحة"],
  ["closed", "المغلقة"],
];
// After a mode is chosen the student narrows it by shift: حضوري صباحي، عن بعد مسائي...
const PERIOD_FILTERS = [
  ["الكل", ""],
  ["صباحي", "صباحية"],
  ["مسائي", "مسائية"],
];

// One colour for every specialty chip (the portal's light blue), so no specialty looks special.
const SPECIALTY_COLOR = ["#EAF0FC", "#103B9B"];

function OpportunityImage({ src, title }) {
  const [failed, setFailed] = useState(false);

  if (src && !failed) {
    return <img src={src} alt={title} onError={() => setFailed(true)} className="h-full w-full object-cover" />;
  }

  return (
    <div className="flex h-full w-full items-center justify-center bg-[#EEF3FC] text-[#103B9B]">
      <BriefcaseBusiness size={29} strokeWidth={1.6} />
    </div>
  );
}

/** `organization`: a suggested organization the student chose, to start the form with its details. */
const PROPOSAL_ORGANIZATION_TYPES = ["مستشفى", "شركة", "مؤسسة", "مركز تدريبي", "مصنع", "جهة حكومية", "أخرى"];

// A type outside the list (written under "أخرى") opens on "أخرى" with the text box filled.
function splitOrganizationType(value) {
  const type = String(value || "").trim() || "مستشفى";
  return PROPOSAL_ORGANIZATION_TYPES.includes(type)
    ? { organizationType: type, organizationTypeOther: "" }
    : { organizationType: "أخرى", organizationTypeOther: type };
}

// What the supervisor reads of a proposal, without spaces: typing a space or retyping the same text changes nothing.
const proposalText = (form) =>
  [
    form.organizationName,
    form.organizationType === "أخرى" ? form.organizationTypeOther : form.organizationType,
    form.department,
    form.location,
    form.contactPerson,
    form.contactPhone,
    form.notes,
  ]
    .map((value) => String(value || "").replace(/\s+/g, ""))
    .join("\n");

function ProposalModal({ onClose, organization }) {
  const user = getCurrentUser() || {};
  const studentId = String(user.university_id || user.username || user.student_id || user.studentId || "");
  const previous = studentId ? getStudentExternalTrainingRequest(studentId, getActiveCourse()) : null;
  const editing = !organization && previous?.status === "needs_changes" ? previous : null;
  const [form, setForm] = useState(
    editing
      ? {
          organizationName: editing.organizationName || "",
          ...splitOrganizationType(editing.organizationType),
          department: editing.department || "",
          location: editing.location || "",
          contactPerson: editing.contactPerson || "",
          contactPhone: editing.contactPhone || "",
          startDate: editing.startDate || "",
          endDate: editing.endDate || "",
          requiredHours: editing.requiredHours || "120",
          notes: editing.notes || "",
        }
      : {
          organizationName: organization?.name || "",
          ...splitOrganizationType(organization?.type),
          department: organization?.field || "",
          location: organization?.location || "",
          contactPerson: organization?.contactPerson || "",
          contactPhone: sanitizeMobile(organization?.phone),
          startDate: "",
          endDate: "",
          requiredHours: "120",
          notes: "",
        },
  );
  // A proposal returned for a change is sent again only after something in it changed.
  const [returnedText] = useState(() => (editing ? proposalText(form) : null));
  const unchanged = returnedText !== null && proposalText(form) === returnedText;
  const [studentInfo, setStudentInfo] = useState({
    studentName: user.full_name || user.fullName || user.name || "",
    studentId,
    specialization: user.specialization_name || user.specialization || "",
  });
  const [organizations] = useState(knownOrganizations);
  // The chosen organization's details; what the student already wrote about the contact stays.
  const pickOrganization = (item) =>
    setForm((current) => ({
      ...current,
      organizationName: item.name,
      ...(item.type ? splitOrganizationType(item.type) : {}),
      location: item.location || current.location,
      contactPerson: current.contactPerson || item.contactPerson || "",
      contactPhone: current.contactPhone || sanitizeMobile(item.phone),
    }));
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [sentRequest, setSentRequest] = useState(null);
  const existingRequest = studentId ? getStudentExternalTrainingRequest(studentId, getActiveCourse()) : null;

  useEffect(() => {
    let active = true;
    if (studentId) {
      getUniversityStudentRecord(studentId)
        .then((record) => {
          if (!active) return;
          setStudentInfo((current) => ({
            ...current,
            studentName: record?.fullName || current.studentName,
            specialization: record?.specialization || current.specialization,
          }));
        })
        .catch(() => {});
    }
    return () => {
      active = false;
    };
  }, [studentId]);

  // A short message instead of the form: the proposal was sent, or one is already open.
  const noticeOnly =
    Boolean(sentRequest) ||
    Boolean(existingRequest && !["needs_changes", "rejected", "withdrawn"].includes(existingRequest.status));

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    if (unchanged) return;
    if (!studentId) {
      setError("تعذر تحديد الرقم الجامعي للطالب. يرجى تسجيل الدخول مجدداً.");
      return;
    }
    if (!form.organizationName.trim() || !form.department.trim() || !form.location.trim()) {
      setError("يرجى استكمال اسم الجهة والقسم وموقع الجهة.");
      return;
    }
    if (form.organizationType === "أخرى" && !form.organizationTypeOther.trim()) {
      setError("يرجى كتابة نوع الجهة.");
      return;
    }
    const phoneProblem = mobileError(form.contactPhone, { required: false });
    if (phoneProblem) {
      setError(`رقم التواصل: ${phoneProblem}`);
      return;
    }

    setSaving(true);
    try {
      const { organizationTypeOther, ...fields } = form;
      const saved = await createExternalTrainingRequest({
        ...fields,
        organizationType: fields.organizationType === "أخرى" ? organizationTypeOther.trim() : fields.organizationType,
        organizationName: form.organizationName.trim(),
        department: form.department.trim(),
        location: form.location.trim(),
        studentName: studentInfo.studentName || user.username || "طالب",
        studentId,
        course: getActiveCourse(),
        specialization: studentInfo.specialization || "غير محدد",
      });
      setSentRequest(saved);
    } catch (err) {
      setError(err?.message || "تعذر إرسال الطلب. حاول مرة أخرى.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[#07152F]/65 p-3 backdrop-blur-[3px] sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose(Boolean(sentRequest));
      }}
    >
      <section
        dir="rtl"
        className={`relative max-h-[92dvh] w-full overflow-y-auto rounded-2xl bg-white shadow-2xl ${noticeOnly ? "max-w-[520px]" : "max-w-[760px]"}`}
      >
        {sentRequest ? (
          <div className="p-5 text-right sm:p-6">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#DDF8EC] text-[#07845B]">
                <CheckCircle2 size={25} />
              </div>
              <div className="min-w-0 flex-1 [overflow-wrap:anywhere]">
                <h2 className="m-0 text-[18px] font-bold leading-7 text-[#172033]">
                  {tx("تم إرسال طلب اعتماد فرصة التدريب")}
                </h2>
                <p className="m-0 mt-1 text-[13px] leading-7 text-[#64748B]">
                  وصل طلبك إلى الإدارة للمراجعة.{" "}
                  {activeKind() === "workshop" ? "لا تعتبر الورشة معتمدة" : "لا يعتبر التدريب معتمداً"} إلا بعد صدور قرار
                  الإدارة.{" "}
                </p>
              </div>
            </div>{" "}
            <div className="mt-5 rounded-lg bg-[#F8FAFC] p-4 text-right text-[12px]">
              <div className="flex justify-between gap-3 py-2">
                <span className="text-[#64748B]">رقم الطلب</span>
                <strong dir="ltr">{sentRequest.id}</strong>
              </div>
              <div className="flex justify-between gap-3 py-2">
                <span className="text-[#64748B]">جهة التدريب</span>
                <strong>{sentRequest.organizationName}</strong>
              </div>
              <div className="flex justify-between gap-3 py-2">
                <span className="text-[#64748B]">الحالة</span>
                <span className="rounded-lg bg-[#FFF2C7] px-2 py-1 text-[11px] font-semibold text-[#9A6500]">
                  جديد - بانتظار المراجعة
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onClose(true)}
              className="ms-auto mt-5 flex h-[44px] w-full sm:w-fit items-center justify-center gap-2 rounded-lg bg-[#103B9B] px-7 text-[12px] font-semibold text-white transition hover:-translate-y-px hover:bg-[#0A2C78] hover:shadow-[0_6px_16px_rgba(9,55,154,.22)]"
            >
              {tx("العودة إلى فرص التدريب")} <ArrowLeft size={16} />
            </button>
          </div>
        ) : noticeOnly ? (
          <div className="p-5 text-right sm:p-6">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#EEF3FF] text-[#103B9B]">
                <FileText size={24} />
              </div>
              <div className="min-w-0 flex-1 [overflow-wrap:anywhere]">
                <h2 className="m-0 text-[18px] font-bold leading-7 text-[#172033]">
                  {activeKind() === "workshop" ? "لديك اقتراح ورشة قائم" : "لديك طلب تدريب خارجي قائم"}
                </h2>
                <p className="m-0 mt-1 text-[13px] leading-7 text-[#64748B]">
                  {" "}
                  طلبك لدى {existingRequest.organizationName} حالته: {existingRequest.statusLabel || "قيد المراجعة"}
                  .{" "}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="ms-auto mt-5 block h-[43px] w-full sm:w-fit rounded-lg bg-[#103B9B] px-7 text-[12px] font-semibold text-white"
            >
              إغلاق
            </button>
          </div>
        ) : (
          <>
            <header className="flex items-start justify-between gap-4 border-b border-[#EDF0F5] px-5 py-5 sm:px-8">
              <div>
                <h2 className="text-[20px] font-bold text-[#202B3C]">
                  {editing ? tx("تعديل طلب اعتماد الفرصة الخارجية") : tx("طلب اعتماد فرصة تدريب خارجية")}
                </h2>
                {editing?.adminNote && (
                  <p className="mt-2 rounded-lg bg-[#FFF7ED] px-3 py-2 text-[12px] leading-6 text-[#B45309]">
                    ملاحظة المشرف: {editing.adminNote}
                  </p>
                )}
                <p className="mt-2 text-[11px] leading-6 text-[#7A8493]">
                  إذا اتفقت مع جهة تدريب خارجية، أرسل {activeKind() === "workshop" ? "بيانات الورشة" : "بيانات التدريب"}{" "}
                  لمراجعتها من قبل الإدارة.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="إغلاق"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#F1F4F8] text-[#64748B]"
              >
                <X size={18} />
              </button>
            </header>

            <form onSubmit={submit} className="space-y-5 px-5 py-6 sm:px-8">
              <div className="rounded-lg bg-[#F8FAFC] p-3 text-[11px] leading-6 text-[#475569]">
                <div className="flex flex-wrap gap-x-5 gap-y-1">
                  <span>
                    الطالب: <strong>{studentInfo.studentName || "—"}</strong>
                  </span>
                  <span>
                    الرقم الجامعي: <strong dir="ltr">{studentId || "—"}</strong>
                  </span>
                  <span>
                    التخصص: <strong>{studentInfo.specialization || "—"}</strong>
                  </span>
                </div>
              </div>

              <h3 className="text-[14px] font-bold text-[#103B9B]">بيانات جهة التدريب</h3>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <OrganizationNameInput
                  value={form.organizationName}
                  onChange={(organizationName) => setForm({ ...form, organizationName })}
                  onPick={pickOrganization}
                  organizations={organizations}
                  className="mt-2 h-[44px] w-full rounded-lg border border-[#DCE3EC] px-4 text-[12px] font-normal outline-none focus:border-[#103B9B]"
                />
                <label className="block text-[12px] font-semibold text-[#172033]">
                  نوع الجهة *
                  <select
                    required
                    value={form.organizationType}
                    onChange={(e) => setForm({ ...form, organizationType: e.target.value })}
                    className="mt-2 h-[44px] w-full rounded-lg border border-[#DCE3EC] bg-white px-4 text-[12px] font-normal outline-none focus:border-[#103B9B]"
                  >
                    {PROPOSAL_ORGANIZATION_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                </label>
                {form.organizationType === "أخرى" && (
                  <label className="block text-[12px] font-semibold text-[#172033]">
                    اكتب نوع الجهة *
                    <input
                      required
                      autoFocus
                      value={form.organizationTypeOther}
                      onChange={(e) => setForm({ ...form, organizationTypeOther: e.target.value })}
                      placeholder="مثال: جمعية خيرية"
                      className="mt-2 h-[44px] w-full rounded-lg border border-[#DCE3EC] px-4 text-[12px] font-normal outline-none focus:border-[#103B9B]"
                    />
                  </label>
                )}
                <label className="block text-[12px] font-semibold text-[#172033]">
                  {activeKind() === "workshop" ? "اسم الورشة أو مجالها *" : "القسم أو مجال التدريب *"}
                  <input
                    required
                    value={form.department}
                    onChange={(e) => setForm({ ...form, department: e.target.value })}
                    placeholder={
                      activeKind() === "workshop" ? "مثال: ورشة الدوائر الهيدروليكية" : "مثال: قسم تكنولوجيا المعلومات"
                    }
                    className="mt-2 h-[44px] w-full rounded-lg border border-[#DCE3EC] px-4 text-[12px] font-normal outline-none focus:border-[#103B9B]"
                  />
                </label>
                <label className="block text-[12px] font-semibold text-[#172033]">
                  موقع الجهة *
                  <input
                    required
                    value={form.location}
                    onChange={(e) => setForm({ ...form, location: e.target.value })}
                    placeholder="المحافظة والمنطقة"
                    className="mt-2 h-[44px] w-full rounded-lg border border-[#DCE3EC] px-4 text-[12px] font-normal outline-none focus:border-[#103B9B]"
                  />
                </label>
                <label className="block text-[12px] font-semibold text-[#172033]">
                  مسؤول التواصل (اختياري)
                  <input
                    value={form.contactPerson}
                    onChange={(e) => setForm({ ...form, contactPerson: e.target.value })}
                    placeholder="اسم المسؤول"
                    className="mt-2 h-[44px] w-full rounded-lg border border-[#DCE3EC] px-4 text-[12px] font-normal outline-none focus:border-[#103B9B]"
                  />
                </label>
                <label className="block text-[12px] font-semibold text-[#172033]">
                  رقم التواصل (اختياري)
                  <span className="relative mt-2 block">
                    <input
                      value={form.contactPhone}
                      onChange={(e) => setForm({ ...form, contactPhone: sanitizeMobile(e.target.value) })}
                      inputMode="numeric"
                      maxLength={10}
                      dir="ltr"
                      placeholder={MOBILE_PLACEHOLDER}
                      aria-invalid={Boolean(form.contactPhone && mobileError(form.contactPhone, { required: false }))}
                      className={`h-[44px] w-full rounded-lg border px-4 text-right text-[12px] font-normal outline-none focus:border-[#103B9B] ${form.contactPhone.length === 10 && mobileError(form.contactPhone, { required: false }) ? "border-red-400" : "border-[#DCE3EC]"}`}
                    />
                    {form.contactPhone && !mobileError(form.contactPhone) && (
                      <CheckCircle2
                        size={16}
                        aria-hidden="true"
                        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-green-600"
                      />
                    )}
                  </span>
                  <span
                    className={`mt-1 block text-[11px] font-normal ${form.contactPhone.length === 10 && mobileError(form.contactPhone, { required: false }) ? "text-red-600" : "text-[#64748B]"}`}
                  >
                    {form.contactPhone.length === 10 && mobileError(form.contactPhone, { required: false })
                      ? mobileError(form.contactPhone, { required: false })
                      : MOBILE_HINT}
                  </span>
                </label>
              </div>

              <label className="block text-[12px] font-semibold text-[#172033]">
                ملاحظات إضافية (اختياري)
                <textarea
                  rows={3}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="أي تفاصيل إضافية عن الاتفاق مع جهة التدريب..."
                  className="mt-2 w-full resize-none rounded-lg border border-[#DCE3EC] p-3 text-[12px] font-normal outline-none focus:border-[#103B9B]"
                />
              </label>

              <div className="flex items-start gap-2 rounded-lg bg-[#FFF7DF] p-3 text-[11px] leading-6 text-[#916314]">
                <Info size={16} className="mt-1 shrink-0" />
                {activeKind() === "workshop"
                  ? "إرسال الطلب لا يعني اعتماد الورشة. يجب انتظار موافقة الإدارة قبل بدء الورشة واحتساب ساعاتها."
                  : "إرسال الطلب لا يعني اعتماد التدريب. يجب انتظار موافقة الإدارة قبل بدء التدريب واحتساب ساعاته."}
              </div>
              {error && (
                <p role="alert" className="text-[12px] text-red-600">
                  {error}
                </p>
              )}
              <footer className="border-t border-[#EDF0F5] pt-5">
                {unchanged && (
                  <p id="proposal-unchanged" className="mb-3 text-[12px] leading-6 text-[#B45309]">
                    يُفتح زر الإرسال بعد تعديل البيانات المطلوبة في ملاحظة المشرف.
                  </p>
                )}
                <div className="btn-row">
                  <button
                    type="button"
                    onClick={onClose}
                    className="h-[44px] rounded-lg border border-[#103B9B] px-6 text-[12px] text-[#103B9B] transition hover:-translate-y-px hover:bg-[#EEF3FF]"
                  >
                    إلغاء
                  </button>
                  <button
                    type="submit"
                    disabled={saving || unchanged}
                    aria-describedby={unchanged ? "proposal-unchanged" : undefined}
                    className="inline-flex h-[44px] items-center gap-2 rounded-lg bg-[#103B9B] px-6 text-[12px] font-semibold text-white transition hover:-translate-y-px hover:bg-[#0A2C78] hover:shadow-[0_6px_16px_rgba(9,55,154,.22)] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <Send size={15} />{" "}
                    {saving ? (
                      "جارٍ الإرسال..."
                    ) : editing ? (
                      <span>
                        إعادة إرسال الطلب<span className="max-sm:hidden"> بعد التعديل</span>
                      </span>
                    ) : (
                      "إرسال طلب الاعتماد"
                    )}
                  </button>
                </div>
              </footer>
            </form>
          </>
        )}
      </section>
    </div>
  );
}

const APPROVED_TRAINING_SPECIALTIES = [
  "الهيدروليك والنيوماتيك",
  "إلكترونيات صناعية وتحكم",
  "التصميم والمونتاج",
  "تصميم جرافيكي للفضائيات",
  "البرمجيات وقواعد البيانات",
];
function normalizeTrainingSpecialty(value) {
  const text = String(value || "").trim();
  const aliases = {
    "برمجيات وقواعد البيانات": "البرمجيات وقواعد البيانات",
    "برمجيات وقواعد بيانات": "البرمجيات وقواعد البيانات",
    "إلكترونيات صناعية": "إلكترونيات صناعية وتحكم",
    "التصميم الجرافيكي للفضائيات": "تصميم جرافيكي للفضائيات",
    "التصميم الجرافيكي والفنون الرقمية": "تصميم جرافيكي للفضائيات",
    "تصميم ومونتاج": "التصميم والمونتاج",
    الهيدروليك: "الهيدروليك والنيوماتيك",
    هيدروليك: "الهيدروليك والنيوماتيك",
  };
  return aliases[text] || text;
}

export default function TrainingOpportunities() {
  const navigate = useNavigate();
  const proposeTo = useLocation().state?.proposeTo;
  const [searchTerm, setSearchTerm] = useState(() => new URLSearchParams(window.location.search).get("q") || "");
  const [activeState, setActiveState] = useState("all");
  const [activeType, setActiveType] = useState("الكل");
  const [activePeriod, setActivePeriod] = useState("");
  const chooseType = (type) => {
    setActiveType(type);
    if (type === "الكل") setActivePeriod("");
  };
  const [showFilters, setShowFilters] = useState(false);
  const [showProposal, setShowProposal] = useState(
    () => Boolean(proposeTo) || new URLSearchParams(window.location.search).has("propose"),
  );
  const closeProposal = (sent) => {
    setShowProposal(false);
    if (!proposeTo) return;
    // After sending, stay here and forget the organization, so the form does not reopen with it.
    if (sent === true) navigate(browsePath(), { replace: true });
    // Cancelled: back to the suggested organizations the student came from.
    else navigate(-1);
  };

  const { data: providerOpportunities, error: loadError, loading } = useApi(fetchOpportunities, [], []);

  const { data: eligibility } = useApi(fetchApplyEligibility, [], { canApply: false, reason: "", application: null });

  const currentDemoUser = getCurrentUser();
  const currentStudentSpecialty = normalizeTrainingSpecialty(
    currentDemoUser?.specialization_name || currentDemoUser?.specialization || "",
  );
  const opportunities = (providerOpportunities || [])
    .filter((opportunity) => {
      const targetSpecialty = normalizeTrainingSpecialty(
        opportunity.specialty || opportunity.specialization_name || "",
      );
      return APPROVED_TRAINING_SPECIALTIES.includes(targetSpecialty) && targetSpecialty === currentStudentSpecialty;
    })
    .map((opportunity) => ({
      ...opportunity,
      id: String(opportunity.id),
      title: opportunity.title || tx("فرصة تدريبية"),
      organization:
        opportunity.organizationName || opportunity.organization || opportunity.provider_name || "جهة التدريب",
      category: opportunity.specialty || opportunity.specialization_name || "تخصص عام",
      mode: opportunity.mode || opportunity.type || "حضوري",
      location: opportunity.location || opportunity.organizationLocation || "غير محدد",
      date: opportunity.startDate || opportunity.start_date || "غير محدد",
      hours: opportunity.requiredHours || opportunity.hours || opportunity.durationHours || "—",
      freeSeats: opportunity.freeSeats ?? opportunity.free_seats,
      image: opportunity.imageUrl || opportunity.image || opportunity.organizationImage || "",
      // Full, or chosen in the student's other course.
      closed: opportunity.status === "closed" || Boolean(eligibility?.takenIn?.[String(opportunity.id)]),
    }));
  const stateCount = (key) =>
    opportunities.filter((opportunity) => key === "all" || opportunity.closed === (key === "closed")).length;

  const currentApplication = eligibility?.application || null;
  const currentPreferences = currentApplication?.preferences || [];
  const currentOpportunityIds = currentPreferences.map((preference) => String(preference.opportunity));
  const currentOrganization =
    currentApplication?.organizationName ||
    currentApplication?.organization ||
    currentPreferences[0]?.provider_name ||
    "جهة التدريب";

  const filteredOpportunities = useMemo(() => {
    const query = searchTerm.trim().toLocaleLowerCase();

    const matching = opportunities.filter((opportunity) => {
      const matchesSearch =
        !query ||
        [opportunity.title, opportunity.category, opportunity.location, opportunity.organization].some((value) =>
          String(value || "")
            .toLocaleLowerCase()
            .includes(query),
        );

      const matchesType = activeType === "الكل" || opportunity.mode === activeType;
      const matchesPeriod = !activePeriod || opportunity.period === activePeriod;
      const matchesState = activeState === "all" || opportunity.closed === (activeState === "closed");
      return matchesSearch && matchesType && matchesPeriod && matchesState;
    });
    // The open ones come first.
    return [...matching.filter((item) => !item.closed), ...matching.filter((item) => item.closed)];
  }, [opportunities, searchTerm, activeState, activeType, activePeriod]);

  const openDetails = (opportunity) => {
    selectOpportunity(opportunity.id);
    navigate(`${browsePath()}/details`);
  };

  return (
    <div dir="rtl" className="flex h-dvh w-full overflow-hidden bg-[#F8FAFC] font-['Cairo'] text-[#172033]">
      <Sidebar />

      <div className="flex h-dvh min-w-0 flex-1 flex-col overflow-hidden bg-[#F8FAFC]">
        <div className="relative shrink-0">
          <Header />
        </div>

        <main className="student-page-main min-h-0 flex-1 overflow-x-hidden overflow-y-auto bg-[#F8FAFC] px-4 pb-8 pt-5 sm:px-5 sm:pt-6 md:px-6 md:pt-7 xl:px-[40px] xl:pb-[40px] xl:pt-[14px]">
          <div className="mx-auto w-full max-w-[1240px]">
            <nav
              aria-label="مسار التنقل"
              className="mb-2 flex items-center gap-[7px] text-[11px] font-medium sm:text-[12px] xl:mb-[5px] xl:text-[13px] tadreeb-page-breadcrumb"
            >
              <button
                type="button"
                onClick={() => navigate("/student/dashboard")}
                className="text-[#64748B] hover:text-[#103B9B]"
              >
                الرئيسية
              </button>
              <span className="text-[#94A3B8]">›</span>
              <span className="font-bold text-[#103B9B]">{tx("فرص التدريب")}</span>
            </nav>

            <header className="mb-5 text-right">
              <h1 className="font-bold m-0 text-[24px] font-bold leading-[1.4] text-[#172033] sm:text-[28px]">
                {tx("فرص التدريب ")}
              </h1>
              <p className="m-0 mt-[2px] text-[13px] leading-[22px] text-[#64748B] sm:text-[14px]">
                {tx("اكتشف الفرص التدريبية المناسبة لتخصصك وابدأ رحلتك المهنية ")}
              </p>
            </header>

            {currentApplication && (
              <section className="mb-3 flex flex-col justify-between gap-3 rounded-xl border border-[#C8D8FA] bg-[#EAF1FF] p-4 sm:flex-row sm:items-center">
                <div className="flex items-start gap-3">
                  <Info size={19} className="mt-1 shrink-0 text-[#103B9B]" />
                  <div>
                    <h2 className="text-[13px] font-bold text-[#103B9B]">
                      {currentApplication?.isExternal ? "لديك اقتراح قائم لدى" : "لديك طلب قائم لدى"}{" "}
                      {currentOrganization}
                    </h2>
                    <p className="mt-1 text-[11px] leading-6 text-[#64748B]">
                      {currentApplication?.isExternal
                        ? currentApplication.backendStatus === "accepted"
                          ? tx("اعتمدت الإدارة اقتراحك، ولا يمكن التقديم على فرص أخرى. تابع تدريبك من صفحة تدريبي.")
                          : tx("اقتراحك قيد مراجعة الإدارة، ولا يمكن التقديم على فرص أخرى حتى يصدر القرار.")
                        : "يمكنك التقديم لدى جهة واحدة فقط. يمكنك متابعة حالة طلبك من صفحة طلباتي."}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => navigate("/student/applications")}
                  className="h-[38px] shrink-0 rounded-lg border border-[#103B9B] bg-white px-5 text-[12px] font-semibold text-[#103B9B] hover:bg-[#F4F7FF]"
                >
                  عرض طلباتي
                </button>
              </section>
            )}

            <section className="rounded-xl border border-[#E1E7EF] bg-white p-3.5 shadow-[0_1px_3px_rgba(15,23,42,0.03)] sm:p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center" dir="ltr">
                <button
                  type="button"
                  onClick={() => setShowFilters((value) => !value)}
                  aria-expanded={showFilters}
                  className={`order-2 flex h-[36px] shrink-0 items-center justify-center gap-2 rounded-lg border px-4 text-[12px] font-semibold transition sm:order-1 sm:h-[38px] ${
                    showFilters
                      ? "border-[#103B9B] bg-[#EEF3FF] text-[#103B9B]"
                      : "border-[#103B9B] bg-white text-[#103B9B]"
                  }`}
                >
                  <SlidersHorizontal size={16} />
                  تصفية
                </button>

                <div
                  dir="rtl"
                  className="order-1 flex h-[36px] min-h-[36px] min-w-0 flex-1 items-center gap-2 rounded-lg border border-[#DCE3EC] px-3 focus-within:border-[#103B9B] sm:order-2 sm:h-[38px] sm:min-h-[38px]"
                >
                  <Search size={17} className="shrink-0 text-[#94A3B8]" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(event) => setSearchTerm(event.target.value)}
                    placeholder={tx("ابحث عن فرصة تدريب...")}
                    className="h-full min-h-0 w-full min-w-0 border-0 bg-transparent py-0 text-[12px] leading-normal outline-none placeholder:text-[#A0AAB8]"
                  />
                  {searchTerm && (
                    <button
                      type="button"
                      onClick={() => setSearchTerm("")}
                      aria-label="مسح البحث"
                      className="text-[#94A3B8]"
                    >
                      <X size={15} />
                    </button>
                  )}
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-start gap-[6px] sm:mt-4">
                <span className="ml-1 text-[11px] text-[#64748B]">الحالة:</span>
                {STATE_FILTERS.map(([key, label]) => (
                  <button
                    type="button"
                    key={key}
                    onClick={() => setActiveState(key)}
                    aria-pressed={activeState === key}
                    className={`tadreeb-filter min-h-[34px] rounded-lg border px-3 text-[11px] font-medium transition sm:px-4 ${
                      activeState === key
                        ? "border-[#103B9B] bg-[#103B9B] text-white"
                        : "border-[#103B9B] bg-white text-[#103B9B] hover:bg-[#F0F4FF]"
                    }`}
                  >
                    {label} ({stateCount(key)})
                  </button>
                ))}
              </div>

              <div className="mt-2 flex flex-wrap items-center justify-start gap-[6px]">
                <span className="ml-1 text-[11px] text-[#64748B]">النوع:</span>
                {TYPE_FILTERS.map((filter) => (
                  <button
                    type="button"
                    key={filter}
                    onClick={() => chooseType(filter)}
                    className={`tadreeb-filter min-h-[34px] rounded-lg border px-3 text-[11px] font-medium transition sm:px-4 ${
                      activeType === filter
                        ? "border-[#103B9B] bg-[#103B9B] text-white"
                        : "border-[#103B9B] bg-white text-[#103B9B] hover:bg-[#F0F4FF]"
                    }`}
                  >
                    {filter}
                  </button>
                ))}
              </div>

              {activeType !== "الكل" && (
                <div className="mt-2 flex flex-wrap items-center justify-start gap-[6px]">
                  <span className="ml-1 text-[11px] text-[#64748B]">الفترة:</span>
                  {PERIOD_FILTERS.map(([label, value]) => (
                    <button
                      type="button"
                      key={label}
                      onClick={() => setActivePeriod(value)}
                      aria-pressed={activePeriod === value}
                      className={`tadreeb-filter min-h-[34px] rounded-lg border px-3 text-[11px] font-medium transition sm:px-4 ${
                        activePeriod === value
                          ? "border-[#103B9B] bg-[#103B9B] text-white"
                          : "border-[#103B9B] bg-white text-[#103B9B] hover:bg-[#F0F4FF]"
                      }`}
                    >
                      {activeType} {label === "الكل" ? "— كل الفترات" : label}
                    </button>
                  ))}
                </div>
              )}

              {showFilters && (
                <div className="mt-4 grid grid-cols-1 gap-3 border-t border-[#EDF0F5] pt-4 sm:grid-cols-2">
                  <label className="text-[11px] font-semibold text-[#475569]">
                    النوع
                    <div className="relative mt-2">
                      <select
                        value={activeType}
                        onChange={(event) => chooseType(event.target.value)}
                        className="h-[40px] w-full appearance-none rounded-lg border border-[#DCE3EC] bg-white px-3 text-[12px] outline-none"
                      >
                        {TYPE_FILTERS.map((item) => (
                          <option key={item}>{item}</option>
                        ))}
                      </select>
                      <ChevronDown size={15} className="pointer-events-none absolute left-3 top-3 text-[#64748B]" />
                    </div>
                  </label>
                  <label className="text-[11px] font-semibold text-[#475569]">
                    الفترة
                    <div className="relative mt-2">
                      <select
                        value={activePeriod}
                        onChange={(event) => setActivePeriod(event.target.value)}
                        disabled={activeType === "الكل"}
                        className="h-[40px] w-full appearance-none rounded-lg border border-[#DCE3EC] bg-white px-3 text-[12px] outline-none disabled:bg-slate-50 disabled:text-slate-400"
                      >
                        {PERIOD_FILTERS.map(([label, value]) => (
                          <option key={label} value={value}>
                            {activeType === "الكل" ? "اختر النوع أولاً" : label}
                          </option>
                        ))}
                      </select>
                      <ChevronDown size={15} className="pointer-events-none absolute left-3 top-3 text-[#64748B]" />
                    </div>
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchTerm("");
                      setActiveState("all");
                      setActiveType("الكل");
                      setActivePeriod("");
                    }}
                    className="text-right text-[11px] font-semibold text-[#103B9B] sm:col-span-2"
                  >
                    إعادة تعيين التصفية
                  </button>
                </div>
              )}
            </section>

            <>
              <div className="mb-3 mt-4 flex items-center justify-between">
                <p className="text-[11px] text-[#64748B]">
                  {tx("عدد الفرص:")} <strong className="text-[#172033]">{filteredOpportunities.length}</strong>
                </p>
              </div>

              <section className="flex flex-col gap-3 xl:gap-[14px]">
                {loading ? (
                  <div className="rounded-xl border border-[#E1E7EF] bg-white px-5 py-12 text-center text-[12px] text-[#64748B]">
                    {tx("جارٍ تحميل فرص التدريب... ")}
                  </div>
                ) : filteredOpportunities.length > 0 ? (
                  filteredOpportunities.map((opportunity, index) => {
                    const currentOpportunity = currentOpportunityIds.includes(String(opportunity.id));
                    const blockedByApplication = Boolean(currentApplication) && !currentOpportunity;
                    // Chosen in the student's other course: closed in this one.
                    const takenIn = eligibility?.takenIn?.[String(opportunity.id)];
                    const [chipBg, chipText] = SPECIALTY_COLOR;

                    return (
                      <article
                        key={opportunity.id}
                        className={`group flex w-full flex-col gap-4 rounded-xl border bg-white p-4 transition-all duration-200 hover:shadow-[0_5px_18px_rgba(15,23,42,0.05)] sm:p-5 md:flex-row md:items-center md:justify-between xl:min-h-[118px] xl:px-[18px] xl:py-[17px] ${
                          currentOpportunity ? "border-[#39BFA0]" : "border-[#E1E7EF] hover:border-[#B9C9EA]"
                        }`}
                      >
                        <div className="flex min-w-0 flex-1 items-start sm:items-center">
                          <div className="h-[66px] w-[66px] shrink-0 overflow-hidden rounded-lg bg-[#F0F4FA] sm:h-[76px] sm:w-[76px]">
                            <OpportunityImage src={opportunity.image} title={opportunity.title} />
                          </div>

                          <div className="mr-3 min-w-0 flex-1 text-right sm:mr-4">
                            <div className="flex flex-wrap items-center gap-2">
                              <h2 className="m-0 text-[14px] font-bold leading-[24px] text-[#202B3C] sm:text-[16px]">
                                {opportunity.title}
                              </h2>
                              {currentOpportunity && (
                                <span className="rounded-lg bg-[#DDF8EC] px-2 py-1 text-[11px] font-semibold text-[#087B58]">
                                  طلبك القائم
                                </span>
                              )}
                              {opportunity.closed && !currentOpportunity && (
                                <span className="rounded-lg bg-[#F1F4F8] px-2 py-1 text-[11px] font-semibold text-[#64748B]">
                                  مغلقة
                                </span>
                              )}
                            </div>

                            <p className="mt-0.5 text-[11px] text-[#64748B]">
                              <span className="font-semibold text-[#103B9B]">جهة التدريب:</span>{" "}
                              {opportunity.organization}
                            </p>

                            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                              <span
                                style={{ backgroundColor: chipBg, color: chipText }}
                                className="flex min-h-[25px] items-center rounded-lg px-2.5 text-[11px] font-medium"
                              >
                                {opportunity.category}
                              </span>
                              <span className="flex min-h-[25px] items-center rounded-lg bg-[#F1F4F8] px-2.5 text-[11px] text-[#64748B]">
                                {opportunity.mode}
                              </span>
                            </div>

                            <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#7B8492] sm:text-[11px]">
                              <span className="flex items-center gap-1">
                                <MapPin size={13} />
                                {opportunity.location}
                              </span>
                              <span className="flex items-center gap-1">
                                <CalendarDays size={13} />
                                <span dir="ltr">{opportunity.date}</span>
                              </span>
                              <span className="flex items-center gap-1">
                                <Clock3 size={13} />
                                {opportunity.hours} ساعة تدريبية
                              </span>
                              {opportunity.freeSeats !== undefined && opportunity.freeSeats !== null && (
                                <span className="flex items-center gap-1">
                                  <Building2 size={13} />
                                  {opportunity.freeSeats > 0
                                    ? `${opportunity.freeSeats} مقاعد متاحة`
                                    : "المقاعد ممتلئة"}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex shrink-0 flex-col items-stretch gap-1.5 sm:items-center">
                          {takenIn ? (
                            <>
                              <button
                                type="button"
                                disabled
                                className="h-[39px] min-w-[130px] cursor-not-allowed rounded-lg bg-[#E5EAF1] px-4 text-[11px] font-semibold text-[#98A2B1]"
                              >
                                {tx("الفرصة مغلقة")}
                              </button>
                              <span className="text-[11px] text-[#64748B]">اخترتها في {takenIn}</span>
                            </>
                          ) : blockedByApplication ? (
                            <>
                              <button
                                type="button"
                                disabled
                                className="h-[39px] min-w-[130px] cursor-not-allowed rounded-lg bg-[#E5EAF1] px-4 text-[11px] font-semibold text-[#98A2B1]"
                              >
                                التقديم غير متاح
                              </button>
                              <span className="text-[11px] text-[#9AA3AF]">
                                {currentApplication?.isExternal ? "لديك اقتراح قائم" : "لديك طلب قائم"}
                              </span>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() => openDetails(opportunity)}
                              className="flex h-[39px] min-w-[130px] items-center justify-center gap-2 rounded-lg border border-[#103B9B] bg-white px-4 text-[12px] font-medium text-[#103B9B] transition hover:bg-[#103B9B] hover:text-white"
                            >
                              {currentOpportunity ? "عرض طلبي" : "عرض التفاصيل"}
                              <ArrowLeft size={16} />
                            </button>
                          )}
                        </div>
                      </article>
                    );
                  })
                ) : (
                  <div className="flex min-h-[220px] w-full flex-col items-center justify-center rounded-xl border border-[#E2E8F0] bg-white px-5 py-8 text-center">
                    <div className="flex h-[48px] w-[48px] items-center justify-center rounded-xl bg-[#F5F7FB] text-[#103B9B]">
                      <Search size={23} />
                    </div>
                    <h3 className="mt-3 text-[16px] font-bold text-[#172033]">
                      {loadError ? tx("تعذر تحميل فرص التدريب") : tx("لا توجد فرص تدريب مطابقة")}
                    </h3>
                    <p className="mt-1 text-[12px] leading-6 text-[#64748B]">
                      {loadError
                        ? loadError.message || "تحقق من بيانات الحساب ثم حاول مرة أخرى."
                        : "جرّب تغيير كلمة البحث أو اختيار تصنيف آخر."}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setSearchTerm("");
                        setActiveState("all");
                        setActiveType("الكل");
                        setActivePeriod("");
                      }}
                      className="mt-4 h-[36px] rounded-lg border border-[#103B9B] bg-white px-4 text-[12px] font-medium text-[#103B9B] hover:bg-[#103B9B] hover:text-white"
                    >
                      إعادة ضبط البحث
                    </button>
                  </div>
                )}
              </section>

              <section className="mt-4 flex flex-col justify-between gap-3 rounded-xl bg-[#EEF1FF] p-4 sm:flex-row sm:items-center sm:px-5">
                <div className="flex items-center gap-3 text-[#103B9B]">
                  <Building2 size={19} />
                  <div>
                    <span className="block text-[13px] font-bold">{tx("لم تجد فرصة مناسبة لتخصصك؟")}</span>
                    {currentApplication && (
                      <span className="mt-0.5 block text-[11px] text-[#64748B]">
                        {currentApplication.isExternal
                          ? "لديك اقتراح قائم، تابع حالته من صفحة طلبي."
                          : tx("لديك طلب قائم على فرصة تدريب، ولا يمكن اقتراح فرصة خارجية معه.")}
                      </span>
                    )}
                  </div>
                </div>
                <div className="btn-row">
                  <button
                    type="button"
                    onClick={() => navigate(`${browsePath()}/suggested`)}
                    className="flex h-[38px] items-center justify-center gap-2 rounded-lg border border-[#103B9B] bg-white px-5 text-[12px] font-semibold text-[#103B9B] transition hover:bg-[#F0F4FF]"
                  >
                    <Search size={15} /> تصفّح الجهات المقترحة
                  </button>
                  {/* A student may hold one open request only: a provider opportunity or an external proposal. */}
                  <button
                    type="button"
                    disabled={Boolean(currentApplication)}
                    onClick={() => setShowProposal(true)}
                    className="flex h-[38px] items-center justify-center gap-2 rounded-lg bg-[#103B9B] px-5 text-[12px] font-semibold text-white transition hover:bg-[#0A2C78] disabled:cursor-not-allowed disabled:bg-[#E5EAF1] disabled:text-[#98A2B1] disabled:hover:bg-[#E5EAF1]"
                  >
                    <span className="text-[18px] leading-none">+</span>
                    {currentApplication ? (
                      "الاقتراح غير متاح"
                    ) : activeKind() === "workshop" ? (
                      "اقتراح ورشة"
                    ) : (
                      <>
                        <span className="sm:hidden">اقتراح فرصة خارجية</span>
                        <span className="max-sm:hidden">طلب اعتماد فرصة تدريب خارجية</span>
                      </>
                    )}
                  </button>
                </div>
              </section>
            </>
          </div>

          <AcademicFooter audience="student" />
        </main>
      </div>

      {showProposal && <ProposalModal onClose={closeProposal} organization={proposeTo} />}
    </div>
  );
}
