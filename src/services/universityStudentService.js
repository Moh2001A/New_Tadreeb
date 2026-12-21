// University course-registration adapter for the frontend demo environment.
import { isRecord, readJson, writeJson } from "./storage";
const STORAGE_KEY = "tadreeb-university-students-v1";
export const UNIVERSITY_COURSES = Object.freeze(["تدريب ميداني", "تدريب ميداني 1", "تدريب ميداني 2", "ورشة هندسية"]);

// Students are added here when the supervisor approves their registration.
// Records of the old ready-made demo students are removed.
const LEGACY_DEMO_IDS = ["01", "02", "03", "04", "05", "06", "07", "08", "09", "10", "11"].map((n) => `2026001${n}`);

function readRecords() {
  const saved = readJson(STORAGE_KEY, null, { accept: isRecord });
  const records = { ...(saved || {}) };
  LEGACY_DEMO_IDS.forEach((id) => delete records[id]);
  if (!saved || Object.keys(records).length !== Object.keys(saved).length) writeJson(STORAGE_KEY, records);
  return records;
}

/** Save the student's registered course(s) in the university record. */
export function updateUniversityCourse(studentId, registeredCourse) {
  const records = readRecords();
  const id = String(studentId);
  records[id] = { ...records[id], studentId: id, isTrainingCourseRegistered: true, registeredCourse };
  writeJson(STORAGE_KEY, records, { events: ["tadreeb-university-student-updated"] });
}

export async function getUniversityStudentRecord(studentId) {
  const id = String(studentId || "").trim();
  if (!id) throw new Error("الرقم الجامعي غير متوفر للتحقق من تسجيل المساق.");
  const records = readRecords();
  const record = records[id] || { studentId: id, fullName: "", isTrainingCourseRegistered: false };
  const rawCourse =
    record.registeredCourse ??
    record.registered_course ??
    record.course_name ??
    record.course?.name ??
    (typeof record.course === "string" ? record.course : "");
  const registeredCourse = String(rawCourse || "").trim();
  // A student registered in several courses has them joined with " + ".
  const allKnown = registeredCourse.split(" + ").every((course) => UNIVERSITY_COURSES.includes(course));
  const specialization = String(
    record.specialization ?? record.specialty ?? record.major ?? record.program_name ?? "",
  ).trim();
  const isRegistered = Boolean(record.isTrainingCourseRegistered ?? record.is_training_course_registered);
  return {
    ...record,
    studentId: record.studentId || id,
    isTrainingCourseRegistered: isRegistered,
    registeredCourse: isRegistered && allKnown ? registeredCourse : "",
    specialization,
  };
}
