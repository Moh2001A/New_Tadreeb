import { useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  Plus,
  Search,
  Pencil,
  Trash2,
  Eye,
  EyeOff,
  Megaphone,
  Users,
  CheckCircle2,
  XCircle,
  Clock3,
  X,
} from "lucide-react";
import AdminPageLayout from "../../components/admin/AdminPageLayout";
import { deleteWorkshopEvent, getWorkshopEvents, saveWorkshopEvent, WORKSHOPS_EVENT } from "./workshopsStore";
import EvaluationForm from "../../components/shared/EvaluationForm";
import { getCoursePlan } from "../student/trainingCoursePlan";
import { evaluationPassed, localDate, localToday, notifyStudent } from "../../services/trainingEvaluation";
import {
  WORKSHOP_EVALUATIONS_EVENT,
  WORKSHOP_SPECIALTIES,
  getWorkshopEvaluation,
  getWorkshopStudents,
  saveWorkshopEvaluation,
  workshopPhase,
  workshopSpecialtyLabel,
} from "../../services/engineeringWorkshops";

// scope "public": shown on the public page. scope "course": an engineering workshop (ورشة هندسية)
// for the students registered in that course and specialty; never shown publicly.
const EMPTY = {
  type: "workshop",
  scope: "public",
  specialty: "",
  title: "",
  description: "",
  date: "",
  endDate: "",
  time: "",
  location: "",
  trainer: "",
  hours: "",
  audience: "طلبة",
};

