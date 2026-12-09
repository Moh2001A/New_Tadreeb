import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import AdminPageLayout from "../../components/admin/AdminPageLayout";
import {
  Search, FileText, Eye, CheckCircle2, XCircle, Clock3, RefreshCw,
  Download, X, AlertTriangle,
} from "lucide-react";
import {
  getExternalTrainingRequests,
  updateExternalTrainingRequest,
  EXTERNAL_TRAINING_REQUESTS_EVENT,
} from "../../services/externalTrainingRequestsStore";

const FILTERS = [
  ["all", "الكل"], ["pending", "جديد"], ["under_review", "قيد المراجعة"],
  ["needs_changes", "بحاجة إلى تعديل"], ["approved", "معتمد"], ["rejected", "مرفوض"],
];

const statusStyles = {
  pending: "bg-[#FFF4D6] text-[#9A6700]",
  under_review: "bg-[#EAF1FF] text-[#17449D]",
  needs_changes: "bg-[#FFF0E5] text-[#B45309]",
  approved: "bg-[#DCFCE7] text-[#15803D]",
  rejected: "bg-[#FEE2E2] text-[#B91C1C]",
};

function formatDate(value) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("en-CA");
}

export default function ExternalTrainingRequests() {
  const navigate = useNavigate();
  const [requests, setRequests] = useState([]);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");

  const refresh = () => setRequests(getExternalTrainingRequests());

  useEffect(() => {
    refresh();
    window.addEventListener(EXTERNAL_TRAINING_REQUESTS_EVENT, refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener(EXTERNAL_TRAINING_REQUESTS_EVENT, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLocaleLowerCase();
    return requests.filter((item) => {
      const matchesFilter = filter === "all" || item.status === filter;
      const matchesSearch = !q || [
        item.id, item.studentName, item.studentId, item.organizationName,
        item.specialization, item.department,
      ].some((value) => String(value || "").toLocaleLowerCase().includes(q));
      return matchesFilter && matchesSearch;
    });
  }, [requests, filter, search]);

  const act = (status) => {
    if (!selected) return;
    if (["rejected", "needs_changes"].includes(status) && !note.trim()) {
      setError("يرجى كتابة سبب القرار ليظهر للطالب.");
      return;
    }
    try {
      const updated = updateExternalTrainingRequest(selected.id, status, note.trim());
      setSelected(updated);
      setError("");
      refresh();
    } catch (err) {
      setError(err.message || "تعذر تحديث الطلب.");
    }
  };

  const openRequest = (item) => {
    setSelected(item);
    setNote(item.adminNote || "");
    setError("");
  };

  return (
    <AdminPageLayout breadcrumb="طلبات اعتماد الفرص">
      <div dir="rtl" className="space-y-5">
        <header className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="m-0 text-[25px] font-bold text-[#17233B]">طلبات اعتماد الفرص</h1>
            <p className="mt-[6px] text-[12px] text-[#64748B]">مراجعة طلبات الطلاب للتدريب لدى جهات خارج البوابة والموافقة عليها أو إعادتها للتعديل.</p>
          </div>
          <button type="button" onClick={refresh} className="inline-flex h-[40px] items-center gap-2 rounded-[9px] border border-[#DCE3EC] bg-white px-4 text-[12px] text-[#17449D] transition hover:-translate-y-px hover:bg-[#EEF3FF]">
            <RefreshCw size={15}/> تحديث
          </button>
        </header>

        <section className="rounded-[12px] border border-[#E0E7F2] bg-white p-4">
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="flex h-12 min-h-12 w-full min-w-0 shrink-0 items-center gap-2 rounded-[9px] border border-[#DCE3EC] px-3">
              <Search size={16} aria-hidden="true" className="shrink-0 text-[#94A3B8]"/>
              <input type="search" name="external-request-search" autoComplete="off" aria-label="بحث طلبات اعتماد الفرص" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="ابحث باسم الطالب أو الجهة أو الرقم الجامعي..." className="h-full min-w-0 flex-1 bg-transparent text-[12px] outline-none"/>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {FILTERS.map(([id, label]) => (
              <button key={id} type="button" onClick={() => setFilter(id)} className={`h-[35px] rounded-[9px] border px-4 text-[11px] transition ${filter === id ? "border-[#103B9B] bg-[#103B9B] text-white" : "border-[#103B9B] bg-white text-[#103B9B] hover:-translate-y-px hover:bg-[#EEF3FF]"}`}>{label}</button>
            ))}
          </div>
        </section>

        <section className="overflow-hidden rounded-[12px] border border-[#E0E7F2] bg-white">
          {filtered.length === 0 ? (
            <div className="px-5 py-16 text-center">
              <FileText size={34} className="mx-auto text-[#94A3B8]"/>
              <h2 className="mt-4 text-[16px] font-bold text-[#263449]">{requests.length ? "لا توجد نتائج مطابقة" : "لا توجد طلبات اعتماد خارجية بعد"}</h2>
              <p className="mt-2 text-[12px] text-[#94A3B8]">ستظهر هنا الطلبات التي يرسلها الطلاب مرفقة بالاستبيان المختوم.</p>
            </div>
          ) : (
            <div className="divide-y divide-[#E8EDF4]">
              {filtered.map((item) => (
                <article key={item.id} className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="m-0 text-[14px] font-bold text-[#263449]">{item.organizationName}</h2>
                      <span className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${statusStyles[item.status] || statusStyles.pending}`}>{item.statusLabel}</span>
                    </div>
                    <p className="mt-2 text-[11px] text-[#64748B]">{item.studentName} · {item.studentId} · {item.specialization}</p>
                    <p className="mt-1 text-[11px] text-[#94A3B8]">{item.organizationType} · {item.department} · تاريخ الإرسال: {formatDate(item.createdAt)}</p>
                  </div>
                  <button type="button" onClick={() => openRequest(item)} className="inline-flex h-[39px] shrink-0 items-center justify-center gap-2 rounded-[9px] border border-[#103B9B] bg-white px-4 text-[11px] font-semibold text-[#103B9B] transition hover:-translate-y-px hover:bg-[#EEF3FF]">
                    <Eye size={15}/> مراجعة الطلب
                  </button>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>

      {selected && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-[#07152F]/60 p-3 backdrop-blur-[2px]" onMouseDown={(e) => { if (e.target === e.currentTarget) setSelected(null); }}>
          <section dir="rtl" className="max-h-[92dvh] w-full max-w-[760px] overflow-y-auto rounded-[15px] bg-white shadow-2xl">
            <header className="sticky top-0 flex items-center justify-between border-b border-[#E8EDF4] bg-white px-5 py-4">
              <div><h2 className="text-[17px] font-bold text-[#263449]">مراجعة طلب اعتماد فرصة خارجية</h2><p className="mt-1 text-[10px] text-[#94A3B8]">{selected.id}</p></div>
              <button type="button" onClick={() => setSelected(null)} className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#F1F4F8] text-[#64748B]"><X size={18}/></button>
            </header>
            <div className="space-y-5 p-5">
              <div className="grid grid-cols-1 gap-4 rounded-[10px] bg-[#F8FAFC] p-4 sm:grid-cols-2">
                {[
                  ["اسم الطالب", selected.studentName], ["الرقم الجامعي", selected.studentId],
                  ["التخصص", selected.specialization], ["جهة التدريب", selected.organizationName],
                  ["نوع الجهة", selected.organizationType], ["القسم / المجال", selected.department],
                  ["الموقع", selected.location], ["مسؤول التواصل", selected.contactPerson || "—"],
                  ["رقم التواصل", selected.contactPhone || "—"], ["الساعات المطلوبة", `${selected.requiredHours} ساعة`],
                  ["بداية التدريب", selected.startDate], ["نهاية التدريب", selected.endDate],
                ].map(([label, value]) => <div key={label}><p className="text-[10px] text-[#94A3B8]">{label}</p><p className="mt-1 break-words text-[12px] font-semibold text-[#263449]">{value || "—"}</p></div>)}
              </div>
              {selected.notes && <div><h3 className="text-[12px] font-bold">ملاحظات الطالب</h3><p className="mt-2 whitespace-pre-wrap text-[12px] leading-6 text-[#64748B]">{selected.notes}</p></div>}
              <div className="rounded-[10px] border border-[#E0E7F2] p-4">
                <h3 className="mb-3 flex items-center gap-2 text-[12px] font-bold text-[#263449]"><FileText size={16}/> الاستبيان المختوم</h3>
                {selected.questionnaire?.dataUrl ? (
                  <a href={selected.questionnaire.dataUrl} download={selected.questionnaire.name} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-[8px] bg-[#EEF3FF] px-4 py-2 text-[11px] font-semibold text-[#17449D]">
                    <Download size={15}/> {selected.questionnaire.name}
                  </a>
                ) : <p className="text-[11px] text-red-600">لم يتم العثور على ملف الاستبيان.</p>}
              </div>
              <div>
                <label className="mb-2 block text-[12px] font-semibold text-[#263449]">ملاحظة الإدارة / سبب الرفض</label>
                <textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} className="w-full rounded-[9px] border border-[#DCE3EC] p-3 text-[12px] outline-none focus:border-[#103B9B]" placeholder="اكتب ملاحظاتك للطالب..."/>
              </div>
              {error && <p role="alert" className="text-[11px] text-red-600">{error}</p>}
              {!["approved", "rejected"].includes(selected.status) && <div className="flex flex-wrap gap-2 border-t border-[#E8EDF4] pt-4">
                <button type="button" onClick={() => act("under_review")} className="inline-flex h-[40px] items-center gap-2 rounded-[8px] border border-[#17449D] px-4 text-[11px] font-semibold text-[#17449D] hover:bg-[#EEF3FF]"><Clock3 size={14}/> قيد المراجعة</button>
                <button type="button" onClick={() => act("needs_changes")} className="inline-flex h-[40px] items-center gap-2 rounded-[8px] border border-[#B45309] px-4 text-[11px] font-semibold text-[#B45309] hover:bg-[#FFF7ED]">إعادة للطالب للتعديل</button>
                <button type="button" onClick={() => act("approved")} className="inline-flex h-[40px] items-center gap-2 rounded-[8px] bg-[#07865B] px-4 text-[11px] font-semibold text-white hover:bg-[#06734E]"><CheckCircle2 size={14}/> اعتماد التدريب</button>
                <button type="button" onClick={() => act("rejected")} className="inline-flex h-[40px] items-center gap-2 rounded-[8px] bg-[#B91C1C] px-4 text-[11px] font-semibold text-white hover:bg-[#991B1B]"><XCircle size={14}/> رفض الطلب</button>
              </div>}
              <p className="flex items-start gap-2 text-[10px] leading-5 text-[#94A3B8]"><AlertTriangle size={14} className="mt-0.5 shrink-0"/> اعتماد الطلب هنا تجريبي محلياً. الربط الفعلي مع حسابات الإدارة والطالب يحتاج نقطة API من الباك إند.</p>
            </div>
          </section>
        </div>
      )}
    </AdminPageLayout>
  );
}
