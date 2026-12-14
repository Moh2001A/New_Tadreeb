import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import AdminPageLayout from "../../components/admin/AdminPageLayout";
import {
  Search,
  FileText,
  Eye,
  CheckCircle2,
  XCircle,
  Clock3,
  RefreshCw,
  Download,
  X,
  AlertTriangle,
} from "lucide-react";
import {
  getExternalTrainingRequests,
  updateExternalTrainingRequest,
  EXTERNAL_TRAINING_REQUESTS_EVENT,
} from "../../services/externalTrainingRequestsStore";
import { getCoursePlan, registeredCourseOf } from "../student/trainingCoursePlan";
import { evaluationPassed, getStudentForms, localDate, localToday } from "../../services/trainingEvaluation";

function trainingPhase(item) {
  if (item.status !== "approved") return "";
  if (item.trainingCompleted) return "completed";
  return String(item.startDate || "") <= localToday() ? "active" : "waiting";
}

function resultSummary(evaluation) {
  if (!evaluation) return "";
  if (evaluation.stages)
    return Object.entries(evaluation.stages)
      .map(([code, r]) => `${code}: ${r.result === "pass" ? "ناجح" : "راسب"}`)
      .join(" · ");
  if (evaluation.score != null) return `${evaluation.score} / 100 — ${evaluationPassed(evaluation) ? "ناجح" : "راسب"}`;
  return evaluationPassed(evaluation) ? "ناجح" : "راسب";
}

