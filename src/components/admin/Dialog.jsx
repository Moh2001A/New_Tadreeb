import { useEffect } from "react";
import { X } from "lucide-react";

/** A window over the page; closed by Escape, the X, or a click outside it. */
export default function Dialog({ title, onClose, children, width = "max-w-[720px]" }) {
  useEffect(() => {
    const onKey = (event) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-[#0F172A]/45 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        dir="rtl"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`max-h-[92dvh] w-full overflow-y-auto rounded-xl bg-white p-5 shadow-2xl sm:p-6 ${width}`}
      >
        <header className="mb-5 flex items-center justify-between gap-3">
          <h2 className="m-0 text-[18px] font-bold text-[#172033]">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#F1F4F8] text-[#64748B]"
          >
            <X size={18} />
          </button>
        </header>
        {children}
      </section>
    </div>
  );
}
