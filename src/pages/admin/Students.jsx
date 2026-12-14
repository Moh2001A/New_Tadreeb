import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Check, ChevronLeft, Clock3, Search } from "lucide-react";
import FilterButton from "../../components/shared/FilterButton";
import AdminPageLayout from "../../components/admin/AdminPageLayout";
import { loadStudentRows, stageLabel, stageColor, buttonClass } from "./studentRegistrationView";
export default function Students() {
  const navigate = useNavigate();
  const [rows, setRows] = useState([]),
    [loading, setLoading] = useState(true),
    [query, setQuery] = useState(""),
    [status, setStatus] = useState("all"),
    [major, setMajor] = useState(""),
    [show, setShow] = useState(false);
  useEffect(() => {
    let alive = true;
    const refresh = () =>
      loadStudentRows()
        .then((r) => {
          if (alive) {
            setRows(Array.isArray(r.rows) ? r.rows : []);
          }
        })
        .catch(() => {
          if (alive) {
            setRows([]);
          }
        })
        .finally(() => {
          if (alive) setLoading(false);
        });
    refresh();
    window.addEventListener("tadreeb-demo-data-changed", refresh);
    window.addEventListener("storage", refresh);
    return () => {
      alive = false;
      window.removeEventListener("tadreeb-demo-data-changed", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);
  const filtered = rows.filter(
    (s) =>
      (status === "all" || s.registration === status) &&
      (!major || s.major === major) &&
      [s.name, s.id].some((v) => String(v || "").includes(query.trim())),
  );
  return (
    <AdminPageLayout breadcrumb="الطلاب">
      <h1 className="font-bold m-0 text-[24px] font-bold leading-[1.4] text-[#172033] sm:text-[28px]">الطلاب</h1>
      <p className="mt-1 text-[14px] text-[#64748B]">
        تابع مرحلة كل طالب: التقديم، القبول، التدريب، والنتيجة النهائية.
      </p>
      {/* Search and the filter button share one row on every screen; the status chips follow. */}
      <div className="mt-7 flex items-stretch gap-2 sm:gap-3">
        <div className="relative min-w-0 flex-1">
          <Search
            size={16}
            aria-hidden="true"
            className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[#94A3B8]"
          />
          <input
            type="search"
            name="student-search"
            autoComplete="off"
            aria-label="بحث الطلاب"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ابحث باسم الطالب أو رقمه..."
            className="h-12 w-full rounded-lg border border-[#E0E7F2] bg-white pr-11 pl-4 text-sm outline-none focus:border-[#103B9B]"
          />
        </div>
        <FilterButton open={show} onClick={() => setShow(!show)} />
      </div>
      <div className="mb-6 mt-3 flex flex-wrap items-center gap-2">
        {[
          ["all", "الكل"],
          ["pending", "قيد المراجعة"],
          ["accepted", "مقبول — لم يبدأ"],
          ["active", "قيد التدريب"],
          ["completed", "أنهى التدريب"],
          ["none", "غير مسجل"],
        ].map(([key, label]) => (
          <button
            key={key}
            onClick={() => setStatus(key)}
            className={`tadreeb-filter ${buttonClass + (status === key ? " !bg-[#103B9B] !text-white" : "")}`}
          >
            {label} ({key === "all" ? rows.length : rows.filter((r) => r.registration === key).length})
          </button>
        ))}
      </div>
      {show && (
        <select
          aria-label="التخصص"
          className="mb-4 rounded-lg border bg-white p-3 text-sm"
          value={major}
          onChange={(e) => setMajor(e.target.value)}
        >
          <option value="">كل التخصصات</option>
          {[...new Set(rows.map((s) => s.major))].map((m) => (
            <option key={m}>{m}</option>
          ))}
        </select>
      )}
      {loading ? (
        <p className="py-6 text-center text-sm text-slate-500">جارٍ تحميل الطلاب...</p>
      ) : (
        <section className="overflow-hidden rounded-xl border border-[#E0E7F2] bg-white">
          {/* Phones: one row per student (name, number, stage, organization) instead of a card per field. */}
          <ul className="m-0 list-none divide-y divide-[#E0E7F2] p-0 md:hidden">
            {filtered.map((s) => (
              <li key={s.id}>
                <button
                  type="button"
                  onClick={() => navigate(`/admin/students/${encodeURIComponent(s.id)}`, { state: { student: s } })}
                  className="flex w-full items-center gap-3 px-4 py-3 text-right hover:bg-slate-50"
                >
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2">
                      <b className="truncate text-[14px] text-[#172033]">{s.name}</b>
                      <span
                        className={`shrink-0 whitespace-nowrap rounded-lg px-2 py-0.5 text-[11px] ${stageColor(s)}`}
                      >
                        {stageLabel(s)}
                      </span>
                    </span>
                    <span className="mt-0.5 block truncate text-[12px] text-slate-500">
                      {[s.id, s.major, s.organization && s.organization !== "—" ? s.organization : ""]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                  </span>
                  <ChevronLeft size={16} className="shrink-0 text-slate-400" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
          <div className="hidden overflow-x-auto md:block">
            <table className="rt w-full min-w-[640px] text-right text-[13px]">
              <thead className="bg-[#F8FAFC] text-[#64748B]">
                <tr>
                  {["الطالب", "التخصص", "المادة", "جهة التدريب", "الحالة", ""].map((x, i) => (
                    <th key={i} className="px-4 py-4 font-medium">
                      {x}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((s) => (
                  <tr key={s.id} className="border-t border-[#E0E7F2] hover:bg-slate-50">
                    <td className="px-4 py-4">
                      {s.name}
                      <div className="mt-1 text-xs text-slate-500">{s.id}</div>
                    </td>
                    {[s.major, s.course].map((v, i) => (
                      <td key={i} className="px-4 py-4">
                        <span className="rounded-lg bg-[#EAF0FC] px-2 py-1 text-[#103B9B]">{v}</span>
                      </td>
                    ))}
                    <td className="px-4 py-4">
                      {s.organization}
                      {s.source === "external" && <div className="mt-1 text-[11px] text-[#B45309]">تدريب خارجي</div>}
                    </td>
                    <td className="px-4 py-4">
                      <span
                        className={`inline-flex items-center gap-1 whitespace-nowrap rounded-lg px-2 py-1 ${stageColor(s)}`}
                      >
                        {s.registration === "completed" && s.passed !== false ? (
                          <Check size={13} />
                        ) : ["pending", "accepted", "active"].includes(s.registration) ? (
                          <Clock3 size={13} />
                        ) : null}
                        {stageLabel(s)}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        className={buttonClass}
                        onClick={() =>
                          navigate(`/admin/students/${encodeURIComponent(s.id)}`, { state: { student: s } })
                        }
                      >
                        عرض
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!filtered.length && (
            <p className="p-10 text-center text-slate-500">
              {rows.length === 0 ? "لا يوجد طلاب حالياً." : "لا يوجد طلاب مطابقون لخيارات البحث أو التصفية."}
            </p>
          )}
        </section>
      )}
    </AdminPageLayout>
  );
}
