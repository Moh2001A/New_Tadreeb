import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import AdminPageLayout from "../../components/admin/AdminPageLayout";
import {
  ArrowRight,
  CheckCircle2,
  Clock3,
  Download,
  ExternalLink,
  FileText,
  Pencil,
  RefreshCw,
  RotateCcw,
  Search,
  XCircle,
} from "lucide-react";
import { EXTERNAL_TRAINING_REQUESTS_EVENT } from "../../services/externalTrainingRequestsStore";
import {
  completeTraining,
  getEvaluationFormRows,
  returnForm,
  updateEvaluation,
} from "../../services/externalFormsQueue";
import { HIRING_OPTIONS } from "../../services/evaluationFormTemplate";
import EvaluationForm from "../../components/shared/EvaluationForm";
import { evaluationPassed, FORMS_EVENT, localDate } from "../../services/trainingEvaluation";

// The signed paper evaluation forms uploaded by students on an external (student-proposed)
// training. This is the one place where the academic supervisor grades them; grading ends the training.
const FILTERS = [
  ["all", "الكل"],
  ["pending", "بانتظار التقييم"],
  ["returned", "أُعيدت للتعديل"],
  ["missing", "بانتظار رفع الاستمارة"],
  ["passed", "ناجح"],
  ["failed", "راسب"],
];

const CHIP = {
  pending: ["بانتظار التقييم", "bg-amber-50 text-amber-700", Clock3],
  returned: ["أُعيدت للتعديل", "bg-orange-50 text-orange-700", RotateCcw],
  missing: ["بانتظار رفع الاستمارة", "bg-slate-100 text-slate-600", FileText],
  passed: ["ناجح — منتهٍ", "bg-emerald-50 text-emerald-700", CheckCircle2],
  failed: ["راسب — منتهٍ", "bg-red-50 text-red-700", XCircle],
};

function resultText(evaluation) {
  if (!evaluation) return "";
  if (evaluation.stages)
    return Object.entries(evaluation.stages)
      .map(([code, r]) => `${code}: ${r.result === "pass" ? "ناجح" : "راسب"}`)
      .join(" · ");
  if (evaluation.score != null) return `${evaluation.score} / 100`;
  return evaluationPassed(evaluation) ? "ناجح" : "راسب";
}

