// University course-registration adapter.
// Demo mode reads editable mock university records from localStorage.
// Replace this adapter with the university API integration when it becomes available.

const DEMO_MODE = import.meta.env.VITE_DEMO_MODE !== "false";
const STORAGE_KEY = "tadreeb-university-students-v1";

const DEFAULT_STUDENTS = {
  "202600101": { studentId: "202600101", fullName: "محمد الكفارنة", isTrainingCourseRegistered: true },
  "202600102": { studentId: "202600102", fullName: "هبة مطر", isTrainingCourseRegistered: true },
  "202600103": { studentId: "202600103", fullName: "حسين الكفارنة", isTrainingCourseRegistered: true },
  "202600104": { studentId: "202600104", fullName: "معزوزة حسين", isTrainingCourseRegistered: true },
  "202600105": { studentId: "202600105", fullName: "امل ابو زيد", isTrainingCourseRegistered: true },
  "202600106": { studentId: "202600106", fullName: "حلا ابو سيدو", isTrainingCourseRegistered: true },
  "202600107": { studentId: "202600107", fullName: "مريم ساق الله", isTrainingCourseRegistered: true },
  "202600108": { studentId: "202600108", fullName: "وفاء الحايك", isTrainingCourseRegistered: true },
  "202600109": { studentId: "202600109", fullName: "لامز مهاني", isTrainingCourseRegistered: true },
  "120260014": { studentId: "120260014", fullName: "يزن خالد", isTrainingCourseRegistered: false }
};

function readRecords() {
  if (typeof window === "undefined") return DEFAULT_STUDENTS;

  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (!saved) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_STUDENTS));
      return DEFAULT_STUDENTS;
    }

    const parsed = JSON.parse(saved);
    if (!parsed || typeof parsed !== "object") return DEFAULT_STUDENTS;
    // Add the current demo accounts to an older localStorage snapshot.
    const merged = { ...DEFAULT_STUDENTS, ...parsed };
    if (JSON.stringify(merged) !== JSON.stringify(parsed)) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
    }
    return merged;
  } catch {
    return DEFAULT_STUDENTS;
  }
}

function writeRecords(records) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
}

/**
 * Returns the university course-registration record for a student.
 * In demo mode, data is read from localStorage.
 * In production mode, this adapter must be connected to the university API.
 */
export async function getUniversityStudentRecord(studentId) {
  const id = String(studentId || "").trim();
  if (!id) throw new Error("الرقم الجامعي غير متوفر للتحقق من تسجيل المساق.");

  if (!DEMO_MODE) {
    throw new Error("مصدر بيانات تسجيل المساق الجامعي غير مربوط بعد. فعّل وضع التطوير التجريبي أو اربط خدمة الجامعة.");
  }

  const records = readRecords();
  return records[id] || {
    studentId: id,
    fullName: "",
    isTrainingCourseRegistered: false,
  };
}

/** Update a mock university record during development. */
export function setUniversityCourseRegistration(studentId, isRegistered, fullName = "") {
  if (!DEMO_MODE) {
    throw new Error("تعديل بيانات الجامعة التجريبية متاح في وضع التطوير فقط.");
  }

  const id = String(studentId || "").trim();
  if (!id) throw new Error("الرقم الجامعي مطلوب.");

  const records = readRecords();
  records[id] = {
    ...(records[id] || {}),
    studentId: id,
    fullName: fullName || records[id]?.fullName || "طالب تجريبي",
    isTrainingCourseRegistered: Boolean(isRegistered),
  };
  writeRecords(records);
  return records[id];
}

/** Restore the original demo university records. */
export function resetUniversityStudentRecords() {
  if (!DEMO_MODE) return;
  writeRecords(DEFAULT_STUDENTS);
}
