import { useEffect, useRef, useId } from "react";
import { createPortal } from "react-dom";
import { Trash2 } from "lucide-react";

export default function ConfirmModal({ open, onCancel, onConfirm }) {
  const cancelRef = useRef(null);
  const confirmRef = useRef(null);
  const titleId = useId();
  const descriptionId = useId();
  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement;
    cancelRef.current?.focus();
    const key = (event) => {
      if (event.key === "Escape") { event.preventDefault(); onCancel(); }
      if (event.key === "Tab") {
        event.preventDefault();
        (document.activeElement === cancelRef.current ? confirmRef : cancelRef).current?.focus();
      }
    };
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("keydown", key); previous?.focus?.(); };
  }, [open, onCancel]);
  if (!open) return null;
  return createPortal(
    <div dir="rtl" className="fixed inset-0 z-[10000] flex items-center justify-center bg-[#0F172A]/45 p-4 font-['Cairo']" onClick={onCancel}>
      <section role="alertdialog" aria-modal="true" aria-labelledby={titleId} aria-describedby={descriptionId} onClick={(event) => event.stopPropagation()} className="w-full max-w-[400px] rounded-2xl bg-white p-6 text-center shadow-2xl">
        <span className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-red-600"><Trash2 size={26}/></span>
        <h2 id={titleId} className="text-xl font-bold text-[#172338]">حذف الرسالة</h2>
        <p id={descriptionId} className="mt-3 text-sm leading-7 text-[#64748B]">هل أنت متأكد من رغبتك في حذف هذه الرسالة؟ لا يمكن التراجع عن هذا الإجراء.</p>
        <div className="mt-6 grid grid-cols-2 gap-3">
          <button ref={confirmRef} type="button" onClick={onConfirm} className="rounded-lg bg-[#B91C1C] px-3 py-3 text-sm font-bold text-white transition hover:bg-[#991B1B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600">حذف الرسالة</button>
          <button ref={cancelRef} type="button" onClick={onCancel} className="rounded-lg border border-[#E0E7F2] px-3 py-3 text-sm font-semibold text-[#334155] transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-blue-700">إلغاء</button>
        </div>
      </section>
    </div>, document.body);
}
