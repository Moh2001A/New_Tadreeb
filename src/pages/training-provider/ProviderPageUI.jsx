import { useEffect } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { X, Search } from "lucide-react";
import Sidebar from "../../components/training-provider/Sidebar";
import Header from "../../components/training-provider/Header";
import ProviderFooter from "../../components/training-provider/ProviderFooter";
export { default as SearchFilterBox } from "../../components/shared/SearchFilterBox";
export const btn =
  "inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-[#103B9B] bg-white px-4 text-[13px] font-semibold text-[#103B9B] transition hover:bg-[#EEF3FF] hover:shadow-sm motion-safe:hover:-translate-y-px disabled:opacity-50 disabled:pointer-events-none";
export const primary = btn + " !bg-[#103B9B] !text-white";
/** Compact action button for table rows (view / details). */
export const btnSm =
  "inline-flex h-8 items-center justify-center gap-1.5 rounded-md border border-[#D5DEEE] bg-white px-3 text-[12px] font-semibold text-[#103B9B] transition hover:border-[#103B9B] hover:bg-[#EEF3FF]";
export const danger = btn + " !border-red-600 !text-red-700";
export const control =
  "min-h-[44px] w-full rounded-lg border border-[#E0E7F2] bg-white px-3 py-2 text-[13px] outline-none focus:border-[#103B9B]";
export const panel = "rounded-xl border border-[#E2E8F0] bg-white";
export function Page({ title, subtitle, action, children, breadcrumb = title }) {
  return (
    <div
      dir="rtl"
      style={{ fontFamily: '"Cairo", Arial, sans-serif' }}
      className="flex h-dvh w-full overflow-hidden bg-[#F8FAFC] font-['Cairo'] text-[#172033]"
    >
      <Sidebar />
      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        <Header />
        <main className="student-page-main min-h-0 min-w-0 flex-1 overflow-y-auto overflow-x-hidden px-4 pb-8 pt-5 sm:px-5 sm:pt-6 md:px-6 md:pt-7 xl:px-[40px] xl:pb-[40px] xl:pt-[14px]">
          <div className="mx-auto flex min-h-full w-full max-w-[1240px] flex-col">
            {/* The page action (add opportunity, add supervisor...) sits on the breadcrumb line. */}
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <nav
                  aria-label="مسار الصفحة"
                  className="mb-[10px] flex flex-wrap items-center gap-[7px] text-[11px] font-medium leading-[20px] text-[#64748B] sm:text-[12px] xl:text-[13px]"
                >
                  <Link
                    className="font-medium text-[#64748B] transition-colors hover:text-[#103B9B]"
                    to="/training-provider/dashboard"
                  >
                    لوحة التحكم
                  </Link>
                  <span aria-hidden="true" className="text-[#94A3B8]">
                    ›
                  </span>
                  <span className="font-bold text-[#103B9B]">{breadcrumb}</span>
                </nav>
                <h1 className="font-bold m-0 text-[24px] font-bold leading-[1.4] text-[#172033] sm:text-[28px]">
                  {title}
                </h1>
                <p className="m-0 mt-[6px] text-[13px] text-[#64748B]">{subtitle}</p>
              </div>
              {action}
            </div>
            <div className="mt-7">{children}</div>
            <div className="mt-auto shrink-0">
              <ProviderFooter />
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
export function SearchBox({ value, onChange, placeholder }) {
  return (
    <div className="relative min-w-0 flex-1">
      <Search size={18} className="pointer-events-none absolute right-3 top-[13px] text-[#64748B]" />
      <input
        aria-label={placeholder}
        className={control + " pr-10"}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
      />
    </div>
  );
}
export function Tabs({ items, value, onChange }) {
  return (
    <div className="my-4 flex flex-wrap gap-2">
      {items.map(([key, label]) => (
        <button
          key={key}
          aria-pressed={value === key}
          className={`tadreeb-filter ${value === key ? primary : btn}`}
          onClick={() => onChange(key)}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
export function Modal({ title, onClose, children, wide = false, drawer = false }) {
  useEffect(() => {
    const f = (e) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", f);
    return () => document.removeEventListener("keydown", f);
  }, [onClose]);
  return createPortal(
    <div
      className={
        "fixed inset-0 z-[190] flex bg-slate-900/40 " + (drawer ? "justify-end" : "items-center justify-center p-4")
      }
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      dir="ltr"
    >
      <section
        dir="rtl"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={
          "flex w-full flex-col bg-white shadow-2xl " +
          (drawer
            ? "h-full max-w-[560px] md:mr-[280px]"
            : "max-h-[90dvh] rounded-xl " + (wide ? "max-w-[850px]" : "max-w-[500px]"))
        }
      >
        <header className="flex shrink-0 items-center justify-between gap-4 border-b border-slate-100 p-5">
          <h2 className="m-0 text-[18px] font-bold text-[#0A2C78]">{title}</h2>
          <button
            aria-label="إغلاق"
            onClick={onClose}
            className="rounded-lg bg-slate-50 p-2 text-[#103B9B] hover:bg-slate-100"
          >
            <X size={18} />
          </button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto p-5">{children}</div>
      </section>
    </div>,
    document.body,
  );
}
export function Badge({ label, tone = "blue" }) {
  return (
    <span
      className={
        "inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-3 py-1 text-[12px] " +
        {
          blue: "bg-blue-50 text-blue-800",
          green: "bg-green-100 text-green-700",
          red: "bg-red-100 text-red-700",
          orange: "bg-orange-100 text-orange-700",
          gray: "bg-slate-100 text-slate-600",
        }[tone]
      }
    >
      ● {label}
    </span>
  );
}
export function Info({ items }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      {items.map(([k, v]) => (
        <div key={k}>
          <p className="m-0 text-[12px] text-slate-500">{k}</p>
          <div className="mt-1 text-[13px] font-semibold break-words">{v || "—"}</div>
        </div>
      ))}
    </div>
  );
}
