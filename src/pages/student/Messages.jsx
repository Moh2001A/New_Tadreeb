import { useNavigate } from "react-router-dom";
import Header from "../../components/student/Header";
import Sidebar from "../../components/student/Sidebar";
import ChatPanel from "../../components/shared/ChatPanel";
import AcademicFooter from "../../components/shared/AcademicFooter";

// Student messages: conversations with the academic supervisor and with the training providers
// the student applied to (shared with the other portals through services/chatStore).
export default function Messages() {
  const navigate = useNavigate();
  return (
    <div dir="rtl" className="flex h-dvh w-full overflow-hidden bg-[#F8FAFC] font-['Cairo'] text-[#172033]">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <Header />
        <main className="student-page-main min-h-0 flex-1 overflow-y-auto px-4 pb-8 pt-5 sm:px-5 sm:pt-6 md:px-6 md:pt-7 xl:px-[40px] xl:pb-[40px] xl:pt-[14px]">
          <div className="mx-auto w-full max-w-[1240px]">
            <nav
              aria-label="مسار التنقل"
              className="mb-2 flex items-center gap-[7px] text-[11px] font-medium sm:text-[12px] xl:mb-[5px] xl:text-[13px] tadreeb-page-breadcrumb"
            >
              <button
                data-tadreeb-motion="button"
                onClick={() => navigate("/student/dashboard")}
                className="transition hover:text-[#103B9B]"
              >
                الرئيسية
              </button>
              <span className="text-[#94A3B8]">›</span>
              <span className="font-bold text-[#103B9B]">الرسائل</span>
            </nav>
            <header className="mb-4 text-right">
              <h1 className="font-bold m-0 text-[24px] font-bold leading-[1.4] text-[#172033] sm:text-[28px]">
                الرسائل
              </h1>
              <p className="mt-1 text-[13px] text-[#64748B]">تواصل مع المشرف الأكاديمي وجهة التدريب.</p>
            </header>
            <ChatPanel />
            <AcademicFooter audience="student" />
          </div>
        </main>
      </div>
    </div>
  );
}
