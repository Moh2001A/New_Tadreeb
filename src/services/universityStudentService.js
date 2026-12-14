// University course-registration adapter for the frontend demo environment.
// Nine demo students are registered in the training course; Yazan is a valid
// student account but is intentionally NOT registered in the course.
const STORAGE_KEY = "tadreeb-university-students-v1";
export const UNIVERSITY_COURSES = Object.freeze(["تدريب ميداني", "تدريب ميداني 1", "تدريب ميداني 2", "ورشة هندسية"]);

const DEFAULT_STUDENTS = {
  202600101: {
    studentId: "202600101",
    fullName: "محمد الكفارنة",
    specialization: "برمجيات وقواعد البيانات",
    isTrainingCourseRegistered: true,
    registeredCourse: "تدريب ميداني",
  },
  202600102: {
    studentId: "202600102",
    fullName: "هبة مطر",
    specialization: "تصميم ومونتاج",
    isTrainingCourseRegistered: true,
    registeredCourse: "تدريب ميداني 2",
  },
  202600103: {
    studentId: "202600103",
    fullName: "حسين الكفارنة",
    specialization: "الهيدروليك والنيوماتيك",
    isTrainingCourseRegistered: true,
    registeredCourse: "تدريب ميداني",
  },
  202600104: {
    studentId: "202600104",
    fullName: "معزوزة حسين",
    specialization: "تصميم ومونتاج",
    isTrainingCourseRegistered: true,
    registeredCourse: "تدريب ميداني 1",
  },
  202600105: {
    studentId: "202600105",
    fullName: "أمل أبو زيد",
    specialization: "التصميم الجرافيكي للفضائيات",
    isTrainingCourseRegistered: true,
    registeredCourse: "تدريب ميداني",
  },
  202600106: {
    studentId: "202600106",
    fullName: "حلا أبو سيدو",
    specialization: "إلكترونيات صناعية",
    isTrainingCourseRegistered: true,
    registeredCourse: "ورشة هندسية",
  },
  202600107: {
    studentId: "202600107",
    fullName: "مريم ساق الله",
    specialization: "برمجيات وقواعد البيانات",
    isTrainingCourseRegistered: true,
    registeredCourse: "تدريب ميداني",
  },
  202600108: {
    studentId: "202600108",
    fullName: "وفاء الحايك",
    specialization: "الهيدروليك والنيوماتيك",
    isTrainingCourseRegistered: true,
    registeredCourse: "ورشة هندسية",
  },
  202600111: {
    studentId: "202600111",
    fullName: "أحمد سالم",
    specialization: "الهيدروليك والنيوماتيك",
    isTrainingCourseRegistered: true,
    registeredCourse: "ورشة هندسية",
  },
  202600109: {
    studentId: "202600109",
    fullName: "لامز مهاني",
    specialization: "إلكترونيات صناعية",
    isTrainingCourseRegistered: true,
    registeredCourse: "ورشة هندسية",
  },
  202600110: {
    studentId: "202600110",
    fullName: "يزن خالد",
    specialization: "",
    isTrainingCourseRegistered: false,
    registeredCourse: "",
  },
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
  const specialization = String(
    record.specialization ?? record.specialty ?? record.major ?? record.program_name ?? "",
  ).trim();
  const isRegistered = Boolean(record.isTrainingCourseRegistered ?? record.is_training_course_registered);
  return {
    ...record,
    studentId: record.studentId || id,
    isTrainingCourseRegistered: isRegistered,
    registeredCourse: isRegistered && UNIVERSITY_COURSES.includes(registeredCourse) ? registeredCourse : "",
    specialization,
  };
}
