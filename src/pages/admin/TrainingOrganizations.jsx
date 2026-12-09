import AcademicFooter from "../../components/shared/AcademicFooter";
import { getOrganizations, refreshOrganizations, ORGANIZATIONS_EVENT } from "./trainingOrganizationsStore";
import AdminHeader from "../../components/admin/Header";
import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ChevronLeft, Eye, Building2, Clock3, CheckCircle2, XCircle } from "lucide-react";
import Sidebar from "../../components/admin/Sidebar";

const PAGE_SIZE = 6;
const TABS = [
  { id: "pending", label: "بانتظار الاعتماد", Icon: Clock3 },
  { id: "approved", label: "معتمدة", Icon: CheckCircle2 },
  { id: "rejected", label: "مرفوضة", Icon: XCircle },
];

const STATUS = {
  pending: { label: "بانتظار الاعتماد", cls: "bg-[#FFF3C4] text-[#A16207]" },
  review: { label: "بانتظار الاعتماد", cls: "bg-[#FFF3C4] text-[#A16207]" },
  approved: { label: "معتمدة", cls: "bg-[#D1FAE5] text-[#047857]" },
  rejected: { label: "مرفوضة", cls: "bg-[#FEE2E2] text-[#B91C1C]" },
  renewal: { label: "بانتظار الاعتماد", cls: "bg-[#FFF3C4] text-[#A16207]" },
};

