// "ورشة هندسية" is a course of its own (a different semester from field training) for the
// hydraulics and industrial-electronics specialties. The administration creates the workshop,
// every student registered in the course with that specialty is enrolled automatically, and the
// academic supervisor grades each student (out of 100). The student never applies or uploads a form.
import { DEMO_USERS, readDemoDb } from "../api/demoMode";
import { getWorkshopEvents } from "../pages/admin/workshopsStore";
import { notifyStudent } from "./trainingEvaluation";

export const WORKSHOP_SPECIALTIES = [
  { key: "hydraulics", label: "الهيدروليك والنيوماتيك", test: /هيدروليك|نيوماتي/ },
  { key: "electronics", label: "الإلكترونيات الصناعية", test: /إلكترونيات|الكترونيات/ },
];

const EVALUATIONS_KEY = "tadreeb-workshop-evaluations-v1";
export const WORKSHOP_EVALUATIONS_EVENT = "tadreeb-workshop-evaluations-updated";

export const isWorkshopCourse = (course) => /ورشة هندسية/.test(String(course || ""));
export const workshopSpecialtyKey = (specialty) =>
  WORKSHOP_SPECIALTIES.find((item) => item.test.test(String(specialty || "")))?.key || "";
export const workshopSpecialtyLabel = (key) => WORKSHOP_SPECIALTIES.find((item) => item.key === key)?.label || "";

/** Every student of the demo database registered in the engineering-workshop course. */
function workshopStudentRecords() {
  let students = [];
  try {
    students = readDemoDb().students || [];
  } catch {
    students = [];
  }
  return students
    .map((s) => {
      const user = DEMO_USERS.find((u) => String(u.university_id) === String(s.university_id));
      return {
        userId: s.user ?? user?.id,
        universityId: String(s.university_id),
        name: s.full_name || user?.full_name,
        specialty: s.specialization_name || user?.specialization_name,
        course: s.registered_course || user?.registered_course,
      };
    })
    .filter((s) => isWorkshopCourse(s.course));
}

export function studentWorkshopProfile(universityId) {
  return workshopStudentRecords().find((s) => s.universityId === String(universityId)) || null;
}

/** Engineering workshops (course workshops, not the public ones). */
export function getCourseWorkshops({ publishedOnly = false } = {}) {
  return getWorkshopEvents().filter(
    (event) => event.scope === "course" && (!publishedOnly || event.status === "published"),
  );
}

/** The latest published workshop of the student's specialty, or null. */
export function workshopForStudent(universityId) {
  const student = studentWorkshopProfile(universityId);
  if (!student) return null;
  const key = workshopSpecialtyKey(student.specialty);
  return (
    getCourseWorkshops({ publishedOnly: true })
      .filter((event) => event.specialty === key)
      .sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")))[0] || null
  );
}

/** Students automatically enrolled in a workshop: the course students of its specialty. */
export function getWorkshopStudents(workshop) {
  return workshopStudentRecords().filter((s) => workshopSpecialtyKey(s.specialty) === workshop?.specialty);
}

function readEvaluations() {
  try {
    return JSON.parse(localStorage.getItem(EVALUATIONS_KEY) || "{}") || {};
  } catch {
    return {};
  }
}

export function getWorkshopEvaluation(workshopId, universityId) {
  return readEvaluations()[`${workshopId}:${universityId}`] || null;
}

/** The academic supervisor's grade; it ends the student's workshop. */
export function saveWorkshopEvaluation(workshop, student, evaluation) {
  const all = readEvaluations();
  const key = `${workshop.id}:${student.universityId}`;
  const previous = all[key];
  const now = new Date().toISOString();
  all[key] = { ...evaluation, by: "admin", at: previous?.at || now, ...(previous ? { editedAt: now } : {}) };
  localStorage.setItem(EVALUATIONS_KEY, JSON.stringify(all));
  window.dispatchEvent(new Event(WORKSHOP_EVALUATIONS_EVENT));
  window.dispatchEvent(new Event("tadreeb-demo-data-changed"));
  const score =
    evaluation.score != null ? `${evaluation.score} من 100` : evaluation.result === "pass" ? "ناجح" : "راسب";
  const passed = evaluation.score != null ? Number(evaluation.score) >= 60 : evaluation.result === "pass";
  notifyStudent(
    student.universityId,
    previous
      ? {
          title: "تم تعديل نتيجة الورشة الهندسية",
          message: `عدّل المشرف الأكاديمي نتيجتك في «${workshop.title}»: النتيجة الآن ${score}.`,
          target_path: passed ? "/student/certificate" : "/student/training-profile",
        }
      : {
          title: passed ? "اكتملت ورشتك الهندسية — شهادتك جاهزة" : "صدرت نتيجة الورشة الهندسية",
          message: `قيّمك المشرف الأكاديمي في «${workshop.title}»: النتيجة ${score}.${passed ? " يمكنك الآن تحميل الشهادة." : ""}`,
          target_path: passed ? "/student/certificate" : "/student/training-profile",
        },
  );
  return all[key];
}

/** Workshop status for one date: not started yet, running, or ended. */
export function workshopPhase(workshop, today) {
  if (!workshop) return "";
  if (String(workshop.date || "") > today) return "upcoming";
  if (workshop.endDate && String(workshop.endDate) < today) return "ended";
  return "running";
}
