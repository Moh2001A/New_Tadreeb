import { DEMO_USERS, readDemoDb } from "../../api/demoMode";

/** The course the student is registered in (e.g. "تدريب ميداني 2"), looked up by university ID. */
export function registeredCourseOf(universityId) {
  const id = String(universityId || "");
  if (!id) return "";
  try {
    const student = readDemoDb().students?.find((item) => String(item.university_id) === id);
    if (student?.registered_course) return student.registered_course;
  } catch {
    /* demo database unavailable */
  }
  return DEMO_USERS.find((user) => String(user.university_id) === id)?.registered_course || "";
}

// Which course(s) the student's specialty trains under, and how the academic supervisor grades
// the training provider's evaluation form:
//   kind "score": a mark out of 100 (hydraulics & industrial electronics);
//   kind "pass":  ناجح / راسب (all other specialties) — always one form and one overall result.
// formType picks the criteria printed on the paper form (engineering workshop vs. office/IT).
export function getCoursePlan(specialty, registeredCourse) {
  const text = `${specialty || ""} ${registeredCourse || ""}`;
  if (/هيدروليك|نيوماتي/.test(text)) {
    return {
      codes: ["MECH2011"],
      kind: "score",
      formType: "workshop",
      diploma: "دبلوم الهيدروليك والنيوماتيك",
      workshop: /ورشة هندسية/.test(registeredCourse || ""),
      credit: "ساعتان معتمدتان",
    };
  }
  if (/إلكترونيات|الكترونيات|تحكم/.test(text)) {
    return {
      codes: ["CRTL2013"],
      kind: "score",
      formType: "workshop",
      diploma: "دبلوم الإلكترونيات الصناعية - مساق ورشة هندسية",
      workshop: false,
      credit: "ساعتان معتمدتان",
    };
  }
  // Montage students are registered in one of two courses: field training 1 (COGR1003)
  // or field training 2 (COGR1004). The registered course decides which one applies.
  if (/مونتاج/.test(text)) {
    const course = String(registeredCourse || "");
    const code = /2|٢|الثاني/.test(course) ? "COGR1004" : /1|١|الأول/.test(course) ? "COGR1003" : "";
    return {
      codes: code ? [code] : ["COGR1003"],
      kind: "pass",
      formType: "office",
      diploma: "دبلوم التصميم والمونتاج",
      workshop: false,
      credit: "ساعة معتمدة",
    };
  }
  if (/تصميم|جرافيك/.test(text))
    return {
      codes: ["COGR1003"],
      kind: "pass",
      formType: "office",
      diploma: "دبلوم التصميم الجرافيكي",
      workshop: false,
      credit: "ساعة معتمدة",
    };
  return {
    codes: ["COMP1001"],
    kind: "pass",
    formType: "office",
    diploma: "دبلوم البرمجيات وقواعد البيانات",
    workshop: false,
    credit: "ساعتان معتمدتان",
  };
}
