import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Check, Clock3 } from "lucide-react";
import SearchFilterBox from "../../components/shared/SearchFilterBox";
import MobileRows from "../../components/shared/MobileRows";
import AdminPageLayout from "../../components/admin/AdminPageLayout";
import { loadStudentRows, stageLabel, stageColor, buttonClass } from "./studentRegistrationView";
export default function Students() {
  const navigate = useNavigate();
  const [rows, setRows] = useState([]),
    [loading, setLoading] = useState(true),
    [query, setQuery] = useState(""),
    [status, setStatus] = useState("all");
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
      [s.name, s.id].some((v) => String(v || "").includes(query.trim())),
  );
  return (
    <AdminPageLayout breadcrumb="الطلاب">
      <h1 className="font-bold m-0 text-[24px] font-bold leading-[1.4] text-[#172033] sm:text-[28px]">الطلاب</h1>
      <p className="mt-1 text-[14px] text-[#64748B]">
        تابع مرحلة كل طالب: التقديم، القبول، التدريب، والنتيجة النهائية.
      </p>
      <div className="mb-6 mt-7">
        <SearchFilterBox
          className=""
          query={query}
          onQuery={setQuery}
          placeholder="ابحث باسم الطالب أو رقمه..."
          value={status}
          onChange={setStatus}
          items={[
            ["all", "الكل"],
            ["pending", "قيد المراجعة"],
            ["accepted", "مقبول — لم يبدأ"],
            ["active", "قيد التدريب"],
            ["completed", "أنهى التدريب"],
            ["none", "غير مسجل"],
          ].map(([key, label]) => [
            key,
            `${label} (${key === "all" ? rows.length : rows.filter((r) => r.registration === key).length})`,
          ])}
        />
      </div>
      {loading ? (
        <p className="py-6 text-center text-sm text-slate-500">جارٍ تحميل الطلاب...</p>
      ) : (
        <section className="overflow-hidden rounded-xl border border-[#E0E7F2] bg-white">
          <MobileRows
            rows={filtered.map((s) => ({
              key: s.id,
              title: s.name,
              badge: (
                <span className={`shrink-0 whitespace-nowrap rounded-lg px-2 py-0.5 text-[11px] ${stageColor(s)}`}>
                  {stageLabel(s)}
                </span>
              ),
              details: [s.id, s.major, s.organization],
              onClick: () => navigate(`/admin/students/${encodeURIComponent(s.id)}`, { state: { student: s } }),
            }))}
          />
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