function WorkshopStudents({ workshop, onClose }) {
  const [, setTick] = useState(0);
  const [editing, setEditing] = useState("");
  const [saveError, setSaveError] = useState("");
  useEffect(() => {
    const refresh = () => setTick((v) => v + 1);
    window.addEventListener(WORKSHOP_EVALUATIONS_EVENT, refresh);
    return () => window.removeEventListener(WORKSHOP_EVALUATIONS_EVENT, refresh);
  }, []);
  const students = getWorkshopStudents(workshop);
  const plan = getCoursePlan(workshopSpecialtyLabel(workshop.specialty), "ورشة هندسية");
  const phase = workshopPhase(workshop, localToday());
  const graded = students.filter((st) => getWorkshopEvaluation(workshop.id, st.universityId)).length;
  return (
    <div
      className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-950/45 p-4"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        dir="rtl"
        role="dialog"
        aria-modal="true"
        className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-[#172033]">طلاب الورشة وتقييمهم</h2>
            <p className="mt-1 text-xs text-[#64748B]">
              {workshop.title} · {workshopSpecialtyLabel(workshop.specialty)} · {plan.codes.join(" / ")} · قُيّم {graded}{" "}
              من {students.length}
            </p>
          </div>
          <button onClick={onClose} aria-label="إغلاق" className="rounded-lg p-2 text-slate-400 hover:bg-slate-100">
            <X size={18} />
          </button>
        </div>
        <p className="mb-4 rounded-lg bg-[#F5F8FF] p-3 text-xs leading-6 text-[#334155]">
          يُضاف تلقائياً كل طالب مسجل في مساق «ورشة هندسية» بتخصص {workshopSpecialtyLabel(workshop.specialty)}. يقيّم
          المشرف الأكاديمي كل طالب بعلامة من 100، وباعتمادها تنتهي ورشته وتصدر شهادته إذا كان ناجحاً.
        </p>
        {phase === "upcoming" && (
          <p className="mb-4 rounded-lg bg-amber-50 p-3 text-xs text-amber-800">
            تبدأ الورشة بتاريخ {workshop.date}. يُتاح التقييم بعد بدء الورشة.
          </p>
        )}
        {students.length ? (
          <div className="divide-y divide-[#EEF1F6] rounded-xl border border-[#E0E7F2]">
            {students.map((st) => {
              const ev = getWorkshopEvaluation(workshop.id, st.universityId);
              const passed = evaluationPassed(ev);
              return (
                <div key={st.universityId} className="p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-bold text-[#172033]">{st.name}</p>
                      <p className="mt-0.5 text-xs text-[#64748B]">
                        {st.universityId} · {st.specialty}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {ev ? (
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${passed === false ? "bg-red-50 text-red-700" : "bg-emerald-50 text-emerald-700"}`}
                        >
                          {passed === false ? <XCircle size={13} /> : <CheckCircle2 size={13} />}
                          {ev.score != null ? `${ev.score} / 100` : ""} {passed === false ? "راسب" : "ناجح"}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-600">
                          <Clock3 size={13} />
                          بانتظار التقييم
                        </span>
                      )}
                      {phase !== "upcoming" && editing !== st.universityId && (
                        <button
                          onClick={() => setEditing(st.universityId)}
                          className="h-9 rounded-lg border border-[#103B9B] px-3 text-xs font-semibold text-[#103B9B] hover:bg-[#EEF3FF]"
                        >
                          {ev ? "تعديل النتيجة" : "تقييم الطالب"}
                        </button>
                      )}
                    </div>
                  </div>
                  {ev && editing !== st.universityId && (
                    <p className="mt-2 text-[11px] text-slate-500">
                      قُيّم بتاريخ {localDate(ev.at)}
                      {ev.editedAt ? ` · عُدّل ${localDate(ev.editedAt)}` : ""}
                      {ev.note ? ` · ${ev.note}` : ""}
                    </p>
                  )}
                  {editing === st.universityId && (
                    <div className="mt-4 rounded-xl bg-[#F8FAFC] p-4">
                      <EvaluationForm
                        plan={plan}
                        submitLabel={ev ? "حفظ النتيجة المعدّلة" : "اعتماد النتيجة وإنهاء الورشة"}
                        onSubmit={(evaluation) => {
                          try {
                            saveWorkshopEvaluation(workshop, st, evaluation);
                            setSaveError("");
                            setEditing("");
                            setTick((v) => v + 1);
                          } catch (err) {
                            setSaveError(err.message);
                          }
                        }}
                        onCancel={() => {
                          setSaveError("");
                          setEditing("");
                        }}
                      />
                      {saveError && (
                        <p role="alert" className="mt-3 rounded-lg bg-red-50 p-3 text-xs leading-6 text-red-700">
                          {saveError}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <p className="rounded-xl border border-dashed border-[#E0E7F2] p-8 text-center text-sm text-[#94A3B8]">
            لا يوجد طلاب مسجلون في مساق الورشة الهندسية بهذا التخصص.
          </p>
        )}
      </div>
    </div>
  );
}

export default function AdminWorkshops() {
  const [items, setItems] = useState(() => getWorkshopEvents());
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [editor, setEditor] = useState(null);
  const [draft, setDraft] = useState(EMPTY);
  const [studentsOf, setStudentsOf] = useState(null);
  const [scopeFilter, setScopeFilter] = useState("all");

  const refresh = () => setItems(getWorkshopEvents());
  useEffect(() => {
    window.addEventListener(WORKSHOPS_EVENT, refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener(WORKSHOPS_EVENT, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  const filtered = useMemo(
    () =>
      items.filter((item) => {
        const matchesText = `${item.title} ${item.description} ${item.location}`
          .toLowerCase()
          .includes(query.toLowerCase());
        return (
          matchesText &&
          (status === "all" || item.status === status) &&
          (scopeFilter === "all" || (scopeFilter === "course" ? item.scope === "course" : item.scope !== "course"))
        );
      }),
    [items, query, status, scopeFilter],
  );

  const published = items.filter((item) => item.status === "published").length;
  const drafts = items.filter((item) => item.status === "draft").length;
  const expired = items.filter((item) => item.date && item.date < new Date().toISOString().slice(0, 10)).length;

  const openNew = () => {
    setDraft(EMPTY);
    setEditor({ mode: "new" });
  };
  const openEdit = (item) => {
    setDraft({ ...EMPTY, ...item });
    setEditor({ mode: "edit", id: item.id });
  };
  const isCourse = draft.type === "workshop" && draft.scope === "course";
  const invalid =
    !draft.title.trim() ||
    !draft.date ||
    !draft.description.trim() ||
    (isCourse && (!draft.specialty || (draft.endDate && draft.endDate < draft.date)));
  const save = (publish) => {
    if (invalid) return;
    const next = { ...draft, scope: draft.type === "workshop" ? draft.scope : "public" };
    if (next.scope === "course") next.audience = `طلبة ورشة هندسية — ${workshopSpecialtyLabel(next.specialty)}`;
    const wasPublished = items.some((item) => item.id === next.id && item.status === "published");
    try {
      saveWorkshopEvent({
        ...next,
        tag: next.type === "workshop" ? (next.scope === "course" ? "ورشة هندسية" : "ورشة") : "إعلان",
        status: publish ? "published" : "draft",
      });
    } catch (err) {
      window.alert(err.message);
      return; // nothing was saved: keep the editor open and notify no one
    }
    if (publish && next.scope === "course" && !wasPublished) {
      getWorkshopStudents(next).forEach((st) =>
        notifyStudent(st.universityId, {
          title: "نُشرت ورشتك الهندسية",
          message: `«${next.title}» تبدأ بتاريخ ${next.date}${next.location ? ` في ${next.location}` : ""}. تابع تفاصيلها من صفحة تدريبي.`,
        }),
      );
    }
    refresh();
    setEditor(null);
  };
  const remove = (id) => {
    if (!window.confirm("هل تريد حذف هذا الإعلان؟")) return;
    try {
      deleteWorkshopEvent(id);
    } catch (err) {
      window.alert(err.message);
    }
    refresh();
  };

  return (
    <AdminPageLayout breadcrumb="الورشات" className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-bold m-0 text-[24px] font-bold leading-[1.4] text-[#172033] sm:text-[28px]">
            الورشات والإعلانات
          </h1>
          <p className="mt-2 text-[13px] leading-7 text-[#64748B]">
            الورشات العامة والإعلانات تظهر في الصفحة الرئيسية. الورشات الهندسية خاصة بطلاب مساق «ورشة هندسية» في تخصصها،
            ويقيّمهم المشرف الأكاديمي من هنا.
          </p>
        </div>
        <button
          onClick={openNew}
          className="inline-flex h-11 items-center gap-2 rounded-lg bg-[#103B9B] px-5 text-sm font-semibold text-white transition hover:-translate-y-px hover:bg-[#0A2C78]"
        >
          <Plus size={17} /> إضافة ورشة / إعلان
        </button>
      </header>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          ["منشورة", published, Megaphone],
          ["مسودات", drafts, Pencil],
          ["منتهية", expired, CalendarDays],
        ].map(([label, value, Icon]) => (
          <article
            key={label}
            className="flex items-center justify-between rounded-xl border border-[#E0E7F2] bg-white p-5"
          >
            <span className="text-sm text-[#64748B]">{label}</span>
            <div className="flex items-center gap-3">
              <strong className="text-2xl text-[#103B9B]">{value}</strong>
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#EAF0FC] text-[#103B9B]">
                <Icon size={19} />
              </span>
            </div>
          </article>
        ))}
      </section>

      <section className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute right-3 top-3 text-[#94A3B8]" size={17} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ابحث باسم الورشة أو الإعلان..."
            className="h-11 w-full rounded-lg border border-[#E0E7F2] bg-white pr-10 pl-3 text-sm outline-none focus:border-[#103B9B]"
          />
        </div>
        <select
          value={scopeFilter}
          onChange={(e) => setScopeFilter(e.target.value)}
          className="h-11 rounded-lg border border-[#E0E7F2] bg-white px-4 text-sm text-[#334155]"
        >
          <option value="all">كل الأنواع</option>
          <option value="public">العامة والإعلانات</option>
          <option value="course">الورشات الهندسية</option>
        </select>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="h-11 rounded-lg border border-[#E0E7F2] bg-white px-4 text-sm text-[#334155]"
        >
          <option value="all">كل الحالات</option>
          <option value="published">منشورة</option>
          <option value="draft">مسودات</option>
        </select>
      </section>

      <section className="overflow-hidden rounded-xl border border-[#E0E7F2] bg-white">
        {filtered.length ? (
          filtered.map((item) => (
            <article
              key={item.id}
              className="flex flex-col gap-4 border-b border-[#EEF1F6] p-5 last:border-0 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold ${item.scope === "course" ? "bg-[#EAF0FC] text-[#103B9B]" : item.type === "workshop" ? "bg-cyan-50 text-cyan-700" : "bg-amber-50 text-amber-700"}`}
                  >
                    {item.scope === "course"
                      ? `ورشة هندسية · ${workshopSpecialtyLabel(item.specialty)}`
                      : item.type === "workshop"
                        ? "ورشة عامة"
                        : "إعلان"}
                  </span>
                  {item.scope === "course" && (
                    <span className="rounded-lg bg-slate-50 px-2.5 py-1 text-[11px] text-slate-500">
                      لا تظهر في الصفحة العامة
                    </span>
                  )}
                  <span
                    className={`rounded-lg px-2.5 py-1 text-[11px] ${item.status === "published" ? "bg-green-50 text-green-700" : "bg-slate-100 text-slate-600"}`}
                  >
                    {item.status === "published" ? "منشورة" : "مسودة"}
                  </span>
                </div>
                <h2 className="m-0 text-[16px] font-bold text-[#172033]">{item.title}</h2>
                <p className="mt-1 line-clamp-2 text-xs leading-6 text-[#64748B]">{item.description}</p>
                <p className="mt-1 text-[11px] text-[#94A3B8]">
                  {item.date}
                  {item.endDate ? ` — ${item.endDate}` : ""} · {item.time || "—"} · {item.location || "لم يحدد المكان"}{" "}
                  ·{" "}
                  {item.scope === "course"
                    ? `المدرب: ${item.trainer || "—"} · ${getWorkshopStudents(item).length} طالب`
                    : item.audience || "الجميع"}
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-2">
                {item.scope === "course" && (
                  <button
                    onClick={() => setStudentsOf(item)}
                    className="flex h-9 items-center gap-1.5 rounded-lg bg-[#103B9B] px-3 text-xs font-semibold text-white hover:bg-[#0A2C78]"
                  >
                    <Users size={15} /> الطلاب والتقييم
                  </button>
                )}
                <button
                  onClick={() => {
                    try {
                      saveWorkshopEvent({ ...item, status: item.status === "published" ? "draft" : "published" });
                    } catch (err) {
                      window.alert(err.message);
                    }
                  }}
                  title={item.status === "published" ? "تحويل إلى مسودة" : "نشر"}
                  className="flex h-9 items-center gap-1.5 rounded-lg border border-[#DCE4F1] px-3 text-xs text-[#103B9B] hover:bg-[#F4F7FC]"
                >
                  {item.status === "published" ? (
                    <>
                      <EyeOff size={15} /> إلغاء النشر
                    </>
                  ) : (
                    <>
                      <Eye size={15} /> نشر
                    </>
                  )}
                </button>
                <button
                  onClick={() => openEdit(item)}
                  title="تعديل"
                  className="flex h-9 items-center gap-1.5 rounded-lg border border-[#DCE4F1] px-3 text-xs text-[#334155] hover:bg-slate-50"
                >
                  <Pencil size={15} /> تعديل
                </button>
                <button
                  onClick={() => remove(item.id)}
                  title="حذف"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-red-100 text-red-600 hover:bg-red-50"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </article>
          ))
        ) : (
          <div className="p-12 text-center text-sm text-[#94A3B8]">لا توجد ورشات أو إعلانات مطابقة.</div>
        )}
      </section>

      {editor && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/45 p-4"
          onMouseDown={(e) => e.target === e.currentTarget && setEditor(null)}
        >
          <div
            dir="rtl"
            role="dialog"
            aria-modal="true"
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"
          >
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#172033]">
                {editor.mode === "edit" ? "تعديل الورشة / الإعلان" : "إضافة ورشة / إعلان"}
              </h2>
              <button
                onClick={() => setEditor(null)}
                className="rounded-lg px-3 py-1 text-xl text-slate-400 hover:bg-slate-100"
              >
                ×
              </button>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="text-xs font-semibold text-[#475569]">
                النوع
                <select
                  value={draft.type}
                  onChange={(e) => setDraft({ ...draft, type: e.target.value })}
                  className="mt-2 h-11 w-full rounded-lg border border-slate-200 px-3 text-sm"
                >
                  <option value="workshop">ورشة</option>
                  <option value="announcement">إعلان</option>
                </select>
              </label>
              {draft.type === "workshop" && (
                <label className="text-xs font-semibold text-[#475569]">
                  نطاق الورشة
                  <select
                    value={draft.scope}
                    onChange={(e) => setDraft({ ...draft, scope: e.target.value })}
                    className="mt-2 h-11 w-full rounded-lg border border-slate-200 px-3 text-sm"
                  >
                    <option value="public">ورشة عامة (الصفحة الرئيسية)</option>
                    <option value="course">ورشة هندسية لمساق</option>
                  </select>
                </label>
              )}
              {isCourse ? (
                <>
                  <label className="text-xs font-semibold text-[#475569]">
                    التخصص *
                    <select
                      value={draft.specialty}
                      onChange={(e) => setDraft({ ...draft, specialty: e.target.value })}
                      className="mt-2 h-11 w-full rounded-lg border border-slate-200 px-3 text-sm"
                    >
                      <option value="">اختر التخصص</option>
                      {WORKSHOP_SPECIALTIES.map((sp) => (
                        <option key={sp.key} value={sp.key}>
                          {sp.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="text-xs font-semibold text-[#475569]">
                    المدرب / المشرف
                    <input
                      value={draft.trainer}
                      onChange={(e) => setDraft({ ...draft, trainer: e.target.value })}
                      className="mt-2 h-11 w-full rounded-lg border border-slate-200 px-3 text-sm"
                      placeholder="اسم مدرب الورشة"
                    />
                  </label>
                  <label className="text-xs font-semibold text-[#475569]">
                    عدد الساعات
                    <input
                      type="number"
                      min="1"
                      value={draft.hours}
                      onChange={(e) => setDraft({ ...draft, hours: e.target.value })}
                      className="mt-2 h-11 w-full rounded-lg border border-slate-200 px-3 text-sm"
                      placeholder="مثال: 120"
                    />
                  </label>
                  {draft.specialty && (
                    <p className="sm:col-span-2 rounded-lg bg-[#F5F8FF] p-3 text-[11px] leading-6 text-[#334155]">
                      سيُضاف تلقائياً {getWorkshopStudents(draft).length} طالب مسجل في مساق «ورشة هندسية» بتخصص{" "}
                      {workshopSpecialtyLabel(draft.specialty)}، ولن تظهر الورشة في الصفحة العامة.
                    </p>
                  )}
                </>
              ) : (
                <label className="text-xs font-semibold text-[#475569]">
                  الفئة المستهدفة
                  <select
                    value={draft.audience}
                    onChange={(e) => setDraft({ ...draft, audience: e.target.value })}
                    className="mt-2 h-11 w-full rounded-lg border border-slate-200 px-3 text-sm"
                  >
                    <option>طلبة</option>
                    <option>خريجين</option>
                    <option>الجميع</option>
                  </select>
                </label>
              )}
              <label className="sm:col-span-2 text-xs font-semibold text-[#475569]">
                العنوان *
                <input
                  value={draft.title}
                  onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                  className="mt-2 h-11 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-[#103B9B]"
                  placeholder="عنوان الورشة أو الإعلان"
                />
              </label>
              <label className="sm:col-span-2 text-xs font-semibold text-[#475569]">
                الوصف *
                <textarea
                  rows={4}
                  value={draft.description}
                  onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                  className="mt-2 w-full rounded-lg border border-slate-200 p-3 text-sm outline-none focus:border-[#103B9B]"
                  placeholder="اكتب تفاصيل الورشة أو الإعلان"
                />
              </label>
              <label className="text-xs font-semibold text-[#475569]">
                {isCourse ? "تاريخ البدء *" : "التاريخ *"}
                <input
                  type="date"
                  value={draft.date}
                  onChange={(e) => setDraft({ ...draft, date: e.target.value })}
                  className="mt-2 h-11 w-full rounded-lg border border-slate-200 px-3 text-sm"
                />
              </label>
              {isCourse && (
                <label className="text-xs font-semibold text-[#475569]">
                  تاريخ الانتهاء
                  <input
                    type="date"
                    min={draft.date || undefined}
                    value={draft.endDate}
                    onChange={(e) => setDraft({ ...draft, endDate: e.target.value })}
                    className="mt-2 h-11 w-full rounded-lg border border-slate-200 px-3 text-sm"
                  />
                </label>
              )}
              <label className="text-xs font-semibold text-[#475569]">
                {isCourse ? "مواعيد الحضور" : "الوقت"}
                <input
                  value={draft.time}
                  onChange={(e) => setDraft({ ...draft, time: e.target.value })}
                  className="mt-2 h-11 w-full rounded-lg border border-slate-200 px-3 text-sm"
                  placeholder="مثال: 10:00 ص"
                />
              </label>
              <label className="sm:col-span-2 text-xs font-semibold text-[#475569]">
                المكان
                <input
                  value={draft.location}
                  onChange={(e) => setDraft({ ...draft, location: e.target.value })}
                  className="mt-2 h-11 w-full rounded-lg border border-slate-200 px-3 text-sm"
                  placeholder="المكان أو رابط اللقاء"
                />
              </label>
            </div>
            <div className="mt-6 flex flex-wrap justify-end gap-2">
              <button
                onClick={() => save(false)}
                className="h-10 rounded-lg border border-[#DCE4F1] px-5 text-sm text-[#334155] hover:bg-slate-50"
              >
                حفظ كمسودة
              </button>
              <button
                onClick={() => save(true)}
                className="h-10 rounded-lg bg-[#103B9B] px-5 text-sm font-semibold text-white hover:bg-[#0A2C78]"
              >
                نشر الآن
              </button>
            </div>
            {invalid && (
              <p className="mt-3 text-right text-[11px] text-[#94A3B8]">
                {isCourse
                  ? "العنوان والوصف والتخصص وتاريخ البدء حقول مطلوبة، وتاريخ الانتهاء لا يسبق البدء."
                  : "العنوان والوصف والتاريخ حقول مطلوبة للنشر أو الحفظ."}
              </p>
            )}
          </div>
        </div>
      )}
      {studentsOf && <WorkshopStudents workshop={studentsOf} onClose={() => setStudentsOf(null)} />}
    </AdminPageLayout>
  );
}
