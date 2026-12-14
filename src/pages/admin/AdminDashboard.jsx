import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Users, ChevronLeft, ClipboardList, Activity, Award } from "lucide-react";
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
  if (item.status === "needs_changes") return ["بحاجة إلى تعديل", "bg-[#FFF0E5] text-[#B45309]"];
  return ["بانتظار قرارك", "bg-[#FFF0D9] text-[#B54708]"];
}

function SummaryCard({ title, value, icon: Icon }) {
  return (
    <article className="flex min-h-[114px] w-full items-center justify-between gap-4 rounded-[13px] border border-[#E2E8F0] bg-white px-5 py-5 text-right">
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[11px] bg-[#EAF0FC] text-[#103B9B]">
        <Icon size={22} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[12px] leading-6 text-[#64748B]">{title}</span>
        <strong className="mt-1 block text-[21px] font-bold leading-7 text-[#172338]">{value}</strong>
      </span>
    </article>
  );
}

function Panel({ title, action, children }) {
  return (
    <section className="min-w-0 rounded-[13px] border border-[#E2E8F0] bg-white p-5">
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
      className="inline-flex h-[42px] items-center gap-1 rounded-[8px] border border-[#103B9B] px-4 text-[12px] font-semibold text-[#103B9B] transition hover:bg-[#EEF3FF]"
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
  const registered = students.filter((row) => ["accepted", "active", "completed"].includes(row.stage)).length;
  const awaitingDecision = requests.filter((item) => ["pending", "under_review"].includes(item.status)).length;
  // Evaluation forms (from providers or external students) waiting for the academic supervisor.
  const awaitingEvaluation = pendingFormsCount();

  return (
    <AdminPageLayout className="space-y-0">
      <header className="flex min-h-[136px] w-full flex-col justify-center rounded-[12px] bg-[#103B9B] px-5 py-6 text-right text-white sm:px-8">
        <h1 className="m-0 text-[24px] font-bold leading-[1.5] sm:text-[28px]">مرحباً، {name}</h1>
        <p className="m-0 mt-[8px] text-[13px] font-normal leading-6 text-white/90 sm:text-[14px]">
          نظرة عامة على تسجيل الطلبة واعتماد جهات التدريب ومتابعة الاستمارات الواردة.
        </p>
      </header>

      <section className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard title="طلاب مسجلون في جهات" value={`${registered} من ${students.length}`} icon={Users} />
        <SummaryCard title="قيد التدريب الآن" value={count("active")} icon={Activity} />
        <SummaryCard
          title="أنهوا التدريب"
          value={`${students.filter((row) => row.stage === "completed" && row.passed !== false).length} ناجح · ${students.filter((row) => row.stage === "completed" && row.passed === false).length} راسب`}
          icon={Award}
        />
        <SummaryCard
          title="بانتظار قرارك"
          value={`${awaitingDecision} طلب · ${awaitingEvaluation} تقييم`}
          icon={ClipboardList}
        />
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
                  <span className="rounded-[8px] bg-[#FFF0D9] px-3 py-1.5 text-[11px] font-semibold text-[#B54708]">
                    بانتظار الاعتماد
                  </span>
                  <span className="min-w-0 flex-1 text-right">
                    <strong className="block text-[13px] font-bold text-[#263449]">{item.name}</strong>
                    <span className="mt-1 block text-[11px] text-[#64748B]">
                      {item.type || item.sector || "جهة تدريب"}
                    </span>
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
                  <span className={`rounded-[8px] px-3 py-1.5 text-[11px] font-semibold ${requestState(item)[1]}`}>
                    {requestState(item)[0]}
                  </span>
                  <span className="min-w-0 flex-1 text-right">
                    <strong className="block text-[13px] font-bold text-[#263449]">{item.studentName || "طالب"}</strong>
                    <span className="mt-1 block text-[12px] text-[#64748B]">
                      {item.organizationName || item.organization || "طلب تدريب"}
                    </span>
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
