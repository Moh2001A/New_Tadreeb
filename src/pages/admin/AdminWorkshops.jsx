import { useEffect, useMemo, useState } from "react";
import { CalendarDays, Plus, Search, Pencil, Trash2, Eye, EyeOff, Megaphone } from "lucide-react";
import { localToday } from "../../services/trainingEvaluation";
import AdminPageLayout from "../../components/admin/AdminPageLayout";
import DeleteDialog from "../../components/admin/DeleteDialog";
import TimeWheelPicker from "../../components/shared/TimeWheelPicker";
import ArabicDatePicker from "../../components/shared/ArabicDatePicker";
import { deleteWorkshopEvent, getWorkshopEvents, saveWorkshopEvent, WORKSHOPS_EVENT } from "./workshopsStore";

// Workshops and announcements shown on the public home pages. The workshops students train in are
// published by the training providers or proposed by the students.
const EMPTY = {
  type: "workshop",
  title: "",
  description: "",
  date: "",
  time: "",
  location: "",
  audience: "طلبة",
};

export default function AdminWorkshops() {
  const [items, setItems] = useState(() => getWorkshopEvents());
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [editor, setEditor] = useState(null);
  const [draft, setDraft] = useState(EMPTY);
  const [deleteTarget, setDeleteTarget] = useState(null);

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
        return matchesText && (status === "all" || item.status === status);
      }),
    [items, query, status],
  );

  const published = items.filter((item) => item.status === "published").length;
  const drafts = items.filter((item) => item.status === "draft").length;
  const expired = items.filter((item) => item.date && item.date < localToday()).length;

  const openNew = () => {
    setDraft(EMPTY);
    setEditor({ mode: "new" });
  };
  const openEdit = (item) => {
    setDraft({ ...EMPTY, ...item });
    setEditor({ mode: "edit", id: item.id });
  };
  const invalid = !draft.title.trim() || !draft.date || !draft.description.trim();
  const save = async (publish) => {
    if (invalid) return;
    try {
      await saveWorkshopEvent({
        ...draft,
        tag: draft.type === "workshop" ? "ورشة" : "إعلان",
        status: publish ? "published" : "draft",
      });
    } catch (err) {
      window.alert(err.message);
      return; // nothing was saved: keep the editor open
    }
    refresh();
    setEditor(null);
  };

  return (
    <AdminPageLayout breadcrumb="الورشات" className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-bold m-0 text-[24px] font-bold leading-[1.4] text-[#172033] sm:text-[28px]">
            الورشات والإعلانات
          </h1>
          <p className="mt-2 text-[13px] leading-7 text-[#64748B]">
            الورشات والإعلانات التي تضيفها هنا تظهر في الصفحة الرئيسية للبوابة.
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
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold ${item.type === "workshop" ? "bg-cyan-50 text-cyan-700" : "bg-amber-50 text-amber-700"}`}
                  >
                    {item.type === "workshop" ? "ورشة" : "إعلان"}
                  </span>
                  <span
                    className={`rounded-lg px-2.5 py-1 text-[11px] ${item.status === "published" ? "bg-green-50 text-green-700" : "bg-slate-100 text-slate-600"}`}
                  >
                    {item.status === "published" ? "منشورة" : "مسودة"}
                  </span>
                </div>
                <h2 className="m-0 text-[16px] font-bold text-[#172033]">{item.title}</h2>
                <p className="mt-1 line-clamp-2 text-xs leading-6 text-[#64748B]">{item.description}</p>
                <p className="mt-1 text-[11px] text-[#94A3B8]">
                  {item.date} · {item.time || "—"} · {item.location || "لم يحدد المكان"} · {item.audience || "الجميع"}
                </p>
              </div>
              <div className="shrink-0 btn-row">
                <button
                  onClick={async () => {
                    try {
                      await saveWorkshopEvent({ ...item, status: item.status === "published" ? "draft" : "published" });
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
                  onClick={() => setDeleteTarget(item)}
                  title="حذف"
                  className="flex h-9 items-center gap-1.5 rounded-lg border border-red-100 px-3 text-xs text-red-600 hover:bg-red-50"
                >
                  <Trash2 size={15} /> حذف
                </button>
              </div>
            </article>
          ))
        ) : (
          <div className="p-12 text-center text-sm text-[#94A3B8]">لا توجد ورشات أو إعلانات مطابقة.</div>
        )}
      </section>

      {deleteTarget && (
        <DeleteDialog
          title={deleteTarget.type === "workshop" ? "حذف الورشة" : "حذف الإعلان"}
          confirmLabel="تأكيد الحذف"
          busyLabel="جارٍ الحذف..."
          onConfirm={async () => {
            await deleteWorkshopEvent(deleteTarget.id);
            refresh();
          }}
          onClose={() => setDeleteTarget(null)}
        >
          هل أنت متأكد من حذف «{deleteTarget.title}»؟
          {deleteTarget.status === "published" &&
            ` ${deleteTarget.type === "workshop" ? "ستختفي" : "سيختفي"} من الصفحة الرئيسية للبوابة.`}{" "}
          لا يمكن التراجع عن هذه العملية.
        </DeleteDialog>
      )}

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
              <div className="text-xs font-semibold text-[#475569]">
                <label htmlFor="workshop-date">التاريخ *</label>
                <div className="mt-2">
                  <ArabicDatePicker
                    id="workshop-date"
                    value={draft.date}
                    onChange={(date) => setDraft({ ...draft, date })}
                    placeholder="اختر التاريخ"
                  />
                </div>
              </div>
              <div className="text-xs font-semibold text-[#475569]">
                <label htmlFor="workshop-time">الوقت</label>
                <div className="mt-2">
                  <TimeWheelPicker
                    id="workshop-time"
                    value={draft.time}
                    onChange={(time) => setDraft({ ...draft, time })}
                    label="وقت الورشة"
                    placeholder="اختر الوقت"
                    initial="10:00"
                    format="label"
                  />
                </div>
              </div>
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
            <div className="mt-6 btn-row mx-auto">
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
                العنوان والوصف والتاريخ حقول مطلوبة للنشر أو الحفظ.
              </p>
            )}
          </div>
        </div>
      )}
    </AdminPageLayout>
  );
}
