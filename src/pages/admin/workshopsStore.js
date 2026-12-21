import { isList, readJson, writeJson } from "../../services/storage";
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

// Workshops the college used to run for a course (scope "course") are gone: drop any saved ones.
const readStored = () =>
  (readJson(STORAGE_KEY, null, { accept: isList }) || SEED_EVENTS).filter((event) => event.scope !== "course");

// Throws a clear message if the browser storage is full, so the page can stop and show it.
const writeEvents = (events) => writeJson(STORAGE_KEY, events, { events: [WORKSHOPS_EVENT], required: true });

export function getWorkshopEvents({ publishedOnly = false } = {}) {
  const events = readStored();
  return publishedOnly ? events.filter((event) => event.status === "published") : events;
}

export function saveWorkshopEvent(event) {
  const events = readStored();
  const next = event.id
    ? events.map((item) => (item.id === event.id ? { ...item, ...event } : item))
    : [{ ...event, id: `workshop-${Date.now()}` }, ...events];
  writeEvents(next);
  return next;
}

export function deleteWorkshopEvent(id) {
  writeEvents(readStored().filter((event) => event.id !== id));
}
