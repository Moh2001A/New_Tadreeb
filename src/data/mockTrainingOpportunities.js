// Temporary frontend sample opportunities. Remove this fallback when provider data is available.
export const MOCK_TRAINING_OPPORTUNITIES = [
  {
    id: "1", title: "التدريب في شركة التقنية الحديثة", specialization: "it",
    specialization_name: "برمجيات وقواعد بيانات", provider: "1",
    provider_name: "شركة التقنية الحديثة", location: "غزة - الرمال", seats: 5, free_seats: 5,
    mode: "حضوري", start_date: "2026-12-15", end_date: "2027-02-15", required_hours: 120,
    description: "شركة متخصصة في مجال تطوير البرمجيات والحلول التقنية، توفر فرصة تدريبية للطلبة لبناء مهاراتهم واكتساب الخبرة في بيئة عمل احترافية بإشراف مهندسين مختصين.",
    organization_description: "شركة متخصصة في مجال تطوير البرمجيات والحلول التقنية، توفر فرصة تدريبية للطلبة لبناء مهاراتهم واكتساب الخبرة في بيئة عمل احترافية بإشراف مهندسين مختصين.",
    tasks: "تطوير صفحات وتطبيقات ويب\nالتعامل مع واجهات API\nاختبار وتحسين التطبيقات",
    requirements: "اجتياز 36 ساعة دراسية على الأقل\nموافقة المشرف الأكاديمي\nالالتزام بساعات الحضور المقررة",
    skills: ["العمل الجماعي", "التفكير التحليلي", "التواصل الفعال", "إجادة استخدام الحاسوب"],
    status: "published", status_display: "متاحة", application_deadline: "2026-12-10"
  },
  {
    id: "2", title: "التدريب في استوديو الإبداع للمونتاج والإنتاج", specialization: "media",
    specialization_name: "تصميم ومونتاج", provider: "2",
    provider_name: "استوديو الإبداع للمونتاج والإنتاج", location: "غزة - تل الهوى", seats: 4, free_seats: 4,
    mode: "حضوري", start_date: "2026-12-20", end_date: "2027-02-20", required_hours: 100,
    description: "استوديو متخصص في إنتاج المحتوى المرئي والمونتاج، يوفر بيئة تدريب عملية للتعرف على مراحل إعداد وإنتاج المواد الإعلامية.",
    organization_description: "استوديو متخصص في المونتاج وإنتاج المحتوى المرئي، يوفر فرصة عمل تطبيقية بإشراف مختصين.",
    tasks: "تحرير الفيديو والمقاطع\nإعداد المواد المرئية\nتنظيم ملفات الإنتاج",
    requirements: "معرفة أساسية ببرامج التصميم والمونتاج\nالالتزام بساعات التدريب",
    skills: ["المونتاج", "الإبداع", "إدارة الوقت", "التواصل الفعال"],
    status: "published", status_display: "متاحة", application_deadline: "2026-12-14"
  },
  {
    id: "3", title: "التدريب في شركة الأمل للإلكترونيات الصناعية", specialization: "electronics",
    specialization_name: "إلكترونيات صناعية", provider: "3",
    provider_name: "شركة الأمل للإلكترونيات الصناعية", location: "غزة - المنطقة الصناعية", seats: 5, free_seats: 3,
    mode: "حضوري", start_date: "2026-12-22", end_date: "2027-03-01", required_hours: 150,
    description: "تقدم الشركة تدريباً عملياً في مجال الإلكترونيات الصناعية وصيانة الأنظمة والأجهزة، ضمن بيئة عمل تطبيقية.",
    organization_description: "شركة متخصصة في الإلكترونيات الصناعية وصيانة الأنظمة والأجهزة.",
    tasks: "فحص الدوائر الإلكترونية\nالمساعدة في صيانة الأجهزة\nتوثيق نتائج الفحص",
    requirements: "أساسيات الإلكترونيات\nالالتزام بإجراءات السلامة",
    skills: ["الإلكترونيات", "حل المشكلات", "السلامة المهنية"],
    status: "published", status_display: "متاحة", application_deadline: "2026-12-16"
  },
  {
    id: "4", title: "التدريب في مصنع الريادة للأنظمة الهيدروليكية", specialization: "hydraulics",
    specialization_name: "هيدروليك", provider: "4",
    provider_name: "مصنع الريادة للأنظمة الهيدروليكية", location: "غزة - الزيتون", seats: 4, free_seats: 4,
    mode: "حضوري", start_date: "2026-12-25", end_date: "2027-03-10", required_hours: 150,
    description: "مصنع متخصص في الأنظمة الهيدروليكية، يتيح للطلبة التعرف على مكونات الأنظمة وآليات التشغيل والصيانة.",
    organization_description: "مصنع متخصص في الأنظمة الهيدروليكية وتطبيقاتها الصناعية.",
    tasks: "التعرف على مكونات الأنظمة\nمتابعة أعمال الصيانة\nتطبيق إجراءات السلامة",
    requirements: "معرفة فنية أساسية\nالالتزام بتعليمات السلامة",
    skills: ["الهيدروليك", "الصيانة", "العمل الجماعي"],
    status: "published", status_display: "متاحة", application_deadline: "2026-12-19"
  },
  {
    id: "5", title: "التدريب في قناة النور الفضائية", specialization: "broadcast",
    specialization_name: "تصميم جرافيكي للفضائيات", provider: "5",
    provider_name: "قناة النور الفضائية", location: "غزة - الرمال", seats: 3, free_seats: 0,
    mode: "حضوري", start_date: "2026-12-28", end_date: "2027-03-15", required_hours: 120,
    description: "فرصة تدريبية للتعرف على الإنتاج التلفزيوني والتصميم الجرافيكي وإعداد المواد البصرية للقنوات الفضائية.",
    organization_description: "قناة إعلامية توفر خبرة عملية في الإنتاج المرئي والتصميم الجرافيكي.",
    tasks: "إعداد التصاميم والمواد البصرية\nمتابعة الإنتاج التلفزيوني\nتنظيم ملفات العمل",
    requirements: "معرفة ببرامج التصميم\nالالتزام بساعات التدريب",
    skills: ["التصميم الجرافيكي", "الإبداع", "العمل الجماعي"],
    status: "closed", status_display: "مغلقة", application_deadline: "2026-11-20"
  }
];

