import { useState } from "react";
import { createPortal } from "react-dom";
import { AlertTriangle, Info, LogOut } from "lucide-react";
import { withdrawFromTraining } from "../../api/student";
import { tx } from "../../services/studentCourses";
import DialogHeading from "../shared/DialogHeading";

/** The "withdraw from the training" button with its confirmation. `onDone` runs after the withdrawal. */
export default function WithdrawTraining({ training, onDone, className = "" }) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const confirm = async () => {
    setSaving(true);
    setError("");
    try {
      await withdrawFromTraining(training);
      setOpen(false);
      onDone?.();
    } catch (err) {
      setError(err?.message || "تعذر الانسحاب، يرجى المحاولة مرة أخرى.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setError("");
          setOpen(true);
        }}
        className={`inline-flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-[#B91C1C] bg-white text-[12px] font-semibold text-[#B91C1C] transition hover:bg-[#FEF2F2] ${className}`}
      >
        <LogOut size={14} />
        {tx("الانسحاب من التدريب")}
      </button>
      {open &&
        createPortal(
          <div
            className="fixed inset-0 z-[150] flex items-center justify-center bg-[#07152F]/60 p-4 font-['Cairo'] backdrop-blur-[2px]"
            onClick={(event) => {
              if (event.target === event.currentTarget && !saving) setOpen(false);
            }}
          >
            <section
              dir="rtl"
              role="dialog"
              aria-modal="true"
              aria-labelledby="withdraw-training-title"
              className="w-full max-w-[480px] rounded-2xl bg-white p-5 sm:p-6 text-right shadow-2xl"
            >
              <DialogHeading
                icon={AlertTriangle}
                tone="bg-[#FEF3C7] text-[#B7791F]"
                id="withdraw-training-title"
                title={tx("الانسحاب من التدريب؟")}
              />
              <p className="m-0 mt-4 text-[13px] leading-7 text-[#64748B]">
                {tx("سينتهي تدريبك لدى")} {training.organization}، وبعدها تستطيع التقديم من جديد.
              </p>
              <div className="mt-4 flex items-center gap-2 rounded-lg border border-[#F2DC85] bg-[#FEF3C7] p-3 text-[13px] leading-6 text-[#996515]">
                <Info size={18} className="shrink-0" /> لا يمكن التراجع عن هذا الإجراء بعد تأكيده.
              </div>
              {error && (
                <p role="alert" className="mt-4 rounded-lg bg-rose-50 p-3 text-sm text-[#B91C1C]">
                  {error}
                </p>
              )}

              <div className="btn-row btn-small-first mt-6">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setOpen(false)}
                  className="inline-flex min-h-11 items-center justify-center rounded-lg border border-[#103B9B] bg-white px-5 text-sm font-semibold text-[#103B9B] transition hover:bg-[#EFF4FF] disabled:opacity-60"
                >
                  إلغاء
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={confirm}
                  className="inline-flex min-h-11 items-center justify-center whitespace-nowrap rounded-lg bg-[#B91C1C] px-5 text-sm font-bold text-white transition hover:bg-[#991B1B] disabled:cursor-wait disabled:opacity-60"
                >
                  {saving ? "جارٍ الانسحاب..." : "نعم، أريد الانسحاب"}
                </button>
              </div>
            </section>
          </div>,
          document.body,
        )}
    </>
  );
}
