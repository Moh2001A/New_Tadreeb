import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Users, ChevronLeft, ClipboardList, Activity, Award, FileCheck2 } from "lucide-react";
import { getCurrentUser } from "../../api/auth";
import AdminPageLayout from "../../components/admin/AdminPageLayout";
import { getOrganizations, ORGANIZATIONS_EVENT } from "./trainingOrganizationsStore";
import {
  getExternalTrainingRequests,
  EXTERNAL_TRAINING_REQUESTS_EVENT,
} from "../../services/externalTrainingRequestsStore";
import { loadStudentRows } from "./studentRegistrationView";
import { pendingFormsCount } from "../../services/externalFormsQueue";
import { localToday } from "../../services/trainingEvaluation";

// What the admin has to act on for each external request.
function requestState(item) {
  if (item.status === "approved") {
    if (item.trainingCompleted) return ["منتهٍ", "bg-[#DDF7EC] text-[#087A55]"];
    return String(item.startDate || "") <= localToday()
      ? ["قيد التدريب — بانتظار التقييم", "bg-[#FFF4D6] text-[#9A6700]"]
      : ["معتمد — لم يبدأ", "bg-[#E0F2FE] text-[#0369A1]"];
  }
  if (item.status === "rejected") return ["مرفوض", "bg-[#FEE2E2] text-[#B91C1C]"];
  if (item.status === "withdrawn") return ["انسحب الطالب", "bg-[#F1F4F8] text-[#64748B]"];
  if (item.status === "needs_changes") return ["بحاجة إلى تعديل", "bg-[#FFF0E5] text-[#B45309]"];
  return ["بانتظار قرارك", "bg-[#FFF0D9] text-[#B54708]"];
}

// The three routes into training, in the order shown on the registered-students card.
const SOURCES = [
  ["internal", "عبر جهات التدريب", "#103B9B"],
  ["external", "فرص خارجية مقترحة", "#F97316"],
  ["workshop", "ورشات هندسية", "#0F9F6E"],
];

/** The large card: students registered in training, split by the route they came through. */
function RegisteredCard({ students, onOpen }) {
  const registered = students.filter((row) => ["accepted", "active", "completed"].includes(row.stage));
  // A student in two courses has two rows; count the student once.
  const countStudents = (rows) => new Set(rows.map((row) => row.id)).size;
  const notRegistered = countStudents(students.filter((row) => row.stage === "none"));
  const underReview = countStudents(students.filter((row) => row.stage === "pending"));
  return (
    <article className="flex flex-col gap-5 rounded-xl border border-[#E2E8F0] bg-white p-6 text-right">
      <div className="flex flex-col items-center text-center">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#EAF0FC] text-[#103B9B]">
          <Users size={26} aria-hidden="true" />
        </span>
        <h2 className="m-0 mt-3 text-[15px] font-bold text-[#172033] sm:text-[17px]">الطلاب المسجلون في التدريب</h2>
        <strong className="mt-1 block text-[36px] font-bold leading-none text-[#0A2C78] sm:text-[48px]">
          {countStudents(registered)}
        </strong>
        <p className="m-0 mt-2 text-[14px] text-[#64748B]">من أصل {countStudents(students)} طالب</p>
      </div>

      <ul className="m-0 list-none space-y-3 p-0" aria-label="توزيع المسجلين حسب مسار التدريب">
        {SOURCES.map(([key, label, color]) => {
          const value = registered.filter((row) => (row.kind === "workshop" ? "workshop" : row.source) === key).length;
          const share = registered.length ? Math.round((value / registered.length) * 100) : 0;
          return (
            <li key={key}>
              <div className="mb-1 flex items-center justify-between gap-3 text-[14px]">
                <span className="flex items-center gap-2 font-semibold text-[#334155]">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: color }} aria-hidden="true" />
                  {label}
                </span>
                {/* Fixed-width percentage so every count lines up under the others (0% vs 33% differ in width). */}
                <span className="flex items-center gap-1.5 text-[#64748B] tabular-nums">
                  <b className="min-w-[20px] text-left text-[16px] text-[#0A2C78]">{value}</b>
                  {registered.length ? (
                    <>
                      <span aria-hidden="true">·</span>
                      <span dir="ltr" className="w-[36px] text-left">
                        {share}%
                      </span>
                    </>
                  ) : null}
                </span>
              </div>
              <div
                className="h-2 overflow-hidden rounded-full bg-[#EEF2F7]"
                role="progressbar"
                aria-label={label}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={share}
              >
                <div className="h-full rounded-full" style={{ width: `${share}%`, backgroundColor: color }} />
              </div>
            </li>
          );
        })}
      </ul>

      <div className="mt-auto flex items-center justify-between gap-3 border-t border-[#EEF2F7] pt-4">
        <p className="m-0 text-[13px] leading-6 text-[#64748B]">
          {notRegistered} لم يسجلوا بعد · {underReview} طلبهم قيد المراجعة
        </p>
        <button
          type="button"
          onClick={onOpen}
          aria-label="عرض الطلاب"
          className="inline-flex h-[40px] shrink-0 items-center justify-center gap-1 rounded-lg border border-[#103B9B] px-4 text-[12px] font-semibold text-[#103B9B] transition hover:bg-[#EEF3FF]"
        >
          عرض <ChevronLeft size={15} />
        </button>
      </div>
    </article>
  );
}

