import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import AdminPageLayout from "../../components/admin/AdminPageLayout";
import { Search, FileText, Eye, CheckCircle2, RotateCcw, XCircle, RefreshCw, ArrowRight } from "lucide-react";
import {
  getStudentEvaluationForms,
  updateStudentEvaluationForm,
  STUDENT_EVALUATION_FORMS_EVENT,
} from "../../services/studentEvaluationFormsStore";

const FILTERS = [["all", "الكل"], ["pending", "بانتظار المراجعة"], ["approved", "معتمدة"], ["needs_changes", "بحاجة إلى تعديل"], ["rejected", "مرفوضة"]];
const STATUS = {
  pending: "bg-amber-50 text-amber-700",
  approved: "bg-emerald-50 text-emerald-700",
  needs_changes: "bg-orange-50 text-orange-700",
  rejected: "bg-red-50 text-red-700",
};
const CRITERIA = [
  ["content", "محتوى التدريب"], ["trainer", "أسلوب المدرب"],
  ["practical", "التطبيق العملي"], ["attendance", "الالتزام والحضور"],
];

export default function IncomingForms() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [rows, setRows] = useState(() => getStudentEvaluationForms());
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const refresh = () => setRows(getStudentEvaluationForms());

  useEffect(() => {
    refresh();
    window.addEventListener(STUDENT_EVALUATION_FORMS_EVENT, refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener(STUDENT_EVALUATION_FORMS_EVENT, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  const row = rows.find(item => String(item.id) === String(id));
  useEffect(() => { setNote(row?.adminNote || ""); setError(""); }, [id, row?.updatedAt]);

  const filtered = useMemo(() => {
    const q = search.trim().toLocaleLowerCase();
    return rows.filter(item => (filter === "all" || item.status === filter) && (!q || [item.id, item.studentName, item.studentId, item.organization, item.specialization].some(value => String(value || "").toLocaleLowerCase().includes(q))));
  }, [rows, filter, search]);

  const decide = (status) => {
    if (!row) return;
    if (["needs_changes", "rejected"].includes(status) && !note.trim()) {
      setError("يرجى كتابة ملاحظة توضح قرار الإدارة للطالب.");
      return;
    }
    try {
      updateStudentEvaluationForm(row.id, status, note);
      refresh();
      setError("");
    } catch (err) { setError(err.message || "تعذر حفظ القرار."); }
  };

  const button = "inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium transition hover:-translate-y-px hover:shadow-sm";

  return (
    <AdminPageLayout breadcrumb={id ? "تفاصيل استمارة التقييم" : "الاستمارات"}>
      <div dir="rtl" className="space-y-5">
        <header className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="m-0 text-[26px] font-bold text-[#17233B]">{id ? "مراجعة استمارة التقييم" : "الاستمارات الواردة"}</h1>
            <p className="mt-2 text-sm text-slate-500">استمارات التقييم التي يرسلها الطلبة، لمراجعتها واعتمادها أو إعادتها للتعديل.</p>
          </div>
          <button className={`${button} border-slate-200 text-[#17449D]`} onClick={refresh}><RefreshCw size={15}/> تحديث</button>
        </header>

        {id ? (
          !row ? <section className="rounded-xl border bg-white p-12 text-center text-slate-500">لم يتم العثور على الاستمارة المطلوبة.</section> : (
            <>
              <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-7">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div><h2 className="text-lg font-bold text-slate-800">{row.studentName}</h2><p className="mt-1 text-sm text-slate-500">الرقم الجامعي: {row.studentId} · التخصص: {row.specialization || "—"}</p></div>
                  <span className={`rounded-full px-3 py-1.5 text-xs font-semibold ${STATUS[row.status] || STATUS.pending}`}>{row.statusLabel}</span>
                </div>
                <div className="mt-6 grid gap-4 rounded-lg bg-slate-50 p-4 sm:grid-cols-2">
                  <div><span className="text-xs text-slate-500">جهة التدريب</span><p className="mt-1 font-semibold">{row.organization || "—"}</p></div>
                  <div><span className="text-xs text-slate-500">تاريخ الإرسال</span><p className="mt-1 font-semibold">{new Date(row.createdAt).toLocaleString("ar")}</p></div>
                  <div><span className="text-xs text-slate-500">متوسط التقييم</span><p className="mt-1 font-semibold">{Number(row.average || 0).toFixed(1)} / 5</p></div>
                  <div><span className="text-xs text-slate-500">رقم الاستمارة</span><p className="mt-1 font-semibold" dir="ltr">{row.id}</p></div>
                </div>
                <h3 className="mt-6 font-bold text-slate-800">تفاصيل التقييم</h3>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  {CRITERIA.map(([key, label]) => <div key={key} className="flex items-center justify-between rounded-lg border border-slate-200 p-3"><span className="text-sm text-slate-600">{label}</span><strong className="text-[#103B9B]">{row.ratings?.[key] ?? "—"} / 5</strong></div>)}
                </div>
                <div className="mt-4 rounded-lg border border-slate-200 p-4"><h3 className="text-sm font-bold">ملاحظات الطالب</h3><p className="mb-0 mt-2 whitespace-pre-wrap text-sm leading-7 text-slate-600">{row.notes || "لا توجد ملاحظات."}</p></div>
                <div className="mt-6"><label className="mb-2 block text-sm font-semibold text-slate-700">ملاحظة الإدارة للطالب</label><textarea value={note} onChange={e => setNote(e.target.value)} rows={3} placeholder="اكتب الملاحظة أو سبب إعادة الاستمارة..." className="w-full rounded-lg border border-slate-300 p-3 text-sm outline-none focus:border-[#103B9B]"/></div>
                {error && <p role="alert" className="mt-3 text-sm text-red-600">{error}</p>}
                <div className="mt-5 flex flex-wrap gap-2">
                  <button onClick={() => decide("approved")} disabled={row.status === "approved"} className={`${button} border-emerald-600 bg-emerald-600 text-white disabled:opacity-50`}><CheckCircle2 size={16}/> اعتماد التقييم</button>
                  <button onClick={() => decide("needs_changes")} className={`${button} border-amber-500 text-amber-700`}><RotateCcw size={16}/> إعادة للطالب للتعديل</button>
                  <button onClick={() => decide("rejected")} className={`${button} border-red-300 text-red-700`}><XCircle size={16}/> رفض الاستمارة</button>
                  <button onClick={() => navigate("/admin/incoming-forms")} className={`${button} border-slate-200 text-slate-600`}><ArrowRight size={16}/> رجوع</button>
                </div>
              </section>
            </>
          )
        ) : (
          <>
            <section className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="flex h-11 items-center gap-2 rounded-lg border border-slate-200 px-3"><Search size={17} className="text-slate-400"/><input value={search} onChange={e => setSearch(e.target.value)} placeholder="ابحث باسم الطالب أو رقمه أو جهة التدريب..." className="h-full min-w-0 flex-1 bg-transparent text-sm outline-none"/></div>
              <div className="mt-4 flex flex-wrap gap-2">{FILTERS.map(([key, label]) => <button key={key} onClick={() => setFilter(key)} className={`rounded-lg border px-4 py-2 text-xs transition ${filter === key ? "border-[#103B9B] bg-[#103B9B] text-white" : "border-[#103B9B] bg-white text-[#103B9B] hover:bg-blue-50"}`}>{label}{key === "all" ? ` (${rows.length})` : ` (${rows.filter(item => item.status === key).length})`}</button>)}</div>
            </section>
            <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
              {filtered.length ? <div className="divide-y divide-slate-100">{filtered.map(item => <article key={item.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5"><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h2 className="font-bold text-slate-800">{item.studentName}</h2><span className={`rounded-full px-2.5 py-1 text-[11px] ${STATUS[item.status] || STATUS.pending}`}>{item.statusLabel}</span></div><p className="mt-1 text-xs text-slate-500">{item.studentId} · {item.specialization || "—"} · {item.organization || "جهة التدريب"}</p><p className="mt-1 text-xs text-slate-400">متوسط التقييم: {Number(item.average || 0).toFixed(1)} / 5</p></div><button onClick={() => navigate(`/admin/incoming-forms/${item.id}`)} className={`${button} self-start border-[#103B9B] text-[#103B9B]`}><Eye size={16}/> عرض ومراجعة الاستمارة</button></article>)}</div> : <div className="px-5 py-16 text-center"><FileText size={34} className="mx-auto text-slate-300"/><h2 className="mt-4 font-bold text-slate-700">{rows.length ? "لا توجد نتائج مطابقة" : "لا توجد استمارات واردة بعد"}</h2><p className="mt-2 text-sm text-slate-400">ستظهر هنا استمارات التقييم فور إرسالها من حسابات الطلبة.</p></div>}
            </section>
          </>
        )}
      </div>
    </AdminPageLayout>
  );
}
