// Review window for a student's self-registration request (approve / reject with a reason).
// Used by the administration's Students page, under the "طلبات التسجيل" filter.
import { useEffect, useState } from "react";
import { AlertCircle, Check, CheckCircle2, Clock3, UserPlus, X, XCircle } from "lucide-react";
import { approveStudentRegistration, rejectStudentRegistration } from "../../services/studentRegistrations";

const STATUS = {
  pending: ["جديد", "bg-amber-50 text-amber-700", Clock3],
  approved: ["مقبول", "bg-emerald-50 text-emerald-700", Check],
  rejected: ["مرفوض", "bg-rose-50 text-rose-700", XCircle],
};
export const formatRegistrationDate = (value) =>
  value ? new Date(value).toLocaleDateString("ar-EG", { day: "numeric", month: "long", year: "numeric" }) : "—";

export function RegistrationStatusBadge({ status, className = "" }) {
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

export default function RegistrationReviewModal({ registration: r, onClose }) {
  const [rejecting, setRejecting] = useState(false);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const onKey = (event) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const decide = async (action) => {
    setSaving(true);
    setError("");
    try {
      await action();
      onClose();
    } catch (err) {
      setError(err.message || "تعذر حفظ القرار. حاول مرة أخرى.");
      setSaving(false);
    }
  };
  const approve = () => decide(() => approveStudentRegistration(r.id));
  const reject = () => {
    if (!note.trim()) {
      setError("اكتب سبب الرفض ليظهر للطالب.");
      return;
    }
    decide(() => rejectStudentRegistration(r.id, note));
  };

  const fields = [
    ["الاسم", r.fullName],
    ["الجامعة", r.university],
    ["الرقم الجامعي", r.universityId, "ltr"],
    ["التخصص", r.specialty],
    ["المساق", r.course],
    ["البريد الإلكتروني", r.email, "ltr"],
    ["تاريخ التسجيل", formatRegistrationDate(r.createdAt)],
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
                <RegistrationStatusBadge status={r.status} />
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
              <CheckCircle2 size={16} /> تم تفعيل الحساب في {formatRegistrationDate(r.reviewedAt)}، ويظهر الطالب في
              قائمة الطلاب.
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
          <footer className="border-t border-slate-100 px-5 py-4">
            <div className="btn-row mx-auto">
              {rejecting ? (
                <>
                  <button
                    type="button"
                    onClick={reject}
                    disabled={saving}
                    className="disabled:opacity-60 inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[#B4232D] px-5 text-[13px] font-bold text-white transition hover:bg-[#981B24]"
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
                    disabled={saving}
                    className="disabled:opacity-60 inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[#103B9B] px-5 text-[13px] font-bold text-white transition hover:bg-[#0A2C78]"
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
            </div>
          </footer>
        )}
      </section>
    </div>
  );
}
