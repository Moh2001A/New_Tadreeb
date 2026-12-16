import { useEffect, useState } from "react";
import { AlertCircle, Check, CheckCircle2, Clock3, UserPlus, X, XCircle } from "lucide-react";
import AdminPageLayout from "../../components/admin/AdminPageLayout";
import SearchFilterBox from "../../components/shared/SearchFilterBox";
import MobileRows from "../../components/shared/MobileRows";
import { buttonClass } from "./studentRegistrationView";
import {
  STUDENT_REGISTRATIONS_EVENT,
  approveStudentRegistration,
  getStudentRegistrations,
  rejectStudentRegistration,
} from "../../services/studentRegistrations";

const STATUS = {
  pending: ["جديد", "bg-amber-50 text-amber-700", Clock3],
  approved: ["مقبول", "bg-emerald-50 text-emerald-700", Check],
  rejected: ["مرفوض", "bg-rose-50 text-rose-700", XCircle],
};
const FILTERS = [
  ["all", "الكل"],
  ["pending", "جديد"],
  ["approved", "مقبول"],
  ["rejected", "مرفوض"],
];

const formatDate = (value) =>
  value ? new Date(value).toLocaleDateString("ar-EG", { day: "numeric", month: "long", year: "numeric" }) : "—";

function StatusBadge({ status, className = "" }) {
  const [label, tone, Icon] = STATUS[status] || STATUS.pending;
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg px-2 py-1 text-[11px] ${tone} ${className}`}
    >
      <Icon size={13} aria-hidden="true" />
      {label}
    </span>
  );
}

// The academic supervisor reviews self-registered students: approving creates the account so the
// student can log in; rejecting needs a reason that the student sees at login.
export default function StudentRegistrations() {
  const [rows, setRows] = useState(getStudentRegistrations);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [selectedId, setSelectedId] = useState(null);

  useEffect(() => {
    const refresh = () => setRows(getStudentRegistrations());
    window.addEventListener(STUDENT_REGISTRATIONS_EVENT, refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener(STUDENT_REGISTRATIONS_EVENT, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  const term = query.trim();
  const filtered = rows.filter(
    (r) =>
      (status === "all" || r.status === status) &&
      (!term || [r.fullName, r.universityId, r.email].some((v) => String(v || "").includes(term))),
  );
  const selected = rows.find((r) => r.id === selectedId) || null;

  return (
    <AdminPageLayout breadcrumb="طلبات تسجيل الطلاب">
      <h1 className="m-0 text-[24px] font-bold leading-[1.4] text-[#172033] sm:text-[28px]">طلبات تسجيل الطلاب</h1>
      <p className="mt-1 text-[14px] text-[#64748B]">
        راجع بيانات الطلاب الذين سجّلوا من نموذج التسجيل. لا يستطيع الطالب الدخول إلى البوابة قبل قبول طلبه.
      </p>
      <div className="mb-6 mt-7">
        <SearchFilterBox
          className=""
          query={query}
          onQuery={setQuery}
          placeholder="ابحث باسم الطالب أو رقمه الجامعي أو بريده..."
          value={status}
          onChange={setStatus}
          items={FILTERS.map(([key, label]) => [
            key,
            `${label} (${key === "all" ? rows.length : rows.filter((r) => r.status === key).length})`,
          ])}
        />
      </div>

      <section className="overflow-hidden rounded-xl border border-[#E0E7F2] bg-white">
        {filtered.length === 0 ? (
          <div className="px-5 py-16 text-center">
            <UserPlus size={34} className="mx-auto text-[#94A3B8]" />
            <h2 className="mt-4 text-[16px] font-bold text-[#172033]">
              {rows.length ? "لا توجد طلبات مطابقة" : "لا توجد طلبات تسجيل بعد"}
            </h2>
            <p className="mt-2 text-[12px] text-[#64748B]">
              {rows.length ? "جرّب تغيير البحث أو الحالة." : "ستظهر هنا طلبات الطلاب الجدد عند تسجيلهم في البوابة."}
            </p>
          </div>
        ) : (
          <>
            <MobileRows
              rows={filtered.map((r) => ({
                key: r.id,
                title: r.fullName,
                badge: <StatusBadge status={r.status} />,
                details: [r.universityId, r.specialty, r.course],
                onClick: () => setSelectedId(r.id),
              }))}
            />
            <div className="hidden overflow-x-auto md:block">
              <table className="rt w-full min-w-[720px] text-right text-[13px]">
                <thead className="bg-[#F8FAFC] text-[#64748B]">
                  <tr>
                    {["الطالب", "التخصص", "المساق", "تاريخ التسجيل", "الحالة", ""].map((x, i) => (
                      <th key={i} className="px-4 py-4 font-medium">
                        {x}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((r) => (
                    <tr key={r.id} className="border-t border-[#E0E7F2] hover:bg-slate-50">
                      <td className="px-4 py-4">
                        {r.fullName}
                        <div dir="ltr" className="mt-1 text-right text-xs text-slate-500">
                          {r.universityId}
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <span className="inline-block whitespace-nowrap rounded-lg bg-[#EAF0FC] px-2 py-1 text-[#103B9B]">
                          {r.specialty}
                        </span>
                      </td>
                      <td className="px-4 py-4">{r.course}</td>
                      <td className="whitespace-nowrap px-4 py-4 text-[#64748B]">{formatDate(r.createdAt)}</td>
                      <td className="px-4 py-4">
                        <StatusBadge status={r.status} className="!text-[13px]" />
                      </td>
                      <td className="px-4 py-3">
                        <button className={buttonClass} onClick={() => setSelectedId(r.id)}>
                          عرض
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>

      {selected && <ReviewModal registration={selected} onClose={() => setSelectedId(null)} />}
    </AdminPageLayout>
  );
}

function ReviewModal({ registration: r, onClose }) {
  const [rejecting, setRejecting] = useState(false);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const onKey = (event) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const approve = () => {
    try {
      approveStudentRegistration(r.id);
      onClose();
    } catch (err) {
      setError(err.message || "تعذر قبول الطلب. حاول مرة أخرى.");
    }
  };
  const reject = () => {
    if (!note.trim()) {
      setError("اكتب سبب الرفض ليظهر للطالب.");
      return;
    }
    rejectStudentRegistration(r.id, note);
    onClose();
  };

  const fields = [
    ["الاسم", r.fullName],
    ["الجامعة", r.university],
    ["الرقم الجامعي", r.universityId, "ltr"],
    ["التخصص", r.specialty],
    ["المساق", r.course],
    ["البريد الإلكتروني", r.email, "ltr"],
    ["تاريخ التسجيل", formatDate(r.createdAt)],
  ];

  return (
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center bg-slate-900/50 p-4"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <section
        dir="rtl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="registration-title"
        className="flex max-h-[92dvh] w-full max-w-[560px] flex-col overflow-hidden rounded-2xl bg-white font-['Cairo'] shadow-2xl"
      >
        <header className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EAF0FC] text-[#103B9B]">
              <UserPlus size={20} />
            </span>
            <div className="min-w-0">
              <h2 id="registration-title" className="m-0 truncate text-[16px] font-bold text-[#0A2C78]">
                طلب تسجيل طالب
              </h2>
              <div className="mt-1">
                <StatusBadge status={r.status} />
              </div>
            </div>
          </div>
          <button
            type="button"
            aria-label="إغلاق"
            onClick={onClose}
            className="rounded-lg bg-slate-50 p-2 text-[#103B9B] hover:bg-slate-100"
          >
            <X size={18} />
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">
          <dl className="m-0 grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
            {fields.map(([label, value, dir]) => (
              <div key={label} className="min-w-0">
                <dt className="text-[11px] text-[#7A8494]">{label}</dt>
                <dd dir={dir} className="m-0 mt-1 break-words text-right text-[13px] font-semibold text-[#172033]">
                  {value || "—"}
                </dd>
              </div>
            ))}
          </dl>

          {r.status === "rejected" && r.reviewNote && (
            <p className="mt-5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-[12px] leading-6 text-rose-800">
              سبب الرفض: {r.reviewNote}
            </p>
          )}
          {r.status === "approved" && (
            <p className="mt-5 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-[12px] text-emerald-800">
              <CheckCircle2 size={16} /> تم تفعيل الحساب في {formatDate(r.reviewedAt)}، ويظهر الطالب في قائمة الطلاب.
            </p>
          )}

          {rejecting && (
            <div className="mt-5">
              <label htmlFor="reject-note" className="mb-1.5 block text-[13px] font-medium text-[#334155]">
                سبب الرفض <span className="text-red-600">*</span>
              </label>
              <textarea
                id="reject-note"
                value={note}
                onChange={(e) => {
                  setNote(e.target.value);
                  setError("");
                }}
                placeholder="مثال: الرقم الجامعي غير مطابق لسجلات الجامعة."
                className="h-24 w-full resize-y rounded-lg border border-[#D7DFEB] p-3 text-[13px] outline-none focus:border-[#103B9B] focus:ring-2 focus:ring-[#103B9B]/10"
              />
            </div>
          )}
          {error && (
            <p role="alert" className="mt-2 flex items-center gap-1 text-[12px] text-red-600">
              <AlertCircle size={13} /> {error}
            </p>
          )}
        </div>

        {r.status === "pending" && (
          <footer className="flex flex-wrap items-center gap-2 border-t border-slate-100 px-5 py-4">
            {rejecting ? (
              <>
                <button
                  type="button"
                  onClick={reject}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[#B4232D] px-5 text-[13px] font-bold text-white transition hover:bg-[#981B24]"
                >
                  <XCircle size={16} /> تأكيد الرفض
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRejecting(false);
                    setError("");
                  }}
                  className="inline-flex h-11 items-center justify-center rounded-lg border border-[#E0E7F2] px-5 text-[13px] font-semibold text-[#334155] hover:bg-slate-50"
                >
                  رجوع
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={approve}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[#103B9B] px-5 text-[13px] font-bold text-white transition hover:bg-[#0A2C78]"
                >
                  <Check size={16} /> قبول وتفعيل الحساب
                </button>
                <button
                  type="button"
                  onClick={() => setRejecting(true)}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-[#F0C7C7] px-5 text-[13px] font-semibold text-[#B4232D] hover:bg-[#FFF8F8]"
                >
                  <XCircle size={16} /> رفض
                </button>
              </>
            )}
          </footer>
        )}
      </section>
    </div>
  );
}
