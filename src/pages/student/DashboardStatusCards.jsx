import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Award,
  BriefcaseBusiness,
  CalendarClock,
  CheckCircle2,
  ChevronLeft,
  ClipboardList,
  Compass,
  Hourglass,
  Mail,
  Search,
  XCircle,
} from "lucide-react";
import { subscribeChat, unreadChatCount } from "../../services/chatStore";
import { evaluationPassed } from "../../services/trainingEvaluation";
import { studentWorkshopProfile } from "../../services/engineeringWorkshops";
import { getCurrentUser } from "../../api/auth";

const TONES = {
  success: { text: "#047857", soft: "#ECFDF3" },
  danger: { text: "#B42318", soft: "#FEF3F2" },
  warning: { text: "#B54708", soft: "#FFF6E5" },
  info: { text: "#103B9B", soft: "#EAF0FC" },
  sky: { text: "#0369A1", soft: "#E0F2FE" },
  neutral: { text: "#475569", soft: "#F1F5F9" },
};

const where = (item) => [item?.organization || item?.organizationName, item?.opportunity || item?.opportunityTitle];
const joinLine = (parts) => parts.filter(Boolean).join(" · ");

/** Where the student is in their training, and the one thing to do next. */
function stageOf(training, application, workshopStudent) {
  if (training?.status === "completed") {
    const passed = evaluationPassed(training.evaluation);
    if (passed === false)
      return {
        label: "مكتمل — لم يجتز",
        tone: "danger",
        Icon: XCircle,
        action: ["تفاصيل النتيجة", "/student/training-profile", ClipboardList],
      };
    return {
      label: passed ? "مكتمل — ناجح" : "مكتمل",
      tone: "success",
      Icon: CheckCircle2,
      action: passed
        ? ["عرض الشهادة", "/student/certificate", Award]
        : ["تدريبي", "/student/training-profile", BriefcaseBusiness],
    };
  }
  if (training?.status === "active") {
    const awaitingGrade = ["submitted", "approved"].includes(training.providerFormStatus);
    return awaitingGrade
      ? {
          label: "بانتظار تقييم المشرف الأكاديمي",
          tone: "warning",
          Icon: Hourglass,
          action: ["تدريبي", "/student/training-profile", BriefcaseBusiness],
        }
      : {
          label: "جارٍ",
          tone: "info",
          Icon: BriefcaseBusiness,
          action: ["تدريبي", "/student/training-profile", BriefcaseBusiness],
        };
  }
  if (training) {
    return {
      label: training.startDate ? `مقبول — يبدأ ${training.startDate}` : "مقبول — لم يبدأ",
      tone: "sky",
      Icon: CalendarClock,
      action: ["تدريبي", "/student/training-profile", BriefcaseBusiness],
    };
  }
  // Engineering-workshop students are enrolled by the college and never apply: until the workshop of
  // their specialty is published they wait for its schedule.
  if (workshopStudent)
    return {
      label: "مسجّل في الورشة الهندسية",
      tone: "sky",
      Icon: CalendarClock,
      hint: "سيظهر موعد ورشتك هنا فور إعلانه من الكلية.",
      action: ["تدريبي", "/student/training-profile", BriefcaseBusiness],
    };
  if (application?.overallStatus === "pending")
    return {
      label: "طلبك قيد المراجعة",
      tone: "warning",
      Icon: Hourglass,
      action: ["متابعة طلبي", "/student/applications", ClipboardList],
    };
  if (application?.overallStatus === "rejected")
    return {
      label: "لم يُقبل طلبك",
      tone: "danger",
      Icon: XCircle,
      hint: "يمكنك التقديم على فرصة أخرى في تخصصك.",
      action: ["تصفح الفرص", "/student/opportunities", Search],
    };
  return {
    label: "لم تبدأ بعد",
    tone: "neutral",
    Icon: Compass,
    hint: "اختر فرصة تدريب في تخصصك وقدّم عليها.",
    action: ["تصفح الفرص", "/student/opportunities", Search],
  };
}

function applicationChip(training, application, workshopStudent) {
  if (workshopStudent || training?.isWorkshopCourse) return ["مسجّل", "success"];
  if (!application) return ["لم تقدّم", "neutral"];
  if (application.overallStatus === "accepted") return ["مقبول", "success"];
  if (application.overallStatus === "rejected") return ["مرفوض", "danger"];
  return ["قيد المراجعة", "warning"];
}

function certificateChip(training) {
  if (training?.status !== "completed") return ["بعد انتهاء التدريب", "neutral"];
  const passed = evaluationPassed(training.evaluation);
  if (passed) return ["جاهزة", "success"];
  if (passed === false) return ["لا تصدر", "danger"];
  return ["بانتظار النتيجة", "warning"];
}

function Chip({ label, tone }) {
  const { text, soft } = TONES[tone] || TONES.neutral;
  return (
    <span
      className="shrink-0 rounded-full px-3 py-1 text-[12px] font-semibold"
      style={{ color: text, background: soft }}
    >
      {label}
    </span>
  );
}

/** A small card beside the large one; the whole card opens its page. */
// All dashboard icons share the portal blue; colour is kept for the status words and chips only.
const ICON_STYLE = { background: "#EAF0FC", color: "#103B9B" };

