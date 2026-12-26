import { useEffect, useState } from "react";
import { Eye, Users } from "lucide-react";
import {
  Page,
  Modal,
  SearchFilterBox,
  Badge,
  Info,
  btn,
  btnSm,
  primary,
  danger,
  control,
  panel,
} from "./ProviderPageUI";
import { readDemoDb, writeDemoDb } from "../../api/demoMode";
import { getActiveProviderOrganizationId } from "../../services/providerOrganization";
import { getSupervisorById, getSupervisorsForSpecialty } from "./supervisorsStore";
import { useNavigate } from "react-router-dom";
import ProviderFormUpload from "./ProviderFormUpload";
import MobileRows from "../../components/shared/MobileRows";
import { formatArabicDate } from "../../components/shared/ArabicDatePicker";
import { endTrainingByProvider, submitProviderForm } from "../../services/internalTrainingForms";
import { HIRING_OPTIONS } from "../../services/evaluationFormTemplate";
import { getCoursePlan } from "../student/trainingCoursePlan";
import { myOffers } from "../../services/providerOffers";
import { kindOf, textFor } from "../../constants/trainingKinds";
import { courseOfRecord, splitCourses } from "../../services/studentCourses";
import { evaluationPassed, localDate, localToday } from "../../services/trainingEvaluation";
import { STORAGE_FULL_MESSAGE } from "../../services/storage";
// "Request more information" was removed, so a pending request is simply "new" until the
// provider accepts or rejects it. Older records marked "review" are treated as new.
// Used by an organization that offers workshops only.
const WORKSHOP_LABELS = { active: "قيد الورشة", completed: "أنهى الورشة" };
const labels = { new: "جديد", accepted: "مقبول", rejected: "مرفوض", active: "قيد التدريب", completed: "أنهى التدريب" };
const tones = { new: "blue", accepted: "green", rejected: "red", active: "blue", completed: "green" };
// An accepted student whose start date has arrived is already training.
function state(a) {
  return a.status === "completed"
    ? "completed"
    : a.status === "in_training" ||
        (a.providerDecision === "accepted" &&
          a.status === "accepted" &&
          a.placement?.start_date &&
          String(a.placement.start_date) <= localToday())
      ? "active"
      : a.providerDecision === "accepted"
        ? "accepted"
        : a.providerDecision === "rejected" || a.status === "rejected"
          ? "rejected"
          : a.placement?.provider_confirmed_at
            ? "accepted"
            : "new";
}
// The field supervisor chosen on the opportunity; otherwise the first active supervisor of its specialty.
function supervisorFor(opportunity) {
  const chosen = getSupervisorById(opportunity?.supervisor_id);
  if (chosen && chosen.status !== "inactive") return chosen;
  return getSupervisorsForSpecialty(opportunity?.specialization_name || opportunity?.specialty)[0] || null;
}
function DemoRequests() {
  const org = getActiveProviderOrganizationId();
  const navigate = useNavigate();
  const [rows, R] = useState([]),
    [tab, T] = useState("all"),
    [kindTab, setKindTab] = useState("all"),
    [q, Q] = useState(""),
    [selected, S] = useState(null),
    [modal, M] = useState(""),
    [value, V] = useState(""),
    [error, E] = useState(""),
    [notice, N] = useState("");
  const reload = () => {
    const db = readDemoDb();
    R(
      db.applications.flatMap((a) => {
        // A student who withdrew is gone for the provider, with all their data.
        if (a.status === "withdrawn") return [];
        const oid = a.placement?.opportunity ?? a.preferences?.[0]?.opportunity ?? a.opportunity;
        const o = db.opportunities.find((x) => String(x.id) === String(oid));
        if (String(o?.provider ?? a.placement?.provider ?? a.provider ?? "") !== String(org)) return [];
        const student = db.students.find(
          (x) => String(x.user) === String(a.student) || String(x.university_id) === String(a.student_university_id),
        );
        return [
          {
            ...a,
            name: a.student_name || student?.full_name || "طالب",
            major: a.specialization_name || student?.specialization_name,
            studentId: a.student_university_id || student?.university_id,
            email: student?.email,
            phone: student?.phone,
            kind: kindOf(o || a),
            opportunityTitle: o?.title || a.placement?.opportunity_title,
            date: (a.submitted_at || a.created_at || "").slice(0, 10),
            state: state(a),
          },
        ];
      }),
    );
  };
  useEffect(() => {
    reload();
    window.addEventListener("tadreeb-demo-data-changed", reload);
    window.addEventListener("storage", reload);
    return () => {
      window.removeEventListener("tadreeb-demo-data-changed", reload);
      window.removeEventListener("storage", reload);
    };
  }, [org]);
  const open = (m) => {
    M(m);
    V("");
    E("");
  };
  const close = () => {
    M("");
    S(null);
    E("");
  };
  // Cancel the acceptance (not started yet) or end the training (already started), with a reason.
  const endTraining = () => {
    try {
      const started = selected.state === "active";
      endTrainingByProvider(selected.id, value, { started });
      N(
        started
          ? textFor(selected.kind)(`تم إنهاء تدريب الطالب ${selected.name}`)
          : `تم إلغاء قبول الطالب ${selected.name}`,
      );
      close();
    } catch (err) {
      E(err.message);
    }
  };
  const decide = () => {
    if (modal === "reject" && value.trim().length < 10) {
      E("اكتب سبب رفض واضح (10 أحرف على الأقل).");
      return;
    }
    const db = readDemoDb();
    const a = db.applications.find((x) => String(x.id) === String(selected.id));
    if (!a || a.status === "withdrawn") {
      E("الطلب غير موجود");
      return;
    }
    if (modal === "accept") {
      const opportunity = db.opportunities.find(
        (o) => String(o.id) === String(a.placement?.opportunity ?? a.preferences?.[0]?.opportunity ?? a.opportunity),
      );
      if (!opportunity) {
        E("فرصة التدريب غير موجودة");
        return;
      }
      a.providerDecision = "accepted";
      a.placement = {
        ...a.placement,
        opportunity: opportunity?.id ?? a.preferences?.[0]?.opportunity,
        opportunity_title: opportunity?.title ?? a.preferences?.[0]?.opportunity_title,
        provider: opportunity?.provider,
        provider_name: opportunity?.provider_name,
        start_date: opportunity.start_date ?? opportunity.startDate ?? null,
        end_date: opportunity.end_date ?? opportunity.endDate ?? null,
        provider_confirmed_at: new Date().toISOString(),
      };
      a.status = "accepted";
      a.status_display = "مقبول من جهة التدريب";
      a.status_reason = "";
      const supervisor = supervisorFor(opportunity);
      if (supervisor) {
        a.fieldSupervisorId = supervisor.id;
        a.supervisor_name = supervisor.name;
      }
      const seats = Number(opportunity.free_seats ?? opportunity.freeSeats ?? opportunity.seats);
      if (!a.seat_reserved) {
        if (Number.isFinite(seats) && seats <= 0) {
          E("لا توجد مقاعد متاحة");
          return;
        }
        if (Number.isFinite(seats)) {
          opportunity.free_seats = opportunity.freeSeats = seats - 1;
          a.seat_reserved = true;
        }
      }
    } else {
      a.providerDecision = "rejected";
      a.status = "rejected";
      a.status_reason = value.trim();
    }
    if (!writeDemoDb(db)) {
      E(STORAGE_FULL_MESSAGE);
      return;
    }
    N(
      modal === "accept"
        ? a.supervisor_name
          ? `تم قبول طلب التدريب وإسناد الطالب إلى المشرف ${a.supervisor_name}`
          : "تم قبول طلب التدريب"
        : "تم رفض طلب التدريب",
    );
    close();
  };
  // At the end of the training the provider uploads the signed evaluation form; the academic
  // supervisor grades the student from it. The provider does not change the student's pages.
  const sendForm = (form) => {
    try {
      submitProviderForm(selected.id, form);
      const a = readDemoDb().applications.find((x) => String(x.id) === String(selected.id));
      S({ ...selected, ...a, state: selected.state });
      M("student");
      N(`تم إرسال استمارة تقييم ${selected.name} للإدارة. سيراجعها المشرف الأكاديمي ويعتمد النتيجة.`);
    } catch (err) {
      E(err.message);
    }
  };
  const planFor = (a) => {
    const student = readDemoDb().students.find(
      (x) => String(x.user) === String(a.student) || String(x.university_id) === String(a.studentId),
    );
    return getCoursePlan(
      a.major || student?.specialization_name,
      courseOfRecord(a, splitCourses(student?.registered_course || student?.training_type)),
    );
  };
  const resultText = (ev) => {
    if (!ev) return null;
    const p = evaluationPassed(ev);
    if (ev.stages)
      return Object.entries(ev.stages)
        .map(([c, r]) => `${c}: ${r.result === "pass" ? "ناجح" : "راسب"}`)
        .join(" · ");
    if (ev.score != null) return `${ev.score} / 100 (${p ? "ناجح" : "راسب"})`;
    return p ? "ناجح" : "راسب";
  };
  // With both kinds there is a filter between them; with one, the page speaks about that kind only.
  // Earlier records of a kind the organization stopped offering stay reachable through the filter.
  const offers = myOffers();
  const kinds = ["training", "workshop"].filter((k) => offers.includes(k) || rows.some((a) => a.kind === k));
  const only = kinds.length === 1 ? kinds[0] : "";
  const tx = textFor(only);
  const kindFilter = kinds.includes(kindTab) ? kindTab : "all";
  const ofKind = rows.filter((a) => kindFilter === "all" || a.kind === kindFilter);
  const count = (k) => ofKind.filter((a) => a.state === k).length;
  const shown = ofKind.filter(
    (a) =>
      (tab === "all" || a.state === tab) &&
      [a.name, a.studentId, a.id, a.opportunityTitle].join(" ").includes(q.trim()),
  );
  const workshopTag = (
    <span className="mr-2 inline-block rounded-lg bg-[#EAF0FC] px-2 py-0.5 text-[11px] font-semibold text-[#103B9B]">
      ورشة
    </span>
  );
  const badge = (a) => (
    <Badge label={(only === "workshop" && WORKSHOP_LABELS[a.state]) || labels[a.state]} tone={tones[a.state]} />
  );
  return (
    <Page
      title="الطلاب"
      subtitle={`تابع طلبات ${only === "workshop" ? "الورشات" : "التدريب"} وحالات الطلاب واتخذ القرارات المناسبة.`}
    >
      <SearchFilterBox
        query={q}
        onQuery={Q}
        placeholder="ابحث باسم الطالب أو الرقم الجامعي أو رقم الطلب..."
        value={tab}
        onChange={T}
        items={[
          ["all", `جميع الطلاب (${ofKind.length})`],
          ["new", `طلبات جديدة (${count("new")})`],
          ["accepted", `مقبولون (${count("accepted")})`],
          ["active", `${only === "workshop" ? "قيد الورشة" : "قيد التدريب"} (${count("active")})`],
          ["completed", `${only === "workshop" ? "أنهوا الورشة" : "أنهوا التدريب"} (${count("completed")})`],
          ["rejected", `مرفوضون (${count("rejected")})`],
        ]}
      />
      {kinds.length > 1 && (
        <div role="group" aria-label="نوع الطلبات" className="mb-4 flex flex-wrap items-center gap-2">
          <span className="text-[12px] text-[#64748B]">النوع:</span>
          {[
            ["all", "الكل"],
            ["training", "فرص التدريب"],
            ["workshop", "الورشات"],
          ].map(([k, label]) => (
            <button
              key={k}
              type="button"
              aria-pressed={kindFilter === k}
              onClick={() => setKindTab(k)}
              className={`h-9 rounded-full border border-[#103B9B] px-4 text-[12px] font-semibold transition ${
                kindFilter === k ? "bg-[#103B9B] text-white" : "bg-white text-[#103B9B] hover:bg-[#EEF3FF]"
              }`}
            >
              {label} ({k === "all" ? rows.length : rows.filter((a) => a.kind === k).length})
            </button>
          ))}
        </div>
      )}
      <section className={panel + " overflow-hidden"}>
        <MobileRows
          rows={shown.map((a) => ({
            key: a.id,
            title: a.name,
            badge: badge(a),
            // Arabic date ("10 ديسمبر 2026"): an ISO date inside Arabic text shows reversed.
            details: [
              !only && a.kind === "workshop" ? `ورشة: ${a.opportunityTitle}` : a.opportunityTitle,
              formatArabicDate(a.date, { weekday: false }) || a.date,
            ],
            onClick: () => {
              S(a);
              M("student");
            },
          }))}
        />
        <div className="hidden overflow-x-auto md:block">
          <table className="rt w-full min-w-[650px] text-right text-[13px]">
            <thead className="bg-[#F0F4F9] text-slate-500">
              <tr>
                {["الطالب", only ? tx("الفرصة") : "الفرصة / الورشة", "تاريخ الطلب", "الحالة", "إجراءات"].map((x) => (
                  <th className="px-4 py-3 font-medium" key={x}>
                    {x}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {shown.map((a) => (
                <tr key={a.id} className="border-b border-slate-100">
                  <td className="p-4">
                    <b>{a.name}</b>
                    <p className="m-0 text-[12px] text-slate-500">{a.major}</p>
                  </td>
                  <td className="p-4">
                    {a.opportunityTitle || "—"}
                    {!only && a.kind === "workshop" && workshopTag}
                  </td>
                  <td className="p-4">{a.date || "—"}</td>
                  <td className="p-4">{badge(a)}</td>
                  <td className="p-4">
                    <button
                      className={btnSm}
                      onClick={() => {
                        S(a);
                        M("student");
                      }}
                    >
                      <Eye size={14} aria-hidden="true" />
                      التفاصيل
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!shown.length && (
          <div className="py-16 text-center text-slate-500">
            <Users className="mx-auto mb-3" />
            <b>لا توجد طلبات طلاب مطابقة</b>
          </div>
        )}
        <p className="px-4 py-3 text-[12px] text-slate-500">عدد السجلات المعروضة: {shown.length}</p>
      </section>
      {selected && ["student", "request"].includes(modal) && (
        <Modal drawer title={modal === "student" ? "تفاصيل الطالب" : "تفاصيل الطلب"} onClose={close}>
          <div className="flex min-h-full flex-col gap-4">
            <section className={panel + " p-4"}>
              <h3 className="mb-4 font-bold text-[#103B9B]">{selected.name}</h3>
              <Info
                items={[
                  ["الرقم الجامعي", selected.studentId],
                  ["الجامعة", "جامعة الأزهر - غزة"],
                  ["التخصص", selected.major],
                  ["البريد الإلكتروني", selected.email],
                  ["رقم الهاتف", selected.phone],
                  ["السيرة الذاتية", selected.cv_name || (typeof selected.cv === "string" ? selected.cv : null)],
                ]}
              />
            </section>
            <section className={panel + " p-4"}>
              <h3 className="mb-4 font-bold text-[#103B9B]">بيانات الطلب</h3>
              <Info
                items={[
                  [selected.kind === "workshop" ? "الورشة" : "فرصة التدريب", selected.opportunityTitle],
                  ["تاريخ التقديم", selected.date],
                  ["المشرف الميداني", selected.supervisor_name],
                  [
                    "موعد التدريب",
                    selected.placement?.start_date
                      ? `${selected.placement.start_date} — ${selected.placement.end_date || "—"}`
                      : null,
                  ],
                  ["حالة الطلب", badge(selected)],
                  ["ملاحظات", selected.status_reason],
                ]}
              />
            </section>
            {["active", "completed"].includes(selected.state) &&
              (() => {
                const f = selected.provider_form;
                const label = !f
                  ? "لم تُرفع بعد"
                  : f.status === "returned"
                    ? "أُعيدت للتعديل"
                    : f.status === "approved"
                      ? "اعتمدها المشرف الأكاديمي"
                      : "بانتظار مراجعة المشرف الأكاديمي";
                const tone = !f
                  ? "bg-slate-100 text-slate-600"
                  : f.status === "returned"
                    ? "bg-orange-100 text-orange-700"
                    : f.status === "approved"
                      ? "bg-green-100 text-green-700"
                      : "bg-amber-100 text-amber-700";
                return (
                  <section className={panel + " p-4"}>
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-bold text-[#103B9B]">استمارة تقييم الطالب</h3>
                      <span className={`rounded-full px-3 py-1 text-[11px] font-semibold ${tone}`}>{label}</span>
                    </div>
                    {f ? (
                      <div className="space-y-1 text-[12px] text-slate-600">
                        <p className="break-all">
                          <b dir="auto">{f.name}</b> · أُرسلت {localDate(f.uploadedAt)}
                        </p>
                        {f.hiring && <p>التوصية بالتوظيف: {(HIRING_OPTIONS.find(([k]) => k === f.hiring) || [])[1]}</p>}
                        {f.status === "returned" && (
                          <p className="rounded-lg bg-orange-50 p-2 text-orange-800">سبب الإعادة: {f.returnNote}</p>
                        )}
                      </div>
                    ) : (
                      <p className="text-[12px] text-slate-500">
                        في نهاية التدريب حمّل الاستمارة، عبّئها ووقّعها واختمها، ثم أرسلها للإدارة.
                      </p>
                    )}
                  </section>
                );
              })()}
            {selected.evaluation && (
              <section className={panel + " p-4"}>
                <h3 className="mb-3 font-bold text-[#103B9B]">التقييم النهائي</h3>
                <Info
                  items={[
                    ["النتيجة", resultText(selected.evaluation)],
                    ["تاريخ التقييم", localDate(selected.evaluation.at)],
                    ["ملاحظات الجهة", selected.evaluation.note],
                  ]}
                />
              </section>
            )}
            <div className="mt-auto flex flex-wrap gap-2">
              {selected.state === "new" ? (
                <>
                  <button className={primary} onClick={() => open("accept")}>
                    قبول الطلب
                  </button>
                  <button className={danger} onClick={() => open("reject")}>
                    رفض الطلب
                  </button>
                </>
              ) : null}
              {selected.state === "active" ? (
                <button className={primary} onClick={() => open("form")}>
                  {!selected.provider_form
                    ? "رفع استمارة تقييم الطالب"
                    : selected.provider_form.status === "returned"
                      ? "إعادة رفع الاستمارة"
                      : "استبدال الاستمارة المرسلة"}
                </button>
              ) : null}
              {selected.state === "accepted" ? (
                <p className="w-full rounded-lg bg-[#F5F8FF] p-3 text-[12px] text-[#334155]">
                  يبدأ تدريب الطالب عند الضغط على «بدء التدريب» من تفاصيل الفرصة أو الورشة، أو تلقائياً في موعد البدء.
                </p>
              ) : null}
              {["accepted", "active"].includes(selected.state) && !selected.provider_form && (
                <button className={danger} onClick={() => open("end")}>
                  {selected.state === "active" ? textFor(selected.kind)("إنهاء التدريب") : "إلغاء القبول"}
                </button>
              )}
              {selected.studentId && (
                <button
                  className={btn}
                  onClick={() =>
                    navigate(`/training-provider/messages?to=${encodeURIComponent(`student:${selected.studentId}`)}`)
                  }
                >
                  مراسلة الطالب
                </button>
              )}
              <button className={btn} onClick={close}>
                إغلاق
              </button>
            </div>
          </div>
        </Modal>
      )}
      {modal === "form" && selected && (
        <Modal title="استمارة تقييم الطالب" onClose={() => M("student")}>
          <p className="mb-4 text-[13px] text-slate-600">
            <strong>{selected.name}</strong> — {selected.opportunityTitle}
          </p>
          <ProviderFormUpload
            student={selected}
            plan={planFor(selected)}
            onSubmit={sendForm}
            onCancel={() => M("student")}
          />
          {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
        </Modal>
      )}
      {modal === "end" && selected && (
        <Modal
          title={selected.state === "active" ? textFor(selected.kind)("إنهاء التدريب") : "إلغاء القبول"}
          onClose={() => M("student")}
        >
          <p className="mb-4 text-sm text-slate-500">
            {selected.name} — {selected.opportunityTitle}
          </p>
          <label className="block text-sm">
            السبب *
            <textarea
              rows={4}
              className={control + " mt-2"}
              value={value}
              onChange={(e) => {
                V(e.target.value);
                E("");
              }}
            />
          </label>
          <p className="mt-3 rounded-lg bg-[#F5F8FF] p-3 text-[12px] text-[#334155]">
            لن يظهر الطالب عندكم بعد التأكيد، ويعود مقعده متاحاً، ويصل السبب إلى الطالب والمشرف الأكاديمي.
          </p>
          {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
          <div className="mt-5 flex gap-2">
            <button className={danger} onClick={endTraining}>
              {selected.state === "active" ? textFor(selected.kind)("تأكيد إنهاء التدريب") : "تأكيد إلغاء القبول"}
            </button>
            <button className={btn} onClick={() => M("student")}>
              رجوع
            </button>
          </div>
        </Modal>
      )}
      {["accept", "reject"].includes(modal) && selected && (
        <Modal title={modal === "accept" ? "قبول طلب التدريب" : "رفض طلب التدريب"} onClose={() => M("student")}>
          {modal === "accept" ? (
            (() => {
              const db = readDemoDb();
              const o = db.opportunities.find(
                (x) =>
                  String(x.id) ===
                  String(
                    selected.placement?.opportunity ?? selected.preferences?.[0]?.opportunity ?? selected.opportunity,
                  ),
              );
              const sup = supervisorFor(o);
              return (
                <div className="space-y-3 text-sm text-slate-600">
                  <p>
                    هل أنت متأكد من قبول طلب الطالب <strong>{selected.name}</strong> في{" "}
                    {selected.kind === "workshop" ? "ورشة" : "فرصة"} «{selected.opportunityTitle}»؟
                  </p>
                  <p className="text-xs text-slate-500">سيتم اعتماد تواريخ التدريب المحددة في الفرصة تلقائياً.</p>
                  <p
                    className={`rounded-lg p-3 text-xs ${sup ? "bg-[#F5F8FF] text-[#334155]" : "bg-orange-50 text-orange-800"}`}
                  >
                    {sup ? (
                      <>
                        سيُسند الطالب تلقائياً إلى المشرف الميداني <strong>{sup.name}</strong>.
                      </>
                    ) : (
                      "لا يوجد مشرف ميداني نشط لتخصص هذه الفرصة؛ أضف مشرفاً أو حدده في الفرصة ليُسند الطالب تلقائياً."
                    )}
                  </p>
                </div>
              );
            })()
          ) : (
            <>
              <p className="mb-4 text-sm text-slate-500">
                {selected.name} — {selected.opportunityTitle}
              </p>
              <label className="block text-sm">
                سبب الرفض *
                <textarea
                  rows={4}
                  className={control + " mt-2"}
                  value={value}
                  onChange={(e) => {
                    V(e.target.value);
                    E("");
                  }}
                />
              </label>
            </>
          )}
          {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
          <div className="mt-5 flex gap-2">
            <button className={modal === "reject" ? danger : primary} onClick={decide}>
              {modal === "accept" ? "تأكيد القبول" : "تأكيد الرفض"}
            </button>
            <button className={btn} onClick={() => M("student")}>
              إلغاء
            </button>
          </div>
        </Modal>
      )}
      {notice && (
        <Modal title="تمت العملية بنجاح" onClose={() => N("")}>
          <p className="mb-5 rounded-lg bg-green-50 p-3 text-center text-green-800">{notice}</p>
          <div className="flex justify-center">
            <button className={btn + " min-w-[120px]"} onClick={() => N("")}>
              تم
            </button>
          </div>
        </Modal>
      )}
    </Page>
  );
}

export default function Requests() {
  return <DemoRequests />;
}
