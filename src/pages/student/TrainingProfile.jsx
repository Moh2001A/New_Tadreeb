import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Award,
  BriefcaseBusiness,
  CalendarDays,
  Check,
  CheckCircle2,
  ClipboardList,
  Clock3,
  Download,
  FileText,
  Hourglass,
  Info,
  Mail,
  MapPin,
  Printer,
  Search,
  Trash2,
  UploadCloud,
  UserRound,
  X,
  XCircle,
} from "lucide-react";
import Header from "../../components/student/Header";
import Sidebar from "../../components/student/Sidebar";
import AcademicFooter from "../../components/shared/AcademicFooter";
import { getCoursePlan } from "./trainingCoursePlan";
import { evaluationPassed, evaluatorLabel } from "../../services/trainingEvaluation";
import { pushRoleNotification } from "../../services/roleNotifications";
import { downloadEvaluationForm, printEvaluationForm } from "../../services/evaluationFormTemplate";
import { getCurrentTraining } from "../../services/dailyTrainingLogs";
import { getActiveStudentId } from "../../services/studentTrainingEligibility";
import { useApi } from "../../api/useApi";
import { DEMO_MODE } from "../../api/demoMode";
import { fetchCurrentTraining, fetchMyApplication, fetchProfile, uploadApplicationDocument } from "../../api/student";

const QUESTIONNAIRE_KEY = "cis-student-training-questionnaire-v1";
const REPORTS_KEY = "cis-student-training-reports-v1";

const demoReports = [
  {
    id: "weekly-1",
    title: "التقرير الأسبوعي 1",
    from: "2026/12/15",
    to: "2026/12/21",
    submitted: "2026/12/21",
    hours: 20,
    status: "approved",
    tasks:
      "تعرفت على بيئة العمل وأدوات الفريق، وراجعت متطلبات النظام مع المشرف. شاركت في إعداد مخطط قاعدة البيانات وتوثيق الجداول والعلاقات بينها، وتدرّبت على كتابة استعلامات استخراج البيانات واختبار نتائجها.",
    file: "التقرير_الأسبوعي_1.pdf",
    size: "1.4 MB",
    review: "تم اعتماد التقرير الأسبوعي. استمر في توثيق المهام والمهارات المكتسبة في التقارير القادمة.",
  },
];

const statusLabel = {
  approved: "معتمد",
  pending: "بانتظار المراجعة",
  revision: "مطلوب تعديل",
};

function readJson(key, fallback) {
  try {
    const value = JSON.parse(localStorage.getItem(key) || "null");
    return value ?? fallback;
  } catch {
    return fallback;
  }
}

function getQuestionnaire(studentId) {
  const all = readJson(QUESTIONNAIRE_KEY, {});
  return all[String(studentId)] || null;
}

function saveQuestionnaire(studentId, value) {
  const all = readJson(QUESTIONNAIRE_KEY, {});
  if (value) all[String(studentId)] = value;
  else delete all[String(studentId)];
  try {
    localStorage.setItem(QUESTIONNAIRE_KEY, JSON.stringify(all));
    return true;
  } catch {
    return false;
  }
}

function getReports(studentId) {
  const all = readJson(REPORTS_KEY, {});
  return Array.isArray(all[String(studentId)]) ? all[String(studentId)] : demoReports;
}

function InfoField({ label, value }) {
  return (
    <div className="min-w-0">
      <p className="mb-2 text-[11px] text-[#7A8494]">{label}</p>
      <p className="break-words text-[13px] font-semibold leading-6 text-[#202B3D]">{value || "—"}</p>
    </div>
  );
}

