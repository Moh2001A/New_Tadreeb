// The registered course(s) of each approved student, copied from the database (api/accountSync.js).
import { isRecord, readJson, writeJson } from "./storage";
const STORAGE_KEY = "tadreeb-university-students-v1";
export const UNIVERSITY_COURSES = Object.freeze(["تدريب ميداني", "تدريب ميداني 1", "تدريب ميداني 2", "ورشة هندسية"]);

const readRecords = () => readJson(STORAGE_KEY, {}, { accept: isRecord });

/** Replace the records with the approved students this account may see. */
export function setUniversityRecords(records) {
  if (JSON.stringify(readRecords()) !== JSON.stringify(records))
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