export default function TrainingOrganizations() {
  const navigate = useNavigate();
  const location = useLocation();
  const [organizations, setOrganizations] = useState(() => getOrganizations());
  const [activeTab, setActiveTab] = useState("pending");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  useEffect(() => {
    refreshOrganizations();
    const refresh = () => setOrganizations(getOrganizations());
    window.addEventListener(ORGANIZATIONS_EVENT, refresh);
    window.addEventListener("storage", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      window.removeEventListener(ORGANIZATIONS_EVENT, refresh);
      window.removeEventListener("storage", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, [location.key]);

  const counts = useMemo(() => ({
    pending: organizations.filter(x => ["pending", "review", "renewal"].includes(x.status)).length,
    approved: organizations.filter(x => x.status === "approved").length,
    rejected: organizations.filter(x => x.status === "rejected").length,
  }), [organizations]);

  const filtered = useMemo(() => {
    const q = search.trim().toLocaleLowerCase();
    return organizations.filter(item => {
      const matchesStatus = activeTab === "pending"
        ? ["pending", "review", "renewal"].includes(item.status)
        : item.status === activeTab;
      const matchesSearch = !q || [item.name, item.type, item.sector, item.specialization]
        .some(value => String(value || "").toLocaleLowerCase().includes(q));
      return matchesStatus && matchesSearch;
    });
  }, [organizations, activeTab, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const visible = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const openDetails = (organization) => navigate(
    `/admin/training-organizations/${encodeURIComponent(organization.id)}`,
    { state: { organization } }
  );

  return (
    <div dir="rtl" className="flex h-screen w-full overflow-hidden bg-[#F8FAFC] font-['Cairo'] text-[#111C2D]">
      <Sidebar />
      <div className="flex h-screen min-w-0 flex-1 flex-col overflow-hidden">
        <AdminHeader />
        <main className="min-w-0 flex-1 overflow-x-hidden overflow-y-auto px-4 pb-8 pt-5 sm:px-5 sm:pt-6 md:px-6 md:pt-7 xl:px-[40px] xl:pb-[40px] xl:pt-[14px]">
          <div className="mx-auto flex min-h-full w-full max-w-[1240px] flex-col">
            <div className="tadreeb-admin-breadcrumb mb-[10px] flex items-center gap-2 text-[12px] text-[#64748B]">
              <button type="button" onClick={() => navigate("/admin/dashboard")} className="hover:text-[#09379A]">الرئيسية</button>
              <ChevronLeft size={15} />
              <span className="font-semibold text-[#111C2D]">جهات التدريب</span>
            </div>

            <header className="mb-7">
              <h1 className="m-0 text-[26px] font-bold sm:text-[30px]">جهات التدريب</h1>
              <p className="m-0 mt-[6px] text-[13px] text-[#64748B]">راجع طلبات انضمام جهات التدريب واتخذ قرار الاعتماد</p>
            </header>

            <div className="mb-6 flex flex-wrap justify-start">
              <div role="tablist" aria-label="حالات جهات التدريب" className="inline-flex max-w-full flex-wrap rounded-[12px] border border-[#E0E7F2] bg-white p-1">
                {TABS.map(({ id, label }) => (
                  <button key={id} type="button" role="tab" aria-selected={activeTab === id}
                    onClick={() => { setActiveTab(id); setPage(1); }}
                    className={`min-h-[44px] border-b-[3px] px-4 text-[12px] transition-colors sm:px-5 ${activeTab === id ? "border-[#103B9B] font-bold text-[#103B9B]" : "border-transparent text-[#64748B] hover:text-[#103B9B]"}`}>
                    {label} ({counts[id]})
                  </button>
                ))}
              </div>
            </div>

            <div className="mb-5">
              <input type="search" value={search} onChange={e => { setSearch(e.target.value); setPage(1); }}
                placeholder="ابحث باسم جهة التدريب أو التخصص..."
                className="h-[44px] w-full max-w-[520px] rounded-[8px] border border-[#E0E7F2] bg-white px-4 text-[12px] outline-none focus:border-[#103B9B]" />
            </div>

            <section className="overflow-hidden rounded-[12px] border border-[#E0E7F2] bg-white">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[650px] border-collapse text-right text-[12px]">
                  <thead className="bg-[#F8FAFC] text-[#64748B]">
                    <tr>
                      <th className="px-5 py-4 font-semibold">الجهة</th>
                      <th className="px-5 py-4 font-semibold">التخصص</th>
                      <th className="px-5 py-4 font-semibold">الحالة</th>
                      <th className="px-5 py-4 font-semibold">التفاصيل</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visible.map(item => {
                      const status = STATUS[item.status] || STATUS.pending;
                      const specialization = Array.isArray(item.specializations)
                        ? item.specializations.join("، ")
                        : item.specialization || item.type || item.sector || "—";
                      return (
                        <tr key={item.id} className="border-t border-[#E6EBF5] hover:bg-[#FAFBFE]">
                          <td className="px-5 py-4 font-semibold">{item.name || "—"}</td>
                          <td className="px-5 py-4"><span className="inline-flex rounded-[7px] bg-[#EEF4FF] px-3 py-1.5 text-[#16438F]">{specialization}</span></td>
                          <td className="px-5 py-4"><span className={`inline-flex items-center gap-1 rounded-[7px] px-3 py-1.5 ${status.cls}`}>{item.status === "approved" ? "✓" : item.status === "rejected" ? "×" : "◷"} {status.label}</span></td>
                          <td className="px-5 py-3">
                            <button type="button" onClick={() => openDetails(item)}
                              className="inline-flex h-[40px] min-w-[64px] items-center justify-center gap-2 rounded-[8px] border border-[#103B9B] bg-white px-4 text-[#103B9B] transition hover:bg-[#EEF4FF]">
                              <Eye size={15} /> عرض
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                    {visible.length === 0 && (
                      <tr>
                        <td colSpan={4} className="px-5 py-16 text-center">
                          <div className="mx-auto flex max-w-sm flex-col items-center">
                            <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#EEF4FF] text-[#103B9B]"><Building2 size={22} /></span>
                            <p className="m-0 text-[14px] font-bold text-[#334155]">لا توجد جهات {activeTab === "pending" ? "بانتظار الاعتماد" : activeTab === "approved" ? "معتمدة" : "مرفوضة"}</p>
                            <p className="mb-0 mt-1 text-[12px] text-[#64748B]">{search ? "لا توجد نتائج مطابقة لبحثك." : "ستظهر طلبات الجهات هنا عند وصولها."}</p>
                          </div>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              {filtered.length > PAGE_SIZE && (
                <div className="flex items-center justify-between border-t border-[#E6EBF5] px-5 py-3 text-[11px] text-[#64748B]">
                  <span>عرض {(safePage - 1) * PAGE_SIZE + 1}–{Math.min(safePage * PAGE_SIZE, filtered.length)} من {filtered.length}</span>
                  <div className="flex gap-2">
                    <button type="button" disabled={safePage === 1} onClick={() => setPage(p => Math.max(1, p - 1))} className="rounded border px-3 py-1.5 disabled:opacity-40">السابق</button>
                    <button type="button" disabled={safePage === totalPages} onClick={() => setPage(p => Math.min(totalPages, p + 1))} className="rounded border px-3 py-1.5 disabled:opacity-40">التالي</button>
                  </div>
                </div>
              )}
            </section>
            <AcademicFooter audience="admin" />
          </div>
        </main>
      </div>
    </div>
  );
}