function SideCard({ icon: Icon, title, detail, end, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full min-w-0 items-center gap-3 rounded-xl border border-[#E2E8F0] bg-white px-4 py-3 text-right transition hover:border-[#C8D5E7] hover:bg-[#F8FAFF]"
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg" style={ICON_STYLE}>
        <Icon size={20} aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[13px] font-semibold leading-6 text-[#172033] sm:text-[15px]">{title}</span>
        <span className="mt-0.5 block truncate text-[13px] leading-5 text-[#64748B]">{detail}</span>
      </span>
      {end}
      <ChevronLeft size={16} className="shrink-0 text-[#94A3B8]" aria-hidden="true" />
    </button>
  );
}

/**
 * The cards at the top of the student dashboard. They describe the student's own training (a student
 * has at most one), so they show its state in words instead of counts, and change with the stage.
 */
export default function DashboardStatusCards({ training, application, opportunitiesCount, specialization }) {
  const navigate = useNavigate();
  const [unread, setUnread] = useState(() => unreadChatCount());
  useEffect(() => subscribeChat(() => setUnread(unreadChatCount())), []);

  const user = getCurrentUser();
  const workshopStudent = Boolean(studentWorkshopProfile(user?.university_id || user?.username));
  const stage = stageOf(training, application, workshopStudent);
  const tone = TONES[stage.tone];
  const [actionLabel, actionPath, ActionIcon] = stage.action;
  const source = training || application;
  const [appLabel, appTone] = applicationChip(training, application, workshopStudent);
  // Before the student has an application (or after a rejection) the third card points at
  // the open opportunities; once they have one it becomes the certificate.
  const beforeApplying = !workshopStudent && !training && (!application || application.overallStatus === "rejected");
  const [certLabel, certTone] = certificateChip(training);

  return (
    <section className="mt-4 grid w-full grid-cols-1 gap-3 sm:mt-5 sm:gap-4 lg:grid-cols-2 xl:mt-[24px]">
      <article className="flex min-w-0 flex-col items-center justify-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-5 py-6 text-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-xl" style={ICON_STYLE}>
          <stage.Icon size={26} aria-hidden="true" />
        </span>
        <p className="m-0 mt-2 text-[12px] text-[#64748B] sm:text-[14px]">حالة تدريبي</p>
        <p className="m-0 text-[20px] font-bold leading-8 sm:text-[26px] sm:leading-10" style={{ color: tone.text }}>
          {stage.label}
        </p>
        {source ? (
          <>
            <p className="m-0 text-[13px] leading-6 text-[#475569] sm:text-[15px] sm:leading-normal">
              {joinLine(where(source))}
            </p>
            {source.supervisor && (
              <p className="m-0 text-[12px] text-[#64748B] sm:text-[14px]">
                {source.isWorkshopCourse ? "المدرب" : "المشرف الميداني"}: {source.supervisor}
              </p>
            )}
          </>
        ) : null}
        {stage.hint && <p className="m-0 text-[12px] text-[#64748B] sm:text-[14px]">{stage.hint}</p>}
        <button
          type="button"
          onClick={() => navigate(actionPath)}
          className="mt-3 inline-flex h-[40px] items-center gap-2 rounded-lg bg-[#103B9B] px-5 text-[13px] font-semibold sm:h-[42px] sm:text-[14px] text-white transition hover:bg-[#0A2C78]"
        >
          <ActionIcon size={16} aria-hidden="true" /> {actionLabel}
        </button>
      </article>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:grid-cols-1">
        <SideCard
          icon={ClipboardList}
          title="طلبي"
          detail={
            source
              ? joinLine(where(source))
              : workshopStudent
                ? "ورشة هندسية — تسجيل تلقائي من الكلية"
                : "لا يوجد طلب حالياً"
          }
          end={<Chip label={appLabel} tone={appTone} />}
          onClick={() => navigate("/student/applications")}
        />
        <SideCard
          icon={Mail}
          title="رسائل غير مقروءة"
          detail={unread ? "من المشرف الأكاديمي وجهة التدريب" : "لا رسائل جديدة"}
          end={
            <strong className="min-w-[36px] text-left text-[20px] font-bold leading-7 text-[#0A2C78] sm:text-[26px] sm:leading-8">
              {unread}
            </strong>
          }
          onClick={() => navigate("/student/messages")}
        />
        {beforeApplying ? (
          <SideCard
            icon={BriefcaseBusiness}
            title="فرص متاحة لتخصصك"
            detail={specialization || "حسب تخصصك"}
            end={
              <strong className="min-w-[36px] text-left text-[20px] font-bold leading-7 text-[#0A2C78] sm:text-[26px] sm:leading-8">
                {opportunitiesCount}
              </strong>
            }
            onClick={() => navigate("/student/opportunities")}
          />
        ) : (
          <SideCard
            icon={Award}
            title="الشهادة"
            detail={certTone === "success" ? "صدرت بعد اعتماد نتيجتك" : "تصدر بعد اعتماد نتيجة التدريب"}
            end={<Chip label={certLabel} tone={certTone} />}
            onClick={() => navigate("/student/certificate")}
          />
        )}
      </div>
    </section>
  );
}