function StatusPill({ status }) {
  const styles =
    status === "approved"
      ? "bg-emerald-100 text-emerald-700"
      : status === "revision"
        ? "bg-rose-100 text-rose-700"
        : "bg-amber-100 text-amber-700";
  return (
    <span className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-[11px] font-bold ${styles}`}>
      {status === "approved" && <Check size={13} />}
      {statusLabel[status] || status}
    </span>
  );
}

function formatSize(bytes) {
  const size = Number(bytes);
  if (!Number.isFinite(size) || size <= 0) return "";
  return size < 1024 * 1024 ? `${Math.max(1, Math.round(size / 1024))} KB` : `${(size / 1024 / 1024).toFixed(1)} MB`;
}

function formatDate(value) {
  if (!value) return "—";
  return String(value).replaceAll("-", "/");
}

function getCourseName(training, profile) {
  const direct = [
    training?.courseName,
    training?.course_name,
    training?.courseTitle,
    training?.course_title,
    training?.subjectName,
    training?.subject_name,
    training?.course,
    training?.subject,
    training?.trainingCourse,
    profile?.course_name,
    profile?.courseName,
    profile?.registered_course_name,
    profile?.current_course_name,
  ].find((value) => typeof value === "string" && value.trim());
  if (direct) return direct.trim();
  const courses = profile?.registered_courses || profile?.courses;
  if (Array.isArray(courses) && courses.length) {
    const item = courses[0];
    return typeof item === "string" ? item : item?.name || item?.title || item?.course_name || "—";
  }
  return "—";
}

function getSpecialty(training, profile) {
  return (
    training?.major ||
    training?.specialty ||
    training?.specializationName ||
    profile?.specialization_name ||
    profile?.specialization ||
    "—"
  );
}

function getEvaluationKind(course, training) {
  const source = `${course} ${training?.major || ""} ${training?.opportunity || ""}`.toLowerCase();
  if (source.includes("تصميم") || source.includes("مونتاج")) return "pass";
  return "score";
}

function getEvaluationScore(evaluation) {
  const raw =
    evaluation?.score ??
    evaluation?.finalScore ??
    evaluation?.final_score ??
    evaluation?.grade ??
    evaluation?.percentage;
  const number = Number(raw);
  return Number.isFinite(number) && raw !== null && raw !== "" ? Math.max(0, Math.min(100, number)) : null;
}

function getEvaluationResult(evaluation) {
  const result = String(evaluation?.result || evaluation?.decision || evaluation?.status || "").toLowerCase();
  if (["pass", "passed", "نجاح", "ناجح", "ناجحة"].includes(result)) return "ناجح";
  if (["fail", "failed", "راسب", "راسبة"].includes(result)) return "راسب";
  return "";
}

export default function TrainingProfile() {
  const navigate = useNavigate();
  const location = useLocation();
  const profileState = useApi(fetchProfile, []);
  const liveState = useApi(fetchCurrentTraining, []);
  const applicationState = useApi(fetchMyApplication, [], null);
  const myApplication = applicationState.data;
  // Demo data lives in the demo database only; the old local sample store would show a fake training.
  const training = liveState.data || (DEMO_MODE ? null : getCurrentTraining());
  const profile = profileState.data;
  const studentId = String(profile?.university_id || getActiveStudentId() || "student");
  const query = new URLSearchParams(location.search);
  const requestedTab = query.get("tab");
  const reportId = query.get("report");
  const isReportDetail = Boolean(reportId) && !query.get("mode");

  const [activeTab, setActiveTab] = useState(requestedTab === "evaluation" ? "evaluation" : "questionnaire");
  const [questionnaire, setQuestionnaire] = useState(() => getQuestionnaire(studentId));
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const fileInput = useRef(null);
  const reports = getReports(studentId);
  const currentReport = reports.find((row) => String(row.id) === String(reportId));

  useEffect(() => {
    setQuestionnaire(getQuestionnaire(studentId));
  }, [studentId]);

  useEffect(() => {
    if (requestedTab === "evaluation" || requestedTab === "questionnaire") {
      setActiveTab(requestedTab);
    }
  }, [requestedTab]);

  const completed = Number(training?.completedHours ?? training?.confirmedHours ?? 0) || 0;
  const required = Number(training?.requiredHours ?? training?.required_hours ?? 120) || 120;
  const rawStatus = String(training?.status || "").toLowerCase();
  const finished = ["completed", "finished", "منتهٍ", "مكتمل"].includes(rawStatus);
  const notStarted = !training || ["not_started", "not started", "لم يبدأ", "assigned", "accepted"].includes(rawStatus);
  const progress = required > 0 ? Math.min(100, Math.round((completed / required) * 100)) : 0;
  const daysToStart = (() => {
    if (!training?.startDate) return null;
    const start = new Date(`${String(training.startDate).slice(0, 10)}T00:00:00`);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const diff = Math.round((start - today) / 86400000);
    return Number.isFinite(diff) ? Math.max(0, diff) : null;
  })();
  const daysLabel =
    daysToStart === null
      ? ""
      : daysToStart === 0
        ? "يبدأ اليوم"
        : daysToStart === 1
          ? "يبدأ غداً"
          : daysToStart === 2
            ? "بعد يومين"
            : daysToStart <= 10
              ? `بعد ${daysToStart} أيام`
              : `بعد ${daysToStart} يوماً`;
  const requestStage = !myApplication
    ? "none"
    : ["rejected", "withdrawn"].includes(myApplication.backendStatus)
      ? "closed"
      : myApplication.backendStatus === "draft"
        ? "draft"
        : "review";
  const specialty = getSpecialty(training, profile);
  const plan = getCoursePlan(specialty, profile?.registered_course || profile?.training_type);
  const namedCourse = getCourseName(training, profile);
  const courseName = namedCourse !== "—" ? namedCourse : plan.codes.join(" / ");
  const organization = training?.organization || training?.organizationName || training?.providerName || "—";
  const evaluation = training?.evaluation || training?.providerEvaluation || training?.finalEvaluation || null;
  const evaluationKind = plan.kind || getEvaluationKind(`${courseName} ${specialty}`, training);
  // Weekly reports are no longer used. The engineering-workshop course is run and graded by the college.
  const isWorkshop = false;
  const isWorkshopCourse =
    Boolean(training?.isWorkshopCourse) || /ورشة هندسية/.test(String(profile?.registered_course || ""));
  const firstTabLabel = isWorkshop ? "التقارير" : "رفع الاستمارة";
  const isExternal = Boolean(training?.isExternal);
  // The provider has an account only on a provider opportunity; otherwise the academic supervisor is the contact.
  const contactLink = () =>
    `/student/messages?to=${encodeURIComponent(training?.providerId && !training?.isExternal && !training?.isWorkshopCourse ? `provider:${training.providerId}` : "admin")}`;
  const contactLabel =
    training?.providerId && !training?.isExternal && !training?.isWorkshopCourse
      ? "مراسلة الجهة"
      : "مراسلة المشرف الأكاديمي";
  const evaluatorName = "المشرف الأكاديمي";
  const passed = evaluationPassed(evaluation);
  // External trainees upload the paper form; provider trainees are graded by the provider directly.
  const trainingTabs = isExternal
    ? [
        ["questionnaire", "رفع الاستمارة"],
        ["evaluation", "التقييم"],
      ]
    : isWorkshop
      ? [
          ["questionnaire", "التقارير"],
          ["evaluation", "التقييم"],
        ]
      : [["evaluation", "التقييم"]];
  const evaluationScore = getEvaluationScore(evaluation);
  const evaluationResult = getEvaluationResult(evaluation);
  const evaluationNote =
    evaluation?.note ||
    evaluation?.notes ||
    evaluation?.comment ||
    evaluation?.feedback ||
    "لا توجد ملاحظات إضافية من جهة التدريب.";

  const setTab = (tab) => {
    setActiveTab(tab);
    navigate(`/student/training-profile?tab=${tab}`, { replace: true });
    setNotice("");
    setError("");
  };

  const readDataUrl = (file) =>
    new Promise((resolve) => {
      if (file.size > 3 * 1024 * 1024) {
        resolve("");
        return;
      }
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ""));
      reader.onerror = () => resolve("");
      reader.readAsDataURL(file);
    });

  const validateForm = (file) => {
    const extension = file.name.split(".").pop()?.toLowerCase();
    if (extension !== "pdf") return "يرجى اختيار الاستمارة الموقّعة بصيغة PDF فقط.";
    if (file.size > 10 * 1024 * 1024) return "حجم الملف يجب ألا يتجاوز 10 ميجابايت.";
    return "";
  };

  const handleChooseFile = (file) => {
    setError("");
    setNotice("");
    if (!file) return;
    const problem = validateForm(file);
    if (problem) {
      setError(problem);
      return;
    }
    setSelectedFile(file);
  };

  const [dragging, setDragging] = useState(false);
  const dropProps = {
    onDragOver: (event) => {
      event.preventDefault();
      setDragging(true);
    },
    onDragLeave: () => setDragging(false),
    onDrop: (event) => {
      event.preventDefault();
      setDragging(false);
      handleChooseFile(event.dataTransfer.files?.[0]);
    },
  };

  const studentName = profile?.full_name || profile?.student_name || "الطالب";
  const formOptions = (code) => ({
    plan,
    code,
    studentName,
    organization,
    startDate: training?.startDate,
    endDate: training?.endDate,
  });
  const downloadForm = (code) => downloadEvaluationForm(formOptions(code));
  const printForm = (code) => printEvaluationForm(formOptions(code));

  // Two-stage courses keep one uploaded form per course code.
  const [stageForms, setStageForms] = useState({});
  useEffect(() => {
    const next = {};
    (plan.stages || []).forEach(({ code }) => {
      next[code] = getQuestionnaire(`${studentId}:${code}`);
    });
    setStageForms(next);
  }, [studentId, plan.stages?.length]);
  const stageInput = useRef(null);
  const [stageTarget, setStageTarget] = useState("");
  const uploadStage = async (file) => {
    setError("");
    setNotice("");
    if (!file || !stageTarget) return;
    const problem = validateForm(file);
    if (problem) {
      setError(problem);
      return;
    }
    const saved = {
      name: file.name,
      size: file.size,
      sizeLabel: formatSize(file.size),
      uploadedAt: new Date().toISOString(),
      status: "uploaded",
      dataUrl: await readDataUrl(file),
    };
    if (!saveQuestionnaire(`${studentId}:${stageTarget}`, saved)) {
      setError("تعذر حفظ الاستمارة في المتصفح.");
      return;
    }
    setStageForms((current) => ({ ...current, [stageTarget]: saved }));
    setNotice(`تم رفع استمارة ${stageTarget} وهي بانتظار مراجعة المشرف.`);
  };
  const stageResult = (code) => {
    const entry = evaluation?.stages?.[code] || evaluation?.[code];
    const result = getEvaluationResult(entry);
    if (result)
      return {
        label: result,
        tone: result === "راسب" ? "bg-rose-100 text-rose-700" : "bg-emerald-100 text-emerald-700",
        note: `${evaluation?.by === "admin" ? "اعتمد المشرف الأكاديمي" : "اعتمدت جهة التدريب"} النتيجة.`,
      };
    if (!training?.isExternal)
      return {
        label: "بانتظار التقييم",
        tone: "bg-slate-100 text-slate-600",
        note: "يعتمد المشرف الأكاديمي النتيجة من استمارة جهة التدريب.",
      };
    if (stageForms[code]?.status === "returned")
      return {
        label: "مطلوب تعديل",
        tone: "bg-rose-100 text-rose-700",
        note: `أُعيدت الاستمارة: ${stageForms[code].returnNote}. ارفع نسخة صحيحة.`,
      };
    if (stageForms[code])
      return { label: "قيد المراجعة", tone: "bg-cyan-50 text-cyan-700", note: "النتيجة بانتظار الاعتماد." };
    return {
      label: "لم تُرفع بعد",
      tone: "bg-slate-100 text-slate-600",
      note: "حمّل الاستمارة واطبعها ثم ارفعها موقّعة.",
    };
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      setError("اختر ملف الاستمارة أولاً.");
      return;
    }
    setUploading(true);
    setError("");
    setNotice("");
    try {
      if (training?.applicationId) {
        await uploadApplicationDocument(training.applicationId, "استمارة التدريب", selectedFile);
      }
      const saved = {
        name: selectedFile.name,
        size: selectedFile.size,
        sizeLabel: formatSize(selectedFile.size),
        uploadedAt: new Date().toISOString(),
        status: "uploaded",
        dataUrl: await readDataUrl(selectedFile),
      };
      if (!saveQuestionnaire(studentId, saved)) {
        throw new Error("تعذر حفظ بيانات الاستمارة في المتصفح.");
      }
      setQuestionnaire(saved);
      if (training?.isExternal)
        pushRoleNotification({
          audience: "admin",
          kind: "form",
          title: "رفع طالب استمارة تقييم",
          message: `${profile?.full_name || "طالب"} — تدريب خارجي لدى ${organization}. راجع الاستمارة وقيّم الطالب.`,
          target: "/admin/incoming-forms",
        });
      setSelectedFile(null);
      if (fileInput.current) fileInput.current.value = "";
      setNotice("تم رفع الاستمارة بنجاح.");
    } catch (err) {
      setError(err?.message || "تعذر رفع الاستمارة. حاول مرة أخرى.");
    } finally {
      setUploading(false);
    }
  };

  const removeQuestionnaire = () => {
    if (!saveQuestionnaire(studentId, null)) {
      setError("تعذر حذف بيانات الملف.");
      return;
    }
    setQuestionnaire(null);
    setSelectedFile(null);
    setNotice("تم حذف الاستمارة من قائمة الملفات.");
    setError("");
  };

  const downloadReport = (report) => {
    const content = `${report.title}\nالفترة: ${report.from} - ${report.to}\nالساعات المنجزة: ${report.hours}\n\nالمهام والمهارات المكتسبة:\n${report.tasks}`;
    const url = URL.createObjectURL(new Blob([content], { type: "text/plain;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = (report.file || `${report.title}.txt`).replace(/\.pdf$/i, ".txt");
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const backToTraining = () => navigate("/student/training-profile?tab=questionnaire");

  return (
    <div dir="rtl" className="flex h-dvh w-full overflow-hidden bg-[#F8FAFC] font-['Cairo'] text-[#1E293B]">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <Header />
        <main className="student-page-main min-h-0 flex-1 overflow-x-hidden overflow-y-auto bg-[#F8FAFC] px-4 pb-8 pt-5 sm:px-5 sm:pt-6 md:px-6 xl:px-[40px] xl:pb-[40px] xl:pt-[14px]">
          <div className="mx-auto w-full max-w-[1240px]">
            <nav
              aria-label="مسار التنقل"
              className="mb-[5px] flex items-center gap-[7px] text-[11px] font-medium sm:text-[12px] xl:text-[13px] tadreeb-page-breadcrumb"
            >
              <button
                type="button"
                onClick={() => navigate("/student/dashboard")}
                className="cursor-pointer border-0 bg-transparent p-0 text-[#64748B] transition hover:text-[#103B9B]"
              >
                الرئيسية
              </button>
              <span className="text-[#94A3B8]">›</span>
              {isReportDetail ? (
                <>
                  <button
                    type="button"
                    onClick={backToTraining}
                    className="cursor-pointer border-0 bg-transparent p-0 text-[#64748B] hover:text-[#103B9B]"
                  >
                    تدريبي
                  </button>
                  <span className="text-[#94A3B8]">›</span>
                  <span className="font-bold text-[#103B9B]">التقارير</span>
                </>
              ) : (
                <span className="font-bold text-[#103B9B]">تدريبي</span>
              )}
            </nav>

            <header className="mb-5 text-right">
              <h1 className="m-0 text-[23px] font-bold leading-[34px] text-[#172033] sm:text-[25px] xl:text-[28px] xl:leading-[40px]">
                {isReportDetail ? "تفاصيل التقرير" : "تدريبي"}
              </h1>
              <p className="m-0 mt-[2px] text-[13px] leading-[22px] text-[#64748B] sm:text-[14px]">
                {isReportDetail && currentReport
                  ? `${currentReport.title} · ${organization}`
                  : training && !training.isExternal && !isWorkshop && !notStarted
                    ? "تابع تدريبك وتقييمك في مكان واحد"
                    : isWorkshop || notStarted
                      ? "تابع حضورك وتقاريرك وتقييمك في مكان واحد"
                      : "تابع حضورك ورفع استمارتك وتقييمك في مكان واحد"}
              </p>
            </header>

            {isReportDetail ? (
              <section className="rounded-[12px] border border-[#E1E6ED] bg-white p-5 sm:p-6">
                {!currentReport ? (
                  <p className="text-sm text-[#64748B]">التقرير غير موجود.</p>
                ) : (
                  <>
                    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                      <h2 className="text-[19px] font-bold text-[#202B3D]">{currentReport.title}</h2>
                      <StatusPill status={currentReport.status} />
                    </div>
                    <div className="grid gap-5 sm:grid-cols-3">
                      <InfoField
                        label="الفترة التدريبية"
                        value={`${formatDate(currentReport.from)} – ${formatDate(currentReport.to)}`}
                      />
                      <InfoField label="الساعات المنجزة" value={`${currentReport.hours} ساعة`} />
                      <InfoField label="تاريخ التسليم" value={formatDate(currentReport.submitted)} />
                    </div>
                    <h3 className="mt-8 text-[14px] font-bold text-[#202B3D]">المهام والمهارات المكتسبة</h3>
                    <p className="mt-4 text-[13px] leading-8 text-[#64748B]">{currentReport.tasks}</p>
                    <h3 className="mt-8 text-[14px] font-bold text-[#202B3D]">المرفقات</h3>
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[9px] border border-[#E8EDF4] bg-[#F8FAFC] p-4">
                      <span className="text-[12px] text-[#103B9B]">
                        <span dir="auto">{currentReport.file || "لا يوجد مرفق"}</span>{" "}
                        <span className="text-[#94A3B8]">· {currentReport.size || "—"} · pdf</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => downloadReport(currentReport)}
                        className="inline-flex h-[42px] cursor-pointer items-center gap-2 rounded-[9px] border border-[#DCE3ED] bg-white px-5 text-[12px] font-bold text-[#103B9B] transition hover:-translate-y-px hover:bg-[#F0F4FF] hover:shadow-[0_5px_14px_rgba(9,55,154,.10)]"
                      >
                        <Download size={15} />
                        تحميل المرفق
                      </button>
                    </div>
                    {currentReport.review && (
                      <div className="mt-6 rounded-[9px] bg-[#D5F8E8] p-5 text-[#087B56]">
                        <h3 className="text-[13px] font-bold">مراجعة المشرف</h3>
                        <p className="mt-2 text-[12px] leading-7">{currentReport.review}</p>
                      </div>
                    )}
                    <div className="mt-6 flex justify-start">
                      <button
                        type="button"
                        onClick={backToTraining}
                        className="inline-flex h-[43px] cursor-pointer items-center gap-2 rounded-[9px] border border-[#DCE3ED] bg-white px-5 text-[12px] font-bold text-[#103B9B] transition hover:-translate-y-px hover:bg-[#F0F4FF] hover:shadow-[0_5px_14px_rgba(9,55,154,.10)]"
                      >
                        العودة إلى التقارير
                      </button>
                    </div>
                  </>
                )}
              </section>
            ) : !training && (applicationState.loading || liveState.loading) ? (
              <section
                className="min-h-[360px] animate-pulse rounded-[12px] border border-[#E1E6ED] bg-white"
                aria-busy="true"
              />
            ) : !training && isWorkshopCourse ? (
              <section className="flex min-h-[380px] flex-col items-center justify-center rounded-[12px] border border-[#E1E6ED] bg-white p-8 text-center">
                <div className="mb-5 flex h-[72px] w-[72px] items-center justify-center rounded-full bg-[#EEF3FF] text-[#103B9B]">
                  <ClipboardList size={32} strokeWidth={1.8} />
                </div>
                <h2 className="text-[20px] font-bold text-[#202B3D]">مساقك هذا الفصل: ورشة هندسية</h2>
                <p className="mt-3 max-w-lg text-[13px] leading-7 text-[#8993A2]">
                  تنظّم الكلية الورشة الهندسية لتخصصك، ويُسجَّل فيها طلاب المساق تلقائياً. لا تحتاج للتقدم على فرص تدريب أو
                  رفع استمارة؛ ستظهر هنا تفاصيل ورشتك فور نشرها، ويقيّمك المشرف الأكاديمي في نهايتها.
                </p>
              </section>
            ) : !training ? (
              <section className="flex min-h-[380px] flex-col items-center justify-center rounded-[12px] border border-[#E1E6ED] bg-white p-8 text-center">
                <div
                  className={`mb-5 flex h-[72px] w-[72px] items-center justify-center rounded-full ${requestStage === "closed" ? "bg-rose-50 text-rose-600" : "bg-[#EEF3FF] text-[#103B9B]"}`}
                >
                  {requestStage === "review" ? (
                    <Hourglass size={32} strokeWidth={1.8} />
                  ) : requestStage === "closed" ? (
                    <XCircle size={32} strokeWidth={1.8} />
                  ) : (
                    <BriefcaseBusiness size={32} strokeWidth={1.8} />
                  )}
                </div>
                <h2 className="text-[20px] font-bold text-[#202B3D]">
                  {requestStage === "review"
                    ? "طلبك قيد المراجعة"
                    : requestStage === "closed"
                      ? "لا يوجد تدريب نشط حالياً"
                      : requestStage === "draft"
                        ? "لم تُكمل طلب التدريب بعد"
                        : "لم تتقدم لأي فرصة تدريب بعد"}
                </h2>
                <p className="mt-3 max-w-md text-[13px] leading-7 text-[#8993A2]">
                  {requestStage === "review"
                    ? `قدّمت على «${myApplication.opportunityTitle}» لدى ${myApplication.organizationName}. ستظهر هنا متابعة تدريبك فور قبول طلبك.`
                    : requestStage === "closed"
                      ? "طلبك السابق لم يُقبل أو تم سحبه. تصفّح الفرص المتاحة لتخصصك وقدّم على فرصة جديدة."
                      : "اختر فرصة تدريب تناسب تخصصك وقدّم عليها. بعد قبول طلبك ستتابع من هنا حضورك واستمارتك وتقييمك."}
                </p>
                {requestStage === "none" && (
                  <ol className="mt-6 grid w-full max-w-xl grid-cols-1 gap-3 text-right sm:grid-cols-3">
                    {[
                      ["1", "تصفّح الفرص", "المتاحة لتخصصك"],
                      ["2", "قدّم طلبك", "وأرفق المستندات"],
                      ["3", "تابع تدريبك", "بعد قبول الجهة"],
                    ].map(([n, title, hint]) => (
                      <li key={n} className="flex items-center gap-3 rounded-[10px] bg-[#F8FAFC] p-3">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#103B9B] text-[12px] font-bold text-white">
                          {n}
                        </span>
                        <span>
                          <b className="block text-[12px] text-[#202B3D]">{title}</b>
                          <span className="text-[11px] text-[#7A8494]">{hint}</span>
                        </span>
                      </li>
                    ))}
                  </ol>
                )}
                <div className="mt-6 flex flex-wrap justify-center gap-3">
                  {requestStage !== "review" && (
                    <button
                      data-tadreeb-motion="button"
                      type="button"
                      onClick={() => navigate("/student/opportunities")}
                      className="inline-flex h-[46px] cursor-pointer items-center justify-center gap-2 rounded-[10px] bg-[#103B9B] px-6 text-[13px] font-bold text-white transition-all duration-200 hover:-translate-y-px hover:bg-[#0B3286] hover:shadow-[0_6px_16px_rgba(9,55,154,.22)]"
                    >
                      <Search size={16} />
                      {requestStage === "draft" ? "إكمال التقديم على فرصة" : "التقدم لفرصة تدريب"}
                    </button>
                  )}
                  {requestStage !== "none" && (
                    <button
                      data-tadreeb-motion="button"
                      type="button"
                      onClick={() => navigate("/student/applications")}
                      className="inline-flex h-[46px] cursor-pointer items-center justify-center rounded-[10px] border border-[#103B9B] bg-white px-6 text-[13px] font-semibold text-[#103B9B] transition-all duration-200 hover:-translate-y-px hover:bg-[#F0F4FF]"
                    >
                      عرض حالة طلبي
                    </button>
                  )}
                </div>
              </section>
            ) : notStarted ? (
              <div className="space-y-5">
                <section className="flex flex-wrap items-center justify-between gap-5 rounded-[12px] border border-[#C9D7F2] bg-gradient-to-l from-[#EEF3FF] to-white p-5 sm:p-6">
                  <div className="flex min-w-0 items-start gap-4">
                    <span className="flex h-[54px] w-[54px] shrink-0 items-center justify-center rounded-full bg-[#103B9B] text-white">
                      <CheckCircle2 size={27} />
                    </span>
                    <div className="min-w-0">
                      <h2 className="text-[19px] font-bold text-[#172033]">
                        {training.isWorkshopCourse
                          ? "أنت مسجل في الورشة الهندسية — لم تبدأ بعد"
                          : training.isExternal
                            ? "تم اعتماد تدريبك الخارجي — لم يبدأ بعد"
                            : "تم قبولك — تدريبك لم يبدأ بعد"}
                      </h2>
                      <p className="mt-1 text-[13px] leading-7 text-[#64748B]">
                        {training.isWorkshopCourse
                          ? "سُجّلت تلقائياً في ورشة تخصصك. احضر في موعدها، ويقيّمك المشرف الأكاديمي في نهاية الورشة."
                          : training.isExternal
                            ? "اعتمدت الإدارة فرصة التدريب التي اقترحتها. ستُفتح متابعة التدريب ورفع الاستمارة والتقييم تلقائياً في موعد البدء الذي حددته."
                            : "ستُفتح متابعة الحضور ورفع الاستمارة والتقييم فور بدء التدريب أو عند تأكيد جهة التدريب حضورك."}
                      </p>
                    </div>
                  </div>
                  {daysLabel && (
                    <div className="rounded-[12px] border border-[#C9D7F2] bg-white px-6 py-3 text-center shadow-sm">
                      <p className="text-[11px] text-[#7A8494]">موعد البدء</p>
                      <p className="text-[22px] font-bold leading-9 text-[#103B9B]">{daysLabel}</p>
                      <p className="text-[11px] text-[#64748B]">{formatDate(training.startDate)}</p>
                    </div>
                  )}
                </section>

                <section className="rounded-[12px] border border-[#E1E6ED] bg-white p-5 sm:p-6">
                  <h3 className="mb-4 text-[15px] font-bold text-[#263244]">
                    {training.isWorkshopCourse ? "بيانات الورشة" : "بيانات تدريبك"}
                  </h3>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {[
                      [
                        BriefcaseBusiness,
                        training.isWorkshopCourse ? "الورشة" : "جهة التدريب",
                        training.isWorkshopCourse ? training.opportunity : organization,
                      ],
                      [
                        MapPin,
                        "الموقع",
                        training.location && training.location !== "—" ? training.location : "يُحدَّد لاحقاً",
                      ],
                      [
                        UserRound,
                        training.isWorkshopCourse ? "المدرب" : "المشرف الميداني",
                        training.supervisor || "يُحدَّد لاحقاً",
                      ],
                      [
                        CalendarDays,
                        "فترة التدريب",
                        training.startDate
                          ? `${formatDate(training.startDate)} – ${formatDate(training.endDate)}`
                          : "تُحدَّد لاحقاً",
                      ],
                    ].map(([Icon, label, value]) => (
                      <div key={label} className="flex min-w-0 items-start gap-3 rounded-[10px] bg-[#F8FAFC] p-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#EEF3FF] text-[#103B9B]">
                          <Icon size={17} />
                        </span>
                        <div className="min-w-0">
                          <p className="text-[11px] text-[#7A8494]">{label}</p>
                          <p className="mt-0.5 break-words text-[13px] font-bold text-[#202B3D]">{value}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                <div className={`grid grid-cols-1 gap-5 ${training.isExternal ? "lg:grid-cols-[1.3fr_1fr]" : ""}`}>
                  <section className="rounded-[12px] border border-[#E1E6ED] bg-white p-5 sm:p-6">
                    <h3 className="mb-4 text-[15px] font-bold text-[#263244]">استعد ليومك الأول</h3>
                    <ol className="space-y-3">
                      {(training.isWorkshopCourse
                        ? [
                            "تأكّد من موعد الورشة ومكانها" +
                              (training.workshopSchedule ? ` (${training.workshopSchedule})` : "") +
                              ".",
                            "احضر جميع لقاءات الورشة والتزم بتعليمات المدرب والسلامة المهنية.",
                            "في نهاية الورشة يقيّمك المشرف الأكاديمي بعلامة من 100، وتظهر نتيجتك هنا وتصدر شهادتك.",
                          ]
                        : training.isExternal
                          ? [
                              "تواصل مع جهة التدريب وتأكّد من موعد ومكان الحضور.",
                              `حمّل استمارة التقييم الورقية (${plan.codes.join(" و ")}) واطبعها.`,
                              "سلّم الاستمارة للمشرف الميداني في أول يوم تدريب.",
                              "بعد بدء التدريب ارفع الاستمارة الموقّعة والمختومة من هذه الصفحة ليقيّمك المشرف الأكاديمي عليها.",
                            ]
                          : [
                              "تواصل مع جهة التدريب وتأكّد من موعد ومكان الحضور.",
                              "احضر في موعد البدء والتزم بساعات التدريب ومهام المشرف الميداني.",
                              "في نهاية التدريب ترسل جهة التدريب استمارة تقييمك، ويعتمد المشرف الأكاديمي نتيجتك وتصدر شهادتك.",
                            ]
                      ).map((step, index) => (
                        <li key={step} className="flex items-start gap-3 text-[13px] leading-6 text-[#475569]">
                          <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#EEF3FF] text-[11px] font-bold text-[#103B9B]">
                            {index + 1}
                          </span>
                          {step}
                        </li>
                      ))}
                    </ol>
                    {!training.isExternal && (
                      <button
                        type="button"
                        onClick={() => navigate(contactLink())}
                        className="mt-5 inline-flex h-[42px] items-center justify-center gap-2 rounded-[9px] border border-[#103B9B] bg-white px-5 text-[12px] font-semibold text-[#103B9B] transition hover:bg-[#F0F4FF]"
                      >
                        <Mail size={15} />
                        {contactLabel}
                      </button>
                    )}
                  </section>
                  {training.isExternal && (
                    <section className="rounded-[12px] border border-[#E1E6ED] bg-white p-5 sm:p-6">
                      <h3 className="text-[15px] font-bold text-[#263244]">استمارة التقييم</h3>
                      <p className="mt-1 text-[12px] leading-6 text-[#7A8494]">
                        يمكنك تحميلها وطباعتها من الآن، ويُفتح رفعها بعد بدء التدريب.
                      </p>
                      <div className="mt-4 space-y-2">
                        {plan.codes.map((code) => (
                          <div
                            key={code}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] bg-[#F8FAFC] px-3 py-2"
                          >
                            <span className="text-[13px] font-bold text-[#263244]">{code}</span>
                            <span className="flex gap-2">
                              <button
                                type="button"
                                onClick={() => downloadForm(code)}
                                className="inline-flex h-[34px] items-center gap-1.5 rounded-[8px] bg-[#103B9B] px-3 text-[11px] font-bold text-white hover:bg-[#0B3286]"
                              >
                                <Download size={14} />
                                تحميل
                              </button>
                              <button
                                type="button"
                                onClick={() => printForm(code)}
                                className="inline-flex h-[34px] items-center gap-1.5 rounded-[8px] border border-[#103B9B] bg-white px-3 text-[11px] font-bold text-[#103B9B] hover:bg-[#F0F4FF]"
                              >
                                <Printer size={14} />
                                طباعة
                              </button>
                            </span>
                          </div>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => navigate(contactLink())}
                        className="mt-4 inline-flex h-[42px] w-full items-center justify-center gap-2 rounded-[9px] border border-[#103B9B] bg-white text-[12px] font-semibold text-[#103B9B] transition hover:bg-[#F0F4FF]"
                      >
                        <Mail size={15} />
                        {contactLabel}
                      </button>
                    </section>
                  )}
                </div>
              </div>
            ) : (
              <>
                {finished && passed !== false && (
                  <section className="mb-5 flex flex-wrap items-center justify-between gap-4 rounded-[11px] border border-[#9BE5C2] bg-[#D5F8E8] px-5 py-4 text-[#087B56]">
                    <div className="flex min-w-0 items-start gap-3">
                      <Award size={23} className="mt-1 shrink-0" />
                      <div>
                        <h2 className="text-[15px] font-bold">اكتمل تدريبك بنجاح</h2>
                        <p className="mt-1 text-[12px] leading-6">
                          {isWorkshopCourse
                            ? "قيّمك المشرف الأكاديمي في الورشة الهندسية"
                            : evaluation?.by === "admin"
                              ? "اعتمد المشرف الأكاديمي الاستمارة والنتيجة"
                              : "قيّمتك جهة التدريب واعتمدت نتيجتك"}
                          ؛ شهادتك جاهزة للاستعراض والتحميل.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate("/student/certificate")}
                      className="inline-flex h-[42px] cursor-pointer items-center gap-2 rounded-[9px] bg-[#103B9B] px-5 text-[12px] font-bold text-white transition hover:-translate-y-px hover:bg-[#0B3286] hover:shadow-[0_6px_16px_rgba(9,55,154,.20)]"
                    >
                      عرض الشهادة
                      <ArrowRight size={15} className="rotate-180" />
                    </button>
                  </section>
                )}
                {finished && passed === false && (
                  <section className="mb-5 flex items-start gap-3 rounded-[11px] border border-rose-200 bg-rose-50 px-5 py-4 text-rose-800">
                    <XCircle size={23} className="mt-1 shrink-0" />
                    <div>
                      <h2 className="text-[15px] font-bold">انتهى تدريبك — لم تجتز التقييم</h2>
                      <p className="mt-1 text-[12px] leading-6">
                        لم تصدر شهادة إنجاز التدريب. راجع ملاحظات{" "}
                        {evaluation?.by === "admin" ? "المشرف الأكاديمي" : "جهة التدريب"} أدناه، وتواصل مع إدارة التدريب
                        الميداني لمعرفة الخطوات التالية.
                      </p>
                    </div>
                  </section>
                )}

                <section className="mb-5 rounded-[12px] border border-[#E1E6ED] bg-white px-5 py-5 sm:px-6">
                  <div className="grid items-center gap-5 sm:grid-cols-2 lg:grid-cols-[1.1fr_1fr_.8fr_1.2fr_auto_auto]">
                    <InfoField
                      label={isWorkshopCourse ? "الورشة" : "الجهة"}
                      value={isWorkshopCourse ? training?.opportunity : organization}
                    />
                    <InfoField label="التخصص" value={specialty} />
                    <InfoField label="المادة" value={courseName} />
                    <InfoField
                      label="فترة التدريب"
                      value={
                        training?.startDate
                          ? `${formatDate(training.startDate)} – ${formatDate(training.endDate)}`
                          : "—"
                      }
                    />
                    <div>
                      <p className="mb-2 text-[11px] text-[#7A8494]">حالة التدريب</p>
                      <span
                        className={`inline-flex items-center gap-1 rounded-lg px-3 py-2 text-[11px] font-bold ${finished ? "bg-emerald-100 text-emerald-700" : "bg-cyan-50 text-cyan-700"}`}
                      >
                        {finished ? <Check size={13} /> : <Clock3 size={13} />}
                        {finished ? "منتهٍ" : "جارٍ"}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate(contactLink())}
                      className="inline-flex h-[42px] cursor-pointer items-center justify-center gap-2 rounded-[9px] border border-[#103B9B] bg-white px-4 text-[12px] font-semibold text-[#103B9B] transition hover:-translate-y-px hover:bg-[#F0F4FF] hover:shadow-[0_5px_14px_rgba(9,55,154,.10)]"
                    >
                      <Mail size={15} />
                      {contactLabel}
                    </button>
                  </div>
                </section>

                {(() => {
                  const tabs = finished ? [["evaluation", "التقييم"]] : trainingTabs;
                  const currentTab = tabs.some(([key]) => key === activeTab) ? activeTab : tabs[0][0];
                  return (
                    <>
                      {tabs.length > 1 ? (
                        <div className="mb-5 flex w-fit max-w-full gap-1 rounded-[11px] border border-[#E1E6ED] bg-white p-1">
                          {tabs.map(([key, label]) => (
                            <button
                              key={key}
                              type="button"
                              onClick={() => setTab(key)}
                              className={`min-h-[43px] cursor-pointer border-b-[3px] px-5 text-[12px] transition ${currentTab === key ? "border-[#103B9B] font-bold text-[#103B9B]" : "border-transparent text-[#7A8494] hover:text-[#103B9B]"}`}
                            >
                              {label}
                            </button>
                          ))}
                        </div>
                      ) : (
                        <h2 className="mb-4 text-[16px] font-bold text-[#263244]">
                          {finished ? "النتيجة النهائية" : `التقييم — ${evaluatorName}`}
                        </h2>
                      )}

                      {currentTab === "questionnaire" && !isWorkshop && (
                        <section>
                          <h2 className="text-[16px] font-bold text-[#263244]">استمارة التقييم الورقية</h2>
                          <p className="mt-2 text-[12px] leading-6 text-[#7A8494]">
                            حمّل الاستمارة واطبعها، سلّمها للشركة لتعبئتها وتوقيعها وختمها، ثم ارفع النسخة الموقّعة
                            للمراجعة.
                          </p>
                          {plan.stages ? (
                            <p className="mt-3 rounded-[9px] bg-[#EEF2FF] px-4 py-3 text-[12px] text-[#103B9B]">
                              <Info size={14} className="ml-1 inline" />
                              مادتك على مرحلتين ({plan.codes.join(" و ")})، ولكل مرحلة استمارة مستقلة. ارفع كل استمارة
                              من تبويب «التقييم».
                            </p>
                          ) : (
                            <div className="mt-4 flex flex-wrap gap-2">
                              <button
                                type="button"
                                onClick={() => downloadForm(plan.codes[0])}
                                className="inline-flex h-[36px] items-center gap-2 rounded-full bg-[#103B9B] px-4 text-[12px] font-bold text-white transition hover:bg-[#0B3286]"
                              >
                                <Download size={15} />
                                تحميل الاستمارة
                              </button>
                              <button
                                type="button"
                                onClick={() => printForm(plan.codes[0])}
                                className="inline-flex h-[36px] items-center gap-2 rounded-full border border-[#103B9B] bg-white px-4 text-[12px] font-bold text-[#103B9B] transition hover:bg-[#F0F4FF]"
                              >
                                <Printer size={15} />
                                طباعة الاستمارة
                              </button>
                            </div>
                          )}
                          {!plan.stages && (
                            <>
                              <label
                                htmlFor="training-questionnaire-file"
                                {...dropProps}
                                className={`mt-4 flex min-h-[208px] cursor-pointer flex-col items-center justify-center rounded-[11px] border-2 border-dashed px-5 py-8 text-center transition ${dragging ? "border-[#103B9B] bg-[#EEF3FF]" : "border-[#9CA8B8] bg-transparent hover:border-[#103B9B] hover:bg-[#F8FAFF]"}`}
                              >
                                <span className="mb-4 flex h-[49px] w-[49px] items-center justify-center rounded-[12px] bg-[#EEF3FF] text-[#103B9B]">
                                  <UploadCloud size={27} />
                                </span>
                                <strong className="text-[13px] font-bold text-[#263244]">
                                  {dragging
                                    ? "أفلت الملف هنا"
                                    : selectedFile
                                      ? selectedFile.name
                                      : "اسحب الاستمارة الموقّعة والمختومة هنا أو اخترها من جهازك"}
                                </strong>
                                <span className="mt-2 text-[11px] text-[#7A8494]">PDF · حتى 10 MB</span>
                                <input
                                  ref={fileInput}
                                  id="training-questionnaire-file"
                                  type="file"
                                  accept=".pdf,application/pdf"
                                  className="sr-only"
                                  onChange={(event) => {
                                    handleChooseFile(event.target.files?.[0]);
                                    event.target.value = "";
                                  }}
                                />
                              </label>
                              {error && (
                                <p role="alert" className="mt-3 text-[12px] text-rose-700">
                                  {error}
                                </p>
                              )}
                              {notice && (
                                <p role="status" className="mt-3 text-[12px] text-emerald-700">
                                  {notice}
                                </p>
                              )}
                              <div className="mt-4 flex justify-start">
                                <button
                                  type="button"
                                  disabled={uploading || !selectedFile}
                                  onClick={handleUpload}
                                  className="inline-flex h-[43px] cursor-pointer items-center gap-2 rounded-[10px] bg-[#103B9B] px-6 text-[12px] font-bold text-white transition hover:-translate-y-px hover:bg-[#0B3286] hover:shadow-[0_6px_16px_rgba(9,55,154,.20)] disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                  <UploadCloud size={15} />
                                  {uploading ? "جارٍ الرفع..." : "رفع الاستمارة الموقّعة"}
                                </button>
                              </div>
                              {questionnaire && (
                                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[11px] border border-[#E1E6ED] bg-white px-5 py-3">
                                  <div className="flex min-w-0 items-center gap-3">
                                    <span className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-[10px] bg-[#EEF3FF] text-[#103B9B]">
                                      <FileText size={22} />
                                    </span>
                                    <div className="min-w-0">
                                      <p className="break-all text-[12px] font-bold text-[#263244]">
                                        <span dir="auto">{questionnaire.name}</span>{" "}
                                        <span
                                          className={`font-semibold ${questionnaire.status === "approved" ? "text-[#087B56]" : questionnaire.status === "returned" ? "text-rose-600" : "text-[#B7791F]"}`}
                                        >
                                          ·{" "}
                                          {questionnaire.status === "approved"
                                            ? "معتمدة"
                                            : questionnaire.status === "returned"
                                              ? "أُعيدت للتعديل"
                                              : "بانتظار مراجعة المشرف"}
                                        </span>
                                      </p>
                                      {questionnaire.status === "returned" && (
                                        <p className="mt-1 text-[11px] leading-5 text-rose-600">
                                          سبب الإعادة: {questionnaire.returnNote}. ارفع نسخة صحيحة بدلاً منها.
                                        </p>
                                      )}
                                      <p className="mt-1 text-[10px] text-[#8993A2]">
                                        {formatSize(questionnaire.size) || questionnaire.sizeLabel}
                                      </p>
                                    </div>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={removeQuestionnaire}
                                    aria-label="حذف الاستمارة"
                                    className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-rose-600 transition hover:bg-rose-50"
                                  >
                                    <Trash2 size={17} />
                                  </button>
                                </div>
                              )}
                            </>
                          )}
                        </section>
                      )}

                      {currentTab === "evaluation" && plan.stages && (
                        <section>
                          <p className="mb-5 text-[12px] leading-7 text-[#7A8494]">
                            {isExternal
                              ? "لكل مرحلة استمارة ونتيجة مستقلتان (ناجح / راسب)."
                              : "لكل مرحلة نتيجة مستقلة (ناجح / راسب) يعتمدها المشرف الأكاديمي."}{" "}
                            {plan.credit}.
                          </p>
                          <input
                            ref={stageInput}
                            type="file"
                            accept=".pdf,application/pdf"
                            className="sr-only"
                            onChange={(event) => {
                              uploadStage(event.target.files?.[0]);
                              event.target.value = "";
                            }}
                          />
                          <div className="grid gap-4 md:grid-cols-2">
                            {plan.stages.map(({ code, label }) => {
                              const result = stageResult(code);
                              return (
                                <article
                                  key={code}
                                  className="rounded-[12px] border border-[#E1E6ED] bg-white p-5 sm:p-6"
                                >
                                  <div className="flex flex-wrap items-center gap-3">
                                    <h3 className="text-[16px] font-bold text-[#263244]">{code}</h3>
                                    <span
                                      className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-[11px] font-bold ${result.tone}`}
                                    >
                                      {result.label === "ناجح" && <Check size={13} />}
                                      {result.label}
                                    </span>
                                  </div>
                                  <p className="mt-3 text-[12px] text-[#7A8494]">
                                    {label} · ساعة معتمدة · {result.note}
                                  </p>
                                  {isExternal && (
                                    <p className="mt-3 break-all text-[12px] text-[#263244]">
                                      الاستمارة المرفوعة: <span dir="auto">{stageForms[code]?.name || "—"}</span>
                                    </p>
                                  )}
                                  {isExternal && !finished && (
                                    <div className="mt-5 flex flex-wrap gap-2">
                                      <button
                                        type="button"
                                        onClick={() => downloadForm(code)}
                                        className="inline-flex h-[40px] items-center gap-2 rounded-[9px] bg-[#103B9B] px-4 text-[12px] font-bold text-white transition hover:bg-[#0B3286]"
                                      >
                                        <Download size={15} />
                                        تحميل
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => printForm(code)}
                                        className="inline-flex h-[40px] items-center gap-2 rounded-[9px] border border-[#103B9B] bg-white px-4 text-[12px] font-bold text-[#103B9B] transition hover:bg-[#F0F4FF]"
                                      >
                                        <Printer size={15} />
                                        طباعة
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setStageTarget(code);
                                          requestAnimationFrame(() => stageInput.current?.click());
                                        }}
                                        className="inline-flex h-[40px] items-center gap-2 rounded-[9px] bg-[#103B9B] px-4 text-[12px] font-bold text-white transition hover:bg-[#0B3286]"
                                      >
                                        <UploadCloud size={15} />
                                        {stageForms[code] ? "استبدال الاستمارة" : "رفع الاستمارة"}
                                      </button>
                                    </div>
                                  )}
                                </article>
                              );
                            })}
                          </div>
                          {error && (
                            <p role="alert" className="mt-3 text-[12px] text-rose-700">
                              {error}
                            </p>
                          )}
                          {notice && (
                            <p role="status" className="mt-3 text-[12px] text-emerald-700">
                              {notice}
                            </p>
                          )}
                          {!finished && (
                            <div className="mt-5 flex items-start gap-2 rounded-[9px] bg-[#EEF2FF] px-5 py-3 text-[12px] leading-7 text-[#103B9B]">
                              <Info size={15} className="mt-1.5 shrink-0" />
                              {isExternal
                                ? "عبّئ الاستمارة لدى الشركة ثم ارفعها بعد توقيعها وختمها. يعتمد المشرف الأكاديمي نتيجة كل مرحلة على حدة."
                                : "في نهاية التدريب ترسل جهة التدريب استمارة تقييمك، ويعتمد المشرف الأكاديمي نتيجة كل مرحلة."}
                            </div>
                          )}
                          {evaluation?.note && (
                            <p className="mt-4 rounded-[9px] bg-[#F8FAFC] px-4 py-3 text-[12px] leading-7 text-[#475569]">
                              ملاحظات {evaluation.by === "admin" ? "المشرف الأكاديمي" : "جهة التدريب"}:{" "}
                              {evaluation.note}
                            </p>
                          )}
                        </section>
                      )}

                      {currentTab === "evaluation" && !plan.stages && (
                        <section>
                          <p className="mb-5 text-[12px] leading-7 text-[#7A8494]">
                            {courseName} · {plan.credit} ·{" "}
                            {evaluationKind === "pass"
                              ? isExternal
                                ? "النتيجة ناجح أو راسب في الاستمارة الورقية."
                                : "النتيجة ناجح أو راسب يعتمدها المشرف الأكاديمي من استمارة جهة التدريب."
                              : isExternal
                                ? "علامة من 100 في الاستمارة الورقية."
                                : isWorkshopCourse
                                  ? "علامة من 100 يضعها المشرف الأكاديمي في نهاية الورشة."
                                  : "علامة من 100 يعتمدها المشرف الأكاديمي من استمارة جهة التدريب."}
                          </p>
                          {!evaluation ? (
                            <div className="max-w-[530px] rounded-[11px] border border-[#E1E6ED] bg-white px-5 py-10 text-center">
                              <Clock3 size={27} className="mx-auto text-[#94A3B8]" />
                              <h3
                                className={`mt-3 text-[14px] font-bold ${questionnaire?.status === "returned" ? "text-rose-600" : "text-[#263244]"}`}
                              >
                                {isWorkshopCourse
                                  ? "بانتظار تقييم المشرف الأكاديمي"
                                  : !isExternal
                                    ? "بانتظار استمارة التقييم من جهة التدريب"
                                    : questionnaire?.status === "returned"
                                      ? "أُعيدت استمارتك للتعديل"
                                      : questionnaire
                                        ? "الاستمارة قيد مراجعة المشرف"
                                        : "بانتظار رفع الاستمارة الموقّعة"}
                              </h3>
                              <p className="mt-2 text-[12px] text-[#8993A2]">
                                {isWorkshopCourse
                                  ? "يقيّمك المشرف الأكاديمي في نهاية الورشة بعلامة من 100، وتظهر نتيجتك هنا مع شهادتك."
                                  : !isExternal
                                    ? "في نهاية التدريب ترسل جهة التدريب استمارة تقييمك للكلية، ويراجعها المشرف الأكاديمي ويعتمد نتيجتك، فتظهر هنا مع شهادتك."
                                    : questionnaire?.status === "returned"
                                      ? `السبب: ${questionnaire.returnNote}. ارفع نسخة صحيحة من تبويب «رفع الاستمارة».`
                                      : questionnaire
                                        ? "ستظهر النتيجة هنا بعد أن يعتمدها المشرف الأكاديمي."
                                        : "ارفع الاستمارة الموقّعة والمختومة من تبويب «رفع الاستمارة»، وستظهر النتيجة هنا بعد اعتمادها."}
                              </p>
                              {isExternal && (!questionnaire || questionnaire.status === "returned") && (
                                <button
                                  type="button"
                                  onClick={() => setTab("questionnaire")}
                                  className="mt-4 inline-flex h-[40px] items-center rounded-[9px] border border-[#103B9B] px-4 text-[12px] font-bold text-[#103B9B] hover:bg-[#F0F4FF]"
                                >
                                  الذهاب لرفع الاستمارة
                                </button>
                              )}
                            </div>
                          ) : evaluationKind === "pass" ? (
                            <div className="max-w-[530px] rounded-[11px] border border-[#E1E6ED] bg-white p-6">
                              <div className="flex flex-wrap items-center gap-3">
                                <h3 className="text-[16px] font-bold text-[#263244]">{courseName}</h3>
                                <span
                                  className={`inline-flex items-center gap-1 rounded-lg px-4 py-2 text-[11px] font-bold ${evaluationResult === "راسب" ? "bg-rose-100 text-rose-700" : "bg-emerald-100 text-emerald-700"}`}
                                >
                                  {evaluationResult === "راسب" ? <X size={13} /> : <Check size={13} />}
                                  {evaluationResult || "تم التقييم"}
                                </span>
                              </div>
                              <p className="mt-4 text-[12px] text-[#7A8494]">
                                {isWorkshopCourse
                                  ? "النتيجة التي وضعها المشرف الأكاديمي في نهاية الورشة."
                                  : evaluation.by === "admin"
                                    ? "النتيجة المسجلة في الاستمارة الورقية الموقّعة والمختومة."
                                    : "النتيجة المعتمدة من استمارة التقييم."}
                              </p>
                              <span className="mt-4 inline-flex items-center gap-1 rounded-lg bg-emerald-100 px-3 py-2 text-[11px] font-bold text-emerald-700">
                                <Check size={12} />
                                {evaluatorLabel(evaluation)}
                              </span>
                              {evaluation.note && (
                                <p className="mt-4 text-[12px] leading-7 text-[#475569]">
                                  الملاحظات: {evaluation.note}
                                </p>
                              )}
                            </div>
                          ) : (
                            <div className="max-w-[530px] rounded-[11px] border border-[#E1E6ED] bg-white p-5 sm:p-6">
                              <div className="flex flex-wrap items-baseline gap-2">
                                <h3 className="text-[16px] font-bold text-[#263244]">{courseName}</h3>
                                {evaluationScore !== null && (
                                  <p className="text-[12px] text-[#7A8494]">
                                    <span className="mx-1">100 /</span>
                                    <strong
                                      className={`text-[27px] ${passed === false ? "text-rose-600" : "text-[#103B9B]"}`}
                                    >
                                      {evaluationScore}
                                    </strong>
                                  </p>
                                )}
                                {passed !== null && (
                                  <span
                                    className={`rounded-lg px-3 py-1 text-[11px] font-bold ${passed ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-700"}`}
                                  >
                                    {passed ? "ناجح" : "راسب"}
                                  </span>
                                )}
                              </div>
                              {evaluationScore !== null && (
                                <div className="mt-5 h-[8px] overflow-hidden rounded-full bg-[#E6EAF0]">
                                  <div
                                    className={`h-full rounded-full ${passed === false ? "bg-rose-500" : "bg-[#103B9B]"}`}
                                    style={{ width: `${evaluationScore}%` }}
                                  />
                                </div>
                              )}
                              <p className="mt-5 text-[12px] text-[#7A8494]">
                                {evaluationScore === null
                                  ? "تم تسجيل التقييم، ولم تُسجّل علامة رقمية للعرض."
                                  : isWorkshopCourse
                                    ? "العلامة التي وضعها المشرف الأكاديمي في نهاية الورشة."
                                    : evaluation.by === "admin"
                                      ? "العلامة المسجلة في الاستمارة الورقية الموقّعة والمختومة."
                                      : "العلامة المعتمدة من استمارة التقييم."}
                              </p>
                              {evaluationScore !== null && (
                                <span className="mt-4 inline-flex items-center gap-1 rounded-lg bg-emerald-100 px-3 py-2 text-[11px] font-bold text-emerald-700">
                                  <Check size={12} />
                                  {evaluatorLabel(evaluation)}
                                </span>
                              )}
                              {evaluation.note && (
                                <p className="mt-4 text-[12px] leading-7 text-[#475569]">
                                  الملاحظات: {evaluation.note}
                                </p>
                              )}
                            </div>
                          )}
                        </section>
                      )}
                    </>
                  );
                })()}
              </>
            )}
            <AcademicFooter audience="student" />
          </div>
        </main>
      </div>
    </div>
  );
}
