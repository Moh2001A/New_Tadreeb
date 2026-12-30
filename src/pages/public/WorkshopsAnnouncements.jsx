import { useEffect, useRef, useState } from "react";
import { getWorkshopEvents, refreshWorkshopEvents, WORKSHOPS_EVENT } from "../admin/workshopsStore";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft, CalendarDays, MapPin, Globe2, UserRound,
  Star, X, UserPlus, ChevronDown, GraduationCap, Building2
} from "lucide-react";
import AcademicFooter from "../../components/shared/AcademicFooter";

const dateLabel = (value) => new Intl.DateTimeFormat("en-GB", { year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(`${value}T12:00:00`));

/** "إنشاء حساب جديد": opens a small menu to register as a student or as a training provider. */
function RegisterMenu({ onPick }) {
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const close = (event) => {
      if (event.type === "keydown" ? event.key === "Escape" : !box.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("touchstart", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("touchstart", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);
  const items = [
    { label: "طالب", hint: "تسجيل طالب جديد", path: "/student/register", Icon: GraduationCap },
    { label: "جهة تدريب", hint: "تسجيل جهة تدريب جديدة", path: "/training-provider/register", Icon: Building2 },
  ];
  return (
    <div ref={box} className="relative w-full sm:w-auto">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-white/70 px-2 py-2 text-[11px] font-bold leading-tight text-white transition hover:bg-white/10 sm:w-auto sm:gap-2 sm:px-4 sm:text-xs"
      >
        <UserPlus size={15} className="shrink-0" />
        <span className="whitespace-nowrap">إنشاء حساب جديد</span>
        <ChevronDown size={14} className={`shrink-0 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div
          role="menu"
          className="absolute left-0 top-full z-50 mt-2 w-full min-w-[200px] overflow-hidden rounded-xl border border-[#E0E7F2] bg-white p-1.5 text-right shadow-[0_12px_30px_rgba(15,23,42,0.18)]"
        >
          {items.map(({ label, hint, path, Icon }) => (
            <button
              key={path}
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                onPick(path);
              }}
              className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-right transition hover:bg-[#EEF3FF] focus:bg-[#EEF3FF] focus:outline-none"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#EAF0FC] text-[#103B9B]">
                <Icon size={18} />
              </span>
              <span className="min-w-0">
                <b className="block text-[13px] text-[#172033]">{label}</b>
                <small className="block text-[11px] text-[#64748B]">{hint}</small>
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** True once the element has scrolled into view (then stays true), to start its entrance animation. */
function useInView(threshold = 0.2) {
  const ref = useRef(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || shown) return undefined;
    if (typeof IntersectionObserver === "undefined") {
      setShown(true);
      return undefined;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShown(true);
          observer.disconnect();
        }
      },
      { threshold },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [shown, threshold]);
  return [ref, shown];
}

export default function WorkshopsAnnouncements() {
  const [stepsRef, stepsShown] = useInView(0.15);
  const navigate = useNavigate();
  const [events, setEvents] = useState(() => getWorkshopEvents({ publishedOnly: true }).filter((event) => event.scope !== "course"));
  useEffect(() => {
    const refresh = () => setEvents(getWorkshopEvents({ publishedOnly: true }).filter((event) => event.scope !== "course"));
    refreshWorkshopEvents().catch(() => {}); // the last saved list stays
    window.addEventListener(WORKSHOPS_EVENT, refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener(WORKSHOPS_EVENT, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);
  const [type, setType] = useState("all");
  const [period, setPeriod] = useState("all");
  const [selected, setSelected] = useState(null);
  const today = new Date();
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
  const monthEnd = new Date(today.getFullYear(), today.getMonth() + 1, 0, 23, 59, 59);
  const nextWeekEnd = new Date(today); nextWeekEnd.setDate(today.getDate() + 7); nextWeekEnd.setHours(23, 59, 59, 999);

  const filtered = events.filter((event) => event.status === "published").filter((event) => {
    if (type !== "all" && event.type !== type) return false;
    const date = new Date(`${event.date}T12:00:00`);
    if (period === "month" && (date < monthStart || date > monthEnd)) return false;
    if (period === "week" && (date < today || date > nextWeekEnd)) return false;
    return true;
  });

  const login = () => navigate("/student/login");
  const typeFilters = [{ id: "all", label: "الكل" }, { id: "workshop", label: "ورش" }, { id: "announcement", label: "إعلانات" }];
  const dateFilters = [{ id: "all", label: "كل التواريخ" }, { id: "month", label: "هذا الشهر" }, { id: "week", label: "الأسبوع القادم" }];

  return (
    <div dir="rtl" className="min-h-screen bg-[#F8FAFC] font-['Cairo'] text-[#172033]">
      <header className="sticky top-0 z-30 bg-[#103B9B] text-white shadow-sm">
        <div className="mx-auto flex w-full max-w-[1290px] flex-col gap-2 px-3 py-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-5 sm:py-0 sm:min-h-[62px]">
          <button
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
              <b className="m-0 block whitespace-nowrap text-[16px] font-bold leading-[20px] tracking-[.3px]">
                بوابة التدريب الميداني
              </b>
              <small className="m-0 mt-[2px] block whitespace-nowrap text-[11px] font-medium leading-[16px] text-white/90">
                كلية الدراسات المتوسطة - الأزهر
              </small>
            </span>
          </button>
          <div className="grid w-full grid-cols-2 items-center gap-2 sm:w-auto sm:flex sm:shrink-0 sm:gap-3">
            <button
              onClick={login}
              className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-white px-2.5 py-2 text-[11px] font-bold leading-none text-[#103B9B] transition hover:bg-blue-50 sm:w-auto sm:gap-2 sm:px-5 sm:text-xs"
            >
              <UserRound size={15} className="shrink-0" />
              <span className="whitespace-nowrap">تسجيل الدخول</span>
            </button>
            <RegisterMenu onPick={(path) => navigate(path)} />
          </div>
        </div>
      </header>

      <section className="relative isolate overflow-hidden bg-[#F2F6FC] md:h-[230px]">
        <div className="absolute inset-y-0 left-0 w-full bg-cover bg-left bg-no-repeat md:w-[78%]" style={{ backgroundImage: "url(/university.webp)" }} />
        {/* Same right-to-left fade on every screen: the text sits on the light side and the photo shows on the left.
            Phones get a wider light area and a narrower text column so the text never lands on the photo. */}
        <div className="absolute inset-0 bg-[linear-gradient(to_left,#F8FAFC_0%,#F8FAFC_52%,rgba(248,250,252,0.75)_68%,rgba(248,250,252,0)_100%)] md:bg-[linear-gradient(to_left,#F8FAFC_0%,rgba(248,250,252,0.95)_35%,rgba(248,250,252,0)_100%)]" />
        <div className="relative mx-auto flex h-full max-w-[1290px] items-center px-5">
          <div className="ml-auto mr-0 max-w-[66%] py-7 text-right sm:max-w-[60%] md:max-w-[500px] md:py-5">
            <h1 className="text-[26px] text-right font-extrabold tracking-tight text-[#103B9B] sm:text-[36px]">ورش وإعلانات</h1>
            <p className="mt-2 text-right text-[13px] font-medium leading-7 text-[#1E293B] sm:mt-3 sm:text-base sm:leading-8">تابع أحدث الورش والإعلانات الخاصة بالتدريب الميداني. الإعلانات العامة للعرض فقط، ولا تتطلب تسجيلًا أو حسابًا.</p>
            <span className="mr-0 mt-5 block h-[3px] w-[82px] bg-[#F59E0B] md:mt-7" />
          </div>
        </div>
      </section>

      <main className="mx-auto min-h-[560px] max-w-[1290px] px-5 pb-20 pt-8">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-5">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="ml-1 text-xs text-[#64748B]">النوع:</span>
            {typeFilters.map((item) => {
              const isActive = type === item.id;
              return (
                <button
                  type="button"
                  key={item.id}
                  onClick={() => setType(item.id)}
                  className={`tadreeb-filter min-h-[34px] rounded-lg border px-3 text-[12px] font-medium transition-all sm:min-h-[36px] sm:px-4 xl:h-[38px] xl:px-[19px] xl:rounded-xl xl:text-[13px] ${
                    isActive
                      ? "border-[#103B9B] bg-[#103B9B] text-white"
                      : "border-[#E2E8F0] bg-white text-[#475569] hover:border-[#103B9B]/40 hover:bg-[#F8FAFC]"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="ml-1 text-xs text-[#64748B]">التاريخ:</span>
            {dateFilters.map((item) => {
              const isActive = period === item.id;
              return (
                <button
                  type="button"
                  key={item.id}
                  onClick={() => setPeriod(item.id)}
                  className={`tadreeb-filter min-h-[34px] rounded-lg border px-3 text-[12px] font-medium transition-all sm:min-h-[36px] sm:px-4 xl:h-[38px] xl:px-[19px] xl:rounded-xl xl:text-[13px] ${
                    isActive
                      ? "border-[#103B9B] bg-[#103B9B] text-white"
                      : "border-[#E2E8F0] bg-white text-[#475569] hover:border-[#103B9B]/40 hover:bg-[#F8FAFC]"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        {filtered.length ? <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((event, index) => <article key={`${type}-${period}-${event.id}`} style={{ animationDelay: `${Math.min(index, 8) * 70}ms` }} className="tadreeb-rise flex min-h-[215px] flex-col rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-[0_7px_16px_rgba(15,23,42,0.07)] transition duration-300 ease-out hover:-translate-y-1 hover:border-[#C7D5EE] hover:shadow-[0_16px_32px_rgba(16,59,155,0.12)]">
            <div className="mb-3 flex items-center gap-2">
              <span className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold ${event.type === "workshop" ? "bg-cyan-50 text-cyan-700" : "bg-amber-50 text-amber-700"}`}><Star size={12}/>{event.tag}</span>
              <span className="rounded-lg bg-blue-50 px-2.5 py-1 text-[11px] text-blue-700">الفئة: {event.audience}</span>
            </div>
            <h2 className="mb-4 min-h-[28px] text-[16px] font-bold leading-7 text-[#172033]">{event.title}</h2>
            <div className="mb-2 flex items-center gap-2 text-xs text-[#7A8494]"><CalendarDays size={15}/><span>{dateLabel(event.date)} - {event.time}</span></div>
            <div className="mb-4 flex items-center gap-2 text-xs text-[#7A8494]">{event.location.includes("أونلاين") ? <Globe2 size={15}/> : <MapPin size={15}/>}<span>{event.location}</span></div>
            <button
              type="button"
              onClick={() => setSelected(event)}
              className="mt-auto flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-[#103B9B] bg-[#103B9B] px-4 text-[13px] font-semibold !text-white transition-all duration-200 hover:-translate-y-px hover:!border-[#0A2C78] hover:!bg-[#0A2C78] hover:!text-white hover:shadow-[0_6px_16px_rgba(9,55,154,0.28)]"
            >
              <span className="!text-white">عرض التفاصيل</span>
              <ArrowLeft size={15} className="text-white" />
            </button>
          </article>)}
        </div> : <div className="flex min-h-[300px] items-center justify-center text-center text-sm leading-7 text-[#475569]">لا توجد فعاليات مطابقة لهذه التصفية.<br/>اختر «كل التواريخ» لعرض الفعاليات المتاحة.</div>}
      </main>

      <section ref={stepsRef} className="bg-white py-12">
        <div className="mx-auto max-w-[1290px] px-5">
          <h2 className={`tadreeb-reveal text-2xl font-extrabold text-[#172033] ${stepsShown ? "is-visible" : ""}`}>ما هو التدريب الميداني؟</h2>
          <p className={`tadreeb-reveal mt-4 text-sm leading-7 text-[#8993A2] ${stepsShown ? "is-visible" : ""}`} style={{ "--reveal-delay": "80ms" }}>تجربة عملية يقضيها طالب الكلية لدى جهة تدريب مناسبة لتخصصه، لتطبيق ما تعلمه ميدانيًا واكتساب خبرة مهنية قبل التخرج.</p>
          <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ["1", "سجّل في مادة التدريب", "التسجيل في مادة التدريب الميداني عبر بوابة الجامعة."],
              ["2", "قدّم على جهة تدريب", "اختر فرصة مناسبة لتخصصك وقدّم طلبك لدى جهة واحدة فقط."],
              ["3", "نفّذ التدريب وتابعه", "تابع حضورك وسجّل تقاريرك أثناء فترة التدريب."],
              ["4", "التقييم والشهادة", "تُقيّم أداءك وتحصل على شهادة إنجاز الساعات."],
            ].map(([number, title, desc], index) => <div key={number} style={{ "--reveal-delay": `${160 + index * 110}ms` }} className={`tadreeb-reveal group rounded-2xl border border-transparent bg-[#F0F2FF] p-5 hover:-translate-y-1 hover:border-[#D6DEFA] hover:bg-[#E9EDFF] hover:shadow-[0_12px_28px_rgba(16,59,155,0.10)] ${stepsShown ? "is-visible" : ""}`}><div className="mb-4 flex items-center gap-3"><span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#103B9B] text-sm font-bold text-white transition-transform duration-300 group-hover:scale-110">{number}</span><span className="text-xs text-[#103B9B]">الخطوة {number}</span></div><h3 className="font-bold">{title}</h3><p className="mt-2 text-xs leading-6 text-[#8993A2]">{desc}</p></div>)}
          </div>
        </div>
      </section>

      <AcademicFooter audience="provider" variant="public" />

      {selected && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4" onClick={() => setSelected(null)}>
        <div dir="rtl" role="dialog" aria-modal="true" aria-labelledby="event-title" onClick={(e) => e.stopPropagation()} className="w-full max-w-xl rounded-2xl bg-white p-6 shadow-2xl">
          <div className="mb-5 flex items-start justify-between gap-4"><div><span className="rounded-lg bg-blue-50 px-3 py-1 text-xs text-[#103B9B]">{selected.tag}</span><h2 id="event-title" className="mt-3 text-xl font-bold">{selected.title}</h2></div><button onClick={() => setSelected(null)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" aria-label="إغلاق"><X size={20}/></button></div>
          <p className="text-sm leading-8 text-[#64748B]">{selected.description}</p>
          <div className="mt-5 space-y-3 border-t border-slate-100 pt-5 text-sm text-[#64748B]"><p className="flex items-center gap-2"><CalendarDays size={17}/>{dateLabel(selected.date)} - {selected.time}</p><p className="flex items-center gap-2"><MapPin size={17}/>{selected.location}</p><p className="flex items-center gap-2"><UserRound size={17}/>الفئة المستهدفة: {selected.audience}</p></div>
          <div className="mt-6 flex justify-center sm:justify-start"><button onClick={() => setSelected(null)} className="rounded-xl bg-[#103B9B] px-5 py-2.5 text-sm font-bold text-white">إغلاق</button></div>
        </div>
      </div>}
    </div>
  );
}
