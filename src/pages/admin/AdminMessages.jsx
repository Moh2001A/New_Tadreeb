import { Mail } from "lucide-react";
import AdminPageLayout from "../../components/admin/AdminPageLayout";

export default function AdminMessages() {
  return (
    <AdminPageLayout breadcrumb="الرسائل">
      <div dir="rtl" className="space-y-5">
        <header>
          <h1 className="m-0 text-[26px] font-bold text-[#172338] sm:text-[29px]">الرسائل</h1>
          <p className="mt-1 text-[13px] leading-6 text-[#64748B]">متابعة المراسلات الواردة والصادرة</p>
        </header>
        <section className="flex min-h-[300px] flex-col items-center justify-center rounded-[13px] border border-[#E2E8F0] bg-white px-5 py-12 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#EAF0FC] text-[#103B9B]"><Mail size={25}/></span>
          <h2 className="mb-1 mt-4 text-[16px] font-bold text-[#263449]">لا توجد رسائل حالياً</h2>
          <p className="m-0 max-w-[420px] text-[12px] leading-6 text-[#94A3B8]">ستظهر هنا الرسائل والمراسلات المتعلقة بمتابعة التدريب عند توفرها.</p>
        </section>
      </div>
    </AdminPageLayout>
  );
}
