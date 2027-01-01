import { useEffect } from "react";
import DialogHeading from "../shared/DialogHeading";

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
        className={`max-h-[92dvh] w-full overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-6 ${width}`}
      >
        <header className="mb-5">
          <DialogHeading title={title} onClose={onClose} />
        </header>
        {children}
      </section>
    </div>
  );
}
