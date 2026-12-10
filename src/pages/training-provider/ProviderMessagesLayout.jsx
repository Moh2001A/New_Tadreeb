import ProviderFooter from "../../components/training-provider/ProviderFooter";
import Header from "../../components/training-provider/Header";

import { useNavigate } from "react-router-dom";
import { ChevronLeft } from "lucide-react";
import Sidebar from "../../components/training-provider/Sidebar";

export default function ProviderMessagesLayout({
  children,
  breadcrumb,
  className = "",
}) {
  const navigate = useNavigate();

  return (
    <div
      dir="rtl"
      style={{fontFamily: '"Cairo", Arial, sans-serif'}} className="flex h-dvh w-full overflow-hidden bg-[#F8FAFC] font-['Cairo'] text-[#111C2D]"
    >
      <Sidebar />

      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        <Header />

        <main className="min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto bg-[#F8FAFC] px-4 pb-8 pt-5 sm:px-5 sm:pt-6 md:px-6 md:pt-7 xl:px-[40px] xl:pb-[40px] xl:pt-[14px] student-page-main">
          <div className="mx-auto flex min-h-full w-full max-w-[1240px] flex-col">
            <div className={`w-full ${className}`}>
              {breadcrumb && (
                <nav
                  aria-label="مسار الصفحة"
                  className="mb-[10px] flex flex-wrap items-center gap-[7px] text-[11px] font-medium leading-[20px] text-[#64748B] sm:text-[12px] xl:text-[13px]"
                >
                  {breadcrumb === "لوحة التحكم" ? (
                    <span className="font-bold text-[#09379A]">
                      لوحة التحكم
                    </span>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => navigate("/training-provider/dashboard")}
                        className="font-medium text-[#64748B] transition-colors hover:text-[#09379A]"
                      >
                        لوحة التحكم
                      </button>
                      <span className="text-[#94A3B8]">›</span>
                      <span className="font-bold text-[#09379A]">
                        {breadcrumb}
                      </span>
                    </>
                  )}
                </nav>
              )}

              {children}
            </div>

            <div className="mt-auto shrink-0">
              <ProviderFooter />
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}

