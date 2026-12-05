
import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import workshopsHero from "../../assets/workshops-hero.webp";
import {
  ArrowLeft,
  CalendarDays,
  MapPin,
  Globe2,
  UserRound,
  Star,
  X,
  Mail,
  Phone,
  MapPinned
} from "lucide-react";

const EVENTS = [
  {
    id: 1,
    type: "workshop",
    title: "ورشة مونتاج الفيديو الاحترافي",
    date: "2026-12-14",
    time: "01:00 م",
    location: "أونلاين (Zoom)",
    audience: "طلبة",
    tag: "ورشة",
    description: "ورشة تدريبية عملية للتعرف إلى أساسيات مونتاج الفيديو وإنتاج محتوى مرئي احترافي، مع تطبيقات عملية وإرشادات للمبتدئين."
  },
  {
    id: 2,
    type: "workshop",
    title: "ورشة كتابة السيرة الذاتية والتقديم للتدريب",
    date: "2026-12-03",
    time: "10:00 ص",
    location: "القاعة 2 - المبنى الرئيسي",
    audience: "طلبة",
    tag: "ورشة",
    description: "تعرّف إلى طريقة إعداد سيرة ذاتية احترافية، وكيفية التقديم لفرص التدريب والاستعداد للمقابلات."
  },
  {
    id: 3,
    type: "workshop",
    title: "ورشة أساسيات قواعد البيانات العملية",
    date: "2026-12-06",
    time: "11:00 ص",
    location: "أونلاين (Zoom)",
    audience: "طلبة",
    tag: "ورشة",
    description: "ورشة تطبيقية حول أساسيات قواعد البيانات، تصميم الجداول والعلاقات، وكتابة الاستعلامات الأساسية."
  },
  {
    id: 4,
    type: "announcement",
    title: "فتح باب التسجيل في مادة التدريب الميداني",
    date: "2026-12-10",
    time: "08:00 ص",
    location: "بوابة الجامعة",
    audience: "طلبة",
    tag: "إعلان",
    description: "تعلن الكلية عن فتح باب التسجيل في مادة التدريب الميداني، يرجى متابعة التعليمات واستكمال إجراءات التسجيل عبر بوابة الطالب."
  },
  {
    id: 5,
    type: "announcement",
    title: "ملتقى التوظيف وفرص العمل للخريجين",
    date: "2026-12-20",
    time: "09:30 ص",
    location: "ساحة الكلية",
    audience: "خريجين",
    tag: "إعلان",
    description: "ملتقى للتواصل مع المؤسسات والشركات والتعرف إلى فرص العمل المتاحة للخريجين."
  },
  {
    id: 6,
    type: "announcement",
    title: "لقاء تعريفي بالتدريب الميداني للفصل القادم",
    date: "2026-12-09",
    time: "12:00 م",
    location: "قاعة المؤتمرات",
    audience: "الجميع",
    tag: "إعلان",
    description: "لقاء تعريفي يوضح آلية التدريب الميداني، متطلبات التسجيل، وآلية متابعة الطالب خلال فترة التدريب."
  }
];

const dateLabel = (value) =>
  new Intl.DateTimeFormat("en-GB", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).format(new Date(`${value}T12:00:00`));

