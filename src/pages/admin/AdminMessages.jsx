import AdminPageLayout from "../../components/admin/AdminPageLayout";
import ChatPanel from "../../components/shared/ChatPanel";

// Academic supervisor messages: conversations with any student or approved training provider.
export default function AdminMessages() {
  return (
    <AdminPageLayout breadcrumb="الرسائل">
      <div dir="rtl" className="space-y-4">
        <header>
          <h1 className="font-bold m-0 text-[24px] font-bold leading-[1.4] text-[#172033] sm:text-[28px]">الرسائل</h1>
          <p className="mt-1 text-[13px] text-[#64748B]">تواصل مع الطلبة وجهات التدريب.</p>
        </header>
        <ChatPanel />
      </div>
    </AdminPageLayout>
  );
}
