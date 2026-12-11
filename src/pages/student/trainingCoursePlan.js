// Which course(s) the student's specialty trains under, and how the paper form is graded.
// kind "pass": ناجح / راسب per stage. kind "score": a mark out of 100.
export function getCoursePlan(specialty, registeredCourse) {
  const text = `${specialty || ""} ${registeredCourse || ""}`;
  if (/هيدروليك|نيوماتي/.test(text)) {
    // Weekly reports apply to the engineering workshop course only.
    return { codes: ["MECH2011"], kind: "score", workshop: /ورشة هندسية/.test(registeredCourse || ""), credit: "ساعتان معتمدتان" };
  }
  if (/مونتاج/.test(text)) {
    return {
      codes: ["COGR1003", "COGR1004"], kind: "pass", workshop: false, credit: "ساعة معتمدة لكل مرحلة",
      stages: [
        { code: "COGR1003", label: "المرحلة الأولى" },
        { code: "COGR1004", label: "المرحلة الثانية" },
      ],
    };
  }
  if (/تصميم|جرافيك/.test(text)) return { codes: ["COGR1003"], kind: "pass", workshop: false, credit: "ساعة معتمدة" };
  if (/إلكترونيات|الكترونيات|تحكم/.test(text)) return { codes: ["CRTL2013"], kind: "score", workshop: false, credit: "ساعتان معتمدتان" };
  return { codes: ["COMP1001"], kind: "score", workshop: false, credit: "ساعتان معتمدتان" };
}
