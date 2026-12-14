import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Award,
  CheckCircle2,
  Clock3,
  Download,
  FileText,
  GraduationCap,
  Info,
  LockKeyhole,
  Printer,
  Search,
  XCircle,
} from "lucide-react";

import Header from "../../components/student/Header";
import Sidebar from "../../components/student/Sidebar";
import AcademicFooter from "../../components/shared/AcademicFooter";
import { getCurrentUser } from "../../api/auth";
import { getMyApplications } from "./studentApplicationView";
import { getCurrentTraining } from "../../services/dailyTrainingLogs";
import { getActiveStudentId } from "../../services/studentTrainingEligibility";
import { getTrainingStudent } from "../admin/trainingMonitoringStore";
import { useApi } from "../../api/useApi";
import { DEMO_MODE } from "../../api/demoMode";
import { fetchCurrentTraining, fetchMyApplications, fetchProfile } from "../../api/student";
import { getCoursePlan } from "./trainingCoursePlan";
import {
  DEFAULT_REQUIRED_HOURS,
  evaluationPassed,
  getStudentForms,
  localDate,
} from "../../services/trainingEvaluation";

const REQUIRED_HOURS_FALLBACK = DEFAULT_REQUIRED_HOURS;
const REQUIRED_REPORTS = 3;

function readStudentState() {
  const user = getCurrentUser();
  const studentId = String(user?.university_id || user?.username || user?.id || getActiveStudentId());
  const applications = getMyApplications();
  const application = applications[0] || null;
  const training = getCurrentTraining(studentId);
  const monitoring = getTrainingStudent(studentId);

  return { user, studentId, application, training, monitoring };
}

function getApplicationState(application, training) {
  if (!application) return training ? "accepted" : "not_applied";
  // The backend lifecycle status is the most precise; overallStatus is only accepted/rejected/pending.
  const status = String(
    application.backendStatus || application.overallStatus || application.status || "",
  ).toLowerCase();

  if (["rejected", "withdrawn"].includes(status)) return "rejected";
  if (["accepted", "assigned", "in_training", "completed", "approved", "certified"].includes(status)) return "accepted";
  return "pending";
}

function Requirement({ completed, children }) {
  return (
    <div className="flex items-center gap-3 text-[13px] text-[#475569]">
      {completed ? (
        <CheckCircle2 size={21} className="shrink-0 text-[#07845B]" />
      ) : (
        <Clock3 size={21} className="shrink-0 text-[#B7791F]" />
      )}
      <span>{children}</span>
    </div>
  );
}

function EmptyState({ icon: Icon = FileText, title, description, action, onAction }) {
  return (
    <section className="flex min-h-[300px] flex-col items-center justify-center rounded-[13px] border border-[#E0E5EC] bg-white px-5 py-12 text-center shadow-sm">
      <span className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EEF3FF] text-[#103B9B]">
        <Icon size={27} />
      </span>
      <h2 className="m-0 text-[18px] font-bold text-[#263244]">{title}</h2>
      <p className="mt-3 max-w-[560px] text-[13px] leading-7 text-[#64748B]">{description}</p>
      {action && (
        <button
          data-tadreeb-motion="button"
          type="button"
          onClick={onAction}
          className="mt-5 inline-flex h-[44px] items-center justify-center gap-2 rounded-[10px] border border-[#103B9B] bg-white px-6 text-[13px] font-semibold text-[#103B9B] transition-all duration-200 hover:-translate-y-px hover:bg-[#F0F4FF] hover:shadow-[0_6px_16px_rgba(9,55,154,.12)]"
        >
          {action}
        </button>
      )}
    </section>
  );
}

