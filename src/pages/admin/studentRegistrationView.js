import { DEMO_MODE, readDemoDb, DEMO_USERS } from "../../api/demoMode";
import { getTokens } from "../../api/client";
import { getUniversityStudentRecord } from "../../services/universityStudentService";
import { normalizeStudent } from "../../api/studentsApi";
import { getExternalTrainingRequests } from "../../services/externalTrainingRequestsStore";
import { evaluationPassed, getStudentForms, localToday } from "../../services/trainingEvaluation";
import { getCoursePlan } from "../student/trainingCoursePlan";
import { getWorkshopEvaluation, isWorkshopCourse, workshopForStudent } from "../../services/engineeringWorkshops";

// Use the shared demo database in demo mode and the backend otherwise.
const API_URL = (import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api").replace(/\/+$/, "");

async function liveList(path) {
  const rows = [];
  let next = `${API_URL}${path}`;
  const token = getTokens()?.access;

  while (next) {
    let response;
    try {
      response = await fetch(next, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
    } catch {
      throw new Error("تعذر الاتصال بالخادم. تحقق من اتصال الـ Backend وحاول مرة أخرى.");
    }

    const contentType = response.headers.get("Content-Type") || "";
    const data = contentType.includes("json") ? await response.json() : await response.text();

    if (!response.ok) {
      const message =
        typeof data === "string"
          ? data
          : data?.detail ||
            Object.values(data || {})
              .flat()
              .find(Boolean);
      throw new Error(message || `تعذر تحميل البيانات (HTTP ${response.status}).`);
    }

    if (Array.isArray(data)) return data;
    rows.push(...(Array.isArray(data?.results) ? data.results : []));
    next = data?.next || null;
  }

  return rows;
}

export async function loadStudentRows() {
  // Students are mandatory; if the real endpoint fails, show an error instead
  // of substituting seeded/demo students.
  const db = DEMO_MODE ? readDemoDb() : null;
  const rawStudents = db
    ? db.students.map((s) => ({ ...s, user_id: s.user_id ?? s.user }))
    : await liveList("/students/");
  const students = await Promise.all(
    rawStudents.map(async (raw) => {
      const student = normalizeStudent(raw);
      const universityId = String(raw.university_id || raw.username || student.universityId || student.id).trim();
      const rawCourse =
        raw.registered_course ||
        raw.registeredCourse ||
        raw.course_name ||
        raw.course?.name ||
        (typeof raw.course === "string" ? raw.course : "") ||
        raw.training_type ||
        "";
      let courseName = rawCourse;
      if (DEMO_MODE) {
        const record = await getUniversityStudentRecord(universityId).catch(() => null);
        const account = DEMO_USERS.find(
          (user) => user.role === "student" && String(user.university_id) === universityId,
        );
        if (record?.isTrainingCourseRegistered) {
          courseName = record.registeredCourse || account?.registered_course || rawCourse;
        } else if (account?.registered_course) {
          courseName = account.registered_course;
        } else {
          courseName = "";
        }
      }
      return { ...student, courseName };
    }),
  );
  const [apps, evals] = await Promise.allSettled([
    db ? Promise.resolve(db.applications) : liveList("/applications/"),
    db ? Promise.resolve(db.evaluations || []) : liveList("/evaluations/"),
  ]);
  const applications = apps.status === "fulfilled" ? apps.value : [];
  const evaluations = evals.status === "fulfilled" ? evals.value : [];

  const externalRequests = DEMO_MODE ? getExternalTrainingRequests() : [];
  const today = localToday();

  return {
    warning: apps.status !== "fulfilled" || evals.status !== "fulfilled",
    rows: students.map((student) => {
      const application = applications
        .filter(
          (item) =>
            String(item.student) === String(student.userId) ||
            String(item.university_id || item.student_university_id || "_") === String(student.id),
        )
        .sort((a, b) =>
          String(b.submitted_at || b.created_at || "").localeCompare(String(a.submitted_at || a.created_at || "")),
        )[0];
      const external =
        externalRequests.find((item) => String(item.studentId) === String(student.id) && item.status !== "rejected") ||
        null;
      const live = application && !["rejected", "withdrawn", "draft"].includes(application.status) ? application : null;

      // One training per student: the college's engineering workshop (its own course), the provider's
      // opportunity, or the approved external proposal.
      let source = null;
      let stage = "none";
      const workshop = isWorkshopCourse(student.courseName) ? workshopForStudent(student.id) : null;
      const workshopEvaluation = workshop ? getWorkshopEvaluation(workshop.id, student.id) : null;
      if (isWorkshopCourse(student.courseName)) {
        source = workshop ? "workshop" : null;
        if (workshop)
          stage = workshopEvaluation ? "completed" : String(workshop.date || "") <= today ? "active" : "accepted";
      } else if (live) {
        source = "internal";
        const accepted =
          live.providerDecision === "accepted" ||
          ["accepted", "in_training", "completed", "certified"].includes(live.status);
        if (live.status === "completed" || live.status === "certified") stage = "completed";
        else if (
          live.status === "in_training" ||
          (accepted && live.placement?.start_date && String(live.placement.start_date) <= today)
        )
          stage = "active";
        else if (accepted) stage = "accepted";
        else stage = "pending";
      } else if (external) {
        source = "external";
        if (external.status !== "approved") stage = "pending";
        else if (external.trainingCompleted) stage = "completed";
        else stage = String(external.startDate || "") <= today ? "active" : "accepted";
      }

      const evaluation =
        source === "workshop"
          ? workshopEvaluation
          : source === "internal"
            ? live.evaluation ||
              evaluations.find((item) => String(item.application) === String(live.id) && item.kind === "provider") ||
              null
            : source === "external"
              ? external.evaluation || null
              : null;
      const passed = evaluationPassed(evaluation);
      const plan = getCoursePlan(student.major, student.courseName);

      return {
        ...student,
        application: live || application,
        external,
        source,
        stage,
        registration: stage,
        passed,
        plan,
        evaluation,
        forms:
          source === "external"
            ? getStudentForms(student.id, plan.codes)
            : live?.provider_form
              ? [{ key: `APP:${live.id}`, code: "", ...live.provider_form }]
              : [],
        formKey: source === "external" ? `EXT:${external.id}` : live ? `APP:${live.id}` : "",
        workshopId: workshop?.id || "",
        organization:
          source === "workshop"
            ? "الكلية — ورشة هندسية"
            : source === "external"
              ? external.organizationName
              : live?.placement?.provider_name ||
                live?.organization_name ||
                live?.preferences?.[0]?.provider_name ||
                "—",
        opportunityTitle:
          source === "workshop"
            ? workshop.title
            : source === "external"
              ? `تدريب خارجي — ${external.department || external.organizationType || ""}`
              : live?.placement?.opportunity_title || live?.preferences?.[0]?.opportunity_title || "—",
        startDate:
          source === "workshop"
            ? workshop.date
            : source === "external"
              ? external.startDate
              : live?.placement?.start_date || "",
        endDate:
          source === "workshop"
            ? workshop.endDate
            : source === "external"
              ? external.endDate
              : live?.placement?.end_date || "",
        supervisor:
          source === "workshop"
            ? workshop.trainer
            : source === "external"
              ? external.contactPerson
              : live?.supervisor_name || "",
        completedAt:
          source === "workshop"
            ? workshopEvaluation?.at || ""
            : source === "external"
              ? external.completedAt
              : live?.completed_at || "",
        completedHours:
          source === "external" ? Number(external.completedHours) || 0 : Number(live?.completed_hours) || 0,
        requiredHours:
          source === "external"
            ? Number(external.requiredHours) || 120
            : Number(
                live?.placement?.required_hours ||
                  db?.opportunities?.find(
                    (o) => String(o.id) === String(live?.placement?.opportunity ?? live?.preferences?.[0]?.opportunity),
                  )?.required_hours,
              ) || 120,

        course: student.courseName || (!DEMO_MODE && application?.course_name) || "—",
      };
    }),
  };
}

export const labels = {
  none: "غير مسجل في جهة",
  pending: "قيد المراجعة",
  accepted: "مقبول — لم يبدأ",
  active: "قيد التدريب",
  completed: "أنهى التدريب",
};
export const colors = {
  none: "bg-[#F1F5F9] text-[#64748B]",
  pending: "bg-[#FEF3C7] text-[#A16207]",
  accepted: "bg-[#E0F2FE] text-[#0369A1]",
  active: "bg-[#EAF0FC] text-[#09379A]",
  completed: "bg-[#D1FAE5] text-[#047857]",
  failed: "bg-[#FEE2E2] text-[#B91C1C]",
};
export function stageLabel(row) {
  if (row.stage === "completed" && row.passed === false) return "أنهى التدريب — راسب";
  return labels[row.stage] || labels.none;
}
export function stageColor(row) {
  return row.stage === "completed" && row.passed === false ? colors.failed : colors[row.stage] || colors.none;
}
export function evaluationText(evaluation) {
  if (!evaluation) return "";
  const passed = evaluationPassed(evaluation);
  if (evaluation.stages)
    return Object.entries(evaluation.stages)
      .map(([code, r]) => `${code}: ${r.result === "pass" ? "ناجح" : "راسب"}`)
      .join(" · ");
  if (evaluation.score != null) return `${evaluation.score} / 100 — ${passed ? "ناجح" : "راسب"}`;
  return passed ? "ناجح" : passed === false ? "راسب" : "تم التقييم";
}
export const buttonClass =
  "inline-flex min-h-[44px] items-center justify-center rounded-[8px] border border-[#09379A] bg-white px-4 text-[13px] text-[#09379A] transition hover:-translate-y-px hover:bg-[#EFF4FF] hover:shadow-sm motion-reduce:transform-none";