export function getMockOpportunity(id) {
  return MOCK_TRAINING_OPPORTUNITIES.find((item) => String(item.id) === String(id)) || null;
}

// Keep each student's demo application separate in the same browser.
const DEMO_APPLICATION_KEY = "tadreeb-demo-application-v1";

function getStudentStorageKey(user) {
  const identity = user?.id ?? user?.university_id ?? user?.username;
  return identity == null || String(identity).trim() === ""
    ? "anonymous"
    : String(identity).trim();
}

// One-time clean slate for the nine demo student accounts.
// Existing test submissions from earlier shared/local demo sessions are removed.
const DEMO_APPLICATIONS_RESET_KEY = "tadreeb-demo-applications-reset-v2";
function resetInitialDemoApplications() {
  try {
    if (localStorage.getItem(DEMO_APPLICATIONS_RESET_KEY) === "done") return;
    const demoIds = ["101", "102", "103", "104", "105", "106", "107", "108", "109"];
    for (const id of demoIds) {
      localStorage.removeItem(`${DEMO_APPLICATION_KEY}:${id}`);
    }
    // Remove the old shared key used before applications were scoped per student.
    localStorage.removeItem(DEMO_APPLICATION_KEY);
    localStorage.setItem(DEMO_APPLICATIONS_RESET_KEY, "done");
  } catch {}
}
resetInitialDemoApplications();

export function getDemoApplication(user) {
  try {
    const key = `${DEMO_APPLICATION_KEY}:${getStudentStorageKey(user)}`;
    return JSON.parse(localStorage.getItem(key) || "null");
  } catch {
    return null;
  }
}

export function saveDemoApplication(application, user) {
  const key = `${DEMO_APPLICATION_KEY}:${getStudentStorageKey(user)}`;
  localStorage.setItem(key, JSON.stringify(application));
}
