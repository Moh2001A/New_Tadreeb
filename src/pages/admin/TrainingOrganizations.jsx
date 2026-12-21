import AdminPageLayout from "../../components/admin/AdminPageLayout";
import {
  getOrganizations,
  refreshOrganizations,
  ORGANIZATIONS_EVENT,
  deleteOrganization,
} from "./trainingOrganizationsStore";
import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Eye, Building2, Clock3, CheckCircle2, XCircle, Trash2, AlertTriangle, Plus } from "lucide-react";
import SuggestedOrganizations, { SuggestionEditor } from "./SuggestedOrganizations";
import { SUGGESTED_ORGANIZATIONS_EVENT, getSuggestedOrganizations } from "../../services/suggestedOrganizations";
import MobileRows from "../../components/shared/MobileRows";
import SearchFilterBox from "../../components/shared/SearchFilterBox";

const PAGE_SIZE = 6;
const TABS = [
  { id: "pending", label: "بانتظار الاعتماد", Icon: Clock3 },
  { id: "approved", label: "معتمدة", Icon: CheckCircle2 },
  { id: "rejected", label: "مرفوضة", Icon: XCircle },
  { id: "suggested", label: "جهات مقترحة", Icon: Building2 },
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
  const [suggestions, setSuggestions] = useState(getSuggestedOrganizations);
  // The suggestion form: null = closed, {} = a new organization, {item} = editing one.
  const [editor, setEditor] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteError, setDeleteError] = useState("");
  const [deleting, setDeleting] = useState(false);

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

  useEffect(() => {
    const refresh = () => setSuggestions(getSuggestedOrganizations());
    window.addEventListener(SUGGESTED_ORGANIZATIONS_EVENT, refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener(SUGGESTED_ORGANIZATIONS_EVENT, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);
  const shownSuggestions = suggestions.filter((item) =>
    [item.name, item.type, item.location, ...item.specializations]
      .join(" ")
      .toLocaleLowerCase()
      .includes(search.trim().toLocaleLowerCase()),
  );

  const counts = useMemo(
    () => ({
      pending: organizations.filter((x) => ["pending", "review", "renewal"].includes(x.status)).length,
      approved: organizations.filter((x) => x.status === "approved").length,
      rejected: organizations.filter((x) => x.status === "rejected").length,
      suggested: suggestions.length,
    }),
    [organizations, suggestions],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLocaleLowerCase();
    return organizations.filter((item) => {
      const matchesStatus =
        activeTab === "pending" ? ["pending", "review", "renewal"].includes(item.status) : item.status === activeTab;
      const matchesSearch =
        !q ||
        [item.name, item.type, item.sector, item.specialization].some((value) =>
          String(value || "")
            .toLocaleLowerCase()
            .includes(q),
        );
      return matchesStatus && matchesSearch;
    });
  }, [organizations, activeTab, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const visible = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const openDetails = (organization) =>
    navigate(`/admin/training-organizations/${encodeURIComponent(organization.id)}`, { state: { organization } });

  const confirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    setDeleteError("");
    try {
      await deleteOrganization(deleteTarget.id);
      setOrganizations(getOrganizations());
      setDeleteTarget(null);
      setPage(1);
    } catch (error) {
      setDeleteError(error?.message || "تعذر حذف جهة التدريب. حاول مرة أخرى.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <AdminPageLayout breadcrumb="جهات التدريب">
      <header className="mb-7 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-bold m-0 text-[24px] font-bold leading-[1.4] text-[#172033] sm:text-[28px]">
            جهات التدريب
          </h1>
          <p className="m-0 mt-[6px] text-[13px] text-[#64748B]">راجع طلبات انضمام جهات التدريب واتخذ قرار الاعتماد</p>
        </div>
        <button
          type="button"
          onClick={() => setEditor({})}
          className="inline-flex h-11 items-center gap-2 rounded-lg bg-[#103B9B] px-5 text-[13px] font-semibold text-white transition hover:bg-[#0A2C78]"
        >
          <Plus size={17} /> اقتراح جهة
        </button>
      </header>

      <SearchFilterBox
        query={search}
        onQuery={(value) => {
          setSearch(value);
          setPage(1);
        }}
        placeholder="ابحث باسم جهة التدريب أو التخصص..."
        value={activeTab}
        onChange={(id) => {
          setActiveTab(id);
          setPage(1);
        }}
        items={TABS.map(({ id, label }) => [id, `${label} (${counts[id]})`])}
      />

      {activeTab === "suggested" ? (
        <SuggestedOrganizations items={shownSuggestions} onEdit={(item) => setEditor({ item })} />
      ) : (
        <section className="overflow-hidden rounded-xl border border-[#E0E7F2] bg-white">
          <MobileRows
            statusBelow
            empty="لا توجد جهات تدريب مطابقة."
            rows={visible.map((item) => {
              const status = STATUS[item.status] || STATUS.pending;
              return {
                key: item.id,
                title: item.name || "—",
                badge: (
                  <span className={`shrink-0 whitespace-nowrap rounded-lg px-2 py-0.5 text-[11px] ${status.cls}`}>
                    {status.label}
                  </span>
                ),
                details: [
                  Array.isArray(item.specializations)
                    ? item.specializations.join("، ")
                    : item.specialization || item.type || item.sector,
                ],
                onClick: () => openDetails(item),
              };
            })}
          />
          <div className="hidden overflow-x-auto md:block">
            <table className="rt w-full min-w-[650px] border-collapse text-right text-[12px]">
              <thead className="bg-[#F8FAFC] text-[#64748B]">
                <tr>
                  <th className="px-5 py-4 font-semibold">الجهة</th>
                  <th className="px-5 py-4 font-semibold">التخصص</th>
                  <th className="px-5 py-4 font-semibold">الحالة</th>
                  <th className="px-5 py-4 font-semibold">الإجراءات</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((item) => {
                  const status = STATUS[item.status] || STATUS.pending;
                  const specialization = Array.isArray(item.specializations)
                    ? item.specializations.join("، ")
                    : item.specialization || item.type || item.sector || "—";
                  return (
                    <tr key={item.id} className="border-t border-[#E6EBF5] hover:bg-[#FAFBFE]">
                      <td className="px-5 py-4 font-semibold">{item.name || "—"}</td>
                      <td className="px-5 py-4">
                        <span className="inline-flex rounded-lg bg-[#EEF4FF] px-3 py-1.5 text-[#16438F]">
                          {specialization}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <span className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 ${status.cls}`}>
                          {item.status === "approved" ? "✓" : item.status === "rejected" ? "×" : "◷"} {status.label}
                        </span>
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openDetails(item)}
                            className="inline-flex h-[40px] min-w-[64px] items-center justify-center gap-2 rounded-lg border border-[#103B9B] bg-white px-4 text-[#103B9B] transition hover:bg-[#EEF4FF]"
                          >
                            <Eye size={15} /> عرض
                          </button>
                          {["approved", "rejected"].includes(item.status) && (
                            <button
                              type="button"
                              onClick={() => {
                                setDeleteTarget(item);
                                setDeleteError("");
                              }}
                              aria-label={`إزالة ${item.name}`}
                              title="إزالة الجهة"
                              className="inline-flex h-[40px] items-center justify-center gap-2 rounded-lg border border-[#FECACA] bg-white px-3 text-[#B91C1C] transition hover:-translate-y-px hover:bg-[#FEF2F2] hover:shadow-sm"
                            >
                              <Trash2 size={15} /> إزالة
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {visible.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-5 py-16 text-center">
                      <div className="mx-auto flex max-w-sm flex-col items-center">
                        <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#EEF4FF] text-[#103B9B]">
                          <Building2 size={22} />
                        </span>
                        <p className="m-0 text-[14px] font-bold text-[#334155]">
                          لا توجد جهات{" "}
                          {activeTab === "pending"
                            ? "بانتظار الاعتماد"
                            : activeTab === "approved"
                              ? "معتمدة"
                              : "مرفوضة"}
                        </p>
                        <p className="mb-0 mt-1 text-[12px] text-[#64748B]">
                          {search ? "لا توجد نتائج مطابقة لبحثك." : "ستظهر طلبات الجهات هنا عند وصولها."}
                        </p>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          {filtered.length > PAGE_SIZE && (
            <div className="flex items-center justify-between border-t border-[#E6EBF5] px-5 py-3 text-[11px] text-[#64748B]">
              <span>
                عرض {(safePage - 1) * PAGE_SIZE + 1}–{Math.min(safePage * PAGE_SIZE, filtered.length)} من{" "}
                {filtered.length}
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={safePage === 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="rounded border px-3 py-1.5 disabled:opacity-40"
                >
                  السابق
                </button>
                <button
                  type="button"
                  disabled={safePage === totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="rounded border px-3 py-1.5 disabled:opacity-40"
                >
                  التالي
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      {editor && (
        <SuggestionEditor
          item={editor.item}
          onClose={() => setEditor(null)}
          onSaved={() => {
            setEditor(null);
            setSearch("");
            setActiveTab("suggested");
          }}
        />
      )}

      {deleteTarget && (
        <div
          className="fixed inset-0 z-[120] flex items-center justify-center bg-[#0F172A]/45 p-4"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !deleting) setDeleteTarget(null);
          }}
        >
          <section
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-organization-title"
            className="w-full max-w-[440px] rounded-xl bg-white p-6 shadow-2xl"
          >
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#FEF2F2] text-[#B91C1C]">
              <AlertTriangle size={23} />
            </div>
            <h2 id="delete-organization-title" className="m-0 text-[18px] font-bold text-[#172033]">
              إزالة جهة التدريب
            </h2>
            <p className="mb-5 mt-3 text-[13px] leading-7 text-[#64748B]">
              هل أنت متأكد من إزالة «{deleteTarget.name}» من قائمة الجهات؟ سيتم حذف سجل الجهة وحساب دخولها التجريبي، ولا
              يمكن التراجع عن هذه العملية.
            </p>
            {deleteError && (
              <p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-[12px] text-red-700">
                {deleteError}
              </p>
            )}
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={deleting}
                onClick={confirmDelete}
                className="inline-flex h-[42px] items-center gap-2 rounded-lg bg-[#B91C1C] px-5 text-[12px] font-semibold text-white transition hover:bg-[#991B1B] disabled:opacity-60"
              >
                <Trash2 size={15} />
                {deleting ? "جارٍ الإزالة..." : "تأكيد الإزالة"}
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className="h-[42px] rounded-lg border border-[#D7DFEA] px-5 text-[12px] text-[#334155] disabled:opacity-60"
              >
                إلغاء
              </button>
            </div>
          </section>
        </div>
      )}
    </AdminPageLayout>
  );
}