export default function IncomingForms() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [rows, setRows] = useState(getEvaluationFormRows);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState("");
  const [mode, setMode] = useState(""); // "" | "return" | "edit"
  const [reason, setReason] = useState("");
  const refresh = () => setRows(getEvaluationFormRows());

  useEffect(() => {
    refresh();
    const events = [EXTERNAL_TRAINING_REQUESTS_EVENT, FORMS_EVENT, "tadreeb-demo-data-changed", "storage"];
    events.forEach((name) => window.addEventListener(name, refresh));
    return () => events.forEach((name) => window.removeEventListener(name, refresh));
  }, []);
  useEffect(() => {
    setError("");
    setDone("");
    setMode("");
    setReason("");
  }, [id]);

  const row = rows.find((item) => String(item.key) === String(id));
  const filtered = useMemo(() => {
    const q = search.trim().toLocaleLowerCase();
    return rows.filter(
      (item) =>
        (filter === "all" || item.state === filter) &&
        (!q ||
          [item.studentName, item.studentId, item.organizationName, item.specialization].some((v) =>
            String(v || "")
              .toLocaleLowerCase()
              .includes(q),
          )),
    );
  }, [rows, filter, search]);

  const run = (action, message) => {
    try {
      action();
      setError("");
      setMode("");
      setReason("");
      setDone(message);
      refresh();
    } catch (err) {
      setError(err.message || "تعذر حفظ العملية.");
    }
  };
  const finish = (evaluation) =>
    run(
      () => completeTraining(row, evaluation),
      evaluationPassed(evaluation)
        ? "تم اعتماد النتيجة وإنهاء التدريب، وصدرت شهادة الطالب، ووصله إشعار."
        : "تم اعتماد النتيجة وإنهاء التدريب. الطالب لم يجتز التقييم، ووصله إشعار.",
    );
  const editResult = (evaluation) => run(() => updateEvaluation(row, evaluation), "تم تعديل النتيجة وإشعار الطالب.");
  const sendBack = () => {
    if (reason.trim().length < 5) {
      setError("اكتب سبب إعادة الاستمارة بوضوح (5 أحرف على الأقل).");
      return;
    }
    run(
      () => returnForm(row, reason),
      row.kind === "internal"
        ? "أُعيدت الاستمارة لجهة التدريب مع السبب لترفع نسخة صحيحة."
        : "أُعيدت الاستمارة للطالب مع السبب، ووصله إشعار ليرفع نسخة صحيحة.",
    );
  };

  const button =
    "inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium transition hover:-translate-y-px hover:shadow-sm";

  return (
    <AdminPageLayout breadcrumb={id ? "تقييم استمارة" : "الاستمارات"}>
      <div dir="rtl" className="space-y-5">
        <header className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="font-bold m-0 text-[24px] font-bold leading-[1.4] text-[#172033] sm:text-[28px]">
              {id ? "تقييم استمارة التدريب" : "استمارات التقييم الواردة"}
            </h1>
            <p className="mt-2 text-sm text-slate-500">
              استمارات تقييم الطالب المتدرب الموقّعة والمختومة: ترفعها جهة التدريب في نهاية التدريب، أو يرفعها الطالب في
              التدريب الخارجي. يراجعها المشرف الأكاديمي ويقيّم الطالب، وباعتماد النتيجة ينتهي التدريب.
            </p>
          </div>
          {id ? (
            <button
              className={`${button} border-slate-200 text-[#103B9B]`}
              onClick={() => navigate("/admin/incoming-forms")}
            >
              <ArrowRight size={15} /> العودة للاستمارات
            </button>
          ) : (
            <button className={`${button} border-slate-200 text-[#103B9B]`} onClick={refresh}>
              <RefreshCw size={15} /> تحديث
            </button>
          )}
        </header>

        {id ? (
          !row ? (
            <section className="rounded-xl border bg-white p-12 text-center text-slate-500">
              لم يتم العثور على الاستمارة المطلوبة.
            </section>
          ) : (
            <div className="grid items-start gap-5 lg:grid-cols-[1fr_1.1fr]">
              <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-lg font-bold text-[#172033]">{row.studentName}</h2>
                  {(() => {
                    const [label, tone, Icon] = CHIP[row.state];
                    return (
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${tone}`}
                      >
                        <Icon size={13} />
                        {label}
                      </span>
                    );
                  })()}
                </div>
                <dl className="mt-5 grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
                  {[
                    ["الرقم الجامعي", row.studentId],
                    ["التخصص", row.specialization],
                    ["المادة", row.plan.codes.join(" / ")],
                    ["جهة التدريب", row.organizationName],
                    ["القسم", row.department],
                    ["فترة التدريب", `${row.startDate} — ${row.endDate}`],
                  ].map(([k, v]) => (
                    <div key={k}>
                      <dt className="text-xs text-slate-500">{k}</dt>
                      <dd className="mt-1 font-semibold [overflow-wrap:anywhere]">{v || "—"}</dd>
                    </div>
                  ))}
                </dl>
                <h3 className="mb-2 mt-6 text-sm font-bold">الاستمارات المرفوعة</h3>
                {row.forms.length ? (
                  <div className="space-y-2">
                    {row.forms.map((f) => (
                      <div
                        key={f.key}
                        className={`flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs ${f.status === "returned" ? "border-orange-200 bg-orange-50/50" : "border-slate-200"}`}
                      >
                        <span className="flex flex-wrap items-center gap-2">
                          <FileText size={15} className="text-[#103B9B]" />
                          {f.code && <b>{f.code}</b>}
                          <span dir="auto" className="break-all">
                            {f.name}
                          </span>
                          <span className="text-slate-400">· {localDate(f.uploadedAt)}</span>
                          {f.status === "returned" && (
                            <span className="rounded-full bg-orange-100 px-2 py-0.5 text-[11px] font-semibold text-orange-700">
                              أُعيدت للتعديل
                            </span>
                          )}
                          {f.status === "approved" && (
                            <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                              معتمدة
                            </span>
                          )}
                        </span>
                        {f.dataUrl ? (
                          <a
                            href={f.dataUrl}
                            download={f.name}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg bg-[#EEF3FF] px-3 py-1.5 font-semibold text-[#103B9B]"
                          >
                            <Download size={13} /> عرض الاستمارة
                          </a>
                        ) : (
                          <span className="text-slate-400">الملف غير متاح للعرض</span>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="rounded-lg bg-slate-50 p-3 text-xs text-slate-500">
                    {row.kind === "internal"
                      ? "لم ترفع جهة التدريب استمارة تقييم الطالب بعد."
                      : "لم يرفع الطالب الاستمارة بعد."}
                  </p>
                )}
                {row.kind === "internal" && row.forms.length > 0 && (row.hiring || row.providerNote) && (
                  <div className="mt-3 rounded-lg bg-slate-50 p-3 text-xs leading-6 text-slate-700">
                    {row.hiring && (
                      <p>
                        توصية الجهة بالتوظيف: <b>{(HIRING_OPTIONS.find(([k]) => k === row.hiring) || [])[1]}</b>
                      </p>
                    )}
                    {row.providerNote && <p>ملاحظة الجهة: {row.providerNote}</p>}
                  </div>
                )}
                {row.state === "returned" && row.returnInfo && (
                  <p className="mt-3 rounded-lg bg-orange-50 p-3 text-xs leading-6 text-orange-800">
                    أُعيدت إلى {row.uploader} بتاريخ {localDate(row.returnInfo.at)} — السبب: {row.returnInfo.note}.
                    بانتظار رفع نسخة جديدة.
                  </p>
                )}
                {row.state === "missing" && row.forms.length > 0 && (
                  <p className="mt-2 text-xs text-amber-700">بانتظار استمارة {row.missing.join(" و ")}.</p>
                )}
                {row.kind === "external" ? (
                  <button
                    className={`${button} mt-5 border-[#103B9B] text-[#103B9B]`}
                    onClick={() => navigate("/admin/external-training-requests")}
                  >
                    <ExternalLink size={14} /> طلب الاعتماد الخارجي
                  </button>
                ) : (
                  <button
                    className={`${button} mt-5 border-[#103B9B] text-[#103B9B]`}
                    onClick={() => navigate(`/admin/students/${encodeURIComponent(row.studentId)}`)}
                  >
                    <ExternalLink size={14} /> تفاصيل الطالب
                  </button>
                )}
              </section>

              <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
                <h2 className="mb-4 text-lg font-bold text-[#172033]">التقييم النهائي</h2>
                {row.completed ? (
                  mode === "edit" ? (
                    <>
                      <p className="mb-3 rounded-lg bg-amber-50 p-3 text-xs text-amber-800">
                        النتيجة الحالية: {resultText(row.evaluation)}. ستُستبدل بالنتيجة الجديدة ويصل الطالب إشعار
                        بالتعديل.
                      </p>
                      <EvaluationForm
                        plan={row.plan}
                        submitLabel="حفظ النتيجة المعدّلة"
                        onSubmit={editResult}
                        onCancel={() => setMode("")}
                      />
                    </>
                  ) : (
                    <>
                      <div
                        className={`rounded-lg p-4 text-sm ${row.passed === false ? "bg-red-50 text-red-800" : "bg-emerald-50 text-emerald-800"}`}
                      >
                        <p className="font-bold">
                          النتيجة: {resultText(row.evaluation)}
                          {row.evaluation?.score != null || row.evaluation?.stages
                            ? ` — ${row.passed === false ? "راسب" : "ناجح"}`
                            : ""}
                        </p>
                        <p className="mt-1">
                          انتهى التدريب بتاريخ {localDate(row.completedAt)}.
                          {row.passed === false ? "" : " صدرت شهادة الطالب."}
                        </p>
                        {row.evaluation?.editedAt && (
                          <p className="mt-1 text-xs opacity-80">
                            عُدّلت النتيجة بتاريخ {localDate(row.evaluation.editedAt)}.
                          </p>
                        )}
                        {row.evaluation?.note && <p className="mt-1">الملاحظات: {row.evaluation.note}</p>}
                      </div>
                      <button
                        className={`${button} mt-4 border-[#103B9B] text-[#103B9B]`}
                        onClick={() => {
                          setMode("edit");
                          setDone("");
                        }}
                      >
                        <Pencil size={14} /> تعديل النتيجة
                      </button>
                    </>
                  )
                ) : row.state !== "pending" ? (
                  <p className="rounded-lg bg-amber-50 p-4 text-sm text-amber-800">
                    {row.state === "returned"
                      ? `أُعيدت الاستمارة إلى ${row.uploader}. يُتاح التقييم بعد رفع نسخة صحيحة.`
                      : row.kind === "internal"
                        ? "التدريب جارٍ. يُتاح التقييم بعد أن ترفع جهة التدريب استمارة تقييم الطالب في نهاية التدريب."
                        : `يُتاح التقييم بعد أن يرفع الطالب الاستمارة الموقّعة والمختومة${row.plan.stages ? ` لكل مرحلة (${row.missing.join(" و ")})` : ""}.`}
                  </p>
                ) : mode === "return" ? (
                  <div className="space-y-3">
                    <p className="text-sm text-slate-600">
                      ستُعاد الاستمارة إلى {row.uploader} مع السبب، ويُطلب رفع نسخة صحيحة. لا ينتهي التدريب.
                    </p>
                    <label className="block text-sm font-semibold">
                      سبب الإعادة *
                      <textarea
                        rows={3}
                        value={reason}
                        onChange={(e) => {
                          setReason(e.target.value);
                          setError("");
                        }}
                        className="mt-2 w-full rounded-lg border border-slate-200 p-3 text-sm outline-none focus:border-[#103B9B]"
                        placeholder="مثال: الاستمارة غير مختومة من جهة التدريب، أو التوقيع غير واضح."
                      />
                    </label>
                    <div className="flex flex-wrap gap-2">
                      <button className={`${button} border-orange-600 bg-orange-600 text-white`} onClick={sendBack}>
                        <RotateCcw size={14} />{" "}
                        {row.kind === "internal" ? "تأكيد الإعادة لجهة التدريب" : "تأكيد الإعادة للطالب"}
                      </button>
                      <button
                        className={`${button} border-slate-200 text-slate-700`}
                        onClick={() => {
                          setMode("");
                          setError("");
                        }}
                      >
                        إلغاء
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <EvaluationForm
                      plan={row.plan}
                      onSubmit={finish}
                      hint={`${row.plan.kind === "score" ? "أدخل مجموع الاستمارة (20 بنداً × 5 = 100). " : ""}باعتماد النتيجة ينتهي تدريب الطالب، وتُعتمد الاستمارة، ويصله إشعار بالنتيجة، وتصدر شهادته إذا كان ناجحاً.`}
                    />
                    <div className="mt-4 border-t border-slate-100 pt-4">
                      <p className="mb-2 text-xs text-slate-500">الاستمارة غير واضحة أو ناقصة توقيع أو ختم؟</p>
                      <button
                        className={`${button} border-orange-500 text-orange-700`}
                        onClick={() => {
                          setMode("return");
                          setDone("");
                        }}
                      >
                        <RotateCcw size={14} /> إعادة الاستمارة للتعديل
                      </button>
                    </div>
                  </>
                )}
                {done && (
                  <p role="status" className="mt-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">
                    {done}
                  </p>
                )}
                {error && (
                  <p role="alert" className="mt-4 text-sm text-red-600">
                    {error}
                  </p>
                )}
              </section>
            </div>
          )
        ) : (
          <>
            <section className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="flex h-12 items-center gap-2 rounded-lg border border-slate-200 px-3">
                <Search size={16} className="shrink-0 text-slate-400" />
                <input
                  type="search"
                  aria-label="بحث الاستمارات"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="ابحث باسم الطالب أو الجهة أو الرقم الجامعي..."
                  className="h-full min-w-0 flex-1 bg-transparent text-sm outline-none"
                />
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {FILTERS.map(([key, label]) => (
                  <button
                    key={key}
                    onClick={() => setFilter(key)}
                    className={`tadreeb-filter h-9 rounded-lg border px-4 text-xs transition ${filter === key ? "border-[#103B9B] bg-[#103B9B] text-white" : "border-[#103B9B] bg-white text-[#103B9B] hover:bg-[#EEF3FF]"}`}
                  >
                    {label} ({key === "all" ? rows.length : rows.filter((r) => r.state === key).length})
                  </button>
                ))}
              </div>
            </section>
            <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
              {filtered.length ? (
                <div className="divide-y divide-slate-100">
                  {filtered.map((item) => {
                    const [label, tone, Icon] = CHIP[item.state];
                    return (
                      <article
                        key={item.key}
                        className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h2 className="m-0 text-sm font-bold text-[#172033]">{item.studentName}</h2>
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${tone}`}
                            >
                              <Icon size={12} />
                              {label}
                            </span>
                            {item.completed && (
                              <span className="text-[11px] font-semibold text-slate-600">
                                {resultText(item.evaluation)}
                              </span>
                            )}
                          </div>
                          <p className="mt-1.5 text-xs text-slate-500">
                            {item.studentId} · {item.specialization} · {item.plan.codes.join(" / ")} ·{" "}
                            <span className={item.kind === "internal" ? "text-[#103B9B]" : "text-[#B45309]"}>
                              {item.kind === "internal" ? "ترفعها جهة التدريب" : "تدريب خارجي — يرفعها الطالب"}
                            </span>
                          </p>
                          <p className="mt-1 text-xs text-slate-400">
                            {item.organizationName}
                            {item.uploadedAt ? ` · رُفعت ${localDate(item.uploadedAt)}` : ""}
                          </p>
                        </div>
                        <button
                          className={`${button} shrink-0 ${item.state === "pending" ? "border-[#103B9B] bg-[#103B9B] text-white" : "border-[#103B9B] bg-white text-[#103B9B]"}`}
                          onClick={() => navigate(`/admin/incoming-forms/${encodeURIComponent(item.key)}`)}
                        >
                          {item.state === "pending" ? "تقييم الطالب" : "عرض"}
                        </button>
                      </article>
                    );
                  })}
                </div>
              ) : (
                <div className="px-5 py-16 text-center">
                  <FileText size={34} className="mx-auto text-slate-400" />
                  <h2 className="mt-4 text-base font-bold text-[#172033]">
                    {rows.length ? "لا توجد نتائج مطابقة" : "لا توجد استمارات بعد"}
                  </h2>
                  <p className="mt-2 text-xs text-slate-400">تظهر هنا استمارات الطلاب بعد بدء تدريبهم.</p>
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </AdminPageLayout>
  );
}
