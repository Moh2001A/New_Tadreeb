import { useEffect, useMemo, useState } from "react";
import { getCurrentUser } from "../../api/auth";
import {
  getStudentExternalTrainingRequest,
  EXTERNAL_TRAINING_REQUESTS_EVENT,
  withdrawExternalTraining,
} from "../../services/externalTrainingRequestsStore";
import { browsePath, getActiveCourse, tx } from "../../services/studentCourses";
import { selectOpportunity } from "./studentApplicationDraft";
import { useNavigate } from "react-router-dom";
import { useApi } from "../../api/useApi";
import { fetchMyApplications, withdrawApplication } from "../../api/student";
import Header from "../../components/student/Header";
import Sidebar from "../../components/student/Sidebar";
import AcademicFooter from "../../components/shared/AcademicFooter";
import { ArrowLeft, Check, CheckCircle2, FileText, Info, X, AlertTriangle, Hourglass } from "lucide-react";

const ACCEPTED = ["accepted", "assigned", "in_training", "completed", "approved", "certified"];
const REJECTED = ["rejected", "withdrawn"];

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString("en-CA");
}

function Detail({ label, value }) {
  return (
    <div className="min-w-0 text-right">
      <p className="mb-1 text-[11px] text-[#94A3B8]">{label}</p>
      <p className="m-0 break-words text-[14px] font-bold text-[#172033]">{value || "—"}</p>
    </div>
  );
}

function Progress({ status }) {
  const rejected = REJECTED.includes(status);
  const accepted = ACCEPTED.includes(status);
  const steps = [
    { label: "تم التقديم", state: "done" },
    { label: "قيد المراجعة", state: "done" },
    {
      label: accepted ? "تم القبول" : status === "withdrawn" ? "منسحب" : rejected ? "مرفوض" : "القرار",
      state: accepted ? "accepted" : rejected ? "rejected" : "pending",
    },
  ];
  return (
    <div className="mb-5 flex items-start" dir="rtl">
      {steps.map((step, index) => (
        <div
          key={step.label}
          className={`relative flex flex-1 flex-col items-center ${index < 2 ? "after:absolute after:right-1/2 after:top-[15px] after:h-[2px] after:w-full after:bg-[#103B9B]" : ""}`}
        >
          <span
            className={`relative z-[1] flex h-[32px] w-[32px] items-center justify-center rounded-full border-2 text-[12px] font-bold ${
              step.state === "accepted"
                ? "border-[#07865B] bg-[#07865B] text-white"
                : step.state === "rejected"
                  ? "border-[#B91C1C] bg-[#B91C1C] text-white"
                  : step.state === "done"
                    ? "border-[#103B9B] bg-[#103B9B] text-white"
                    : "border-[#CBD5E1] bg-white text-[#64748B]"
            }`}
          >
            {step.state === "done" || step.state === "accepted" ? (
              <Check size={17} />
            ) : step.state === "rejected" ? (
              <X size={17} />
            ) : (
              "3"
            )}
          </span>
          <span
            className={`mt-2 text-[12px] ${step.state === "pending" ? "text-[#64748B]" : "font-semibold text-[#334155]"}`}
          >
            {step.label}
          </span>
        </div>
      ))}
    </div>
  );
}

/** The top of a request card: the title with its status, and the actions on the left (below them on phones). */
function CardTop({ title, badge, children }) {
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-4 border-b border-[#E2E8F0] pb-4">
      <div className="flex min-w-0 items-center justify-between gap-3 max-sm:w-full">
        <h2 className="m-0 min-w-0 text-[18px] font-bold leading-7 text-[#172033] [overflow-wrap:anywhere]">{title}</h2>
        <span className="shrink-0">{badge}</span>
      </div>
      {children}
    </div>
  );
}

function WithdrawButton({ onClick }) {
  return (
    <button
      data-tadreeb-motion="button"
      type="button"
      onClick={onClick}
      className="inline-flex min-h-10 items-center justify-center rounded-lg border border-[#B91C1C] bg-white px-4 py-2 text-[13px] font-semibold text-[#B91C1C] transition-all duration-200 hover:-translate-y-px hover:bg-[var(--color-brand-faint,#EFF4FF)] hover:shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B91C1C] motion-reduce:transform-none"
    >
      سحب الطلب
    </button>
  );
}

