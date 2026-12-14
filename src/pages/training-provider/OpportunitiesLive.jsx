import { createPortal } from "react-dom";
import ProviderFooter from "../../components/training-provider/ProviderFooter";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Plus,
  LockKeyhole,
  LockOpen,
  Download,
  Search,
  SlidersHorizontal,
  ArrowDownUp,
  Eye,
  Pencil,
  Trash2,
  BriefcaseBusiness,
  AlertTriangle,
  RefreshCw,
  X,
  FileSpreadsheet,
  Printer,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import Header from "../../components/training-provider/Header";
import Sidebar from "../../components/training-provider/Sidebar";
import {
  getCurrentProviderOpportunities,
  subscribeOpportunities,
  setOpportunityStatus,
  deleteOpportunityDraft,
  exportOpportunityCSV,
  statusLabel,
  specialties,
} from "./opportunitiesStore";
import { getActiveProviderOrganization } from "../../services/providerOrganization";
import { ORGANIZATIONS_EVENT } from "../admin/trainingOrganizationsStore";

const tone = {
  draft: "bg-[#F1F5F9] text-[#475569]",
  published: "bg-[#DCFCE7] text-[#15803D]",
  closed: "bg-[#FEE2E2] text-[#DC2626]",
};
const input =
  "h-[44px] w-full rounded-lg border border-[#E0E7F2] bg-white px-3 text-[13px] outline-none focus:border-[#103B9B]";
