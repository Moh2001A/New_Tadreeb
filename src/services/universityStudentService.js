// University course-registration adapter for the frontend demo environment.
// Nine demo students are registered in the training course; Yazan is a valid
// student account but is intentionally NOT registered in the course.
const DEMO_MODE = import.meta.env.VITE_DEMO_MODE !== "false";
const STORAGE_KEY = "tadreeb-university-students-v1";

const DEFAULT_STUDENTS = {
  "202600101": { studentId: "202600101", fullName: "محمد الكفارنة", isTrainingCourseRegistered: true },
  "202600102": { studentId: "202600102", fullName: "هبة مطر", isTrainingCourseRegistered: true },
  "202600103": { studentId: "202600103", fullName: "حسين الكفارنة", isTrainingCourseRegistered: true },
  "202600104": { studentId: "202600104", fullName: "معزوزة حسين", isTrainingCourseRegistered: true },
  "202600105": { studentId: "202600105", fullName: "أمل أبو زيد", isTrainingCourseRegistered: true },
  "202600106": { studentId: "202600106", fullName: "حلا أبو سيدو", isTrainingCourseRegistered: true },
  "202600107": { studentId: "202600107", fullName: "مريم ساق الله", isTrainingCourseRegistered: true },
  "202600108": { studentId: "202600108", fullName: "وفاء الحايك", isTrainingCourseRegistered: true },
  "202600109": { studentId: "202600109", fullName: "لامز مهاني", isTrainingCourseRegistered: true },
  "202600110": { studentId: "202600110", fullName: "يزن خالد", isTrainingCourseRegistered: false },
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
    // Defaults take precedence so the intended demo course-registration states
    // remain consistent even if an older local snapshot contains stale values.
    const merged = { ...parsed, ...DEFAULT_STUDENTS };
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

export async function getUniversityStudentRecord(studentId) {
  const id = String(studentId || "").trim();
  if (!id) throw new Error("الرقم الجامعي غير متوفر للتحقق من تسجيل المساق.");
  if (!DEMO_MODE) {
    throw new Error("مصدر بيانات تسجيل المساق الجامعي غير مربوط بعد. فعّل وضع التطوير التجريبي أو اربط خدمة الجامعة.");
  }
  const records = readRecords();
  return records[id] || { studentId: id, fullName: "", isTrainingCourseRegistered: false };
}

export function setUniversityCourseRegistration(studentId, isRegistered, fullName = "") {
  if (!DEMO_MODE) throw new Error("تعديل بيانات الجامعة التجريبية متاح في وضع التطوير فقط.");
  const id = String(studentId || "").trim();
  if (!id) throw new Error("الرقم الجامعي مطلوب.");
  const records = readRecords();
  records[id] = {
    ...(records[id] || {}), studentId: id,
    fullName: fullName || records[id]?.fullName || "طالب تجريبي",
    isTrainingCourseRegistered: Boolean(isRegistered),
  };
  writeRecords(records);
  return records[id];
}

export function resetUniversityStudentRecords() {
  if (!DEMO_MODE) return;
  writeRecords(DEFAULT_STUDENTS);
}
