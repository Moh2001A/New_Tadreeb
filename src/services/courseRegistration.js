// The student's registered courses after the account is approved: the student can change them when the
// specialty has more than one course. A course with an open request or a training cannot be removed.
import { syncAccount } from "../api/accountSync";
import { readDemoDb, writeDemoDb } from "../api/demoMode";
import { must, supabase } from "../api/supabase";
import { getStudentExternalTrainingRequest, stampRequestCourses } from "./externalTrainingRequestsStore";
import { coursesForSpecialty } from "./studentRegistrations";
import { COURSE_EVENT, courseKind, courseOfRecord, coursesOfStudent, joinCourses, ownerKey } from "./studentCourses";
import { moveStudentForms } from "./trainingEvaluation";

const findStudent = (db, universityId) =>
  (db.students || []).find((student) => String(student.university_id) === String(universityId));
const isApplicationOf = (student) => (application) =>
  String(application.student) === String(student.user) ||
  String(application.university_id || application.student_university_id || "_") === String(student.university_id);

/** The courses this student may choose from, in the registration form's order. */
export function courseOptions(universityId) {
  const options = coursesForSpecialty(findStudent(readDemoDb(), universityId)?.specialization_name);
  return [...options, ...coursesOfStudent(universityId).filter((course) => !options.includes(course))];
}

/** Why a registered course cannot be removed now, or "" when it can. */
export function courseLock(universityId, course) {
  const db = readDemoDb();
  const student = findStudent(db, universityId);
  const courses = coursesOfStudent(universityId);
  if (!student || !courses.includes(course)) return "";
  const training = courseKind(course) === "workshop" ? "الورشة" : "التدريب";

  const application = (db.applications || []).find(
    (item) =>
      isApplicationOf(student)(item) &&
      courseOfRecord(item, courses) === course &&
      !["rejected", "withdrawn", "draft"].includes(item.status),
  );
  if (application) {
    if (["completed", "certified"].includes(application.status)) return `أنهيت ${training} في هذا المساق.`;
    if (application.providerDecision === "accepted" || ["accepted", "in_training"].includes(application.status))
      return "تم قبولك لدى جهة في هذا المساق.";
    return "لديك طلب قائم في هذا المساق. اسحبه أولاً من صفحة «طلبي».";
  }

  const proposal = getStudentExternalTrainingRequest(universityId, course);
  if (!proposal || ["rejected", "withdrawn"].includes(proposal.status)) return "";
  if (proposal.trainingCompleted) return `أنهيت ${training} في هذا المساق.`;
  if (proposal.status === "approved") return "اعتمدت الإدارة اقتراحك في هذا المساق.";
  return "لديك اقتراح قائم في هذا المساق لدى الإدارة.";
}

/** Save the student's new list of courses; throws a message for the student when it is not allowed. */
export async function saveStudentCourses(universityId, chosen) {
  const before = coursesOfStudent(universityId);
  const next = courseOptions(universityId).filter((course) => chosen.includes(course));
  if (!next.length) throw new Error("اختر مساقاً واحداً على الأقل.");
  const locked = before.find((course) => !next.includes(course) && courseLock(universityId, course));
  if (locked) throw new Error(`لا يمكن إلغاء «${locked}». ${courseLock(universityId, locked)}`);

  await must(supabase.rpc("save_my_courses", { p_courses: next }));

  const value = joinCourses(next);
  const db = readDemoDb();
  const student = findStudent(db, universityId);
  if (!student) throw new Error("تعذر العثور على بيانات الطالب.");

  // Older records did not save their course: write it before the list changes, so each stays in its course.
  (db.applications || []).filter(isApplicationOf(student)).forEach((application) => {
    application.course = courseOfRecord(application, before);
  });
  stampRequestCourses(universityId, before);

  Object.assign(student, { registered_course: value, training_type: value });
  const user = (db.users || []).find((item) => String(item.id) === String(student.user));
  if (user) Object.assign(user, { registered_course: value, training_type: value });

  // The first course's forms are kept under a shorter key, so they move when the first course changes.
  const moves = [...new Set([...before, ...next])].map((course) => [
    ownerKey(universityId, course, before),
    ownerKey(universityId, course, next),
  ]);
  writeDemoDb(db, { required: true });
  moveStudentForms(moves);
  await syncAccount({ fresh: true });
  window.dispatchEvent(new Event(COURSE_EVENT));
  return next;
}
