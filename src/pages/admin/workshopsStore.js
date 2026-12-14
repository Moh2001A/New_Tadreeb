const STORAGE_KEY = "tadreeb_workshops_announcements_v1";
export const WORKSHOPS_EVENT = "tadreeb-workshops-updated";

const SEED_EVENTS = [
  {
    id: "seed-1",
    type: "workshop",
    title: "ورشة مونتاج الفيديو الاحترافي",
    date: "2026-12-14",
    time: "01:00 م",
    location: "أونلاين (Zoom)",
    audience: "طلبة",
    tag: "ورشة",
    description:
      "ورشة تدريبية عملية للتعرف إلى أساسيات مونتاج الفيديو وإنتاج محتوى مرئي احترافي، مع تطبيقات عملية وإرشادات للمبتدئين.",
    status: "published",
  },
  {
    id: "seed-2",
    type: "workshop",
    title: "ورشة كتابة السيرة الذاتية والتقديم للتدريب",
    date: "2026-12-03",
    time: "10:00 ص",
    location: "القاعة 2 - المبنى الرئيسي",
    audience: "طلبة",
    tag: "ورشة",
    description: "تعرّف إلى طريقة إعداد سيرة ذاتية احترافية، وكيفية التقديم لفرص التدريب والاستعداد للمقابلات.",
    status: "published",
  },
  {
    id: "seed-3",
    type: "workshop",
    title: "ورشة أساسيات قواعد البيانات العملية",
    date: "2026-12-06",
    time: "11:00 ص",
    location: "أونلاين (Zoom)",
    audience: "طلبة",
    tag: "ورشة",
    description: "ورشة تطبيقية حول أساسيات قواعد البيانات، تصميم الجداول والعلاقات، وكتابة الاستعلامات الأساسية.",
    status: "published",
  },
  {
    id: "seed-4",
    type: "announcement",
    title: "فتح باب التسجيل في مادة التدريب الميداني",
    date: "2026-12-10",
    time: "08:00 ص",
    location: "بوابة الجامعة",
    audience: "طلبة",
    tag: "إعلان",
    description:
      "تعلن الكلية عن فتح باب التسجيل في مادة التدريب الميداني، يرجى متابعة التعليمات واستكمال إجراءات التسجيل عبر بوابة الطالب.",
    status: "published",
  },
  {
    id: "seed-5",
    type: "announcement",
    title: "ملتقى التوظيف وفرص العمل للخريجين",
    date: "2026-12-20",
    time: "09:30 ص",
    location: "ساحة الكلية",
    audience: "خريجين",
    tag: "إعلان",
    description: "ملتقى للتواصل مع المؤسسات والشركات والتعرف إلى فرص العمل المتاحة للخريجين.",
    status: "published",
  },
  {
    id: "seed-6",
    type: "announcement",
    title: "لقاء تعريفي بالتدريب الميداني للفصل القادم",
    date: "2026-12-09",
    time: "12:00 م",
    location: "قاعة المؤتمرات",
    audience: "الجميع",
    tag: "إعلان",
    description: "لقاء تعريفي يوضح آلية التدريب الميداني، متطلبات التسجيل، وآلية متابعة الطالب خلال فترة التدريب.",
    status: "published",
  },
];

// A hydraulics engineering workshop that is already running, to test grading and ending a workshop.
const SEED_COURSE_WORKSHOP = {
  id: "seed-course-hydraulics",
  type: "workshop",
  scope: "course",
  specialty: "hydraulics",
  title: "ورشة صيانة الأنظمة الهيدروليكية",
  date: "2026-12-01",
  endDate: "2027-01-15",
  time: "السبت–الأربعاء 8:00 ص",
  location: "مختبر الهيدروليك - مبنى الهندسة",
  trainer: "م. خالد أبو شعبان",
  hours: "120",
  audience: "طلبة ورشة هندسية — الهيدروليك والنيوماتيك",
  tag: "ورشة هندسية",
  description: "ورشة عملية في مختبر الهيدروليك على دوائر التحكم الهيدروليكية والنيوماتيكية وصيانتها.",
  status: "published",
};
const SEED_COURSE_FLAG = "tadreeb-seed-course-workshop-v1";

function readStored() {
  let events;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    events = Array.isArray(parsed) ? parsed : [...SEED_EVENTS];
  } catch {
    events = [...SEED_EVENTS];
  }
  // Add the running workshop once to existing browsers too; if the admin deletes it, it stays deleted.
  try {
    if (localStorage.getItem(SEED_COURSE_FLAG) !== "done") {
      if (!events.some((event) => event.id === SEED_COURSE_WORKSHOP.id)) events = [SEED_COURSE_WORKSHOP, ...events];
      localStorage.setItem(STORAGE_KEY, JSON.stringify(events));
      localStorage.setItem(SEED_COURSE_FLAG, "done");
    }
  } catch {
    /* storage unavailable */
  }
  return events;
}

export function getWorkshopEvents({ publishedOnly = false } = {}) {
  const events = readStored();
  return publishedOnly ? events.filter((event) => event.status === "published") : events;
}

export function saveWorkshopEvent(event) {
  const events = readStored();
  const next = event.id
    ? events.map((item) => (item.id === event.id ? { ...item, ...event } : item))
    : [{ ...event, id: `workshop-${Date.now()}` }, ...events];
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  window.dispatchEvent(new CustomEvent(WORKSHOPS_EVENT));
  return next;
}

export function deleteWorkshopEvent(id) {
  const next = readStored().filter((event) => event.id !== id);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  window.dispatchEvent(new CustomEvent(WORKSHOPS_EVENT));
}
