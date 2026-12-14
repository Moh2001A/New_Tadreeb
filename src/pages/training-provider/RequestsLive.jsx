import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { createPortal } from "react-dom";
import {
  Inbox,
  Search,
  SlidersHorizontal,
  ArrowDownUp,
  Download,
  FileSpreadsheet,
  Printer,
  Eye,
  Check,
  X,
  LockKeyhole,
  ChevronLeft,
  ChevronRight,
  UserRound,
  UserRoundCheck,
  UserRoundX,
  CalendarDays,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import Sidebar from "../../components/training-provider/Sidebar";
import Header from "../../components/training-provider/Header";
import ProviderFooter from "../../components/training-provider/ProviderFooter";
import {
  getOpportunities,
  getOpportunity,
  subscribeOpportunities,
  setOpportunityStatus,
  getProviderApplications,
  subscribeApplications,
  decideApplication,
} from "../../api/provider";
import { exportApplicationsCsv } from "./providerApplicationsStore";

const label = { pending: "معلق", accepted: "مقبول", rejected: "مرفوض" };
const colors = {
  pending: "bg-[#FFE5DA] text-[#B93813]",
  accepted: "bg-[#DCFCE7] text-[#15803D]",
  rejected: "bg-[#FEE2E2] text-[#C81E1E]",
};
const btn =
  "inline-flex h-[44px] items-center justify-center gap-2 rounded-lg border border-[#E0E7F2] bg-white px-4 text-[13px] text-[#172033] hover:bg-[#F8FAFC]";
function Badge({ status }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] ${colors[status]}`}>
      <span>●</span>
      {label[status]}
    </span>
  );
}
function Overlay({ children, onClose, wide = false }) {
  useEffect(() => {
    const escape = (e) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", escape);
    return () => document.removeEventListener("keydown", escape);
  }, [onClose]);
  return createPortal(
    <div
      className="fixed inset-0 z-[190] flex items-center justify-center bg-black/45 p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        dir="rtl"
        role="dialog"
        aria-modal="true"
        className={`max-h-[min(92vh,850px)] w-full overflow-y-auto rounded-xl bg-white text-right shadow-2xl ${wide ? "max-w-[520px]" : "max-w-[530px]"}`}
      >
        {children}
      </div>
    </div>,
    document.body,
  );
}
function ModalHeading({ title, desc, Icon, color = "orange" }) {
  return (
    <>
      <span
        className={`mb-5 flex h-[56px] w-[56px] items-center justify-center rounded-full ${color === "red" ? "bg-[#FEE2E2] text-[#C81E1E]" : color === "green" ? "bg-[#DCFCE7] text-[#15803D]" : "bg-[#FFE5DA] text-[#B93813]"}`}
      >
        <Icon size={26} />
      </span>
      <h2 className="text-[20px] font-bold text-[#172033]">{title}</h2>
      <p className="mt-3 text-[14px] leading-7 text-[#64748B]">{desc}</p>
    </>
  );
}
function Labeled({ name, required = false, children, error }) {
  return (
    <div className="mt-5">
      <label className="mb-2 block text-[13px] font-semibold">
        {name} {required && <span className="text-red-600">*</span>}
      </label>
      {children}
      {error && (
        <p className="mt-2 flex items-center gap-1 text-[12px] text-red-600">
          <AlertCircle size={13} />
          {error}
        </p>
      )}
    </div>
  );
}
export default function Requests() {
  const navigate = useNavigate();
  const [mobile, setMobile] = useState(false),
    [logout, setLogout] = useState(false),
    [notice, setNotice] = useState("");
  const [items, setItems] = useState(getProviderApplications),
    [opps, setOpps] = useState(getOpportunities);
  const [tab, setTab] = useState("pending"),
    [q, setQ] = useState(""),
    [filterOpp, setFilterOpp] = useState("all"),
    [filterMajor, setFilterMajor] = useState("all"),
    [sort, setSort] = useState("new"),
    [menu, setMenu] = useState(""),
    [page, setPage] = useState(1);
  const [selected, setSelected] = useState(null),
    [dialog, setDialog] = useState(""),
    [reason, setReason] = useState(""),
    [supervisor, setSupervisor] = useState("خالد عودة"),
    [startDate, setStartDate] = useState(""),
    [note, setNote] = useState(""),
    [error, setError] = useState("");
  useEffect(() => {
    const clean = subscribeApplications(() => setItems(getProviderApplications()));
    const clean2 = subscribeOpportunities(() => setOpps(getOpportunities()));
    return () => {
      clean();
      clean2();
    };
  }, []);
  useEffect(() => {
    setPage(1);
  }, [tab, q, filterOpp, filterMajor, sort]);
  useEffect(() => {
    if (!dialog) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onEsc = (e) => {
      if (e.key === "Escape") setDialog("");
    };
    document.addEventListener("keydown", onEsc);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", onEsc);
    };
  }, [dialog]);
  const scopedItems = items;
  const counts = {
    all: scopedItems.length,
    pending: scopedItems.filter((a) => a.status === "pending").length,
    accepted: scopedItems.filter((a) => a.status === "accepted").length,
    rejected: scopedItems.filter((a) => a.status === "rejected").length,
  };
  const filtered = useMemo(
    () =>
      scopedItems
        .filter(
          (a) =>
            (tab === "all" || a.status === tab) &&
            (filterOpp === "all" || a.opportunityId === filterOpp) &&
            (filterMajor === "all" || a.major === filterMajor) &&
            [a.name, a.studentId, a.id, getOpportunity(a.opportunityId)?.title]
              .join(" ")
              .toLowerCase()
              .includes(q.trim().toLowerCase()),
        )
        .sort((a, b) =>
          sort === "name"
            ? a.name.localeCompare(b.name, "ar")
            : sort === "old"
              ? a.date.localeCompare(b.date)
              : b.date.localeCompare(a.date),
        ),
    [items, tab, q, filterOpp, filterMajor, sort, opps],
  );
  const pageSize = 8,
    totalPages = Math.max(1, Math.ceil(filtered.length / pageSize)),
    visible = filtered.slice((Math.min(page, totalPages) - 1) * pageSize, page * pageSize);
  const open = (type, record = null) => {
    setDialog(type);
    setSelected(record);
    setError("");
    setReason("");
    setStartDate("");
    setNote("");
    setSupervisor("خالد عودة");
    setMenu("");
  };
  const close = () => {
    setDialog("");
    setSelected(null);
    setError("");
  };
  const decide = async (type) => {
    const result = await decideApplication(
      selected.id,
      type === "accept" ? "accepted" : "rejected",
      type === "accept" ? { supervisor, startDate, note } : { rejectionReason: reason },
    );
    if (!result.ok) {
      setError(result.message);
      return;
    }
    setNotice(type === "accept" ? "تم تأكيد قبول الطالب وبدأ تدريبه" : "تم إبلاغ منسق التدريب برفض الطالب وسببه");
    close();
  };
  const reset = () => {
    setQ("");
    setTab("all");
    setFilterMajor("all");
    setFilterOpp("all");
  };
  const unavailable = (name) => setNotice(`صفحة «${name}» لم تُنجز بعد.`);
  return (
    <div dir="rtl" className="flex h-dvh overflow-hidden bg-[#F8FAFC] font-['Cairo'] text-[#172033]">
      <Sidebar
        open={mobile}
        onClose={() => setMobile(false)}
        onLogout={() => open("logout")}
        onUnavailable={unavailable}
      />
      <div className="provider-page-scroll h-dvh min-h-0 min-w-0 flex-1 overflow-y-auto overflow-x-hidden flex flex-col">
        <Header onMenu={() => setMobile(true)} onLogout={() => open("logout")} onUnavailable={unavailable} />
        <main className="mx-auto w-full max-w-[1320px] px-4 pb-8 pt-5 sm:px-5 sm:pt-6 md:px-6 md:pt-7 xl:px-[40px] xl:pb-[40px] xl:pt-[14px] student-page-main">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="mb-[10px] flex flex-wrap items-center gap-[7px] text-[11px] font-medium leading-[20px] text-[#64748B] sm:text-[12px] xl:text-[13px]">
                <button onClick={() => navigate("/training-provider/dashboard")}>لوحة التحكم</button>
                <span aria-hidden="true" className="text-[#94A3B8]">
                  ›
                </span>
                <strong className="font-bold text-[#103B9B]">طلبات الطلاب</strong>
              </div>
              <h1 className="font-bold m-0 text-[24px] font-bold leading-[1.4] text-[#172033] sm:text-[28px]">
                طلبات الطلاب
              </h1>
              <p className="m-0 mt-[6px] text-[13px] text-[#64748B]">
                راجع الطلبات المقدمة على فرص الجهة واتخذ القرار.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <div className="relative">
                <button className={btn} onClick={() => setMenu(menu === "export" ? "" : "export")}>
                  <Download size={17} />
                  تصدير
                </button>
                {menu === "export" && (
                  <div className="absolute left-0 top-[50px] z-40 w-[225px] rounded-xl border border-[#E0E7F2] bg-white p-3 shadow-xl">
                    <p className="mb-2 text-[12px] font-bold text-[#64748B]">تصدير</p>
                    <button
                      className="flex w-full items-center gap-2 rounded p-2 text-[13px] hover:bg-[#F8FAFC]"
                      onClick={() => {
                        exportApplicationsCsv(filtered);
                        setMenu("");
                      }}
                    >
                      <FileSpreadsheet size={17} />
                      تصدير CSV (Excel)
                    </button>
                    <button
                      className="flex w-full items-center gap-2 rounded p-2 text-[13px] hover:bg-[#F8FAFC]"
                      onClick={() => {
                        setMenu("");
                        window.print();
                      }}
                    >
                      <Printer size={17} />
                      طباعة / حفظ PDF
                    </button>
                  </div>
                )}
              </div>
              <button className={btn} onClick={() => open("closeOpportunity")}>
                <LockKeyhole size={17} />
                إغلاق التقديم
              </button>
            </div>
          </div>
          <div className="mt-8 flex flex-wrap gap-3">
            <div className="relative min-w-[230px] flex-1">
              <Search className="absolute right-4 top-3 text-[#64748B]" size={19} />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="ابحث باسم الطالب أو الرقم الجامعي أو رقم الطلب..."
                className="h-[44px] w-full rounded-lg border border-[#E0E7F2] bg-white pr-11 pl-3 text-[13px] outline-none focus:border-[#103B9B]"
              />
            </div>
            <div className="relative">
              <button className={btn} onClick={() => setMenu(menu === "filter" ? "" : "filter")}>
                <SlidersHorizontal size={17} />
                تصفية
              </button>
              {menu === "filter" && (
                <div className="absolute left-0 top-[50px] z-40 max-h-[450px] w-[245px] overflow-y-auto rounded-xl border border-[#E0E7F2] bg-white p-3 shadow-xl">
                  <p className="mb-2 text-[12px] font-bold text-[#64748B]">الفرصة</p>
                  {[["all", "الكل"], ...opps.map((o) => [o.id, o.title])].map(([v, n]) => (
                    <button
                      key={v}
                      onClick={() => setFilterOpp(v)}
                      className={`block w-full rounded p-2 text-right text-[12px] hover:bg-[#F8FAFC] ${filterOpp === v ? "font-bold text-[#103B9B]" : ""}`}
                    >
                      {n}
                    </button>
                  ))}
                  <p className="my-3 text-[12px] font-bold text-[#64748B]">التخصص</p>
                  {[["all", "الكل"], ...new Set(items.map((x) => x.major))]
                    .map((v) => (Array.isArray(v) ? v : [v, v]))
                    .map(([v, n]) => (
                      <button
                        key={v}
                        onClick={() => {
                          setFilterMajor(v);
                          setMenu("");
                        }}
                        className={`block w-full rounded p-2 text-right text-[12px] hover:bg-[#F8FAFC] ${filterMajor === v ? "font-bold text-[#103B9B]" : ""}`}
                      >
                        {n}
                      </button>
                    ))}
                </div>
              )}
            </div>
            <div className="relative">
              <button className={btn} onClick={() => setMenu(menu === "sort" ? "" : "sort")}>
                <ArrowDownUp size={17} />
                ترتيب
              </button>
              {menu === "sort" && (
                <div className="absolute left-0 top-[50px] z-40 w-[185px] rounded-xl border border-[#E0E7F2] bg-white p-3 shadow-xl">
                  {[
                    ["new", "الأحدث"],
                    ["old", "الأقدم"],
                    ["name", "اسم الطالب"],
                  ].map(([v, n]) => (
                    <button
                      key={v}
                      onClick={() => {
                        setSort(v);
                        setMenu("");
                      }}
                      className="block w-full rounded p-2 text-right text-[12px] hover:bg-[#F8FAFC]"
                    >
                      {n}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
          <div className="my-4 flex flex-wrap gap-2">
            {[
              ["pending", "معلقة"],
              ["accepted", "مقبولة"],
              ["rejected", "مرفوضة"],
              ["all", "الكل"],
            ].map(([v, n]) => (
              <button
                key={v}
                onClick={() => setTab(v)}
                className={`rounded-full border px-4 py-2 text-[12px] ${tab === v ? "border-[#103B9B] bg-[#103B9B] text-white" : "border-[#E0E7F2] bg-white text-[#64748B]"}`}
              >
                {n} {counts[v]}
              </button>
            ))}
          </div>
          <section className="rounded-xl border border-[#E0E7F2] bg-white p-4 sm:p-6">
            {visible.length === 0 ? (
              <div className="py-16 text-center">
                <span className="mx-auto flex h-[72px] w-[72px] items-center justify-center rounded-full bg-[#E7EDF8] text-[#103B9B]">
                  <Inbox size={33} />
                </span>
                <h2 className="mt-4 text-[18px] font-bold">
                  {q || filterOpp !== "all" || filterMajor !== "all" ? "لا توجد نتائج" : "لا توجد طلبات"}
                </h2>
                <p className="mt-3 text-[13px] text-[#64748B]">
                  {q || filterOpp !== "all" || filterMajor !== "all"
                    ? "لم نجد ما يطابق البحث أو التصفية الحالية."
                    : "ستظهر الطلبات هنا عند تقديم الطلاب على فرصك."}
                </p>
                {(q || filterOpp !== "all" || filterMajor !== "all") && (
                  <button onClick={reset} className="mt-4 rounded-lg border border-[#E0E7F2] px-4 py-2 text-[13px]">
                    مسح البحث والتصفية
                  </button>
                )}
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[850px] border-separate border-spacing-0 text-right text-[12px]">
                    <thead>
                      <tr className="bg-[#F1F5F9] text-[#64748B]">
                        {["الطالب", "رقم الطلب", "الفرصة", "التخصص", "التاريخ", "الحالة", "إجراءات"].map((t) => (
                          <th key={t} className="px-3 py-4 font-semibold">
                            {t}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {visible.map((a) => (
                        <tr key={a.id} className="border-b">
                          <td className="border-b border-[#E0E7F2] px-3 py-4">
                            <div className="flex items-center gap-3">
                              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#E7EDF8] font-bold text-[#103B9B]">
                                {a.name[0]}
                              </span>
                              <div>
                                <strong className="block text-[12px]">{a.name}</strong>
                                <small className="text-[#64748B]">{a.studentId}</small>
                              </div>
                            </div>
                          </td>
                          <td className="border-b border-[#E0E7F2] px-3">{a.id}</td>
                          <td className="border-b border-[#E0E7F2] px-3">
                            {getOpportunity(a.opportunityId)?.title || "فرصة غير متاحة"}
                          </td>
                          <td className="border-b border-[#E0E7F2] px-3">{a.major}</td>
                          <td className="border-b border-[#E0E7F2] px-3">{a.date.replaceAll("-", "/")}</td>
                          <td className="border-b border-[#E0E7F2] px-3">
                            <Badge status={a.status} />
                          </td>
                          <td className="border-b border-[#E0E7F2] px-2">
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => open("details", a)}
                                className="inline-flex items-center gap-2 rounded-lg border border-[#E0E7F2] px-3 py-2"
                              >
                                <Eye size={16} />
                                التفاصيل
                              </button>
                              {a.status === "pending" && (
                                <>
                                  <button
                                    onClick={() => open("accept", a)}
                                    className="inline-flex items-center gap-2 rounded-lg bg-[#103B9B] px-3 py-2 text-white"
                                  >
                                    <Check size={16} />
                                    قبول
                                  </button>
                                  <button
                                    onClick={() => open("reject", a)}
                                    className="inline-flex items-center gap-2 rounded-lg border border-red-300 px-3 py-2 text-red-600"
                                  >
                                    <X size={16} />
                                    رفض
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-[11px] text-[#64748B]">
                  <span>
                    عرض {(page - 1) * pageSize + 1} - {Math.min(page * pageSize, filtered.length)} من {filtered.length}{" "}
                    طلبًا
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      className="rounded-full border px-3 py-2 disabled:opacity-40"
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      disabled={page === 1}
                    >
                      السابق
                    </button>
                    {Array.from({ length: totalPages }, (_, i) => (
                      <button
                        key={i}
                        onClick={() => setPage(i + 1)}
                        className={`h-9 w-9 rounded-full ${page === i + 1 ? "bg-[#103B9B] text-white" : "border border-[#E0E7F2]"}`}
                      >
                        {i + 1}
                      </button>
                    ))}
                    <button
                      disabled={page === totalPages}
                      className="rounded-full border px-3 py-2 disabled:opacity-40"
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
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
      {dialog === "details" &&
        selected &&
        createPortal(
          <div
            className="fixed inset-0 z-[190] flex justify-end bg-black/45"
            onMouseDown={(e) => {
              if (e.target === e.currentTarget) close();
            }}
          >
            <div dir="rtl" className="flex h-full w-full max-w-[520px] flex-col bg-white text-right shadow-xl">
              <div className="flex items-start justify-between border-b border-[#E0E7F2] p-6">
                <div>
                  <h2 className="text-[20px] font-bold">{selected.name}</h2>
                  <p className="text-[12px] text-[#64748B]">تفاصيل الطلب {selected.id}</p>
                </div>
                <button onClick={close} className={btn} aria-label="إغلاق">
                  <X size={20} />
                </button>
              </div>
              <div className="flex-1 space-y-7 overflow-y-auto p-6">
                <div className="grid grid-cols-2 gap-6">
                  {[
                    ["رقم الطلب", selected.id],
                    ["الحالة", <Badge status={selected.status} />],
                    ["الطالب", selected.name],
                    ["الرقم الجامعي", selected.studentId],
                    ["التخصص", selected.major],
                    ["المعدل", selected.gpa == null || selected.gpa === "" ? "—" : String(selected.gpa)],
                    ["الجوال", selected.phone],
                    ["تاريخ التقديم", selected.date],
                  ].map(([k, v]) => (
                    <div key={k}>
                      <p className="mb-[10px] flex flex-wrap items-center gap-[7px] text-[11px] font-medium leading-[20px] text-[#64748B] sm:text-[12px] xl:text-[13px]">
                        {k}
                      </p>
                      <div className="text-[14px] font-semibold">{v}</div>
                    </div>
                  ))}
                </div>
                <section>
                  <h3 className="mb-4 text-[14px] font-bold text-[#103B9B]">الفرصة المطلوبة</h3>
                  <button
                    onClick={() => navigate(`/training-provider/opportunities/${selected.opportunityId}`)}
                    className="flex w-full items-center justify-between gap-4 rounded-lg border border-[#E0E7F2] p-4"
                  >
                    <div className="text-right">
                      <strong>{getOpportunity(selected.opportunityId)?.title || "فرصة غير متاحة"}</strong>
                      <p className="text-[12px] text-[#64748B]">المقاعد المتبقية حسب الفرصة</p>
                    </div>
                    <ChevronLeft size={18} />
                  </button>
                </section>
                <section>
                  <h3 className="mb-3 text-[14px] font-bold text-[#103B9B]">سبب رغبة الطالب</h3>
                  <p className="text-[13px] leading-7">{selected.reason}</p>
                </section>
                {selected.status === "rejected" && (
                  <section>
                    <h3 className="mb-3 text-[14px] font-bold text-[#103B9B]">سبب الرفض المرسل للطالب</h3>
                    <p className="text-[13px] leading-7">{selected.rejectionReason || "غير محدد"}</p>
                  </section>
                )}
                {selected.status === "accepted" && (
                  <section>
                    <h3 className="mb-3 text-[14px] font-bold text-[#103B9B]">بيانات القبول</h3>
                    <p className="text-[13px]">
                      المشرف: {selected.supervisor || "—"} — تاريخ البدء: {selected.startDate || "—"}
                    </p>
                  </section>
                )}
              </div>
              <div className="flex flex-wrap justify-between gap-3 border-t border-[#E0E7F2] p-6">
                {selected.status === "pending" ? (
                  <>
                    <button
                      onClick={() => open("accept", selected)}
                      className="rounded-lg bg-[#103B9B] px-5 py-3 text-white"
                    >
                      ✓ قبول
                    </button>
                    <button
                      onClick={() => open("reject", selected)}
                      className="rounded-lg border border-red-300 px-5 py-3 text-red-600"
                    >
                      × رفض
                    </button>
                  </>
                ) : (
                  <button onClick={close} className={btn}>
                    إغلاق
                  </button>
                )}
              </div>
            </div>
          </div>,
          document.body,
        )}
      {(dialog === "accept" || dialog === "reject") && selected && (
        <Overlay onClose={close}>
          <div className="p-7">
            <ModalHeading
              title={dialog === "accept" ? "قبول الطالب" : "رفض الطلب"}
              desc={
                dialog === "accept"
                  ? `قبول ${selected.name} في «${getOpportunity(selected.opportunityId)?.title || "الفرصة"}». تأكد من المشرف وتاريخ بدء التدريب.`
                  : "سيصل سبب الرفض إلى الطالب في بوابته عند ربط النظام."
              }
              Icon={dialog === "accept" ? UserRoundCheck : UserRoundX}
              color={dialog === "accept" ? "green" : "red"}
            />
            {dialog === "accept" ? (
              <>
                <Labeled name="المشرف الميداني" required>
                  <select
                    value={supervisor}
                    onChange={(e) => {
                      setSupervisor(e.target.value);
                      setError("");
                    }}
                    className="h-[46px] w-full rounded-lg border border-[#E0E7F2] bg-white px-3"
                  >
                    <option value="">اختر المشرف</option>
                    <option value="خالد عودة">خالد عودة</option>
                    <option value="رنا اللوح">رنا اللوح</option>
                    <option value="أحمد شحادة">أحمد شحادة</option>
                  </select>
                </Labeled>
                <Labeled name="تاريخ بدء التدريب" required error={error.includes("تاريخ") ? error : ""}>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => {
                      setStartDate(e.target.value);
                      setError("");
                    }}
                    className={`h-[46px] w-full rounded-lg border bg-white px-3 ${error.includes("تاريخ") ? "border-red-500" : "border-[#E0E7F2]"}`}
                  />
                </Labeled>
                <Labeled name="ملاحظة للطالب (اختياري)">
                  <textarea
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="مثال: يرجى الحضور في الساعة 8:30 صباحًا..."
                    className="min-h-[110px] w-full rounded-lg border border-[#E0E7F2] p-3 text-[13px]"
                  />
                </Labeled>
              </>
            ) : (
              <Labeled name="سبب الرفض (يظهر للطالب)" required error={error}>
                <textarea
                  value={reason}
                  onChange={(e) => {
                    setReason(e.target.value);
                    setError("");
                  }}
                  placeholder="اكتب السبب بوضوح (10 أحرف على الأقل)"
                  className={`min-h-[120px] w-full rounded-lg border p-3 text-[13px] ${error ? "border-red-500" : "border-[#E0E7F2]"}`}
                />
              </Labeled>
            )}
            {error && dialog === "accept" && !error.includes("تاريخ") && (
              <p className="mt-2 text-[12px] text-red-600">{error}</p>
            )}
            <div className="mt-5 flex gap-3">
              <button
                onClick={() => decide(dialog)}
                className={`flex h-11 items-center gap-2 rounded-lg px-5 text-white ${dialog === "accept" ? "bg-[#103B9B]" : "bg-[#C81E1E]"}`}
              >
                {dialog === "accept" ? <Check size={17} /> : <X size={17} />}تأكيد{" "}
                {dialog === "accept" ? "القبول" : "الرفض"}
              </button>
              <button className={btn} onClick={close}>
                إلغاء
              </button>
            </div>
          </div>
        </Overlay>
      )}
      {dialog === "closeOpportunity" && (
        <Overlay onClose={close}>
          <div className="p-7">
            <ModalHeading
              title="إغلاق باب التقديم"
              desc="اختر الفرصة التي تريد إيقاف استقبال الطلبات عليها."
              Icon={LockKeyhole}
            />
            <Labeled name="الفرصة المراد إغلاقها" required>
              <select
                value={selected?.id || ""}
                onChange={(e) => {
                  setSelected({ id: e.target.value });
                  setError("");
                }}
                className="h-[46px] w-full rounded-lg border border-[#E0E7F2] px-3"
              >
                <option value="">اختر الفرصة</option>
                {opps
                  .filter((o) => o.status === "published")
                  .map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.title}
                    </option>
                  ))}
              </select>
            </Labeled>
            {error && <p className="mt-2 text-[12px] text-red-600">{error}</p>}
            <div className="mt-6 flex gap-3">
              <button
                className="rounded-lg bg-[#103B9B] px-5 py-3 text-white"
                onClick={() => {
                  if (!selected?.id) {
                    setError("هذا الحقل مطلوب");
                    return;
                  }
                  setOpportunityStatus(selected.id, "closed");
                  setNotice("تم إغلاق باب التقديم");
                  close();
                }}
              >
                إغلاق الفرصة
              </button>
              <button className={btn} onClick={close}>
                إلغاء
              </button>
            </div>
          </div>
        </Overlay>
      )}
      {dialog === "logout" && (
        <Overlay onClose={close}>
          <div className="p-7">
            <ModalHeading title="تسجيل الخروج" desc="هل تريد تسجيل الخروج من بوابة جهة التدريب؟" Icon={LockKeyhole} />
            <div className="mt-7 flex gap-3">
              <button
                className="rounded-lg bg-[#C81E1E] px-5 py-3 text-white"
                onClick={() => navigate("/training-provider/login")}
              >
                تسجيل الخروج
              </button>
              <button className={btn} onClick={close}>
                إلغاء
              </button>
            </div>
          </div>
        </Overlay>
      )}
      {notice && (
        <div
          role="status"
          className="fixed bottom-5 left-5 z-[100] flex items-center gap-3 rounded-xl border border-[#E0E7F2] bg-white p-4 text-[13px] shadow-xl"
        >
          {notice}
          <button onClick={() => setNotice("")} aria-label="إغلاق">
            <X size={17} />
          </button>
        </div>
      )}
    </div>
  );
}