export default function Certificate() {
  const navigate = useNavigate();
  const [snapshot, setSnapshot] = useState(readStudentState);

  const refresh = useCallback(() => setSnapshot(readStudentState()), []);

  useEffect(() => {
    const events = [
      "cis-provider-trainees-updated",
      "cis-provider-applications-updated",
      "admin-reports-updated",
      "evaluations-updated",
      "training-monitoring-updated",
      "tadreeb-demo-data-changed",
    ];
    events.forEach((eventName) => window.addEventListener(eventName, refresh));
    window.addEventListener("storage", refresh);
    return () => {
      events.forEach((eventName) => window.removeEventListener(eventName, refresh));
      window.removeEventListener("storage", refresh);
    };
  }, [refresh]);

  // Same data source as the "تدريبي" page, so both pages always agree on the training state.
  const liveApplications = useApi(fetchMyApplications, [], null);
  const liveTraining = useApi(fetchCurrentTraining, [], null);
  const profile = useApi(fetchProfile, [], null).data;
  const { user, studentId, monitoring } = snapshot;
  // The live request first (training / accepted / under review), newest first — never an older closed one.
  const rankOf = (row) => {
    const st = String(row.backendStatus || "");
    return ["in_training", "completed", "certified"].includes(st)
      ? 0
      : ["accepted", "assigned", "approved"].includes(st)
        ? 1
        : ["rejected", "withdrawn", "draft"].includes(st)
          ? 3
          : 2;
  };
  const application =
    [...(liveApplications.data || [])].sort(
      (x, y) => rankOf(x) - rankOf(y) || String(y.submittedAt || "").localeCompare(String(x.submittedAt || "")),
    )[0] || (DEMO_MODE ? null : snapshot.application);
  const training = liveTraining.data || (DEMO_MODE ? null : snapshot.training);
  const loading = (liveApplications.loading && !liveApplications.data) || (liveTraining.loading && !liveTraining.data);
  const applicationState = loading ? "loading" : getApplicationState(application, training);

  const progress = useMemo(() => {
    if (!training) return null;
    const requiredHours = Number(training.requiredHours || monitoring?.requiredHours) || REQUIRED_HOURS_FALLBACK;
    const completedHours = Math.max(0, Number(training.completedHours ?? monitoring?.completedHours) || 0);
    const weeklyReports = Math.max(
      0,
      Number(training.weeklyReports ?? training.reportsSubmitted ?? monitoring?.reportsSubmitted ?? 0) || 0,
    );
    const requiredReports = Number(training.requiredReports ?? monitoring?.reportsRequired) || REQUIRED_REPORTS;
    const evaluationCompleted = Boolean(
      training.evaluation || monitoring?.organizationEvaluationComplete || monitoring?.academicEvaluationApproved,
    );
    const trainingCompleted = training.status === "completed" || Boolean(training.closedAt);
    const remainingHours = Math.max(0, requiredHours - completedHours);
    const percentage = requiredHours > 0 ? Math.min(100, Math.round((completedHours / requiredHours) * 100)) : 0;

    return {
      organization: training.organization || application?.organizationName || "جهة التدريب",
      major:
        training.major ||
        profile?.specialization_name ||
        application?.specialization ||
        user?.specialization_name ||
        "—",
      studentName: user?.full_name || user?.student_name || monitoring?.name || "الطالب",
      completedHours,
      requiredHours,
      weeklyReports,
      requiredReports,
      evaluationCompleted,
      trainingCompleted,
      remainingHours,
      percentage,
      completionDate: training.closedAt || monitoring?.completedAt || "",
    };
  }, [training, monitoring, application, user, profile]);

  // The certificate is issued once the academic supervisor has graded the evaluation form
  // (sent by the provider, or uploaded by the student for an external training) and the result is a pass.
  const isExternal = Boolean(training?.isExternal);
  const passed = evaluationPassed(training?.evaluation);
  const isCertificateReady = Boolean(
    progress && progress.trainingCompleted && progress.evaluationCompleted && passed === true,
  );
  const failedTraining = Boolean(progress && progress.trainingCompleted && passed === false);
  const workshopReports = /ورشة هندسية/.test(String(profile?.registered_course || "")) && !isExternal;
  const formUploaded =
    isExternal &&
    getStudentForms(
      String(profile?.university_id || studentId),
      getCoursePlan(progress?.major, profile?.registered_course || profile?.training_type || user?.registered_course)
        .codes,
    ).length > 0;

  const requirements = progress
    ? [
        ...(workshopReports
          ? [
              {
                label: `تقديم ${progress.requiredReports} تقارير أسبوعية على الأقل`,
                completed: progress.weeklyReports >= progress.requiredReports || progress.trainingCompleted,
              },
            ]
          : []),
        training?.isWorkshopCourse
          ? { label: "حضور الورشة الهندسية", completed: training.status !== "not_started" }
          : isExternal
            ? { label: "رفع استمارة التقييم الموقّعة والمختومة", completed: formUploaded || progress.trainingCompleted }
            : {
                label: "استلام استمارة التقييم من جهة التدريب",
                completed:
                  ["submitted", "approved"].includes(training?.providerFormStatus) || progress.trainingCompleted,
              },
        { label: "مراجعة المشرف الأكاديمي واعتماد النتيجة", completed: progress.evaluationCompleted },
        { label: "إنهاء التدريب", completed: progress.trainingCompleted },
      ]
    : [];

  const handleDownload = () => {
    if (isCertificateReady) window.print();
  };

  const studentName = progress?.studentName || user?.full_name || user?.student_name || "الطالب";
  const plan = getCoursePlan(
    progress?.major || user?.specialization_name,
    profile?.registered_course || profile?.training_type || user?.registered_course,
  );
  const evaluation = training?.evaluation || training?.finalEvaluation || null;
  const rawResult = String(evaluation?.result || evaluation?.decision || "").toLowerCase();
  const score = Number(evaluation?.score ?? evaluation?.finalScore);
  const resultText = evaluation?.stages
    ? passed
      ? "ناجح"
      : "راسب"
    : ["fail", "failed", "راسب"].includes(rawResult)
      ? "راسب"
      : Number.isFinite(score) && evaluation?.score != null
        ? `${score} من 100`
        : "ناجح";
  const issuedDate = localDate(progress?.completionDate || new Date().toISOString()).replaceAll("-", "/");

  return (
    <div dir="rtl" className="flex h-dvh w-full overflow-hidden bg-[#F8FAFC] font-['Cairo'] text-[#1E293B]">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <div className="shrink-0">
          <Header />
        </div>
        <main className="student-page-main min-h-0 flex-1 overflow-x-hidden overflow-y-auto bg-[#F8FAFC] px-4 pb-8 pt-5 sm:px-5 sm:pt-6 md:px-6 xl:px-[40px] xl:pb-[40px] xl:pt-[14px]">
          <div className="mx-auto w-full max-w-[1240px]">
            <nav
              aria-label="مسار التنقل"
              className="mb-2 flex items-center gap-[7px] text-[11px] font-medium sm:text-[12px] xl:mb-[5px] xl:text-[13px] tadreeb-page-breadcrumb"
            >
              <button
                data-tadreeb-motion="button"
                onClick={() => navigate("/student/dashboard")}
                className="transition hover:text-[#103B9B]"
              >
                الرئيسية
              </button>
              <span className="text-[#94A3B8]">›</span>
              <span className="font-bold text-[#103B9B]">الشهادة</span>
            </nav>

            <header className="mb-5 text-right">
              <h1 className="m-0 text-[23px] font-bold leading-[34px] text-[#172033] sm:text-[25px] xl:text-[28px] xl:leading-[40px]">
                الشهادة
              </h1>
              <p className="m-0 mt-[2px] text-[13px] leading-[22px] text-[#64748B] sm:text-[14px]">
                شهادة إنجاز التدريب الميداني الصادرة عن جهة التدريب
              </p>
            </header>

            {applicationState === "not_applied" && (
              <EmptyState
                icon={FileText}
                title="لم تقدّم طلب تدريب بعد"
                description="بعد تقديم طلب التدريب والحصول على الموافقات اللازمة، ستظهر هنا حالة تدريبك ومتطلبات إصدار الشهادة."
                action="استكشاف فرص التدريب"
                onAction={() => navigate("/student/opportunities")}
              />
            )}

            {applicationState === "pending" && (
              <EmptyState
                icon={Clock3}
                title="طلب التدريب قيد المراجعة"
                description="لا يمكن إصدار شهادة التدريب في هذه المرحلة. ستظهر تفاصيل التدريب ومتطلبات الشهادة بعد صدور قرار القبول."
                action="متابعة حالة طلبي"
                onAction={() => navigate("/student/applications")}
              />
            )}

            {applicationState === "rejected" && (
              <EmptyState
                icon={XCircle}
                title="لم تتم الموافقة على طلب التدريب"
                description="لا يوجد تدريب معتمد مرتبط بطلبك حاليًا، لذلك لا تتوفر شهادة تدريب. يمكنك مراجعة تفاصيل الطلب لمعرفة القرار."
                action="عرض تفاصيل الطلب"
                onAction={() => navigate("/student/applications")}
              />
            )}

            {applicationState === "accepted" && !training && (
              <EmptyState
                icon={GraduationCap}
                title="تم قبول طلب التدريب"
                description="تمت الموافقة على طلبك، لكن لم يتم إنشاء سجل التدريب أو تسجيل بدء التدريب بعد. ستظهر متطلبات الشهادة عند تفعيل سجل التدريب."
                action="عرض حالة طلبي"
                onAction={() => navigate("/student/applications")}
              />
            )}

            {applicationState === "accepted" && failedTraining && (
              <EmptyState
                icon={XCircle}
                title="لم تجتز تقييم التدريب"
                description={`انتهى تدريبك لدى ${progress.organization}، لكن نتيجة التقييم لم تستوفِ شرط النجاح، لذلك لم تصدر شهادة إنجاز التدريب. راجع ملاحظات المشرف الأكاديمي في صفحة تدريبي.`}
                action="عرض النتيجة في تدريبي"
                onAction={() => navigate("/student/training-profile")}
              />
            )}

            {applicationState === "accepted" && training && !isCertificateReady && !failedTraining && progress && (
              <section className="rounded-[13px] border border-[#E0E5EC] bg-white p-5 shadow-sm sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="text-[18px] font-bold text-[#263244]">شهادة إنجاز التدريب</h2>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F1F5F9] px-3 py-1.5 text-[11px] font-semibold text-[#64748B]">
                    <LockKeyhole size={14} /> {training.status === "not_started" ? "لم يبدأ التدريب" : "غير متاحة بعد"}
                  </span>
                </div>

                <div className="mt-6 space-y-4">
                  {requirements.map((item) => (
                    <Requirement key={item.label} completed={item.completed}>
                      {item.label}
                    </Requirement>
                  ))}
                </div>

                <div className="mt-6 flex items-start gap-3 rounded-[11px] border border-[#D8DDF5] bg-[#F0F2FF] px-4 py-4 text-[#244A9B]">
                  <Info size={19} className="mt-0.5 shrink-0" />
                  <p className="text-[12px] leading-6">
                    {training.status === "not_started"
                      ? "يبدأ تدريبك في موعده، وتصدر الشهادة بعد اعتماد نتيجة استمارة التقييم في نهاية التدريب."
                      : "تصبح الشهادة متاحة للتحميل فور اعتماد المشرف الأكاديمي لنتيجة استمارة التقييم."}
                  </p>
                </div>

                <div className="mt-4 flex flex-wrap gap-3">
                  <button
                    data-tadreeb-motion="button"
                    type="button"
                    disabled
                    className="inline-flex h-[44px] cursor-not-allowed items-center gap-2 rounded-[10px] bg-[#8299C7] px-6 text-[13px] font-semibold text-white opacity-90"
                  >
                    <Award size={17} /> تحميل الشهادة
                  </button>
                </div>
              </section>
            )}

            {isCertificateReady && progress && (
              <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
                <section
                  id="certificate-print"
                  className="relative overflow-hidden rounded-[13px] border-2 border-[#103B9B] bg-white px-5 py-9 text-center shadow-sm sm:px-9 sm:py-10"
                >
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-[0.035]">
                    <GraduationCap size={300} />
                  </div>
                  <div className="relative z-10">
                    <div className="mx-auto flex h-[76px] w-[76px] items-center justify-center overflow-hidden rounded-full bg-[#103B9B] text-white">
                      <img
                        src="/logo.svg"
                        alt="شعار جامعة الأزهر"
                        className="h-[52px] w-[52px] object-contain"
                        onError={(event) => {
                          event.currentTarget.style.display = "none";
                          event.currentTarget.nextElementSibling.style.display = "block";
                        }}
                      />
                      <GraduationCap size={40} style={{ display: "none" }} />
                    </div>
                    <p className="mt-5 text-[13px] text-[#64748B]">جامعة الأزهر - كلية الدراسات المتوسطة</p>
                    <h2 className="mt-6 text-[25px] font-bold leading-relaxed text-[#103B9B] sm:text-[31px]">
                      شهادة إنجاز التدريب الميداني
                    </h2>
                    <p className="mx-auto mt-5 max-w-[660px] text-[15px] leading-9 text-[#263244] sm:text-[17px]">
                      تشهد{" "}
                      <strong className="text-[#103B9B]">
                        {training?.isWorkshopCourse ? "كلية الدراسات المتوسطة" : progress.organization}
                      </strong>{" "}
                      أن الطالب/ة <strong className="text-[#103B9B]">{studentName}</strong>{" "}
                      {training?.isWorkshopCourse ? (
                        <>
                          أتمّ/ت الورشة الهندسية «{training.opportunity}» في تخصص {progress.major}
                        </>
                      ) : (
                        <>أتمّ/ت التدريب في تخصص {progress.major}</>
                      )}{" "}
                      ({plan.codes.join(" / ")} · {plan.credit})، واعتمد المشرف الأكاديمي النتيجة: {resultText}.
                    </p>
                    <div className="mx-auto mt-12 grid max-w-[640px] grid-cols-2 gap-5 text-[12px] text-[#64748B]">
                      <div className="text-right">
                        <p>{training?.isWorkshopCourse ? "ختم الكلية" : "ختم جهة التدريب"}</p>
                        <p className="mt-5 tracking-[3px] text-[#94A3B8]">---------------</p>
                      </div>
                      <div className="text-left">
                        <p>التاريخ</p>
                        <p className="mt-5 text-[13px] font-semibold text-[#263244]" dir="ltr">
                          {issuedDate}
                        </p>
                      </div>
                    </div>
                  </div>
                </section>

                <aside className="rounded-[13px] border border-[#E0E5EC] bg-white p-5">
                  <h3 className="text-[17px] font-bold text-[#263244]">حالة الشهادة</h3>
                  <span className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#DDF7EA] px-3 py-2 text-[12px] font-semibold text-[#087B50]">
                    <CheckCircle2 size={16} /> جاهزة للتحميل
                  </span>
                  <p className="mt-4 text-[12px] leading-7 text-[#64748B]">
                    {training?.isWorkshopCourse
                      ? "أُصدرت الشهادة بعد تقييم المشرف الأكاديمي في الورشة الهندسية."
                      : "أُصدرت الشهادة بعد اعتماد المشرف الأكاديمي لاستمارة التقييم والنتيجة."}
                  </p>
                  <button
                    data-tadreeb-motion="button"
                    onClick={handleDownload}
                    className="mt-5 flex h-[44px] w-full items-center justify-center gap-2 rounded-[10px] bg-[#103B9B] text-[13px] font-semibold text-white transition-all duration-200 hover:-translate-y-px hover:bg-[#0B3286] hover:shadow-[0_6px_16px_rgba(9,55,154,.22)]"
                  >
                    <Download size={17} /> تحميل PDF
                  </button>
                  <button
                    data-tadreeb-motion="button"
                    onClick={handleDownload}
                    className="mt-3 flex h-[44px] w-full items-center justify-center gap-2 rounded-[10px] border border-[#103B9B] bg-white text-[13px] font-semibold text-[#103B9B] transition-all duration-200 hover:-translate-y-px hover:bg-[#F0F4FF] hover:shadow-[0_6px_16px_rgba(9,55,154,.12)]"
                  >
                    <Printer size={17} /> طباعة
                  </button>
                </aside>
              </div>
            )}

            <AcademicFooter audience="student" />
          </div>
        </main>
      </div>

      <style>{`
        @media print {
          @page { size: A4 landscape; margin: 12mm; }
          body { background: white !important; }
          body * { visibility: hidden !important; }
          #certificate-print, #certificate-print * { visibility: visible !important; }
          #certificate-print {
            position: absolute !important; top: 0 !important; right: 0 !important;
            width: 100% !important; border: 2px solid #103B9B !important;
            box-shadow: none !important; print-color-adjust: exact;
            -webkit-print-color-adjust: exact;
          }
        }
      `}</style>
    </div>
  );
}