export default function WorkshopsAnnouncements() {
  const navigate = useNavigate();
  const location = useLocation();

  const [type, setType] = useState("all");
  const [period, setPeriod] = useState("all");
  const [selected, setSelected] = useState(null);

  // Allow a notification to open the exact workshop/announcement directly.
  useEffect(() => {
    const eventId = new URLSearchParams(location.search).get("event");
    if (!eventId) return;
    const event = EVENTS.find(item => String(item.id) === eventId);
    if (event) setSelected(event);
  }, [location.search]);

  const today = new Date();

  const monthStart = new Date(
    today.getFullYear(),
    today.getMonth(),
    1
  );

  const monthEnd = new Date(
    today.getFullYear(),
    today.getMonth() + 1,
    0,
    23,
    59,
    59
  );

  const nextWeekEnd = new Date(today);
  nextWeekEnd.setDate(today.getDate() + 7);
  nextWeekEnd.setHours(23, 59, 59, 999);

  const filtered = EVENTS.filter((event) => {
    if (type !== "all" && event.type !== type) return false;

    const date = new Date(`${event.date}T12:00:00`);

    if (period === "month" && (date < monthStart || date > monthEnd))
      return false;

    if (period === "week" && (date < today || date > nextWeekEnd))
      return false;

    return true;
  });

  const login = () => navigate("/student/login");

  const typeFilters = [
    { id: "all", label: "الكل" },
    { id: "workshop", label: "ورش" },
    { id: "announcement", label: "إعلانات" }
  ];

  const dateFilters = [
    { id: "all", label: "كل التواريخ" },
    { id: "month", label: "هذا الشهر" },
    { id: "week", label: "الأسبوع القادم" }
  ];

  return (
    <div
      dir="rtl"
      className="min-h-screen bg-[#F8FAFC] font-['Cairo'] text-[#1E293B]"
    >

      {/* Header */}
      <header className="sticky top-0 z-30 bg-[#103B9B] text-white shadow-sm">
        <div className="mx-auto flex w-full max-w-[1290px] flex-col gap-2 px-3 py-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-5 sm:py-0 sm:min-h-[62px]">

          {/* Brand: identical wording and typography to the portal sidebar */}
          <button data-tadreeb-motion="button"
            onClick={() => navigate("/")}
            dir="rtl"
            className="flex w-full min-w-0 items-center justify-start gap-2.5 text-right sm:w-auto sm:gap-3"
            aria-label="الرئيسية"
          >
            <img
              src="/logo.svg"
              alt="شعار بوابة التدريب الميداني"
              className="h-11 w-11 shrink-0 object-contain sm:h-[48px] sm:w-[48px]"
            />

            <span className="min-w-0">
              <b className="m-0 block whitespace-nowrap text-[15px] font-bold leading-[20px] tracking-[.3px]">
                بوابة التدريب الميداني
              </b>
              <small className="m-0 mt-[2px] block whitespace-nowrap text-[11px] font-medium leading-[16px] text-white/90">
                كلية الدراسات المتوسطة - الأزهر
              </small>
            </span>
          </button>

          {/* Keep both actions visible on every screen size */}
          <div className="grid w-full grid-cols-2 items-center gap-2 sm:w-auto sm:flex sm:shrink-0 sm:gap-3">
            <button data-tadreeb-motion="button"
              onClick={login}
              className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-white px-2.5 py-2 text-[11px] font-bold leading-none text-[#103B9B] transition hover:bg-blue-50 sm:w-auto sm:gap-2 sm:px-5 sm:text-xs"
            >
              <UserRound size={15} className="shrink-0" />
              <span className="whitespace-nowrap">تسجيل الدخول</span>
            </button>

            <button data-tadreeb-motion="button"
              onClick={() => navigate("/training-provider/register")}
              className="inline-flex min-h-[40px] w-full items-center justify-center whitespace-nowrap rounded-xl border border-white/70 px-2 py-2 text-[10px] font-bold leading-tight text-white transition hover:bg-white/10 sm:w-auto sm:px-4 sm:text-xs"
            >
              <span className="whitespace-nowrap">تسجيل جهة جديدة</span>
            </button>
          </div>

        </div>
      </header>

      {/* Hero Section */}
      <section className="relative isolate h-[230px] overflow-hidden bg-[#F2F6FC]">

        <div
          className="absolute inset-y-0 left-0 w-[78%] bg-cover bg-left bg-no-repeat"
          style={{ backgroundImage: `url(${workshopsHero})` }}
        />

        <div className="absolute inset-0 bg-gradient-to-l from-[#F8FAFC] via-[#F8FAFC]/95 via-35% to-transparent" />

        <div className="relative mx-auto flex h-full max-w-[1290px] items-center px-5">

          {/* النص بمحاذاة اليمين */}
          <div className="ml-auto mr-0 max-w-[470px] py-5 text-right">

            <h1 className="text-3xl font-extrabold tracking-tight text-[#103B9B] sm:text-[36px]">
              ورش وإعلانات
            </h1>

            <p className="mt-3 text-right text-sm leading-7 text-[#475569]">
              تابع أحدث الورش والإعلانات الخاصة بالتدريب الميداني،
              والإعلانات العامة للعرض فقط ولا تتطلب تسجيلًا أو حسابًا.
            </p>

            <span className="mr-0 mt-7 block h-[3px] w-[82px] bg-[#F59E0B]" />

          </div>
        </div>
      </section>

      {/* Events Section */}
      <main className="mx-auto min-h-[560px] max-w-[1290px] px-5 pb-20 pt-8">

        {/* Filters */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-5">

          <div className="flex flex-wrap items-center gap-2.5">
            <span className="ml-1 text-xs text-[#64748B]">
              النوع:
            </span>

            {typeFilters.map((item) => (
              <button data-tadreeb-motion="button"
                key={item.id}
                onClick={() => setType(item.id)}
                className={`rounded-full border px-4 py-2 text-xs transition ${
                  type === item.id
                    ? "border-[#103B9B] bg-[#103B9B] text-white"
                    : "border-[#103B9B] bg-white text-[#103B9B] hover:bg-blue-50"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <span className="ml-1 text-xs text-[#64748B]">
              التاريخ:
            </span>

            {dateFilters.map((item) => (
              <button data-tadreeb-motion="button"
                key={item.id}
                onClick={() => setPeriod(item.id)}
                className={`rounded-full border px-4 py-2 text-xs transition ${
                  period === item.id
                    ? "border-[#103B9B] bg-[#103B9B] text-white"
                    : "border-[#103B9B] bg-white text-[#103B9B] hover:bg-blue-50"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

        </div>

        {/* Events Cards */}
        {filtered.length ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">

            {filtered.map((event) => (
              <article
                key={event.id}
                className="flex min-h-[215px] flex-col rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-[0_7px_16px_rgba(15,23,42,0.07)] transition hover:-translate-y-0.5 hover:shadow-lg"
              >

                <div className="mb-3 flex items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold ${
                      event.type === "workshop"
                        ? "bg-cyan-50 text-cyan-700"
                        : "bg-amber-50 text-amber-700"
                    }`}
                  >
                    <Star size={12} />
                    {event.tag}
                  </span>

                  <span className="rounded-md bg-blue-50 px-2.5 py-1 text-[11px] text-blue-700">
                    الفئة: {event.audience}
                  </span>
                </div>

                <h2 className="mb-4 min-h-[28px] text-[15px] font-bold leading-7 text-[#202B3D]">
                  {event.title}
                </h2>

                <div className="mb-2 flex items-center gap-2 text-xs text-[#7A8494]">
                  <CalendarDays size={15} />
                  <span>
                    {dateLabel(event.date)} - {event.time}
                  </span>
                </div>

                <div className="mb-4 flex items-center gap-2 text-xs text-[#7A8494]">
                  {event.location.includes("أونلاين") ? (
                    <Globe2 size={15} />
                  ) : (
                    <MapPin size={15} />
                  )}
                  <span>{event.location}</span>
                </div>

                <button data-tadreeb-motion="button"
                  onClick={() => setSelected(event)}
                  className="mt-auto flex h-9 w-full items-center justify-center gap-2 rounded-xl border border-[#103B9B] text-xs font-semibold text-[#103B9B] transition hover:bg-[#103B9B] hover:text-white"
                >
                  عرض التفاصيل
                  <ArrowLeft size={15} />
                </button>

              </article>
            ))}

          </div>
        ) : (
          <div className="flex min-h-[300px] items-center justify-center text-center text-sm leading-7 text-[#475569]">
            لا توجد فعاليات مطابقة لهذه التصفية.
            <br />
            اختر «كل التواريخ» لعرض الفعاليات المتاحة.
          </div>
        )}

      </main>

      {/* About Training */}
      <section className="bg-white py-12">
        <div className="mx-auto max-w-[1290px] px-5">

          <h2 className="text-2xl font-extrabold text-[#202B3D]">
            ما هو التدريب الميداني؟
          </h2>

          <p className="mt-4 text-sm leading-7 text-[#8993A2]">
            تجربة عملية يقضيها طالب الكلية لدى جهة تدريب مناسبة لتخصصه،
            لتطبيق ما تعلمه ميدانيًا واكتساب خبرة مهنية قبل التخرج.
          </p>

          <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">

            {[
              ["1", "سجّل في مادة التدريب", "التسجيل في مادة التدريب الميداني عبر بوابة الجامعة."],
              ["2", "قدّم على جهة تدريب", "اختر فرصة مناسبة لتخصصك وقدّم طلبك لدى جهة واحدة فقط."],
              ["3", "نفّذ التدريب وتابعه", "تابع حضورك وسجّل تقاريرك أثناء فترة التدريب."],
              ["4", "التقييم والشهادة", "تُقيّم أداءك وتحصل على شهادة إنجاز الساعات."]
            ].map(([number, title, desc]) => (
              <div
                key={number}
                className="rounded-2xl bg-[#F0F2FF] p-5"
              >

                <div className="mb-4 flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#103B9B] text-sm font-bold text-white">
                    {number}
                  </span>

                  <span className="text-xs text-[#103B9B]">
                    الخطوة {number}
                  </span>
                </div>

                <h3 className="font-bold">
                  {title}
                </h3>

                <p className="mt-2 text-xs leading-6 text-[#8993A2]">
                  {desc}
                </p>

              </div>
            ))}

          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#103B9B] py-7 text-white">
        <div className="mx-auto flex max-w-[1290px] flex-wrap items-center justify-between gap-5 px-5 text-xs">

          <div>
            <b className="block text-sm">
              بوابة التدريب الميداني
            </b>

            <span className="mt-2 block text-blue-100">
              كلية الدراسات المتوسطة - جامعة الأزهر - غزة
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-blue-50">

            <span className="inline-flex items-center gap-2">
              <MapPinned size={14} />
              غزة - فلسطين
            </span>

            <span className="inline-flex items-center gap-2">
              <Phone size={14} />
              +970 000 000 000
            </span>

            <span className="inline-flex items-center gap-2">
              <Mail size={14} />
              training@example.edu
            </span>

          </div>

          <span className="text-blue-100">
            جميع الحقوق محفوظة © 2026
          </span>

        </div>
      </footer>

      {/* Event Details Modal */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          onClick={() => setSelected(null)}
        >

          <div
            dir="rtl"
            role="dialog"
            aria-modal="true"
            aria-labelledby="event-title"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl rounded-2xl bg-white p-6 shadow-2xl"
          >

            <div className="mb-5 flex items-start justify-between gap-4">

              <div>
                <span className="rounded-md bg-blue-50 px-3 py-1 text-xs text-[#103B9B]">
                  {selected.tag}
                </span>

                <h2
                  id="event-title"
                  className="mt-3 text-xl font-bold"
                >
                  {selected.title}
                </h2>
              </div>

              <button data-tadreeb-motion="button"
                onClick={() => setSelected(null)}
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                aria-label="إغلاق"
              >
                <X size={20} />
              </button>

            </div>

            <p className="text-sm leading-8 text-[#64748B]">
              {selected.description}
            </p>

            <div className="mt-5 space-y-3 border-t border-slate-100 pt-5 text-sm text-[#64748B]">

              <p className="flex items-center gap-2">
                <CalendarDays size={17} />
                {dateLabel(selected.date)} - {selected.time}
              </p>

              <p className="flex items-center gap-2">
                <MapPin size={17} />
                {selected.location}
              </p>

              <p className="flex items-center gap-2">
                <UserRound size={17} />
                الفئة المستهدفة: {selected.audience}
              </p>

            </div>

            <div className="mt-6 flex justify-end">
              <button data-tadreeb-motion="button"
                onClick={() => setSelected(null)}
                className="rounded-xl bg-[#103B9B] px-5 py-2.5 text-sm font-bold text-white"
              >
                إغلاق
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
