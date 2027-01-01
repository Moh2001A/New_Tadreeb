import { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { Award, CalendarDays, CheckCircle2, Clock3, ExternalLink, FileText, XCircle } from "lucide-react";
import AdminPageLayout from "../../components/admin/AdminPageLayout";
import { FileLink, PersonPhoto } from "../../components/shared/StoredFile";
import { loadStudentRows, stageLabel, stageColor, evaluationText, buttonClass } from "./studentRegistrationView";
import { initialsOf } from "../../services/studentPhoto";
import { localDate } from "../../services/trainingEvaluation";
import { EXTERNAL_TRAINING_REQUESTS_EVENT } from "../../services/externalTrainingRequestsStore";

const STEPS = [
  ["pending", "التقديم"],
  ["accepted", "القبول"],
  ["active", "التدريب"],
  ["completed", "النتيجة"],
];
const ORDER = { none: 0, pending: 1, accepted: 2, active: 3, completed: 4 };

function Row({ label, value }) {
  return (
    <div>
      <dt className="mb-1 text-[12px] text-slate-500">{label}</dt>
      <dd className="text-[13px] font-semibold text-[#172033] [overflow-wrap:anywhere]">{value || "—"}</dd>
    </div>
  );
}

export default function StudentDetails() {
  const { id } = useParams(),
    navigate = useNavigate(),
    location = useLocation();
  // A student registered in several courses has one record per course.
  const course = new URLSearchParams(location.search).get("course");
  const [student, setStudent] = useState(location.state?.student || null),
    [loading, setLoading] = useState(true),
    [error, setError] = useState("");
  useEffect(() => {
    let alive = true;
    const load = () =>
      loadStudentRows()
        .then((r) => {
          if (!alive) return;
          const records = r.rows.filter((s) => String(s.id) === String(id));
          setStudent(records.find((s) => s.courseName === course) || records[0] || null);
        })
        .catch(() => {
          if (alive) setError("تعذر تحديث بيانات الطالب.");
        })
        .finally(() => {
          if (alive) setLoading(false);
        });
    load();
    window.addEventListener("tadreeb-demo-data-changed", load);
    window.addEventListener(EXTERNAL_TRAINING_REQUESTS_EVENT, load);
    window.addEventListener("storage", load);
    return () => {
      alive = false;
      window.removeEventListener("tadreeb-demo-data-changed", load);
      window.removeEventListener(EXTERNAL_TRAINING_REQUESTS_EVENT, load);
      window.removeEventListener("storage", load);
    };
  }, [id, course]);
  const card = "rounded-xl border border-[#E0E7F2] bg-white p-5";
  const s = student;
  const ev = s?.evaluation;
  const external = s?.source === "external";
  const evaluator = "المشرف الأكاديمي";
  // The form page's back button returns to this student instead of the forms list.
  const openForm = () =>
    navigate(`/admin/incoming-forms/${encodeURIComponent(s.formKey)}`, {
      state: {
        backToStudent: `/admin/students/${encodeURIComponent(s.id)}?course=${encodeURIComponent(s.courseName)}`,
      },
    });
  const formStatus = (f) =>
    f.status === "approved" ? "معتمدة" : f.status === "returned" ? "أُعيدت للتعديل" : "بانتظار المراجعة";
  return (
    <AdminPageLayout>
      <nav className="mb-3 flex flex-wrap items-center gap-2 text-xs text-slate-500">
        <button onClick={() => navigate("/admin/dashboard")}>لوحة التحكم</button>‹
        <button onClick={() => navigate("/admin/students")} className="hover:text-[#103B9B]">
          الطلاب
        </button>
        ‹<span className="font-bold text-[#103B9B]">{s?.name || "تفاصيل الطالب"}</span>
      </nav>
      <div className="mb-7 flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-bold m-0 text-[24px] font-bold leading-[1.4] text-[#172033] sm:text-[28px]">
          تفاصيل الطالب
        </h1>
        {s && (
          <div className="btn-row">
            <button
              className={buttonClass}
              onClick={() => navigate(`/admin/messages?to=${encodeURIComponent(`student:${s.id}`)}`)}
            >
              مراسلة الطالب
            </button>
            {s.source === "internal" && s.application?.placement?.provider && (
              <button
                className={buttonClass}
                onClick={() =>
                  navigate(`/admin/messages?to=${encodeURIComponent(`provider:${s.application.placement.provider}`)}`)
                }
              >
                مراسلة جهة التدريب
              </button>
            )}
          </div>
        )}
      </div>
      {error && <p className="mb-4 text-red-600">{error}</p>}
      {!s ? (
        <p>{loading ? "جارٍ التحميل..." : "لم يتم العثور على الطالب."}</p>
      ) : (
        <>
          <section
            className={
              card + " mb-6 flex flex-wrap items-center justify-between gap-4 max-sm:flex-col max-sm:items-stretch"
            }
          >
            <div className="flex items-center gap-3">
              <span className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#E2E8F0] text-[#103B9B]">
                <PersonPhoto path={s.photoPath} initials={initialsOf(s.name)} />
              </span>
              <div>
                <h2 className="text-xl font-bold">{s.name}</h2>
                <p className="mt-1 text-sm text-slate-500">
                  {s.id} · {s.major} · {s.course}
                </p>
              </div>
            </div>
            <span className={`rounded-lg px-3 py-1.5 text-sm font-semibold max-sm:self-center ${stageColor(s)}`}>
              {stageLabel(s)}
            </span>
          </section>

          {s.courses?.length > 1 && (
            <div role="group" aria-label="مساقات الطالب" className="mb-6 flex flex-wrap items-center gap-2">
              <span className="text-[13px] text-slate-500">المساق:</span>
              {s.courses.map((item) => (
                <button
                  key={item}
                  type="button"
                  aria-pressed={item === s.courseName}
                  onClick={() =>
                    navigate(`/admin/students/${encodeURIComponent(s.id)}?course=${encodeURIComponent(item)}`, {
                      replace: true,
                    })
                  }
                  className={`h-9 rounded-lg border border-[#103B9B] px-4 text-[13px] font-semibold ${item === s.courseName ? "bg-[#103B9B] text-white" : "bg-white text-[#103B9B] hover:bg-[#EEF4FF]"}`}
                >
                  {item}
                </button>
              ))}
            </div>
          )}

          {s.stage !== "none" && (
            <section className={card + " mb-6"}>
              <ol className="grid grid-cols-4 gap-2">
                {STEPS.map(([key, label]) => {
                  const done = ORDER[s.stage] > ORDER[key] || (s.stage === "completed" && key === "completed");
                  const current = s.stage === key && key !== "completed";
                  const failed = key === "completed" && s.stage === "completed" && s.passed === false;
                  return (
                    <li key={key} className="min-w-0">
                      <div
                        className={`h-1.5 rounded-full ${failed ? "bg-rose-500" : done ? "bg-[#103B9B]" : current ? "bg-[#7C9BE0]" : "bg-[#E2E8F0]"}`}
                      />
                      <p
                        className={`mt-2 truncate text-[12px] font-semibold ${failed ? "text-rose-600" : done || current ? "text-[#103B9B]" : "text-slate-400"}`}
                      >
                        {label}
                      </p>
                    </li>
                  );
                })}
              </ol>
            </section>
          )}

          <div className="grid items-start gap-5 md:grid-cols-2">
            <section className={card}>
              <h2 className="mb-4 text-[18px] font-bold">بيانات التدريب</h2>
              {s.stage === "none" ? (
                <p className="text-sm text-slate-500">
                  {s.kind === "workshop"
                    ? "لم يتقدم الطالب لأي ورشة ولم يقترح ورشة بعد."
                    : "لم يتقدم الطالب لأي فرصة تدريب ولم يقترح فرصة خارجية بعد."}
                </p>
              ) : (
                <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Row
                    label="نوع التدريب"
                    value={
                      external
                        ? s.kind === "workshop"
                          ? "ورشة اقترحها الطالب"
                          : "فرصة خارجية اقترحها الطالب"
                        : s.kind === "workshop"
                          ? "ورشة من جهة تدريب معتمدة"
                          : "فرصة من جهة تدريب معتمدة"
                    }
                  />
                  <Row label="جهة التدريب" value={s.organization} />
                  <Row label={s.kind === "workshop" ? "الورشة" : "الفرصة"} value={s.opportunityTitle} />
                  <Row label="المادة" value={s.plan?.codes?.join(" / ")} />
                  <Row label={external ? "مسؤول التواصل" : "المشرف الميداني"} value={s.supervisor} />
                  <Row label="فترة التدريب" value={s.startDate ? `${s.startDate} — ${s.endDate || "—"}` : ""} />
                </dl>
              )}

              {external && (
                <button
                  className={buttonClass + " !flex ms-auto mt-5 w-fit"}
                  onClick={() => navigate("/admin/external-training-requests")}
                >
                  <ExternalLink size={14} className="ml-2" />
                  فتح طلب الاعتماد الخارجي
                </button>
              )}
            </section>

            <section className={card}>
              <h2 className="mb-4 text-[18px] font-bold">التقييم النهائي</h2>
              {s.stage === "none" || s.stage === "pending" ? (
                <p className="text-sm text-slate-500">يظهر التقييم بعد قبول الطالب وبدء تدريبه.</p>
              ) : !ev ? (
                <div className="rounded-lg bg-[#F8FAFC] p-4">
                  <div className="flex items-start gap-3">
                    <Clock3 size={20} className="mt-0.5 shrink-0 text-[#A16207]" />
                    <div>
                      <p className="text-sm font-bold">
                        {s.forms.some((f) => f.status !== "returned")
                          ? "وصلت الاستمارة — بانتظار تقييمك"
                          : "بانتظار استمارة التقييم"}
                      </p>
                      <p className="mt-1 text-xs leading-6 text-slate-500">
                        {s.stage === "accepted"
                          ? "لم يبدأ التدريب بعد."
                          : s.forms.some((f) => f.status !== "returned")
                            ? `رفع${external ? "ها الطالب" : "تها جهة التدريب"}، ويمكنك مراجعتها وتقييم الطالب وإنهاء تدريبه.`
                            : external
                              ? "لم يرفع الطالب استمارة التقييم الموقّعة بعد."
                              : "ترسل جهة التدريب استمارة تقييم الطالب في نهاية التدريب."}
                      </p>
                    </div>
                  </div>
                  {s.stage === "active" && s.formKey && (
                    <div className="mt-4 flex justify-end">
                      <button className={buttonClass} onClick={openForm}>
                        {s.forms.some((f) => f.status !== "returned")
                          ? "تقييم الطالب وإنهاء التدريب"
                          : "فتح صفحة الاستمارة"}
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className={`rounded-lg p-4 ${s.passed === false ? "bg-rose-50" : "bg-emerald-50"}`}>
                  <p
                    className={`flex items-center gap-2 text-sm font-bold ${s.passed === false ? "text-rose-700" : "text-emerald-700"}`}
                  >
                    {s.passed === false ? <XCircle size={18} /> : <CheckCircle2 size={18} />}
                    {evaluationText(ev)}
                  </p>
                  <dl className="mt-3 space-y-2 text-xs text-slate-600">
                    <div>قيّمه: المشرف الأكاديمي (الإدارة)</div>
                    <div className="flex items-center gap-1">
                      <CalendarDays size={13} />
                      تاريخ التقييم: {localDate(ev.at || s.completedAt) || "—"}
                    </div>
                    {ev.note && <div>الملاحظات: {ev.note}</div>}
                  </dl>
                  {s.formKey && (
                    <div className="mt-4 flex justify-end">
                      <button className={buttonClass} onClick={openForm}>
                        عرض أو تعديل النتيجة
                      </button>
                    </div>
                  )}
                </div>
              )}
              {s.forms.length > 0 && (
                <div className="mt-4 space-y-2">
                  <p className="text-xs font-semibold text-slate-500">
                    استمارة التقييم ({external ? "رفعها الطالب" : "أرسلتها جهة التدريب"})
                  </p>
                  {s.forms.map((f) => (
                    <div
                      key={f.key}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E0E7F2] px-3 py-2 text-xs"
                    >
                      <span className="flex flex-wrap items-center gap-2">
                        <FileText size={14} className="text-[#103B9B]" />
                        {f.code && <b>{f.code}</b>}
                        <span dir="auto" className="break-all">
                          {f.name}
                        </span>
                        <span className="text-slate-400">· {formStatus(f)}</span>
                      </span>
                      {f.path ? (
                        <FileLink path={f.path} className="font-semibold text-[#103B9B] hover:underline">
                          عرض الاستمارة
                        </FileLink>
                      ) : null}
                    </div>
                  ))}
                </div>
              )}
              {s.stage === "completed" && (
                <p
                  className={`mt-4 flex items-center gap-2 rounded-lg p-3 text-xs font-semibold ${s.passed === false ? "bg-slate-50 text-slate-600" : "bg-[#EAF0FC] text-[#103B9B]"}`}
                >
                  <Award size={15} />
                  {s.passed === false
                    ? "لم تصدر شهادة إنجاز التدريب."
                    : `صدرت شهادة إنجاز التدريب بتاريخ ${localDate(s.completedAt) || "—"}.`}
                </p>
              )}
            </section>
          </div>
        </>
      )}
    </AdminPageLayout>
  );
}
