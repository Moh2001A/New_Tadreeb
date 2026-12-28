import { readDemoDb } from "../../api/demoMode";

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
  return "";
}

// Which course(s) the student's specialty trains under, and how the academic supervisor grades
// the training provider's evaluation form:
//   kind "score": a mark out of 100 (hydraulics & industrial electronics);
//   kind "pass":  ناجح / راسب (all other specialties) — always one form and one overall result.
// formType picks the criteria printed on the paper form (engineering workshop vs. office/IT).
// The workshop and the field training of one specialty are two courses, each with its own number.
// TEMPORARY: MECH2011, MECH0001 and CRTL0001 are placeholders, not the college's numbers. Replace
// them when the college sends the real ones.
export function getCoursePlan(specialty, registeredCourse) {
  const text = `${specialty || ""} ${registeredCourse || ""}`;
  const workshop = /ورشة/.test(registeredCourse || "");
  if (/هيدروليك|نيوماتي/.test(text)) {
    return {
      codes: [workshop ? "MECH0001" : "MECH2011"],
      kind: "score",
      formType: "workshop",
      diploma: `دبلوم الهيدروليك والنيوماتيك${workshop ? " - مساق ورشة هندسية" : ""}`,
      workshop,
      credit: "ساعتان معتمدتان",
    };
  }
  if (/إلكترونيات|الكترونيات|تحكم/.test(text)) {
    return {
      codes: [workshop ? "CRTL2013" : "CRTL0001"],
      kind: "score",
      formType: "workshop",
      diploma: `دبلوم الإلكترونيات الصناعية${workshop ? " - مساق ورشة هندسية" : ""}`,
      workshop,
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
