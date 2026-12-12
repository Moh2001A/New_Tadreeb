// Which course(s) the student's specialty trains under, and how the academic supervisor grades
// the training provider's evaluation form:
//   kind "score": a mark out of 100 (hydraulics & industrial electronics);
//   kind "pass":  ناجح / راسب (all other specialties) — always one form and one overall result.
// formType picks the criteria printed on the paper form (engineering workshop vs. office/IT).
export function getCoursePlan(specialty, registeredCourse) {
  const text = `${specialty || ""} ${registeredCourse || ""}`;
  if (/هيدروليك|نيوماتي/.test(text)) {
    return { codes: ["MECH2011"], kind: "score", formType: "workshop", diploma: "دبلوم الهيدروليك والنيوماتيك", workshop: /ورشة هندسية/.test(registeredCourse || ""), credit: "ساعتان معتمدتان" };
  }
  if (/إلكترونيات|الكترونيات|تحكم/.test(text)) {
    return { codes: ["CRTL2013"], kind: "score", formType: "workshop", diploma: "دبلوم الإلكترونيات الصناعية - مساق ورشة هندسية", workshop: false, credit: "ساعتان معتمدتان" };
  }
  // Both montage courses are covered by one evaluation form and one overall result.
  if (/مونتاج/.test(text)) {
    return { codes: ["COGR1003", "COGR1004"], kind: "pass", formType: "office", diploma: "دبلوم التصميم والمونتاج", workshop: false, credit: "ساعتان معتمدتان" };
  }
  if (/تصميم|جرافيك/.test(text)) return { codes: ["COGR1003"], kind: "pass", formType: "office", diploma: "دبلوم التصميم الجرافيكي", workshop: false, credit: "ساعة معتمدة" };
  return { codes: ["COMP1001"], kind: "pass", formType: "office", diploma: "دبلوم البرمجيات وقواعد البيانات", workshop: false, credit: "ساعتان معتمدتان" };
}