function Popup({ children, onClose, className = "" }) {
  return (
    <div
      className={`absolute top-[calc(100%+8px)] z-30 rounded-lg border border-[#E0E7F2] bg-white p-3 text-right shadow-xl ${className}`}
      dir="rtl"
    >
      <button onClick={onClose} className="sr-only">
        إغلاق
      </button>
      {children}
    </div>
  );
}
function Modal({ title, description, Icon = LockKeyhole, options, action, onClose, danger = false }) {
  return createPortal(
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-black/45 p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        dir="rtl"
        role="dialog"
        aria-modal="true"
        className="w-full max-w-[530px] rounded-xl bg-white p-7 text-right shadow-2xl"
      >
        <div
          className={`mb-4 flex h-14 w-14 items-center justify-center rounded-full ${danger ? "bg-red-100 text-red-700" : "bg-[#FFE5DA] text-[#B93813]"}`}
        >
          <Icon size={27} />
        </div>
        <h2 className="text-[20px] font-bold">{title}</h2>
        <p className="mt-3 text-[14px] leading-8 text-[#64748B]">{description}</p>
        {options}
        <div className="mt-6 flex gap-3">
          <button
            onClick={action}
            className={`flex h-11 items-center gap-2 rounded-lg px-6 font-semibold text-white ${danger ? "bg-[#C81E1E]" : "bg-[#103B9B]"}`}
          >
            <Icon size={17} />
            {danger ? "حذف نهائيًا" : title === "تسجيل الخروج" ? "تسجيل الخروج" : "إغلاق الفرصة"}
          </button>
          <button onClick={onClose} className="h-11 rounded-lg border border-[#E0E7F2] px-5">
            إلغاء
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
export default function Opportunities() {
  const navigate = useNavigate();
  const [mobile, setMobile] = useState(false),
    [modal, setModal] = useState(null),
    [selected, setSelected] = useState(""),
    [notice, setNotice] = useState("");
  const [items, setItems] = useState(getCurrentProviderOpportunities);
  const [query, setQuery] = useState(""),
    [tab, setTab] = useState("all"),
    [specialty, setSpecialty] = useState("all"),
    [mode, setMode] = useState("all"),
    [sort, setSort] = useState("latest"),
    [menu, setMenu] = useState(""),
    [page, setPage] = useState(1),
    [screen, setScreen] = useState("ready");
  useEffect(() => {
    const refresh = () => setItems(getCurrentProviderOpportunities());
    const clean = subscribeOpportunities(refresh);
    window.addEventListener(ORGANIZATIONS_EVENT, refresh);
    return () => {
      clean();
      window.removeEventListener(ORGANIZATIONS_EVENT, refresh);
    };
  }, []);
  useEffect(() => {
    setPage(1);
  }, [query, tab, specialty, mode, sort]);
  const organization = getActiveProviderOrganization();
  const isApproved = organization?.status === "approved";
  const counts = {
    all: items.length,
    published: items.filter((x) => x.status === "published").length,
    draft: items.filter((x) => x.status === "draft").length,
    closed: items.filter((x) => x.status === "closed").length,
  };
  const filtered = useMemo(
    () =>
      items
        .filter(
          (x) =>
            (tab === "all" || x.status === tab) &&
            (specialty === "all" || x.specialty === specialty) &&
            (mode === "all" || x.mode === mode) &&
            `${x.title} ${x.specialty}`.toLowerCase().includes(query.toLowerCase().trim()),
        )
        .sort((a, b) =>
          sort === "seats"
            ? Number(b.capacity) - Number(a.capacity)
            : sort === "applications"
              ? Number(b.applications) - Number(a.applications)
              : new Date(b.createdAt) - new Date(a.createdAt),
        ),
    [items, query, tab, specialty, mode, sort],
  );
  const totalPages = Math.max(1, Math.ceil(filtered.length / 8)),
    shown = filtered.slice((Math.min(page, totalPages) - 1) * 8, page * 8);
  const close = (id) => {
    setSelected(id);
    setModal("close");
  };
  const logout = () => {
    setModal(null);
    navigate("/training-provider/login");
  };
  const closeOpportunity = () => {
    if (setOpportunityStatus(selected, "closed")) setNotice("تم إغلاق باب التقديم على الفرصة");
    setModal(null);
  };
  const activate = (id) => {
    const ok = setOpportunityStatus(id, "published");
    setNotice(ok ? "تمت إعادة فتح باب التقديم" : "تعذر إعادة فتح الفرصة. تأكد من اعتماد الجهة وصلاحية الفرصة.");
  };
  const remove = () => {
    if (deleteOpportunityDraft(selected)) setNotice("تم حذف المسودة");
    setModal(null);
  };
  const unavailable = (name) => setNotice(`صفحة «${name}» لم تُنفذ بعد.`);

  return (
    <div dir="rtl" className="flex h-dvh overflow-hidden bg-[#F8FAFC] font-['Cairo'] text-[#172033]">
      <Sidebar
        open={mobile}
        onClose={() => setMobile(false)}
        onLogout={() => setModal("logout")}
        onUnavailable={unavailable}
      />
      <div className="provider-page-scroll h-dvh min-h-0 min-w-0 flex-1 overflow-y-auto overflow-x-hidden">
        <Header onMenu={() => setMobile(true)} onLogout={() => setModal("logout")} onUnavailable={unavailable} />
        <main className="mx-auto w-full max-w-[1320px] px-4 pb-8 pt-5 sm:px-5 sm:pt-6 md:px-6 md:pt-7 xl:px-[40px] xl:pb-[40px] xl:pt-[14px] student-page-main">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="mb-[10px] flex flex-wrap items-center gap-[7px] text-[11px] font-medium leading-[20px] text-[#64748B] sm:text-[12px] xl:text-[13px]">
                <button onClick={() => navigate("/training-provider/dashboard")}>لوحة التحكم</button>
                <span aria-hidden="true" className="text-[#94A3B8]">
                  ›
                </span>{" "}
                <strong className="font-bold text-[#103B9B]">فرص التدريب</strong>
              </div>
              <h1 className="font-bold m-0 text-[24px] font-bold leading-[1.4] text-[#172033] sm:text-[28px]">
                فرص التدريب
              </h1>
              <p className="m-0 mt-[6px] text-[13px] text-[#64748B]">
                أدر الفرص التي تنشرها الجهة وتابع المقاعد والطلبات.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <div className="relative">
                <button
                  onClick={() => setMenu(menu === "export" ? "" : "export")}
                  className="flex h-11 items-center gap-2 rounded-lg border border-[#E0E7F2] bg-white px-4 text-[13px]"
                >
                  <Download size={17} />
                  تصدير
                </button>
                {menu === "export" && (
                  <Popup onClose={() => setMenu("")} className="left-0 w-[210px]">
                    <p className="mb-2 text-[12px] font-bold text-[#64748B]">تصدير</p>
                    <button
                      className="flex w-full items-center gap-2 p-2 text-[13px] hover:bg-[#F8FAFC]"
                      onClick={() => {
                        exportOpportunityCSV(filtered);
                        setMenu("");
                      }}
                    >
                      <FileSpreadsheet size={16} />
                      تصدير CSV (Excel)
                    </button>
                    <button
                      className="flex w-full items-center gap-2 p-2 text-[13px] hover:bg-[#F8FAFC]"
                      onClick={() => {
                        setMenu("");
                        window.print();
                      }}
                    >
                      <Printer size={16} />
                      طباعة / حفظ PDF
                    </button>
                  </Popup>
                )}
              </div>
              <button
                onClick={() => {
                  setSelected("");
                  setModal("close");
                }}
                className="flex h-11 items-center gap-2 rounded-lg border border-[#E0E7F2] bg-white px-4 text-[13px]"
              >
                <LockKeyhole size={17} />
                إغلاق التقديم
              </button>
              <button
                onClick={() => navigate("/training-provider/opportunities/add")}
                className="flex h-11 items-center gap-2 rounded-lg bg-[#103B9B] px-4 text-[13px] font-bold text-white"
              >
                <Plus size={17} />
                إضافة فرصة
              </button>
            </div>
          </div>
          {!isApproved && (
            <div className="mt-5 rounded-lg border border-[#F5D7A5] bg-[#FFF8E8] p-4 text-[12px] leading-7 text-[#8A5A12]">
              جهة التدريب غير معتمدة بعد. يمكنك تجهيز الفرص كمسودات، لكن لن تتمكن من نشرها أو استقبال طلبات الطلاب حتى
              تعتمد الإدارة الجهة.
            </div>
          )}
          <div className="mt-8 flex flex-wrap gap-3">
            <div className="relative min-w-[220px] flex-1">
              <Search size={19} className="absolute right-4 top-3 text-[#64748B]" />
              <input
                className={`${input} pr-11`}
                placeholder="ابحث باسم الفرصة أو التخصص..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
            <div className="relative">
              <button
                className="flex h-11 items-center gap-2 rounded-lg border border-[#E0E7F2] bg-white px-4 text-[13px]"
                onClick={() => setMenu(menu === "filter" ? "" : "filter")}
              >
                <SlidersHorizontal size={17} />
                تصفية
              </button>
              {menu === "filter" && (
                <Popup onClose={() => setMenu("")} className="left-0 w-[245px]">
                  <p className="mb-2 text-xs font-bold text-[#64748B]">التخصص</p>
                  {[["all", "الكل"], ...specialties.map((x) => [x, x])].map(([v, label]) => (
                    <button
                      key={v}
                      className={`block w-full rounded p-2 text-right text-[12px] hover:bg-[#F8FAFC] ${specialty === v ? "font-bold text-[#103B9B]" : ""}`}
                      onClick={() => setSpecialty(v)}
                    >
                      {label}
                    </button>
                  ))}
                  <p className="my-2 text-xs font-bold text-[#64748B]">نمط التدريب</p>
                  {[
                    ["all", "الكل"],
                    ["حضوري", "حضوري"],
                    ["هجين", "هجين"],
                    ["عن بعد", "عن بعد"],
                  ].map(([v, label]) => (
                    <button
                      key={v}
                      onClick={() => {
                        setMode(v);
                        setMenu("");
                      }}
                      className={`block w-full rounded p-2 text-right text-[12px] hover:bg-[#F8FAFC] ${mode === v ? "font-bold text-[#103B9B]" : ""}`}
                    >
                      {label}
                    </button>
                  ))}
                </Popup>
              )}
            </div>
            <div className="relative">
              <button
                onClick={() => setMenu(menu === "sort" ? "" : "sort")}
                className="flex h-11 items-center gap-2 rounded-lg border border-[#E0E7F2] bg-white px-4 text-[13px]"
              >
                <ArrowDownUp size={17} />
                ترتيب
              </button>
              {menu === "sort" && (
                <Popup onClose={() => setMenu("")} className="left-0 w-[210px]">
                  <p className="mb-2 text-xs font-bold text-[#64748B]">ترتيب حسب</p>
                  {[
                    ["latest", "الأحدث"],
                    ["seats", "الأكثر مقاعد"],
                    ["applications", "الأكثر طلبات"],
                  ].map(([v, label]) => (
                    <button
                      key={v}
                      onClick={() => {
                        setSort(v);
                        setMenu("");
                      }}
                      className={`block w-full rounded p-2 text-right text-[13px] ${sort === v ? "font-bold text-[#103B9B]" : ""}`}
                    >
                      {label}
                    </button>
                  ))}
                </Popup>
              )}
            </div>
          </div>
          <div className="my-6 flex flex-wrap gap-2">
            {[
              ["all", "الكل"],
              ["published", "منشورة"],
              ["draft", "مسودات"],
              ["closed", "مغلقة"],
            ].map(([v, name]) => (
              <button
                key={v}
                onClick={() => setTab(v)}
                className={`rounded-full border px-4 py-2 text-[12px] ${tab === v ? "border-[#103B9B] bg-[#103B9B] text-white" : "border-[#E0E7F2] bg-white text-[#64748B]"}`}
              >
                {name} {counts[v]}
              </button>
            ))}
          </div>
          <section className="rounded-xl border border-[#E0E7F2] bg-white p-4 sm:p-6">
            {screen === "loading" ? (
              <div className="space-y-4 py-5">
                {Array.from({ length: 6 }, (_, i) => (
                  <div key={i} className="flex items-center gap-4 border-b border-[#E0E7F2] py-4">
                    <div className="h-9 w-9 animate-pulse rounded-full bg-[#EDF2F8]" />
                    <div className="h-3 w-1/3 animate-pulse rounded bg-[#EDF2F8]" />
                    <div className="h-3 w-1/4 animate-pulse rounded bg-[#EDF2F8]" />
                    <div className="h-3 w-1/5 animate-pulse rounded bg-[#EDF2F8]" />
                  </div>
                ))}
              </div>
            ) : screen === "error" ? (
              <div className="py-16 text-center">
                <div className="mx-auto flex h-[70px] w-[70px] items-center justify-center rounded-full bg-red-100 text-red-600">
                  <AlertTriangle size={30} />
                </div>
                <h3 className="mt-4 text-lg font-bold">تعذر تحميل البيانات</h3>
                <p className="my-3 text-[13px] text-[#64748B]">
                  حدث خطأ أثناء الاتصال بالخادم. تحقق من اتصالك بالإنترنت ثم أعد المحاولة.
                </p>
                <button
                  onClick={() => setScreen("ready")}
                  className="mx-auto flex items-center gap-2 rounded-lg bg-[#103B9B] px-4 py-2 text-white"
                >
                  <RefreshCw size={16} />
                  إعادة المحاولة
                </button>
              </div>
            ) : filtered.length === 0 ? (
              <div className="py-16 text-center">
                <div className="mx-auto flex h-[70px] w-[70px] items-center justify-center rounded-full bg-[#E7EDF8] text-[#103B9B]">
                  <BriefcaseBusiness size={30} />
                </div>
                <h3 className="mt-4 text-lg font-bold">
                  {items.length ? "لا توجد نتائج مطابقة" : "لا توجد فرص تدريب بعد"}
                </h3>
                <p className="my-3 text-[13px] text-[#64748B]">
                  {items.length ? "جرّب تغيير البحث أو التصفية." : "أضف أول فرصة لتبدأ باستقبال طلبات الطلاب."}
                </p>
                <button
                  onClick={() =>
                    items.length
                      ? (setQuery(""), setTab("all"), setMode("all"), setSpecialty("all"))
                      : navigate("/training-provider/opportunities/add")
                  }
                  className="mx-auto flex items-center gap-2 rounded-lg bg-[#103B9B] px-4 py-2 text-white"
                >
                  <Plus size={16} />
                  {items.length ? "مسح التصفية" : "إضافة فرصة"}
                </button>
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[950px] border-collapse text-right text-[12px]">
                    <thead className="bg-[#F1F5F9] text-[#64748B]">
                      <tr>
                        {["الفرصة", "المدة", "المقاعد", "الطلبات", "آخر موعد", "الحالة", "إجراءات"].map((x) => (
                          <th key={x} className="p-4 font-semibold">
                            {x}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {shown.map((o) => (
                        <tr key={o.id} className="border-b border-[#E0E7F2] last:border-0">
                          <td className="p-3">
                            <div className="font-bold">{o.title}</div>
                            <div className="text-[11px] text-[#64748B]">{o.specialty}</div>
                          </td>
                          <td className="p-3">{o.hours} ساعة</td>
                          <td className="p-3">
                            {o.capacity} /{" "}
                            {Math.min(o.capacity, o.applicants?.filter((a) => a.status === "accepted").length || 0)}
                          </td>
                          <td className="p-3">{o.applications || 0}</td>
                          <td className="p-3" dir="ltr">
                            {o.deadline || "—"}
                          </td>
                          <td className="p-3">
                            <span className={`rounded-full px-3 py-1 ${tone[o.status]}`}>
                              ● {statusLabel[o.status]}
                            </span>
                          </td>
                          <td className="p-3">
                            <div className="flex gap-2">
                              <button
                                onClick={() => navigate(`/training-provider/opportunities/${o.id}`)}
                                className="flex items-center gap-1 rounded-lg border border-[#E0E7F2] px-3 py-2"
                              >
                                <Eye size={16} />
                                عرض
                              </button>
                              <button
                                onClick={() => navigate(`/training-provider/opportunities/${o.id}/edit`)}
                                className="flex items-center gap-1 rounded-lg border border-[#E0E7F2] px-3 py-2"
                              >
                                <Pencil size={16} />
                                تعديل
                              </button>
                              {o.status === "draft" ? (
                                <button
                                  onClick={() => {
                                    setSelected(o.id);
                                    setModal("delete");
                                  }}
                                  className="flex items-center gap-1 rounded-lg border border-red-200 px-3 py-2 text-red-600"
                                >
                                  <Trash2 size={16} />
                                  حذف
                                </button>
                              ) : o.status === "closed" ? (
                                <button
                                  onClick={() => activate(o.id)}
                                  className="flex items-center gap-1 rounded-lg border border-[#E0E7F2] px-3 py-2"
                                >
                                  <LockOpen size={16} />
                                  إعادة فتح
                                </button>
                              ) : (
                                <button
                                  onClick={() => close(o.id)}
                                  className="flex items-center gap-1 rounded-lg border border-[#E0E7F2] px-3 py-2"
                                >
                                  <LockKeyhole size={16} />
                                  إغلاق
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-[12px] text-[#64748B]">
                  <span>
                    عرض {(page - 1) * 8 + 1} - {Math.min(page * 8, filtered.length)} من {filtered.length} فرصة
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      disabled={page === 1}
                      onClick={() => setPage(page - 1)}
                      className="rounded-full border px-3 py-2 disabled:opacity-40"
                    >
                      السابق
                    </button>
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#103B9B] text-white">
                      {page}
                    </span>
                    <button
                      disabled={page >= totalPages}
                      onClick={() => setPage(page + 1)}
                      className="rounded-full border px-3 py-2 disabled:opacity-40"
                    >
                      التالي
                    </button>
                  </div>
                </div>
              </>
            )}
          </section>
          <ProviderFooter />
        </main>
      </div>
      {modal === "close" && (
        <Modal
          title="إغلاق باب التقديم"
          description={
            selected
              ? "لن يتمكن الطلاب من التقديم على هذه الفرصة بعد الإغلاق، وتبقى الطلبات الحالية كما هي. يمكنك إعادة فتحها لاحقًا."
              : "اختر الفرصة التي تريد إيقاف استقبال الطلبات عليها."
          }
          options={
            !selected && (
              <div className="mt-4">
                <label className="mb-2 block text-[13px] font-semibold">الفرصة المراد إغلاقها *</label>
                <select value={selected} onChange={(e) => setSelected(e.target.value)} className={input}>
                  <option value="">اختر الفرصة</option>
                  {items
                    .filter((o) => o.status === "published")
                    .map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.title}
                      </option>
                    ))}
                </select>
              </div>
            )
          }
          action={() => {
            if (!selected) {
              setNotice("اختر فرصة أولًا");
              return;
            }
            closeOpportunity();
          }}
          onClose={() => setModal(null)}
        />
      )}
      {modal === "delete" && (
        <Modal
          title="حذف المسودة"
          description="سيتم حذف هذه المسودة نهائيًا، ولن يمكنك التراجع عن ذلك."
          Icon={Trash2}
          danger
          action={remove}
          onClose={() => setModal(null)}
        />
      )}
      {modal === "logout" && (
        <Modal
          title="تسجيل الخروج"
          description="هل تريد تسجيل الخروج من بوابة جهة التدريب؟"
          Icon={LockKeyhole}
          action={logout}
          onClose={() => setModal(null)}
        />
      )}
      {notice && (
        <div className="fixed bottom-5 left-5 z-[95] flex items-center gap-3 rounded-xl border bg-white p-4 text-[13px] shadow-lg">
          {notice}
          <button onClick={() => setNotice("")} aria-label="إغلاق">
            <X size={16} />
          </button>
        </div>
      )}
    </div>
  );
}
