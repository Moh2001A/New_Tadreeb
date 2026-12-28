import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Check, Clock3 } from "lucide-react";
import SearchFilterBox from "../../components/shared/SearchFilterBox";
import MobileRows from "../../components/shared/MobileRows";
import AdminPageLayout from "../../components/admin/AdminPageLayout";
import { loadStudentRows, stageLabel, stageColor } from "./studentRegistrationView";

import DeleteDialog from "../../components/admin/DeleteDialog";
import { DeleteButton, ViewButton } from "../../components/admin/rowButtons";
import RegistrationReviewModal, { RegistrationStatusBadge, formatRegistrationDate } from "./StudentRegistrationReview";
import {
  STUDENT_REGISTRATIONS_EVENT,
  deleteStudent,
  getStudentRegistrations,
} from "../../services/studentRegistrations";

const pendingRegistrations = () => getStudentRegistrations().filter((item) => item.status === "pending");
const studentPath = (s) => `/admin/students/${encodeURIComponent(s.id)}?course=${encodeURIComponent(s.courseName)}`;
export default function Students() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [rows, setRows] = useState([]),
    [loading, setLoading] = useState(true),
    [query, setQuery] = useState(""),
    [status, setStatus] = useState(() => (searchParams.get("status") === "requests" ? "requests" : "all")),
    [requests, setRequests] = useState(pendingRegistrations),
    [selectedRequestId, setSelectedRequestId] = useState(null),
    [deleteTarget, setDeleteTarget] = useState(null);
  // A "طلب تسجيل طالب جديد" notification opens this page on the requests filter.
  useEffect(() => {
    if (searchParams.get("status") === "requests") setStatus("requests");
  }, [searchParams]);
  // Self-registration requests waiting for the supervisor (the "طلبات التسجيل" filter).
  useEffect(() => {
    const refresh = () => setRequests(pendingRegistrations());
    window.addEventListener(STUDENT_REGISTRATIONS_EVENT, refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener(STUDENT_REGISTRATIONS_EVENT, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);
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
  const term = query.trim();
  const filteredRequests = requests.filter(
    (r) => !term || [r.fullName, r.universityId, r.email].some((v) => String(v || "").includes(term)),
  );
  const selectedRequest = requests.find((r) => r.id === selectedRequestId) || null;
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
            ["requests", `طلبات التسجيل (${requests.length})`],
            ...[
              ["all", "الكل"],
              ["pending", "قيد المراجعة"],
              ["accepted", "مقبول — لم يبدأ"],
              ["active", "قيد التدريب"],
              ["completed", "أنهى التدريب"],
              ["none", "غير مسجل"],
            ].map(([key, label]) => [
              key,
              `${label} (${key === "all" ? rows.length : rows.filter((r) => r.registration === key).length})`,
            ]),
          ]}
        />
      </div>
      {status === "requests" ? (
        <section className="overflow-hidden rounded-xl border border-[#E0E7F2] bg-white">
          <MobileRows
            rows={filteredRequests.map((r) => ({
              key: r.id,
              title: r.fullName,
              badge: <RegistrationStatusBadge status={r.status} />,
              details: [r.universityId, r.specialty, r.course],
              onClick: () => setSelectedRequestId(r.id),
            }))}
          />
          {filteredRequests.length > 0 && (
            <div className="hidden overflow-x-auto md:block">
              <table className="rt w-full min-w-[720px] text-center text-[13px]">
                <thead className="bg-[#F8FAFC] text-[#64748B]">
                  <tr>
                    {["الطالب", "التخصص", "المساق", "تاريخ التسجيل", "الحالة", "الإجراءات"].map((x, i) => (
                      <th key={i} className="px-4 py-4 font-medium">
                        {x}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filteredRequests.map((r) => (
                    <tr key={r.id} className="border-t border-[#E0E7F2] hover:bg-slate-50">
                      <td className="px-4 py-4">
                        {r.fullName}
                        <div dir="ltr" className="mt-1 text-xs text-slate-500">
                          {r.universityId}
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <span className="inline-block whitespace-nowrap rounded-lg bg-[#EAF0FC] px-2 py-1 text-[#103B9B]">
                          {r.specialty}
                        </span>
                      </td>
                      <td className="px-4 py-4">{r.course}</td>
                      <td className="whitespace-nowrap px-4 py-4 text-[#64748B]">
                        {formatRegistrationDate(r.createdAt)}
                      </td>
                      <td className="px-4 py-4">
                        <RegistrationStatusBadge status={r.status} className="!text-[13px]" />
                      </td>
                      <td className="px-4 py-3">
                        <ViewButton onClick={() => setSelectedRequestId(r.id)} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {!filteredRequests.length && (
            <p className="p-10 text-center text-slate-500">
              {requests.length === 0
                ? "لا توجد طلبات تسجيل جديدة. ستظهر هنا طلبات الطلاب عند تسجيلهم في البوابة."
                : "لا توجد طلبات مطابقة للبحث."}
            </p>
          )}
        </section>
      ) : loading ? (
        <p className="py-6 text-center text-sm text-slate-500">جارٍ تحميل الطلاب...</p>
      ) : (
        <section className="overflow-hidden rounded-xl border border-[#E0E7F2] bg-white">
          <MobileRows
            statusBelow
            rows={filtered.map((s) => ({
              key: s.rowKey,
              title: s.name,
              badge: (
                <span className={`shrink-0 whitespace-nowrap rounded-lg px-2 py-0.5 text-[11px] ${stageColor(s)}`}>
                  {stageLabel(s)}
                </span>
              ),
              details: [s.id, s.major, s.course, s.organization],
              onClick: () => navigate(studentPath(s), { state: { student: s } }),
              trailing: <DeleteButton icon name={s.name} onClick={() => setDeleteTarget(s)} />,
            }))}
          />
          <div className="hidden overflow-x-auto md:block">
            <table className="rt w-full min-w-[640px] text-center text-[13px]">
              <thead className="bg-[#F8FAFC] text-[#64748B]">
                <tr>
                  {["الطالب", "التخصص", "المادة", "جهة التدريب", "الحالة", "الإجراءات"].map((x, i) => (
                    <th key={i} className="px-4 py-4 font-medium">
                      {x}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((s) => (
                  <tr key={s.rowKey} className="border-t border-[#E0E7F2] hover:bg-slate-50">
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
                      {s.source === "external" && (
                        <div className="mt-1 text-[11px] text-[#B45309]">
                          {s.kind === "workshop" ? "ورشة مقترحة" : "تدريب خارجي"}
                        </div>
                      )}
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
                      <div className="flex items-center justify-center gap-2">
                        <ViewButton onClick={() => navigate(studentPath(s), { state: { student: s } })} />
                        <DeleteButton name={s.name} onClick={() => setDeleteTarget(s)} />
                      </div>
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
      {selectedRequest && (
        <RegistrationReviewModal registration={selectedRequest} onClose={() => setSelectedRequestId(null)} />
      )}
      {deleteTarget && (
        <DeleteDialog
          title="حذف الطالب"
          confirmLabel="تأكيد الحذف"
          busyLabel="جارٍ الحذف..."
          onConfirm={() => deleteStudent(deleteTarget.userId)}
          onClose={() => setDeleteTarget(null)}
        >
          هل أنت متأكد من حذف «{deleteTarget.name}» ({deleteTarget.id})؟ سيتم حذف حساب دخوله وكل طلباته واستماراته
          ونتائجه ورسائله{deleteTarget.courses.length > 1 && " في كل مساقاته"}، ولا يمكن التراجع عن هذه العملية.
        </DeleteDialog>
      )}
    </AdminPageLayout>
  );
}