/** One of the small cards stacked beside the large one; clickable when it leads to a page. */
function StatRow({ title, value, detail, icon: Icon, onClick }) {
  const body = (
    <>
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#EAF0FC] text-[#103B9B]">
        <Icon size={20} aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[13px] font-semibold leading-6 text-[#172033] sm:text-[15px]">{title}</span>
        {detail && <span className="mt-0.5 block text-[13px] leading-5 text-[#64748B]">{detail}</span>}
      </span>
      <strong className="min-w-[36px] text-left text-[20px] font-bold leading-7 text-[#0A2C78] sm:text-[26px] sm:leading-8 tabular-nums">
        {value}
      </strong>
      {/* The arrow's space is kept on every card so the numbers line up whether or not it is clickable. */}
      <span className="flex w-4 shrink-0 justify-center" aria-hidden="true">
        {onClick && <ChevronLeft size={16} className="text-[#94A3B8]" />}
      </span>
    </>
  );
  const cls = "flex w-full items-center gap-3 rounded-xl border border-[#E2E8F0] bg-white px-4 py-3 text-right";
  return onClick ? (
    <button type="button" onClick={onClick} className={`${cls} transition hover:border-[#C8D5E7] hover:bg-[#F8FAFF]`}>
      {body}
    </button>
  ) : (
    <article className={cls}>{body}</article>
  );
}

function Panel({ title, action, children }) {
  return (
    <section className="min-w-0 rounded-xl border border-[#E2E8F0] bg-white p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="m-0 text-[16px] font-bold text-[#243247]">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function ViewAll({ onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex h-[40px] w-[116px] shrink-0 items-center justify-center gap-1 rounded-lg border border-[#103B9B] text-[12px] font-semibold text-[#103B9B] transition hover:bg-[#EEF3FF]"
    >
      عرض الكل <ChevronLeft size={15} />
    </button>
  );
}

export default function AdminDashboard() {
  const navigate = useNavigate();
  const user = getCurrentUser();
  const name = user?.full_name?.trim() || "المشرف الأكاديمي";
  const [organizations, setOrganizations] = useState(() => getOrganizations());
  const [requests, setRequests] = useState(() => getExternalTrainingRequests());
  const [students, setStudents] = useState([]);
  useEffect(() => {
    let alive = true;
    const load = () =>
      loadStudentRows()
        .then((result) => {
          if (alive) setStudents(result.rows || []);
        })
        .catch(() => {});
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
  }, []);

  useEffect(() => {
    const refreshOrganizationsList = () => setOrganizations(getOrganizations());
    const refreshRequestsList = () => setRequests(getExternalTrainingRequests());
    window.addEventListener(ORGANIZATIONS_EVENT, refreshOrganizationsList);
    window.addEventListener(EXTERNAL_TRAINING_REQUESTS_EVENT, refreshRequestsList);
    window.addEventListener("storage", refreshOrganizationsList);
    window.addEventListener("storage", refreshRequestsList);
    return () => {
      window.removeEventListener(ORGANIZATIONS_EVENT, refreshOrganizationsList);
      window.removeEventListener(EXTERNAL_TRAINING_REQUESTS_EVENT, refreshRequestsList);
      window.removeEventListener("storage", refreshOrganizationsList);
      window.removeEventListener("storage", refreshRequestsList);
    };
  }, []);

  const pendingOrganizations = useMemo(
    () => organizations.filter((item) => ["pending", "review", "renewal"].includes(item.status)),
    [organizations],
  );
  const latestRequests = [...requests]
    .sort((a, b) => String(b.updatedAt || b.createdAt || "").localeCompare(String(a.updatedAt || a.createdAt || "")))
    .slice(0, 4);
  const count = (stage) => students.filter((row) => row.stage === stage).length;
  const passed = students.filter((row) => row.stage === "completed" && row.passed !== false).length;
  const failed = students.filter((row) => row.stage === "completed" && row.passed === false).length;
  const awaitingDecision = requests.filter((item) => ["pending", "under_review"].includes(item.status)).length;
  // Evaluation forms (from providers or external students) waiting for the academic supervisor.
  const awaitingEvaluation = pendingFormsCount();

  return (
    <AdminPageLayout className="space-y-0">
      <header className="flex min-h-[136px] w-full flex-col justify-center rounded-xl bg-[#103B9B] px-5 py-6 text-right text-white sm:px-8">
        <h1 className="m-0 text-[20px] font-bold leading-[1.5] sm:text-[28px]">مرحباً، {name}</h1>
        <p className="m-0 mt-[8px] text-[12px] font-normal leading-6 text-white/90 sm:text-[14px]">
          نظرة عامة على تسجيل الطلبة واعتماد جهات التدريب ومتابعة الاستمارات الواردة.
        </p>
      </header>

      {/* Right (first in RTL): registered students by route. Left: four cards stacked. */}
      <section className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <RegisteredCard students={students} onOpen={() => navigate("/admin/students")} />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1">
          <StatRow title="قيد التدريب الآن" value={count("active")} icon={Activity} />
          <StatRow
            title="أنهوا التدريب"
            value={passed + failed}
            detail={`${passed} ناجح · ${failed} راسب`}
            icon={Award}
          />
          <StatRow
            title="طلبات بانتظار قرارك"
            value={awaitingDecision}
            detail="فرص وورشات اقترحها الطلبة"
            icon={ClipboardList}
            onClick={() => navigate("/admin/external-training-requests")}
          />
          <StatRow
            title="استمارات بانتظار التقييم"
            value={awaitingEvaluation}
            detail="من جهات التدريب ومن الطلبة"
            icon={FileCheck2}
            onClick={() => navigate("/admin/incoming-forms")}
          />
        </div>
      </section>

      <section className="mt-6 grid grid-cols-1 gap-5 xl:grid-cols-2">
        <Panel
          title="جهات بانتظار اعتمادك"
          action={<ViewAll onClick={() => navigate("/admin/training-organizations")} />}
        >
          {pendingOrganizations.length ? (
            <div className="space-y-4">
              {pendingOrganizations.slice(0, 4).map((item) => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EEF2F7] pb-3 last:border-0 last:pb-0"
                >
                  <span className="min-w-0 flex-1 text-right">
                    <strong className="block text-[13px] font-bold text-[#172033]">{item.name}</strong>
                    <span className="mt-1 block text-[11px] text-[#64748B]">
                      {item.type || item.sector || "جهة تدريب"}
                    </span>
                  </span>
                  <span className="rounded-lg bg-[#FFF0D9] px-3 py-1.5 text-[11px] font-semibold text-[#B54708]">
                    بانتظار الاعتماد
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="m-0 py-5 text-center text-[12px] text-[#94A3B8]">لا توجد جهات بانتظار الاعتماد حالياً.</p>
          )}
        </Panel>

        <Panel
          title="طلبات اعتماد الفرص الخارجية"
          action={<ViewAll onClick={() => navigate("/admin/external-training-requests")} />}
        >
          {latestRequests.length ? (
            <div className="space-y-4">
              {latestRequests.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EEF2F7] pb-3 last:border-0 last:pb-0"
                >
                  <span className="min-w-0 flex-1 text-right">
                    <strong className="block text-[13px] font-bold text-[#172033]">{item.studentName || "طالب"}</strong>
                    <span className="mt-1 block text-[12px] text-[#64748B]">
                      {item.organizationName || item.organization || "طلب تدريب"}
                    </span>
                  </span>
                  <span className={`rounded-lg px-3 py-1.5 text-[11px] font-semibold ${requestState(item)[1]}`}>
                    {requestState(item)[0]}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="m-0 py-5 text-center text-[12px] text-[#94A3B8]">لا توجد طلبات اعتماد خارجية حالياً.</p>
          )}
        </Panel>
      </section>
    </AdminPageLayout>
  );
}
