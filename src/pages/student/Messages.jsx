import Header from "../../components/student/Header";
import Sidebar from "../../components/student/Sidebar";
import ChatPanel from "../../components/shared/ChatPanel";

// Student messages: conversations with the academic supervisor and with the training providers
// the student applied to (shared with the other portals through services/chatStore).
export default function Messages() {
  return (
    <div dir="rtl" className="flex h-dvh w-full overflow-hidden bg-[#F8FAFC] font-['Cairo'] text-[#1E293B]">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <Header />
        <main className="student-page-main min-h-0 flex-1 overflow-y-auto px-4 pb-6 pt-5 sm:px-6 xl:px-[40px]">
          <div className="mx-auto w-full max-w-[1240px]">
            <header className="mb-4 text-right">
              <h1 className="m-0 text-[25px] font-bold text-[#172033] xl:text-[28px]">الرسائل</h1>
              <p className="mt-1 text-[13px] text-[#64748B]">تواصل مع المشرف الأكاديمي وجهة التدريب.</p>
            </header>
            <ChatPanel />
          </div>
        </main>
      </div>
    </div>
  );
}
