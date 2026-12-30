import AcademicFooter from "../shared/AcademicFooter";
import Header from "./Header";

import { Fragment } from "react";
import { useNavigate } from "react-router-dom";

import Sidebar from "./Sidebar";

/** `parents` are the pages between the dashboard and this one in the path: [label, address] pairs. */
export default function AdminPageLayout({ children, breadcrumb, parents = [], className = "" }) {
  const navigate = useNavigate();

  return (
    <div dir="rtl" className="flex h-dvh w-full overflow-hidden bg-[#F8FAFC] font-['Cairo'] text-[#172033]">
      <Sidebar />

      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        <Header />

        <main className="min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto bg-[#F8FAFC] px-4 pb-8 pt-5 sm:px-5 sm:pt-6 md:px-6 md:pt-7 xl:px-[40px] xl:pb-[40px] xl:pt-[14px] student-page-main tadreeb-admin-page-main">
          <div className="mx-auto flex min-h-full w-full max-w-[1240px] flex-col">
            <div className={`w-full ${className}`}>
              {breadcrumb && (
                <nav
                  aria-label="مسار الصفحة"
                  className="tadreeb-admin-breadcrumb mb-[10px] flex flex-wrap items-center gap-[7px] text-[11px] font-medium leading-[20px] text-[#64748B] sm:text-[12px] xl:text-[13px]"
                >
                  {breadcrumb === "لوحة التحكم" ? (
                    <span className="font-bold text-[#103B9B]">لوحة التحكم</span>
                  ) : (
                    <>
                      {[["لوحة التحكم", "/admin/dashboard"], ...parents].map(([label, address]) => (
                        <Fragment key={address}>
                          <button
                            type="button"
                            onClick={() => navigate(address)}
                            className="font-medium text-[#64748B] transition-colors hover:text-[#103B9B]"
                          >
                            {label}
                          </button>
                          <span className="text-[#94A3B8]">›</span>
                        </Fragment>
                      ))}
                      <span className="font-bold text-[#103B9B]">{breadcrumb}</span>
                    </>
                  )}
                </nav>
              )}

              {children}
            </div>

            <div className="mt-auto shrink-0">
              <AcademicFooter audience="admin" />
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}

export function DashboardPanel({ title, action, children }) {
  return (
    <section className="min-w-0 rounded-xl border border-[#E0E7F2] bg-white p-4 sm:p-5">
      <div className="mb-2 flex items-center justify-between gap-3 border-b border-[#E6EBF5] pb-4">
        <h2 className="m-0 text-[16px] font-bold text-[#062569]">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export function DashboardStat({ label, value, unit, icon: Icon, color = "blue", onClick }) {
  const colors = {
    blue: "bg-[#E6EBF5] text-[#103B9B]",
    green: "bg-[#DCFCE7] text-[#15803D]",
    orange: "bg-[#FFE5D9] text-[#B54708]",
    cyan: "bg-[#DDF6FF] text-[#08759B]",
  };

  const Component = onClick ? "button" : "article";

  return (
    <Component
      {...(onClick ? { type: "button", onClick } : {})}
      dir="rtl"
      className={`w-full rounded-xl border border-[#E0E7F2] bg-white p-5 text-right ${
        onClick ? "transition hover:border-[#103B9B] hover:shadow-sm" : ""
      }`}
    >
      {/* ICON RIGHT / LABEL LEFT */}
      <div className="flex w-full items-center justify-between gap-3">
        <span
          className={`order-1 flex h-[43px] w-[43px] shrink-0 items-center justify-center rounded-lg ${
            colors[color] || colors.blue
          }`}
        >
          <Icon size={21} />
        </span>

        <span className="order-2 min-w-0 text-left text-[12px] font-medium text-[#172033]">{label}</span>
      </div>

      {/* VALUE RIGHT / UNIT NEXT TO VALUE */}
      <div className="mt-5 flex w-full items-baseline justify-start gap-2 text-right">
        <strong className="text-[28px] font-bold leading-none text-[#062569] sm:text-[36px]">{value}</strong>

        {unit && <span className="text-[11px] text-[#64748B]">{unit}</span>}
      </div>
    </Component>
  );
}

export function ExportButton({ onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex h-[43px] items-center justify-center gap-2 rounded-lg border border-[#E0E7F2] bg-white px-5 text-[12px] font-semibold transition hover:border-[#103B9B] hover:text-[#103B9B]"
    >
      <span>تصدير</span>
      <svg
        width="17"
        height="17"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M12 3v12m-4-4 4 4 4-4M5 17v4h14v-4" />
      </svg>
    </button>
  );
}

export function exportCsv(filename, headers, rows) {
  const csv = [headers, ...rows]
    .map((row) => row.map((value) => `"${String(value ?? "").replaceAll('"', '""')}"`).join(","))
    .join("\r\n");

  const blob = new Blob(["\uFEFF", csv], {
    type: "text/csv;charset=utf-8",
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();

  URL.revokeObjectURL(url);
}