export default function Applications() {
  const navigate = useNavigate();
  const user = getCurrentUser() || {};
  const studentId = user.university_id || user.username || user.student_id || user.studentId;
  const [external, setExternal] = useState(() =>
    studentId ? getStudentExternalTrainingRequest(studentId, getActiveCourse()) : null,
  );
  useEffect(() => {
    const refresh = () =>
      setExternal(studentId ? getStudentExternalTrainingRequest(studentId, getActiveCourse()) : null);
    refresh();
    window.addEventListener(EXTERNAL_TRAINING_REQUESTS_EVENT, refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener(EXTERNAL_TRAINING_REQUESTS_EVENT, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, [studentId]);
  const { data, loading, error } = useApi(fetchMyApplications, [], []);
  // What the open confirmation withdraws: { id, organization, external }.
  const [withdrawTarget, setWithdrawTarget] = useState(null);
  const [withdrawing, setWithdrawing] = useState(false);
  const [withdrawError, setWithdrawError] = useState("");
  const [withdrawnApplicationId, setWithdrawnApplicationId] = useState(null);
  // External proposals are shown in their own card above, not as a regular application.
  const applications = useMemo(() => (Array.isArray(data) ? data.filter((item) => !item.isExternal) : []), [data]);
  // Show the live request (training / accepted / under review) before closed ones, newest first;
  // an older withdrawn or rejected request must not hide the current one.
  const rankOf = (item) => {
    const s = String(item.backendStatus || "").toLowerCase();
    if (["in_training", "completed", "certified"].includes(s)) return 0;
    if (["accepted", "assigned", "approved"].includes(s)) return 1;
    if (["rejected", "withdrawn", "draft"].includes(s)) return 3;
    return 2;
  };
  const application =
    applications
      .filter((item) => String(item.id) !== String(withdrawnApplicationId))
      .sort(
        (x, y) =>
          rankOf(x) - rankOf(y) ||
          String(y.submittedAt || y.date || "").localeCompare(String(x.submittedAt || x.date || "")),
      )[0] || null;
  const status = String(application?.backendStatus || "").toLowerCase();
  const accepted = ACCEPTED.includes(status);
  const rejected = REJECTED.includes(status);
  const withdrawn = status === "withdrawn";
  const pending = !!application && !accepted && !rejected;
  const submitted = application?.submittedAt || application?.date || application?.created_at;
  const startDate = application?.startDate || application?.placement?.start_date;
  const hours =
    application?.requiredHours || application?.hours || application?.placement?.required_hours || "120 ساعة";
  const reason = application?.statusReason || application?.reason || application?.note || "";
  // Only a submitted/pending application may be withdrawn. Accepted and rejected
  // applications keep their existing actions; backend validation remains authoritative.
  const canWithdraw = Boolean(application && pending);

  const askWithdraw = (target) => {
    setWithdrawError("");
    setWithdrawTarget(target);
  };

  const confirmWithdraw = async () => {
    if (!withdrawTarget || withdrawing) return;
    setWithdrawing(true);
    setWithdrawError("");
    try {
      if (withdrawTarget.external) await withdrawExternalTraining(withdrawTarget.id);
      else {
        await withdrawApplication(withdrawTarget.id);
        setWithdrawnApplicationId(withdrawTarget.id);
      }
      setWithdrawTarget(null);
    } catch (err) {
      setWithdrawError(err?.message || "تعذر سحب الطلب، يرجى المحاولة مرة أخرى.");
    } finally {
      setWithdrawing(false);
    }
  };

  return (
    <div dir="rtl" className="flex h-dvh w-full overflow-hidden bg-[#F8FAFC] font-['Cairo'] text-[#172033]">
      <Sidebar />
      <div className="flex h-dvh min-w-0 flex-1 flex-col overflow-hidden">
        <Header />
        <main className="min-h-0 flex-1 overflow-y-auto student-page-main px-4 pb-8 pt-5 sm:px-5 sm:pt-6 md:px-6 md:pt-7 xl:px-[40px] xl:pb-[40px] xl:pt-[14px]">
          <div className="mx-auto w-full max-w-[1240px]">
            <nav className="mb-5 flex items-center gap-2 text-[12px] text-[#94A3B8] student-page-breadcrumb tadreeb-page-breadcrumb">
              <button
                data-tadreeb-motion="button"
                onClick={() => navigate("/student/dashboard")}
                className="bg-transparent p-0 text-inherit"
              >
                الرئيسية
              </button>
              <span>›</span>
              <span className="font-semibold text-[#64748B]">طلبي</span>
            </nav>
            <header className="mb-6 text-right">
              <h1 className="font-bold m-0 text-[24px] font-bold leading-[1.4] text-[#172033] sm:text-[28px]">طلبي</h1>
              <p className="mt-2 text-[14px] text-[#94A3B8]">{tx("تابع حالة طلب التدريب الحالي.")}</p>
            </header>

            {external && external.status !== "withdrawn" && (
              <section className="mb-5 rounded-xl border border-[#E2E8F0] bg-white p-5 sm:p-6">
                <CardTop
                  title={tx("طلب اعتماد فرصة خارجية")}
                  badge={
                    <span className="rounded-lg bg-[#EEF3FF] px-3 py-1.5 text-[12px] font-semibold text-[#103B9B]">
                      {external.statusLabel}
                    </span>
                  }
                >
                  {external.status !== "approved" && (
                    <div className="btn-row">
                      {["needs_changes", "rejected"].includes(external.status) && (
                        <button
                          type="button"
                          onClick={() =>
                            navigate(
                              external.status === "needs_changes"
                                ? `${browsePath()}?propose=edit`
                                : `${browsePath()}?propose=new`,
                            )
                          }
                          className="inline-flex min-h-10 items-center rounded-lg border border-[#103B9B] bg-white px-4 py-2 text-[13px] font-semibold text-[#103B9B] transition hover:bg-[#F0F4FF]"
                        >
                          {external.status === "needs_changes" ? "تعديل وإعادة إرسال الاقتراح" : tx("اقتراح فرصة أخرى")}
                        </button>
                      )}
                      {external.status !== "rejected" && (
                        <WithdrawButton
                          onClick={() =>
                            askWithdraw({ id: external.id, organization: external.organizationName, external: true })
                          }
                        />
                      )}
                    </div>
                  )}
                </CardTop>
                <div className="mt-5 grid gap-4 sm:grid-cols-3">
                  <Detail label="جهة التدريب" value={external.organizationName} />
                  <Detail label="رقم الطلب" value={external.id} />
                  <Detail label="تاريخ الإرسال" value={formatDate(external.createdAt)} />
                </div>
                {external.adminNote && (
                  <p className="mt-4 rounded-lg bg-slate-50 p-4 text-sm">ملاحظة المشرف: {external.adminNote}</p>
                )}
                {external.status === "approved" && (
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-emerald-50 p-4">
                    <p className="text-sm text-emerald-700">
                      {tx("تم اعتماد الفرصة.")}{" "}
                      {/* Newer proposals carry no dates: the training starts once it is approved. */}
                      {external.startDate ? (
                        <>
                          {String(external.startDate) <=
                          new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10)
                            ? tx("بدأ تدريبك بتاريخ")
                            : tx("يبدأ تدريبك بتاريخ")}{" "}
                          <b dir="ltr">{external.startDate}</b> لدى {external.organizationName}.
                        </>
                      ) : (
                        <>تدريبك لدى {external.organizationName}.</>
                      )}
                    </p>
                    <button
                      data-tadreeb-motion="button"
                      onClick={() => navigate("/student/training-profile")}
                      className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#103B9B] px-5 py-2 text-sm font-bold text-white transition hover:bg-[#103B9B]"
                    >
                      الانتقال إلى تدريبي
                    </button>
                  </div>
                )}
                {["pending", "under_review"].includes(external.status) && (
                  <p className="mt-4 text-sm text-[#64748B]">
                    {tx("لا يمكنك التقديم على فرص أخرى أثناء مراجعة اقتراحك.")}
                  </p>
                )}
              </section>
            )}
            {external && external.status !== "withdrawn" && !application ? null : loading ? (
              <section className="rounded-xl border border-[#E2E8F0] bg-white p-10 text-center text-sm text-[#64748B]">
                جارٍ تحميل طلبك...
              </section>
            ) : error && !application ? (
              <section className="rounded-xl border border-[#E2E8F0] bg-white p-10 text-center">
                <AlertTriangle className="mx-auto mb-3 text-amber-600" size={30} />
                <h2 className="text-lg font-bold">تعذر تحميل الطلب</h2>
                <p className="mt-2 text-sm text-[#64748B]">يرجى تحديث الصفحة والمحاولة مرة أخرى.</p>
              </section>
            ) : !application ? (
              <>
                <section className="flex min-h-[360px] flex-col items-center justify-center rounded-xl border border-[#E2E8F0] bg-white px-5 py-12 text-center">
                  <span className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-[#EEF3FF] text-[#103B9B]">
                    <FileText size={24} />
                  </span>
                  <h2 className="m-0 text-[20px] font-bold text-[#172033]">{tx("لم تقدّمي طلب تدريب بعد")}</h2>
                  <p className="mt-4 text-[14px] text-[#94A3B8]">
                    {tx("ابدئي باختيار فرصة تناسب تخصصك، ثم أرسلي طلبك وتابعيه من هنا. ")}
                  </p>
                  <div className="mt-5 flex flex-wrap justify-center gap-3">
                    <button
                      data-tadreeb-motion="button"
                      type="button"
                      onClick={() => navigate(browsePath())}
                      className="inline-flex h-[44px] items-center justify-center rounded-lg bg-[#103B9B] px-6 text-[13px] font-semibold text-white transition-all duration-200 ease-out hover:-translate-y-px hover:bg-[#0A2C78] hover:shadow-[0_6px_16px_rgba(9,55,154,.22)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#103B9B] active:translate-y-0 motion-reduce:transform-none"
                    >
                      {tx("استكشاف فرص التدريب ")}
                    </button>
                  </div>
                </section>
                <section className="mt-5 rounded-xl bg-[#EAF0FF] p-5 text-right">
                  <h3 className="mb-2 text-sm font-bold text-[#103B9B]">طلب واحد في كل مرة</h3>
                  <p className="m-0 text-[13px] leading-7 text-[#52627B]">
                    {tx(
                      "يمكنك التقديم على فرصة واحدة فقط حتى يصدر القرار بشأنها. استكشفي الفرص المتاحة واختاري الفرصة الأنسب ",
                    )}
                    لتخصصك.
                  </p>
                </section>
              </>
            ) : (
              <section className="rounded-xl border border-[#E2E8F0] bg-white p-5 sm:p-6">
                <CardTop
                  title={application.opportunityTitle || application.organizationName || tx("طلب التدريب")}
                  badge={
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[12px] font-bold ${
                        accepted
                          ? "bg-[#D1FAE5] text-[#087A52]"
                          : rejected
                            ? "bg-[#FEE2E2] text-[#B91C1C]"
                            : "bg-[#FEF3C7] text-[#B7791F]"
                      }`}
                    >
                      {accepted ? <Check size={14} /> : rejected ? <X size={14} /> : <Hourglass size={14} />}
                      {accepted ? "مقبول" : withdrawn ? "منسحب" : rejected ? "مرفوض" : "قيد المراجعة"}
                    </span>
                  }
                >
                  <div className="btn-row">
                    <button
                      data-tadreeb-motion="button"
                      type="button"
                      onClick={() => {
                        selectOpportunity(application.opportunityId);
                        navigate(`${browsePath()}/details`);
                      }}
                      className="inline-flex min-h-10 items-center justify-center rounded-lg border border-[#103B9B] bg-white px-4 py-2 text-[13px] font-semibold text-[#103B9B] transition-all duration-200 hover:-translate-y-px hover:bg-[var(--color-brand-faint,#EFF4FF)] hover:shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#103B9B] motion-reduce:transform-none"
                    >
                      {tx("عرض تفاصيل الفرصة ")}
                    </button>
                    {accepted && (
                      <button
                        data-tadreeb-motion="button"
                        onClick={() => navigate("/student/training-profile")}
                        className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[#103B9B] px-4 py-2 text-[13px] font-bold text-white transition-all duration-200 hover:-translate-y-px hover:bg-[#103B9B] hover:shadow-md motion-reduce:transform-none"
                      >
                        الانتقال إلى تدريبي <ArrowLeft size={16} />
                      </button>
                    )}
                    {rejected && (
                      <button
                        data-tadreeb-motion="button"
                        onClick={() => navigate(browsePath())}
                        className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[#103B9B] px-4 py-2 text-[13px] font-bold text-white transition-all duration-200 hover:-translate-y-px hover:bg-[#103B9B] hover:shadow-md motion-reduce:transform-none"
                      >
                        {tx("استعراض فرص أخرى")} <ArrowLeft size={16} />
                      </button>
                    )}
                    {canWithdraw && (
                      <WithdrawButton
                        onClick={() => askWithdraw({ id: application.id, organization: application.organizationName })}
                      />
                    )}
                  </div>
                </CardTop>

                <Progress status={status} />

                {pending && (
                  <div className="mb-5 flex items-start gap-3 rounded-xl border border-[#D5D0F3] bg-[#F1F0FF] px-4 py-4 text-[#103B9B]">
                    <Info className="mt-0.5 shrink-0" size={19} />
                    <p className="m-0 text-[13px] leading-6">
                      تتم مراجعة طلبك من جهة التدريب، وسيصلك إشعار فور صدور القرار.
                    </p>
                  </div>
                )}
                {accepted && (
                  <div className="mb-5 flex items-start gap-3 rounded-xl border border-[#6EE7B7] bg-[#D1FAE5] px-4 py-4 text-[#087A52]">
                    <CheckCircle2 className="mt-0.5 shrink-0" size={19} />
                    <div className="text-[13px] leading-6">
                      <p className="m-0 font-bold">تهانينا، تم قبول طلبك</p>
                      <p className="m-0">
                        {tx("تبدأ فترة التدريب بتاريخ")} {formatDate(startDate)}، تواصلي مع المشرف قبل اليوم الأول.
                      </p>
                    </div>
                  </div>
                )}
                {rejected && (
                  <>
                    <div className="mb-4 flex items-start gap-3 rounded-xl border border-[#FCA5A5] bg-[#FEE2E2] px-4 py-4 text-[#B91C1C]">
                      <AlertTriangle className="mt-0.5 shrink-0" size={19} />
                      <div className="text-[13px] leading-6">
                        {withdrawn ? (
                          <p className="m-0 font-bold">
                            {application.leftTraining ? tx("انسحبت من هذا التدريب") : "سحبت هذا الطلب"}
                          </p>
                        ) : (
                          <>
                            <p className="m-0 font-bold">لم يتم قبول طلبك</p>
                            <p className="m-0">سبب الرفض: {reason || "لم يتم توضيح سبب الرفض."}</p>
                          </>
                        )}
                      </div>
                    </div>
                    <div className="mb-5 flex items-start gap-3 rounded-xl border border-[#D5D0F3] bg-[#F1F0FF] px-4 py-4 text-[#103B9B]">
                      <Info className="mt-0.5 shrink-0" size={19} />
                      <p className="m-0 text-[13px] leading-6">يمكنك الآن التقديم على جهة تدريب أخرى.</p>
                    </div>
                  </>
                )}

                <div className="grid grid-cols-1 gap-x-8 gap-y-6 py-1 sm:grid-cols-3">
                  <Detail label="جهة التدريب" value={application.organizationName} />
                  <Detail label="التخصص" value={application.specialization || "—"} />
                  <Detail label={tx("ساعات التدريب")} value={typeof hours === "number" ? `${hours} ساعة` : hours} />
                  <Detail label="تاريخ التقديم" value={formatDate(submitted)} />
                  <Detail label={tx("بداية التدريب")} value={startDate ? formatDate(startDate) : "تُحدد عند القبول"} />
                  <Detail label="الموقع" value={application.location || "غير محدد"} />
                </div>
              </section>
            )}
            <AcademicFooter audience="student" />
          </div>
        </main>
      </div>

      {withdrawTarget && (
        <div
          className="fixed inset-0 z-[150] flex items-center justify-center bg-[#07152F]/60 p-4 backdrop-blur-[2px]"
          onClick={(event) => {
            if (event.target === event.currentTarget && !withdrawing) setWithdrawTarget(null);
          }}
        >
          <section
            dir="rtl"
            role="dialog"
            aria-modal="true"
            aria-labelledby="withdraw-title"
            className="w-full max-w-[480px] overflow-hidden rounded-2xl bg-white shadow-2xl"
          >
            <div className="px-6 pb-5 pt-6">
              <div className="flex items-start gap-4">
                <div className="tadreeb-withdraw-warning-badge flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#FEF3C7] text-[#B7791F]">
                  <AlertTriangle size={23} />
                </div>
                <div className="min-w-0 flex-1 text-right">
                  <h2 id="withdraw-title" className="text-lg font-bold text-[#172033]">
                    سحب الطلب؟
                  </h2>
                  <p className="mt-2 text-sm leading-7 text-[#64748B]">
                    سيتم سحب طلبك لدى {withdrawTarget.organization || "جهة التدريب"}، وبعدها تستطيع{" "}
                    {withdrawTarget.external
                      ? tx("التقديم على فرصة أخرى أو إرسال اقتراح جديد.")
                      : "التقديم على جهة أخرى."}
                  </p>
                </div>
                <button
                  data-tadreeb-motion="button"
                  type="button"
                  aria-label="إغلاق"
                  disabled={withdrawing}
                  onClick={() => setWithdrawTarget(null)}
                  className="rounded-lg p-1 text-[#64748B] transition-colors hover:bg-[#F1F5F9] disabled:opacity-50"
                >
                  <X size={19} />
                </button>
              </div>
              <div className="mt-5 flex items-center gap-2 rounded-xl border border-[#F2DC85] bg-[#FEF3C7] p-3 text-sm text-[#996515]">
                <Info size={18} className="shrink-0" /> لا يمكن التراجع عن هذا الإجراء بعد تأكيده.
              </div>
              {withdrawError && (
                <p role="alert" className="mt-4 rounded-lg bg-rose-50 p-3 text-sm text-[#B91C1C]">
                  {withdrawError}
                </p>
              )}
            </div>
            <div className="border-t border-[#E2E8F0] bg-[#F8FAFC] px-6 py-4">
              <div className="btn-row">
                <button
                  data-tadreeb-motion="button"
                  type="button"
                  disabled={withdrawing}
                  onClick={() => setWithdrawTarget(null)}
                  className="tadreeb-withdraw-cancel inline-flex min-h-11 items-center justify-center rounded-xl border border-[#103B9B] bg-white px-5 text-sm font-semibold text-[#103B9B] transition-all duration-200 hover:-translate-y-px hover:bg-[var(--color-brand-faint,#EFF4FF)] hover:shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#103B9B] disabled:opacity-60 motion-reduce:transform-none"
                >
                  إلغاء
                </button>
                <button
                  data-tadreeb-motion="button"
                  type="button"
                  disabled={withdrawing}
                  onClick={confirmWithdraw}
                  className="tadreeb-withdraw-confirm inline-flex min-h-11 w-auto min-w-[150px] flex-none shrink-0 items-center justify-center whitespace-nowrap rounded-xl bg-[#B91C1C] px-5 text-sm font-bold text-white transition-all duration-200 hover:-translate-y-px hover:bg-[#991B1B] hover:shadow-[0_6px_16px_rgba(185,28,28,0.28)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B91C1C] disabled:cursor-wait disabled:opacity-60 motion-reduce:transform-none"
                >
                  {withdrawing ? "جارٍ سحب الطلب..." : "نعم، اسحب الطلب"}
                </button>
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
