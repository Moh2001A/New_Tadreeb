import { useEffect } from "react";
import { createPortal } from "react-dom";
import { CheckCircle, AlertCircle, X } from "lucide-react";

export default function Toast({ notice, onClose }) {
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(onClose, 3000);
    return () => window.clearTimeout(timer);
  }, [notice, onClose]);
  if (!notice) return null;
  const failed = notice.error;
  const Icon = failed ? AlertCircle : CheckCircle;
  return createPortal(<div dir="rtl" role={failed ? "alert" : "status"} className="fixed bottom-5 left-5 z-[10001] flex max-w-[calc(100vw-40px)] items-center gap-3 rounded-xl border border-[#E2E8F0] bg-white px-4 py-3 font-['Cairo'] text-sm text-[#172338] shadow-lg"><Icon size={20} className={failed ? "text-red-600" : "text-green-600"}/><span>{notice.text}</span><button type="button" aria-label="إغلاق الإشعار" onClick={onClose} className="rounded p-1 text-slate-500 hover:bg-slate-100"><X size={16}/></button></div>, document.body);
}
