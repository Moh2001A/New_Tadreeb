import { readDemoDb, DEMO_USERS } from "../../api/demoMode";
import { getUniversityStudentRecord } from "../../services/universityStudentService";
import { normalizeStudent } from "../../api/studentsApi";
import { getExternalTrainingRequests } from "../../services/externalTrainingRequestsStore";
import { evaluationPassed, getStudentForms, localToday } from "../../services/trainingEvaluation";
import { getCoursePlan } from "../student/trainingCoursePlan";
import { courseKind, courseOfRecord, formOwner, splitCourses } from "../../services/studentCourses";

export async function loadStudentRows() {
  const db = readDemoDb();
  const rawStudents = db.students.map((s) => ({ ...s, user_id: s.user_id ?? s.user }));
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
      const record = await getUniversityStudentRecord(universityId).catch(() => null);
      const account = DEMO_USERS.find((user) => user.role === "student" && String(user.university_id) === universityId);
      const courseName = record?.isTrainingCourseRegistered
        ? record.registeredCourse || account?.registered_course || rawCourse
        : account?.registered_course || "";
      return { ...student, courseName };
    }),
  );
  const applications = db.applications || [];
  const evaluations = db.evaluations || [];
  const externalRequests = getExternalTrainingRequests();
  const today = localToday();

  return {
    warning: false,
    // One row per registered course: a student in field training and a workshop has two rows.
    rows: students
      .flatMap((student) => {
        const courses = splitCourses(student.courseName);
        return (courses.length ? courses : [""]).map((courseName) => ({ ...student, courseName, courses }));
      })
      .map((student) => {
        const inCourse = (record) => courseOfRecord(record, student.courses) === student.courseName;
        const application = applications
          .filter(
            (item) =>
              (String(item.student) === String(student.userId) ||
                String(item.university_id || item.student_university_id || "_") === String(student.id)) &&
              inCourse(item),
          )
          .sort((a, b) =>
            String(b.submitted_at || b.created_at || "").localeCompare(String(a.submitted_at || a.created_at || "")),
          )[0];
        const external =
          externalRequests.find(
            (item) =>
              String(item.studentId) === String(student.id) &&
              !["rejected", "withdrawn"].includes(item.status) &&
              inCourse(item),
          ) || null;
        const live =
          application && !["rejected", "withdrawn", "draft"].includes(application.status) ? application : null;

        // One training per course: the provider's opportunity (or workshop), or the approved proposal.
        let source = null;
        let stage = "none";
        if (live) {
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
          source === "internal"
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
              ? getStudentForms(formOwner(student.id, student.courseName), plan.codes)
              : live?.provider_form
                ? [{ key: `APP:${live.id}`, code: "", ...live.provider_form }]
                : [],
          formKey: source === "external" ? `EXT:${external.id}` : live ? `APP:${live.id}` : "",
          kind: courseKind(student.courseName),
          rowKey: `${student.id}:${student.courseName}`,
          organization:
            source === "external"
              ? external.organizationName
              : live?.placement?.provider_name ||
                live?.organization_name ||
                live?.preferences?.[0]?.provider_name ||
                "—",
          opportunityTitle:
            source === "external"
              ? `${courseKind(student.courseName) === "workshop" ? "ورشة مقترحة" : "تدريب خارجي"} — ${external.department || external.organizationType || ""}`
              : live?.placement?.opportunity_title || live?.preferences?.[0]?.opportunity_title || "—",
          startDate: source === "external" ? external.startDate : live?.placement?.start_date || "",
          endDate: source === "external" ? external.endDate : live?.placement?.end_date || "",
          supervisor: source === "external" ? external.contactPerson : live?.supervisor_name || "",
          completedAt: source === "external" ? external.completedAt : live?.completed_at || "",
          completedHours:
            source === "external" ? Number(external.completedHours) || 0 : Number(live?.completed_hours) || 0,
          requiredHours:
            source === "external"
              ? Number(external.requiredHours) || 120
              : Number(
                  live?.placement?.required_hours ||
                    db?.opportunities?.find(
                      (o) =>
                        String(o.id) === String(live?.placement?.opportunity ?? live?.preferences?.[0]?.opportunity),
                    )?.required_hours,
                ) || 120,

          course: student.courseName || "—",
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
  active: "bg-[#EAF0FC] text-[#103B9B]",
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
  "inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[#103B9B] bg-white px-4 text-[13px] text-[#103B9B] transition hover:-translate-y-px hover:bg-[#EFF4FF] hover:shadow-sm motion-reduce:transform-none";
