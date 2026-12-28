import { useEffect, useState } from "react";
import { AlertTriangle, Trash2 } from "lucide-react";
import { useOneAtATime } from "../../utils/useOneAtATime";

/**
 * The confirmation before a permanent delete. `onConfirm` does it (async): the dialog closes after it,
 * or stays open with the reason when it fails.
 */
export default function DeleteDialog({ title, confirmLabel, busyLabel, onConfirm, onClose, children }) {
  const [error, setError] = useState("");
  const [deleting, once] = useOneAtATime();

  useEffect(() => {
    const closeOnEscape = (event) => event.key === "Escape" && !deleting && onClose();
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [deleting, onClose]);

  const confirm = async () => {
    setError("");
    try {
      await onConfirm();
      onClose();
    } catch (err) {
      setError(err?.message || "تعذر الحذف. حاول مرة أخرى.");
    }
  };

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-[#0F172A]/45 p-4"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !deleting) onClose();
      }}
    >
      <section
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="delete-dialog-title"
        className="w-full max-w-[440px] rounded-xl bg-white p-6 shadow-2xl"
      >
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#FEF2F2] text-[#B91C1C]">
          <AlertTriangle size={23} />
        </div>
        <h2 id="delete-dialog-title" className="m-0 text-[18px] font-bold text-[#172033]">
          {title}
        </h2>
        <p className="mb-5 mt-3 text-[13px] leading-7 text-[#64748B]">{children}</p>
        {error && (
          <p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-[12px] text-red-700">
            {error}
          </p>
        )}
        <div className="flex flex-wrap justify-center gap-2">
          <button
            type="button"
            disabled={deleting}
            onClick={() => once(confirm)}
            className="inline-flex h-[42px] items-center gap-2 rounded-lg bg-[#B91C1C] px-5 text-[12px] font-semibold text-white transition hover:bg-[#991B1B] disabled:opacity-60"
          >
            <Trash2 size={15} />
            {deleting ? busyLabel : confirmLabel}
          </button>
          <button
            type="button"
            autoFocus
            disabled={deleting}
            onClick={onClose}
            className="h-[42px] rounded-lg border border-[#D7DFEA] px-5 text-[12px] text-[#334155] disabled:opacity-60"
          >
            إلغاء
          </button>
        </div>
      </section>
    </div>
  );
}
