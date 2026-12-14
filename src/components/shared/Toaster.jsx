import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AlertCircle, CheckCircle2, Info, MessageSquare, X } from "lucide-react";
import { TOAST_EVENT } from "../../services/toast";

const MAX_VISIBLE = 4;

const TONES = {
  success: { Icon: CheckCircle2, icon: "text-emerald-600", bar: "bg-emerald-500" },
  error: { Icon: AlertCircle, icon: "text-red-600", bar: "bg-red-500" },
  info: { Icon: Info, icon: "text-[#103B9B]", bar: "bg-[#103B9B]" },
  message: { Icon: MessageSquare, icon: "text-[#103B9B]", bar: "bg-[#F97316]" },
};

function ToastCard({ item, onClose }) {
  const navigate = useNavigate();
  const { Icon, icon, bar } = TONES[item.tone] || TONES.info;
  const timer = useRef(null);
  const left = useRef(item.duration);
  const started = useRef(0);
  const running = useRef(false);

  // The timer pauses while the pointer or keyboard focus is on the toast, so it can be read.
  const start = useCallback(() => {
    if (running.current) return;
    running.current = true;
    started.current = Date.now();
    timer.current = setTimeout(() => onClose(item.id), left.current);
  }, [item.id, onClose]);
  const pause = () => {
    if (!running.current) return;
    running.current = false;
    clearTimeout(timer.current);
    left.current = Math.max(1200, left.current - (Date.now() - started.current));
  };

  useEffect(() => {
    start();
    return () => {
      clearTimeout(timer.current);
      running.current = false; // so a re-run of this effect (React StrictMode) starts the timer again
    };
  }, [start]);

  const open = () => {
    if (!item.to) return;
    onClose(item.id);
    navigate(item.to);
  };

  return (
    <div
      role={item.tone === "error" ? "alert" : "status"}
      onMouseEnter={pause}
      onMouseLeave={start}
      onFocus={pause}
      onBlur={start}
      className="tadreeb-toast pointer-events-auto relative flex w-full items-start gap-3 overflow-hidden rounded-xl border border-[#E2E8F0] bg-white p-3.5 pr-4 text-right shadow-[0_10px_30px_rgba(15,23,42,0.16)]"
    >
      <span className={`absolute inset-y-0 right-0 w-1 ${bar}`} aria-hidden="true" />
      <Icon size={20} className={`mt-0.5 shrink-0 ${icon}`} aria-hidden="true" />
      <div className="min-w-0 flex-1">
        {item.to ? (
          <button type="button" onClick={open} className="block w-full text-right">
            <b className="block text-[13px] leading-5 text-[#172033]">{item.title}</b>
            {item.message && (
              <span className="mt-0.5 line-clamp-2 block text-[12px] leading-5 text-[#64748B]">{item.message}</span>
            )}
          </button>
        ) : (
          <>
            <b className="block text-[13px] leading-5 text-[#172033]">{item.title}</b>
            {item.message && <p className="mt-0.5 text-[12px] leading-5 text-[#64748B]">{item.message}</p>}
          </>
        )}
        {item.action && (
          <button
            type="button"
            onClick={() => {
              onClose(item.id);
              item.action.onClick?.();
            }}
            className="mt-2 rounded-md px-2 py-1 text-[12px] font-bold text-[#103B9B] hover:bg-[#EEF3FF]"
          >
            {item.action.label}
          </button>
        )}
      </div>
      <button
        type="button"
        onClick={() => onClose(item.id)}
        aria-label="إغلاق التنبيه"
        className="shrink-0 rounded-md p-1 text-[#94A3B8] hover:bg-slate-100 hover:text-[#475569]"
      >
        <X size={15} />
      </button>
    </div>
  );
}

/** Shows the toasts raised with toast(). Mounted once, inside the router. */
export default function Toaster() {
  const [items, setItems] = useState([]);
  const close = useCallback((id) => setItems((list) => list.filter((item) => item.id !== id)), []);

  useEffect(() => {
    const onToast = (event) => {
      const detail = event.detail || {};
      if (detail.dismiss) close(detail.id);
      else setItems((list) => [...list, detail].slice(-MAX_VISIBLE));
    };
    window.addEventListener(TOAST_EVENT, onToast);
    return () => window.removeEventListener(TOAST_EVENT, onToast);
  }, [close]);

  return (
    <div
      dir="rtl"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-3 top-[80px] z-[200] flex flex-col gap-2 font-['Cairo'] sm:inset-x-auto sm:left-5 sm:top-[84px] sm:w-[360px]"
    >
      {items.map((item) => (
        <ToastCard key={item.id} item={item} onClose={close} />
      ))}
    </div>
  );
}
