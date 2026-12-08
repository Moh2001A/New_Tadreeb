import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Building2, Star, Users, ChevronLeft, ClipboardList } from "lucide-react";
import AdminPageLayout from "../../components/admin/AdminPageLayout";
import { getOrganizations, ORGANIZATIONS_EVENT } from "./trainingOrganizationsStore";
import { getExternalTrainingRequests, EXTERNAL_TRAINING_REQUESTS_EVENT } from "../../services/externalTrainingRequestsStore";

function SummaryCard({ title, value, icon: Icon, onClick }) {
  return (
    <button type="button" onClick={onClick} className="flex min-h-[114px] w-full items-center justify-between gap-4 rounded-[13px] border border-[#E2E8F0] bg-white px-5 py-5 text-right transition hover:border-[#B9C9E5] hover:shadow-sm">
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[11px] bg-[#EAF0FC] text-[#103B9B]"><Icon size={22}/></span>
      <span className="min-w-0 flex-1">
        <span className="block text-[12px] leading-6 text-[#64748B]">{title}</span>
        <strong className="mt-1 block text-[21px] font-bold leading-7 text-[#172338]">{value}</strong>
      </span>
    </button>
  );
}

function Panel({ title, action, children }) {
  return <section className="min-w-0 rounded-[13px] border border-[#E2E8F0] bg-white p-5">
    <div className="mb-4 flex items-center justify-between gap-3">
      <h2 className="m-0 text-[16px] font-bold text-[#243247]">{title}</h2>
      {action}
    </div>
    {children}
  </section>;
}

function ViewAll({ onClick }) {
  return <button type="button" onClick={onClick} className="inline-flex h-[42px] items-center gap-1 rounded-[8px] border border-[#103B9B] px-4 text-[12px] font-semibold text-[#103B9B] transition hover:bg-[#EEF3FF]">عرض الكل <ChevronLeft size={15}/></button>;
}

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [organizations, setOrganizations] = useState(() => getOrganizations());
  const [requests, setRequests] = useState(() => getExternalTrainingRequests());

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

  const pendingOrganizations = useMemo(() => organizations.filter((item) => ["pending", "review", "renewal"].includes(item.status)), [organizations]);
  const latestRequests = requests.slice(0, 2);
  const newRequests = requests.filter((item) => !["approved", "rejected"].includes(item.status));

  return (
    <AdminPageLayout className="space-y-5">
      <header className="mb-1">
        <h1 className="m-0 text-[26px] font-bold text-[#172338] sm:text-[29px]">لوحة التحكم</h1>
        <p className="mt-1 text-[13px] leading-6 text-[#64748B]">ملخص مهامك: اعتماد الجهات، ومتابعة تسجيل الطلبة، واستمارات الجهات</p>
      </header>

      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <SummaryCard title="طلبات مسجلين في جهات" value={`${organizations.filter((item) => item.status === "approved").length} من ${organizations.length}`} icon={Users} onClick={() => navigate("/admin/training-organizations")}/>
        <SummaryCard title="استمارات واردة جديدة" value={newRequests.length} icon={ClipboardList} onClick={() => navigate("/admin/external-training-requests")}/>
        <SummaryCard title="اقتراحات جهات من الطلبة" value={pendingOrganizations.length} icon={Star} onClick={() => navigate("/admin/training-organizations")}/>
      </section>

      <section className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <Panel title="جهات بانتظار اعتمادك" action={<ViewAll onClick={() => navigate("/admin/training-organizations")}/> }>
          {pendingOrganizations.length ? <div className="space-y-4">
            {pendingOrganizations.slice(0, 4).map((item) => <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EEF2F7] pb-3 last:border-0 last:pb-0">
              <span className="rounded-[8px] bg-[#FFF0D9] px-3 py-1.5 text-[11px] font-semibold text-[#B54708]">بانتظار الاعتماد</span>
              <span className="min-w-0 flex-1 text-right">
                <strong className="block text-[13px] font-bold text-[#263449]">{item.name}</strong>
                <span className="mt-1 block text-[11px] text-[#64748B]">{item.type || item.sector || "جهة تدريب"}</span>
              </span>
            </div>)}
          </div> : <p className="m-0 py-5 text-center text-[12px] text-[#94A3B8]">لا توجد جهات بانتظار الاعتماد حالياً.</p>}
        </Panel>

        <Panel title="آخر الاستمارات الواردة" action={<ViewAll onClick={() => navigate("/admin/external-training-requests")}/> }>
          {latestRequests.length ? <div className="space-y-4">
            {latestRequests.map((item) => <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EEF2F7] pb-3 last:border-0 last:pb-0">
              <span className="rounded-[8px] bg-[#DDF7EC] px-3 py-1.5 text-[11px] font-semibold text-[#087A55]">استمارة مستلمة</span>
              <span className="min-w-0 flex-1 text-right">
                <strong className="block text-[13px] font-bold text-[#263449]">{item.studentName || "طالب"}</strong>
                <span className="mt-1 block text-[12px] text-[#64748B]">{item.organizationName || item.organization || "طلب تدريب"}</span>
              </span>
            </div>)}
          </div> : <p className="m-0 py-5 text-center text-[12px] text-[#94A3B8]">لا توجد استمارات واردة حالياً.</p>}
        </Panel>
      </section>
    </AdminPageLayout>
  );
}