const FILTERS = [
  ["all", "الكل"],
  ["pending", "جديد"],
  ["under_review", "قيد المراجعة"],
  ["needs_changes", "بحاجة إلى تعديل"],
  ["approved", "معتمد"],
  ["to_evaluate", "بانتظار التقييم"],
  ["completed", "منتهٍ"],
  ["rejected", "مرفوض"],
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
  // Confirmation shown after each decision, so the admin sees that it was saved.
  const [done, setDone] = useState(null);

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
      const phase = trainingPhase(item);
      const matchesFilter =
        filter === "all" ||
        (filter === "completed"
          ? phase === "completed"
          : filter === "to_evaluate"
            ? phase === "active"
            : filter === "approved"
              ? item.status === "approved" && phase !== "completed"
              : item.status === filter);
      const matchesSearch =
        !q ||
        [item.id, item.studentName, item.studentId, item.organizationName, item.specialization, item.department].some(
          (value) =>
            String(value || "")
              .toLocaleLowerCase()
              .includes(q),
        );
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
      setSelected(null);
      setDone({
        status,
        student: updated.studentName,
        organization: updated.organizationName,
        note: updated.adminNote,
      });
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
            <p className="mt-[6px] text-[12px] text-[#64748B]">
              مراجعة طلبات الطلاب للتدريب لدى جهات خارج البوابة والموافقة عليها أو إعادتها للتعديل.
            </p>
          </div>
          <button
            type="button"
            onClick={refresh}
            className="inline-flex h-[40px] items-center gap-2 rounded-[9px] border border-[#DCE3EC] bg-white px-4 text-[12px] text-[#17449D] transition hover:-translate-y-px hover:bg-[#EEF3FF]"
          >
            <RefreshCw size={15} /> تحديث
          </button>
        </header>

        <section className="rounded-[12px] border border-[#E0E7F2] bg-white p-4">
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="flex h-12 min-h-12 w-full min-w-0 shrink-0 items-center gap-2 rounded-[9px] border border-[#DCE3EC] px-3">
              <Search size={16} aria-hidden="true" className="shrink-0 text-[#94A3B8]" />
              <input
                type="search"
                name="external-request-search"
                autoComplete="off"
                aria-label="بحث طلبات اعتماد الفرص"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="ابحث باسم الطالب أو الجهة أو الرقم الجامعي..."
                className="h-full min-w-0 flex-1 bg-transparent text-[12px] outline-none"
              />
            </div>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {FILTERS.map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setFilter(id)}
                className={`h-[35px] rounded-[9px] border px-4 text-[11px] transition ${filter === id ? "border-[#103B9B] bg-[#103B9B] text-white" : "border-[#103B9B] bg-white text-[#103B9B] hover:-translate-y-px hover:bg-[#EEF3FF]"}`}
              >
                {label}
              </button>
            ))}
          </div>
        </section>

        <section className="overflow-hidden rounded-[12px] border border-[#E0E7F2] bg-white">
          {filtered.length === 0 ? (
            <div className="px-5 py-16 text-center">
              <FileText size={34} className="mx-auto text-[#94A3B8]" />
              <h2 className="mt-4 text-[16px] font-bold text-[#263449]">
                {requests.length ? "لا توجد نتائج مطابقة" : "لا توجد طلبات اعتماد خارجية بعد"}
              </h2>
              <p className="mt-2 text-[12px] text-[#94A3B8]">
                ستظهر هنا الطلبات التي يرسلها الطلاب مرفقة بالاستبيان المختوم.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#E8EDF4]">
              {filtered.map((item) => (
                <article
                  key={item.id}
                  className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="m-0 text-[14px] font-bold text-[#263449]">{item.organizationName}</h2>
                      <span
                        className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${statusStyles[item.status] || statusStyles.pending}`}
                      >
                        {item.trainingCompleted ? "منتهٍ" : item.status === "approved" ? "معتمد" : item.statusLabel}
                      </span>
                      {trainingPhase(item) === "active" && (
                        <span className="rounded-full bg-[#FFF4D6] px-2.5 py-1 text-[10px] font-semibold text-[#9A6700]">
                          قيد التدريب · بانتظار التقييم
                        </span>
                      )}
                      {trainingPhase(item) === "waiting" && (
                        <span className="rounded-full bg-[#F1F4F8] px-2.5 py-1 text-[10px] font-semibold text-[#64748B]">
                          يبدأ {item.startDate}
                        </span>
                      )}
                    </div>
                    <p className="mt-2 text-[11px] text-[#64748B]">
                      {item.studentName} · {item.studentId} · {item.specialization}
                    </p>
                    <p className="mt-1 text-[11px] text-[#94A3B8]">
                      {item.organizationType} · {item.department} · تاريخ الإرسال: {formatDate(item.createdAt)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => openRequest(item)}
                    className="inline-flex h-[39px] shrink-0 items-center justify-center gap-2 rounded-[9px] border border-[#103B9B] bg-white px-4 text-[11px] font-semibold text-[#103B9B] transition hover:-translate-y-px hover:bg-[#EEF3FF]"
                  >
                    <Eye size={15} /> مراجعة الطلب
                  </button>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>

      {selected && (
        <div
          className="fixed inset-0 z-[120] flex items-center justify-center bg-[#07152F]/60 p-3 backdrop-blur-[2px]"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setSelected(null);
          }}
        >
          <section
            dir="rtl"
            className="max-h-[92dvh] w-full max-w-[760px] overflow-y-auto rounded-[15px] bg-white shadow-2xl"
          >
            <header className="sticky top-0 flex items-center justify-between border-b border-[#E8EDF4] bg-white px-5 py-4">
              <div>
                <h2 className="text-[17px] font-bold text-[#263449]">مراجعة طلب اعتماد فرصة خارجية</h2>
                <p className="mt-1 text-[10px] text-[#94A3B8]">{selected.id}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#F1F4F8] text-[#64748B]"
              >
                <X size={18} />
              </button>
            </header>
            <div className="space-y-5 p-5">
              <div className="grid grid-cols-1 gap-4 rounded-[10px] bg-[#F8FAFC] p-4 sm:grid-cols-2">
                {[
                  ["اسم الطالب", selected.studentName],
                  ["الرقم الجامعي", selected.studentId],
                  ["التخصص", selected.specialization],
                  ["جهة التدريب", selected.organizationName],
                  ["نوع الجهة", selected.organizationType],
                  ["القسم / المجال", selected.department],
                  ["الموقع", selected.location],
                  ["مسؤول التواصل", selected.contactPerson || "—"],
                  ["رقم التواصل", selected.contactPhone || "—"],
                  ["الساعات المطلوبة", `${selected.requiredHours} ساعة`],
                  ["بداية التدريب", selected.startDate],
                  ["نهاية التدريب", selected.endDate],
                ].map(([label, value]) => (
                  <div key={label}>
                    <p className="text-[10px] text-[#94A3B8]">{label}</p>
                    <p className="mt-1 break-words text-[12px] font-semibold text-[#263449]">{value || "—"}</p>
                  </div>
                ))}
              </div>
              {selected.notes && (
                <div>
                  <h3 className="text-[12px] font-bold">ملاحظات الطالب</h3>
                  <p className="mt-2 whitespace-pre-wrap text-[12px] leading-6 text-[#64748B]">{selected.notes}</p>
                </div>
              )}
              <div className="rounded-[10px] border border-[#E0E7F2] p-4">
                <h3 className="mb-3 flex items-center gap-2 text-[12px] font-bold text-[#263449]">
                  <FileText size={16} /> الاستبيان المختوم
                </h3>
                {selected.questionnaire?.dataUrl ? (
                  <a
                    href={selected.questionnaire.dataUrl}
                    download={selected.questionnaire.name}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-[8px] bg-[#EEF3FF] px-4 py-2 text-[11px] font-semibold text-[#17449D]"
                  >
                    <Download size={15} /> {selected.questionnaire.name}
                  </a>
                ) : (
                  <p className="text-[11px] text-red-600">لم يتم العثور على ملف الاستبيان.</p>
                )}
              </div>
              <div>
                <label className="mb-2 block text-[12px] font-semibold text-[#263449]">
                  ملاحظة الإدارة / سبب الرفض
                </label>
                <textarea
                  rows={3}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  className="w-full rounded-[9px] border border-[#DCE3EC] p-3 text-[12px] outline-none focus:border-[#103B9B]"
                  placeholder="اكتب ملاحظاتك للطالب..."
                />
              </div>
              {selected.status === "approved" &&
                (() => {
                  const plan = getCoursePlan(selected.specialization, registeredCourseOf(selected.studentId));
                  const phase = trainingPhase(selected);
                  const forms = getStudentForms(selected.studentId, plan.codes);
                  const current = forms.filter((f) => f.status !== "returned");
                  const missing = plan.stages
                    ? plan.stages.filter(({ code }) => !current.some((f) => f.code === code)).map((s) => s.code)
                    : current.length
                      ? []
                      : plan.codes;
                  return (
                    <div className="rounded-[10px] border border-[#C9D7F2] bg-[#F8FAFF] p-4">
                      <h3 className="mb-1 flex items-center gap-2 text-[13px] font-bold text-[#263449]">
                        <CheckCircle2 size={16} className="text-[#103B9B]" /> التقييم النهائي وإنهاء التدريب
                      </h3>
                      <p className="mb-4 text-[11px] leading-6 text-[#64748B]">
                        يقيّم المشرف الأكاديمي الطالب على استمارة التقييم الورقية الموقّعة والمختومة من جهة التدريب
                        الخارجية ({plan.codes.join(" / ")}).
                      </p>
                      <div className="mb-4 space-y-2">
                        {forms.length ? (
                          forms.map((form) => (
                            <div
                              key={form.key}
                              className="flex flex-wrap items-center justify-between gap-2 rounded-[8px] bg-white px-3 py-2 text-[12px]"
                            >
                              <span className="flex items-center gap-2">
                                <FileText size={15} className="text-[#103B9B]" />
                                {form.code && <b>{form.code}</b>}
                                <span dir="auto" className="break-all">
                                  {form.name}
                                </span>
                                <span
                                  className={`rounded-full px-2 py-0.5 text-[10px] ${form.status === "approved" ? "bg-emerald-100 text-emerald-700" : form.status === "returned" ? "bg-orange-100 text-orange-700" : "bg-amber-100 text-amber-700"}`}
                                >
                                  {form.status === "approved"
                                    ? "معتمدة"
                                    : form.status === "returned"
                                      ? "أُعيدت للتعديل"
                                      : "بانتظار المراجعة"}
                                </span>
                              </span>
                              {form.dataUrl ? (
                                <a
                                  href={form.dataUrl}
                                  download={form.name}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1 rounded-[7px] bg-[#EEF3FF] px-3 py-1.5 text-[11px] font-semibold text-[#17449D]"
                                >
                                  <Download size={13} /> عرض الاستمارة
                                </a>
                              ) : (
                                <span className="text-[10px] text-[#94A3B8]">الملف غير متاح للعرض</span>
                              )}
                            </div>
                          ))
                        ) : (
                          <p className="rounded-[8px] bg-white px-3 py-3 text-[12px] text-[#94A3B8]">
                            لم يرفع الطالب استمارة التقييم بعد.
                          </p>
                        )}
                      </div>
                      {phase === "completed" ? (
                        <div
                          className={`rounded-[9px] p-3 text-[12px] ${evaluationPassed(selected.evaluation) ? "bg-emerald-50 text-emerald-800" : "bg-rose-50 text-rose-800"}`}
                        >
                          <b>النتيجة: {resultSummary(selected.evaluation)}</b>
                          <p className="mt-1">
                            انتهى التدريب بتاريخ {localDate(selected.completedAt)}.
                            {evaluationPassed(selected.evaluation) ? " صدرت شهادة الطالب." : ""}
                          </p>
                          {selected.evaluation?.note && <p className="mt-1">الملاحظات: {selected.evaluation.note}</p>}
                        </div>
                      ) : phase === "waiting" ? (
                        <p className="rounded-[9px] bg-white p-3 text-[12px] text-[#64748B]">
                          يبدأ التدريب بتاريخ {selected.startDate}. يمكن التقييم بعد بدء التدريب ورفع الاستمارة.
                        </p>
                      ) : missing.length ? (
                        <p className="rounded-[9px] bg-amber-50 p-3 text-[12px] text-amber-800">
                          التدريب جارٍ. بانتظار رفع الطالب للاستمارة الموقّعة
                          {plan.stages ? ` (${missing.join(" و ")})` : ""} قبل التقييم.
                        </p>
                      ) : (
                        <button
                          type="button"
                          onClick={() => navigate(`/admin/incoming-forms/${encodeURIComponent(`EXT:${selected.id}`)}`)}
                          className="inline-flex h-[40px] items-center gap-2 rounded-[8px] bg-[#103B9B] px-4 text-[12px] font-semibold text-white hover:bg-[#0A2C78]"
                        >
                          <CheckCircle2 size={14} /> فتح الاستمارة للتقييم
                        </button>
                      )}
                      {phase === "completed" && (
                        <button
                          type="button"
                          onClick={() => navigate(`/admin/incoming-forms/${encodeURIComponent(`EXT:${selected.id}`)}`)}
                          className="mt-3 inline-flex h-[36px] items-center gap-2 rounded-[8px] border border-[#103B9B] px-3 text-[11px] font-semibold text-[#103B9B] hover:bg-[#EEF3FF]"
                        >
                          عرض أو تعديل النتيجة في الاستمارات
                        </button>
                      )}
                    </div>
                  );
                })()}
              {error && (
                <p role="alert" className="text-[11px] text-red-600">
                  {error}
                </p>
              )}
              {!["approved", "rejected"].includes(selected.status) && (
                <div className="flex flex-wrap gap-2 border-t border-[#E8EDF4] pt-4">
                  <button
                    type="button"
                    onClick={() => act("under_review")}
                    className="inline-flex h-[40px] items-center gap-2 rounded-[8px] border border-[#17449D] px-4 text-[11px] font-semibold text-[#17449D] hover:bg-[#EEF3FF]"
                  >
                    <Clock3 size={14} /> قيد المراجعة
                  </button>
                  <button
                    type="button"
                    onClick={() => act("needs_changes")}
                    className="inline-flex h-[40px] items-center gap-2 rounded-[8px] border border-[#B45309] px-4 text-[11px] font-semibold text-[#B45309] hover:bg-[#FFF7ED]"
                  >
                    إعادة للطالب للتعديل
                  </button>
                  <button
                    type="button"
                    onClick={() => act("approved")}
                    className="inline-flex h-[40px] items-center gap-2 rounded-[8px] bg-[#07865B] px-4 text-[11px] font-semibold text-white hover:bg-[#06734E]"
                  >
                    <CheckCircle2 size={14} /> اعتماد التدريب
                  </button>
                  <button
                    type="button"
                    onClick={() => act("rejected")}
                    className="inline-flex h-[40px] items-center gap-2 rounded-[8px] bg-[#B91C1C] px-4 text-[11px] font-semibold text-white hover:bg-[#991B1B]"
                  >
                    <XCircle size={14} /> رفض الطلب
                  </button>
                </div>
              )}
              <p className="flex items-start gap-2 text-[10px] leading-5 text-[#94A3B8]">
                <AlertTriangle size={14} className="mt-0.5 shrink-0" /> اعتماد الطلب هنا تجريبي محلياً. الربط الفعلي مع
                حسابات الإدارة والطالب يحتاج نقطة API من الباك إند.
              </p>
            </div>
          </section>
        </div>
      )}

      {done &&
        (() => {
          const info = {
            under_review: {
              tone: "bg-[#EAF1FF] text-[#17449D]",
              Icon: Clock3,
              title: "تم تحويل الطلب إلى قيد المراجعة",
              text: "يرى الطالب أن طلبه قيد المراجعة.",
            },
            needs_changes: {
              tone: "bg-[#FFF0E5] text-[#B45309]",
              Icon: Clock3,
              title: "تمت إعادة الطلب للطالب للتعديل",
              text: "يظهر للطالب أن طلبه بحاجة إلى تعديل مع ملاحظتك، ويمكنه تعديل البيانات وإعادة إرسال الطلب.",
            },
            approved: {
              tone: "bg-[#DCFCE7] text-[#15803D]",
              Icon: CheckCircle2,
              title: "تم اعتماد التدريب",
              text: "يبدأ تدريب الطالب في الموعد الذي حدده، ويرفع استمارة التقييم من صفحة تدريبي.",
            },
            rejected: {
              tone: "bg-[#FEE2E2] text-[#B91C1C]",
              Icon: XCircle,
              title: "تم رفض الطلب",
              text: "يظهر للطالب سبب الرفض، ويمكنه اقتراح فرصة أخرى.",
            },
          }[done.status];
          const { Icon } = info;
          return (
            <div
              className="fixed inset-0 z-[130] flex items-center justify-center bg-[#07152F]/60 p-4"
              onMouseDown={(e) => {
                if (e.target === e.currentTarget) setDone(null);
              }}
            >
              <section
                dir="rtl"
                role="dialog"
                aria-modal="true"
                className="w-full max-w-[440px] rounded-[15px] bg-white p-6 text-center shadow-2xl"
              >
                <span className={`mx-auto flex h-14 w-14 items-center justify-center rounded-full ${info.tone}`}>
                  <Icon size={28} />
                </span>
                <h2 className="mt-4 text-[18px] font-bold text-[#263449]">{info.title}</h2>
                <p className="mt-2 text-[13px] leading-7 text-[#64748B]">
                  {done.student} — {done.organization}
                </p>
                <p className="mt-1 text-[12px] leading-6 text-[#64748B]">{info.text}</p>
                {done.note && (
                  <p className="mt-3 rounded-[9px] bg-[#F8FAFC] p-3 text-[12px] text-[#334155]">ملاحظتك: {done.note}</p>
                )}
                <div className="mt-5 flex justify-center">
                  <button
                    type="button"
                    onClick={() => setDone(null)}
                    className="h-[42px] min-w-[120px] rounded-[9px] bg-[#103B9B] px-6 text-[13px] font-semibold text-white hover:bg-[#0A2C78]"
                  >
                    تم
                  </button>
                </div>
              </section>
            </div>
          );
        })()}
    </AdminPageLayout>
  );
}
