import { getSelectedOpportunity } from "./studentApplicationDraft";
import { useApi } from "../../api/useApi";
import { applyForTraining, fetchApplyEligibility, fetchOpportunity } from "../../api/student";
import { getCurrentUser } from "../../api/auth";
import AcademicFooter from "../../components/shared/AcademicFooter";
import "./trainingSuccessModal.css";
import { useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock3,
  GraduationCap,
  MapPin,
  Send,
  UserRound,
  Users,
  Award,
  XCircle,
  Info,
  X,
} from "lucide-react";

import Header from "../../components/student/Header";
import Sidebar from "../../components/student/Sidebar";

export default function TrainingDetails() {
  const navigate = useNavigate();
  const selectedId = getSelectedOpportunity();
  const selectedOpportunity = useApi(() => (selectedId ? fetchOpportunity(selectedId) : null), [selectedId]).data;
  const trainingEligibility = useApi(fetchApplyEligibility, [], { canApply: false, reason: "", application: null })
    .data || { canApply: false, reason: "", application: null };
  const alreadyApplied = Boolean(
    trainingEligibility.application?.preferences?.some(
      (p) => String(p.opportunity) === String(selectedOpportunity?.id),
    ),
  );

  /*
    حالات التقديم:

    available = التقديم متاح
    applied   = تم التقديم مسبقاً
    closed    = انتهى موعد التقديم
  */

  const [showConfirm, setShowConfirm] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const toList = (value, fallback) => {
    if (Array.isArray(value)) return value.filter(Boolean);
    if (typeof value === "string" && value.trim())
      return value
        .split(/\\r?\\n|،|;/)
        .map((item) => item.trim())
        .filter(Boolean);
    return fallback;
  };
  const requirements = toList(selectedOpportunity?.requirements, ["يرجى مراجعة متطلبات القبول لدى جهة التدريب."]);
  const skills = toList(selectedOpportunity?.skills, ["تحدد المهارات المطلوبة وفق تفاصيل الفرصة."]);
  const formatDate = (value) => {
    if (!value) return "غير محدد";
    const date = new Date(`${value}T00:00:00`);
    return Number.isNaN(date.getTime())
      ? value
      : new Intl.DateTimeFormat("ar", { day: "numeric", month: "long", year: "numeric" }).format(date);
  };
  const organizationName = selectedOpportunity?.organizationName || "جهة التدريب";
  const organizationLocation = selectedOpportunity?.organizationLocation || selectedOpportunity?.location || "غير محدد";
  const organizationDescription =
    selectedOpportunity?.organizationDescription || "لا تتوفر نبذة تعريفية عن جهة التدريب حاليًا.";

  const applicationState = {
    available: {
      text: "التقديم على التدريب",
      disabled: false,
      icon: Send,
      className: `
        bg-[#09379A]
        text-white
        border-[#09379A]
        shadow-[0_3px_7px_rgba(9,55,154,0.20)]
        hover:bg-[#072E81]
      `,
    },

    applied: {
      text: "تم التقديم على التدريب",
      disabled: true,
      icon: CheckCircle2,
      className: `
        bg-[#ECFDF3]
        text-[#16A34A]
        border-[#BBE8C9]
        cursor-default
      `,
    },

    trainingBlocked: {
      text: "التقديم غير متاح أثناء التدريب",
      disabled: true,
      icon: XCircle,
      className: `bg-[#F8FAFC] text-[#94A3B8] border-[#E2E8F0] cursor-not-allowed`,
    },
    closed: {
      text: "الفرصة مغلقة",
      disabled: true,
      icon: XCircle,
      className: `
        bg-[#F8FAFC]
        text-[#94A3B8]
        border-[#E2E8F0]
        cursor-not-allowed
      `,
    },
  };

  const freeSeats = Number(
    selectedOpportunity?.free_seats ??
      selectedOpportunity?.freeSeats ??
      selectedOpportunity?.available_seats ??
      selectedOpportunity?.availableSeats ??
      selectedOpportunity?.remainingSeats ??
      NaN,
  );
  const applicationDeadline =
    selectedOpportunity?.applicationDeadline ||
    selectedOpportunity?.application_deadline ||
    selectedOpportunity?.deadline ||
    selectedOpportunity?.end_date ||
    null;
  const statusValue = String(selectedOpportunity?.status || "")
    .trim()
    .toLowerCase();
  const deadlineDate = applicationDeadline
    ? new Date(
        /^\d{4}-\d{2}-\d{2}$/.test(String(applicationDeadline))
          ? `${applicationDeadline}T23:59:59`
          : applicationDeadline,
      )
    : null;
  const deadlinePassed = Boolean(
    deadlineDate && !Number.isNaN(deadlineDate.getTime()) && deadlineDate.getTime() < Date.now(),
  );
  const seatsFull = Number.isFinite(freeSeats) && freeSeats <= 0;
  const explicitClosed =
    selectedOpportunity?.is_closed === true ||
    selectedOpportunity?.is_closed === "true" ||
    selectedOpportunity?.closed === true ||
    selectedOpportunity?.closed === "true";
  const isClosed = Boolean(
    explicitClosed ||
    ["closed", "full", "archived", "inactive", "unavailable", "cancelled", "expired"].includes(statusValue) ||
    seatsFull ||
    deadlinePassed,
  );
  const closedReason =
    selectedOpportunity?.closure_reason ||
    selectedOpportunity?.closed_reason ||
    selectedOpportunity?.closureReason ||
    selectedOpportunity?.close_reason ||
    selectedOpportunity?.status_reason ||
    selectedOpportunity?.reason ||
    (seatsFull ? "اكتمل عدد المقاعد المتاحة لهذه الفرصة." : "") ||
    (deadlinePassed ? "انتهى موعد التقديم على هذه الفرصة." : "") ||
    "هذه الفرصة مغلقة حالياً ولا يمكن التقديم عليها الآن.";

  const currentApplicationState = alreadyApplied
    ? applicationState.applied
    : isClosed
      ? applicationState.closed
      : !trainingEligibility.canApply
        ? applicationState.trainingBlocked
        : applicationState.available;

  const ApplicationIcon = currentApplicationState.icon;

  const handleApply = () => {
    if (!selectedOpportunity) return;

    // الفرصة المغلقة تعرض سبب الإغلاق داخل الصفحة، ولا تسمح بإرسال طلب.
    if (isClosed) return;

    if (alreadyApplied || !trainingEligibility.canApply) return;
    setSubmitError("");
    setShowConfirm(true);
  };

  const handleConfirmApplication = async () => {
    if (!selectedOpportunity || submitting) return;
    setSubmitting(true);
    setSubmitError("");
    try {
      await applyForTraining([selectedOpportunity.id]);
      setShowConfirm(false);
      setShowSuccess(true);
    } catch (error) {
      setSubmitError(error?.message || "تعذر إرسال الطلب. حاول مرة أخرى.");
    } finally {
      setSubmitting(false);
    }
  };

  const currentUser = getCurrentUser() || {};
  const studentName = currentUser.full_name || currentUser.student_name || "اسم الطالب";
  const studentNumber = currentUser.university_id || currentUser.username || "—";
  const studentMajor = currentUser.specialization_name || "برمجيات وقواعد بيانات";
  const studentPhone = currentUser.phone || "—";
  const studentEmail = currentUser.email || "—";

  return (
    <div dir="rtl" className="flex h-dvh w-full overflow-hidden bg-[#F8FAFC] font-['Cairo'] text-[#1E293B]">
      <Sidebar />
      <div className="flex h-dvh min-w-0 flex-1 flex-col overflow-hidden bg-[#F8FAFC]">
        <div className="relative shrink-0">
          <Header />
        </div>
        <main className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-4 pb-8 pt-5 sm:px-5 md:px-6 xl:px-[40px] xl:pt-[14px] student-page-main">
          <div className="mx-auto w-full max-w-[1240px]">
            <nav
              aria-label="مسار التنقل"
              className="mb-2 flex items-center gap-2 text-[12px] text-[#64748B] xl:text-[13px] student-page-breadcrumb tadreeb-page-breadcrumb"
            >
              <button
                data-tadreeb-motion="button"
                type="button"
                onClick={() => navigate("/student/dashboard")}
                className="bg-transparent p-0 hover:text-[#09379A]"
              >
                الرئيسية
              </button>
              <span>›</span>
              <button
                data-tadreeb-motion="button"
                type="button"
                onClick={() => navigate("/student/opportunities")}
                className="bg-transparent p-0 hover:text-[#09379A]"
              >
                فرص التدريب
              </button>
              <span>›</span>
              <span className="font-semibold text-[#64748B]">تفاصيل الفرصة</span>
            </nav>

            <div className="mb-5 flex flex-col gap-1 text-right">
              <h1 className="m-0 text-[23px] font-bold leading-[36px] text-[#1E293B] sm:text-[25px]">
                تفاصيل فرصة التدريب
              </h1>
              <p className="m-0 text-[12px] leading-6 text-[#64748B] sm:text-[13px]">
                استعراض متطلبات البرنامج التدريبي وتفاصيل الجهة
              </p>
            </div>

            {/* Opportunity summary */}
            <section className="mb-3 flex flex-col gap-4 rounded-[14px] border border-[#E2E8F0] bg-white p-4 sm:flex-row sm:items-center sm:p-5 xl:min-h-[150px] xl:px-6">
              <img
                src={
                  selectedOpportunity?.imageUrl ||
                  selectedOpportunity?.image_url ||
                  selectedOpportunity?.image ||
                  "/training-company.png"
                }
                alt={`صورة ${selectedOpportunity?.title || organizationName}`}
                className="h-[88px] w-[88px] shrink-0 rounded-[12px] object-cover"
                onError={(event) => {
                  if (event.currentTarget.dataset.fallbackApplied !== "true") {
                    event.currentTarget.dataset.fallbackApplied = "true";
                    event.currentTarget.src = "/training-company.png";
                  }
                }}
              />
              <div className="min-w-0 flex-1 text-right">
                <h2 className="m-0 text-[18px] font-bold leading-8 text-[#1E293B] sm:text-[20px]">
                  {selectedOpportunity?.title || "فرصة التدريب"}
                </h2>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <span className="rounded-[8px] bg-[#E8EEFF] px-3 py-1.5 text-[11px] font-medium text-[#31569C]">
                    {selectedOpportunity?.specialty ||
                      selectedOpportunity?.specialization_name ||
                      selectedOpportunity?.specialization ||
                      "التخصص غير محدد"}
                  </span>
                  <span className="rounded-[8px] bg-[#F1F5F9] px-3 py-1.5 text-[11px] text-[#64748B]">
                    {selectedOpportunity?.mode || "حضوري"}
                  </span>
                  <span className="rounded-[8px] bg-[#DCFCE7] px-3 py-1.5 text-[11px] text-[#16844C]">
                    ✓ جهة معتمدة
                  </span>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px] text-[#64748B]">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin size={14} />
                    {organizationLocation}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CalendarDays size={14} />
                    {formatDate(selectedOpportunity?.startDate || selectedOpportunity?.start_date)}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Clock3 size={14} />
                    {selectedOpportunity?.requiredHours ||
                      selectedOpportunity?.required_hours ||
                      selectedOpportunity?.hours ||
                      120}{" "}
                    ساعة تدريبية
                  </span>
                </div>
              </div>
            </section>

            {isClosed && (
              <div className="mb-3 flex items-start gap-3 rounded-[12px] border border-[#F4D98B] bg-[#FFF4C7] px-4 py-3 text-right">
                <Info size={19} className="mt-0.5 shrink-0 text-[#A66A13]" />
                <div>
                  <h2 className="m-0 text-[13px] font-bold text-[#8A5710]">هذه الفرصة مغلقة</h2>
                  <p className="m-0 mt-1 text-[11px] leading-6 text-[#8A5710]">{closedReason}</p>
                </div>
              </div>
            )}

            <section className="grid grid-cols-1 items-start gap-3 lg:grid-cols-[minmax(0,1fr)_356px]">
              {/* College supervision / left card */}
              <div className="order-2 flex min-w-0 flex-col gap-3 lg:order-2">
                <aside className="rounded-[14px] border border-[#E2E8F0] bg-white p-5 sm:p-6">
                  <h2 className="m-0 text-[17px] font-bold text-[#1E293B]">الإشراف</h2>
                  <div className="mt-5 space-y-4 text-right">
                    <div>
                      <p className="m-0 text-[11px] text-[#64748B]">المشرف الميداني (جهة التدريب):</p>
                      <p
                        className={`m-0 mt-1 text-[12px] ${selectedOpportunity?.supervisor_name ? "font-bold text-[#103B9B]" : "font-medium text-[#64748B]"}`}
                      >
                        {selectedOpportunity?.supervisor_name || "يُحدَّد من جهة التدريب"}
                      </p>
                    </div>
                    <div>
                      <p className="m-0 text-[11px] text-[#64748B]">المشرف الأكاديمي:</p>
                      <p className="m-0 mt-1 text-[12px] font-medium text-[#64748B]">د. سمير مصطفى خليل</p>
                    </div>
                    <div>
                      <p className="m-0 text-[12px] font-bold text-[#1E293B]">عدد المقاعد</p>
                      <p className="m-0 mt-2 text-[12px] text-[#64748B]">
                        {selectedOpportunity?.free_seats ?? selectedOpportunity?.seats ?? 5} مقاعد متاحة
                      </p>
                    </div>
                    <div>
                      <p className="m-0 text-[12px] font-bold text-[#1E293B]">متطلبات القبول</p>
                      <ul className="m-0 mt-2 list-disc space-y-1.5 pr-4 text-[11px] leading-5 text-[#64748B]">
                        {requirements.map((item, index) => (
                          <li key={`${index}-${item}`}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </aside>

                <button
                  data-tadreeb-motion="button"
                  data-tadreeb-color-fix="primary"
                  type="button"
                  onClick={handleApply}
                  disabled={currentApplicationState.disabled}
                  className={`flex h-[46px] w-full items-center justify-center gap-2 rounded-[11px] border px-4 text-[13px] font-semibold transition ${currentApplicationState.className}`}
                >
                  <ApplicationIcon size={17} />
                  {currentApplicationState.text}
                </button>

                {!trainingEligibility.canApply && !alreadyApplied && !isClosed && (
                  <div className="rounded-[10px] border border-[#F4D98B] bg-[#FFF4C7] px-3 py-2.5 text-right text-[11px] leading-5 text-[#92400E]">
                    لديك طلب قائم لدى جهة تدريب أخرى، ولا يمكنك التقديم على فرصة إضافية حاليًا.
                    <button
                      data-tadreeb-motion="button"
                      type="button"
                      onClick={() => navigate("/student/applications")}
                      className="mr-1 font-bold underline"
                    >
                      عرض طلبي
                    </button>
                  </div>
                )}
                {alreadyApplied && (
                  <div className="rounded-[10px] border border-[#BBE8C9] bg-[#ECFDF3] px-3 py-2.5 text-right text-[11px] leading-5 text-[#16844C]">
                    سبق لك التقديم على هذه الفرصة. يمكنك متابعة حالة الطلب من صفحة طلباتي.
                    <button
                      data-tadreeb-motion="button"
                      type="button"
                      onClick={() => navigate("/student/applications")}
                      className="mr-1 font-bold underline"
                    >
                      عرض طلبي
                    </button>
                  </div>
                )}
                <button
                  data-tadreeb-motion="button"
                  type="button"
                  onClick={() => navigate("/student/opportunities")}
                  className="flex h-[44px] w-full items-center justify-center gap-2 rounded-[11px] border border-[#09379A] bg-white text-[13px] font-semibold text-[#09379A] transition hover:bg-[#F1F5FF]"
                >
                  <ArrowRight size={17} /> العودة إلى القائمة
                </button>
              </div>

              {/* Opportunity information / right card */}
              <section className="order-1 min-w-0 rounded-[14px] border border-[#E2E8F0] bg-white p-5 sm:p-6 lg:order-1 xl:px-7 xl:py-6">
                <h2 className="m-0 text-[17px] font-bold text-[#1E293B]">نبذة عن الجهة</h2>
                <p className="m-0 mt-4 text-[12px] leading-[2.1] text-[#64748B]">
                  {selectedOpportunity?.organization_description ||
                    selectedOpportunity?.description ||
                    organizationDescription}
                </p>

                <div className="mt-5">
                  <h3 className="m-0 text-[15px] font-bold text-[#1E293B]">التخصصات المطلوبة</h3>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <span className="rounded-[9px] bg-[#E8EEFF] px-3 py-2 text-[11px] text-[#31569C]">
                      {selectedOpportunity?.specialty ||
                        selectedOpportunity?.specialization_name ||
                        selectedOpportunity?.specialization ||
                        "التخصص غير محدد"}
                    </span>
                  </div>
                </div>

                <div className="mt-5">
                  <h3 className="m-0 text-[15px] font-bold text-[#1E293B]">المهارات المطلوبة</h3>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {skills.map((skill, index) => (
                      <span
                        key={`${index}-${skill}`}
                        className="rounded-[9px] bg-[#F1F5F9] px-3 py-2 text-[11px] text-[#64748B]"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mt-5">
                  <h3 className="m-0 text-[15px] font-bold text-[#1E293B]">نظام التدريب</h3>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-[9px] bg-[#E2F7FA] px-3 py-2 text-[11px] text-[#287E8C]">
                      <Clock3 size={13} />
                      {selectedOpportunity?.schedule_label || "فترة صباحية"}
                    </span>
                    <span className="rounded-[9px] bg-[#F1F5F9] px-3 py-2 text-[11px] text-[#64748B]">
                      {selectedOpportunity?.mode || "حضوري"}
                    </span>
                    <span className="rounded-[9px] bg-[#F1F5F9] px-3 py-2 text-[11px] text-[#64748B]">
                      {selectedOpportunity?.working_hours || "8:00 ص - 12:00 م"}
                    </span>
                  </div>
                </div>
              </section>
            </section>
          </div>
          <AcademicFooter audience="student" />
        </main>
      </div>

      {showConfirm && (
        <ApplicationConfirmationModal
          opportunity={selectedOpportunity}
          student={{ studentName, studentNumber, studentMajor, studentPhone, studentEmail }}
          submitting={submitting}
          error={submitError}
          onClose={() => !submitting && setShowConfirm(false)}
          onConfirm={handleConfirmApplication}
        />
      )}

      {showSuccess && (
        <ApplicationSuccessModal
          opportunity={selectedOpportunity}
          onClose={() => {
            setShowSuccess(false);
            navigate("/student/applications");
          }}
        />
      )}
    </div>
  );
}

function ApplicationConfirmationModal({ opportunity, student, submitting, error, onClose, onConfirm }) {
  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-[#07152F]/75 p-3 backdrop-blur-[3px] sm:p-6"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <section
        dir="rtl"
        className="relative max-h-[92dvh] w-full max-w-[1040px] overflow-y-auto rounded-[18px] bg-white p-5 shadow-2xl sm:p-8 lg:p-10"
      >
        <button
          data-tadreeb-motion="button"
          type="button"
          onClick={onClose}
          aria-label="إغلاق"
          className="absolute left-5 top-5 flex h-9 w-9 items-center justify-center rounded-lg bg-[#F1F4F8] text-[#64748B] hover:bg-[#E7ECF3]"
        >
          <X size={18} />
        </button>
        <h2 className="m-0 text-[22px] font-bold text-[#202B3C] sm:text-[25px]">تأكيد التقديم</h2>
        <p className="mt-2 text-[12px] leading-6 text-[#7A8493]">
          بياناتك مرتبطة ببوابة الجامعة، ولا حاجة لتعبئة أو رفع أي مستندات في هذه الخطوة.
        </p>
        <div className="mt-5 flex items-center gap-2 rounded-[10px] bg-[#EEF2FF] px-4 py-3 text-[12px] text-[#244A9B]">
          <Info size={17} className="shrink-0" />
          يمكنك التقديم على جهة تدريب واحدة فقط.
        </div>
        <section className="mt-5 rounded-[15px] border border-[#E1E6ED] p-5 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="m-0 text-[17px] font-bold text-[#202B3C] sm:text-[20px]">{opportunity?.title}</h3>
            <span className="rounded-full bg-[#DDF8EC] px-3 py-1.5 text-[10px] font-semibold text-[#087B58]">
              بيانات موثقة من بوابة الجامعة
            </span>
          </div>
          <div className="mt-6 grid grid-cols-1 gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
            <ConfirmField label="الاسم الرباعي" value={student.studentName} />
            <ConfirmField label="رقم الطالب" value={student.studentNumber} />
            <ConfirmField label="التخصص" value={student.studentMajor} />
            <ConfirmField label="الفصل الدراسي" value="الفصل الأول 2026/2027" />
            <ConfirmField label="رقم الهاتف" value={student.studentPhone} />
            <ConfirmField label="البريد الإلكتروني" value={student.studentEmail} />
          </div>
        </section>
        {error && (
          <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-[12px] text-red-700">
            {error}
          </p>
        )}
        <div className="mt-5 flex flex-wrap gap-3 border-t border-[#D8DEE8] pt-5">
          <button
            data-tadreeb-motion="button"
            type="button"
            disabled={submitting}
            onClick={onConfirm}
            className="inline-flex h-[46px] items-center gap-2 rounded-[9px] bg-[#103B9B] px-7 text-[13px] font-bold text-white disabled:opacity-60"
          >
            <Send size={16} />
            {submitting ? "جارٍ إرسال الطلب..." : "تقديم الطلب"}
          </button>
          <button
            data-tadreeb-motion="button"
            type="button"
            disabled={submitting}
            onClick={onClose}
            className="h-[46px] rounded-[9px] border border-[#103B9B] px-7 text-[13px] text-[#103B9B]"
          >
            إلغاء
          </button>
        </div>
      </section>
    </div>
  );
}

function ConfirmField({ label, value }) {
  return (
    <div className="min-w-0">
      <p className="m-0 text-[11px] text-[#94A3B8]">{label}</p>
      <p className="m-0 mt-2 break-words text-[14px] font-bold text-[#263244]">{value || "—"}</p>
    </div>
  );
}

function ApplicationSuccessModal({ opportunity, onClose }) {
  return (
    <div className="fixed inset-0 z-[125] flex items-center justify-center bg-[#07152F]/70 p-3 backdrop-blur-[3px]">
      <section
        dir="rtl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="application-success-title"
        className="w-full max-w-[600px] overflow-hidden rounded-[17px] border border-[#E2E8F0] bg-white text-center shadow-2xl"
      >
        <div className="px-6 pb-6 pt-8 sm:px-10 sm:pt-10">
          <div className="tadreeb-success-badge mx-auto flex h-[82px] w-[82px] items-center justify-center rounded-full bg-[#DDF8EC] text-[#07845B]">
            <CheckCircle2 size={43} aria-hidden="true" />
          </div>
          <h2 id="application-success-title" className="mt-6 text-[23px] font-bold text-[#263244]">
            تم إرسال طلبك
          </h2>
          <p className="mx-auto mt-3 max-w-[450px] text-[12px] leading-7 text-[#64748B]">
            وصل طلبك إلى {opportunity?.organizationName || "جهة التدريب"}، وسيصلك إشعار عند صدور القرار.
          </p>
        </div>
        <div className="border-t border-[#E2E8F0] bg-[#F8FAFC] px-5 py-4 sm:px-6">
          <button
            data-tadreeb-motion="button"
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[46px] w-full items-center justify-center rounded-[10px] bg-[#103B9B] px-6 text-[13px] font-bold text-white shadow-sm transition-all duration-200 ease-out hover:-translate-y-px hover:bg-[#09379A] hover:shadow-[0_6px_16px_rgba(9,55,154,0.28)] active:translate-y-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#103B9B] motion-reduce:transform-none motion-reduce:transition-none"
          >
            متابعة حالة الطلب
          </button>
        </div>
      </section>
    </div>
  );
}
