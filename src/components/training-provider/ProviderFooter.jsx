import { useEffect, useState } from "react";
import { BookOpen, Headset, Download, X } from "lucide-react";

const helpEmail = "training@alzahar.edu.ps";

export default function ProviderFooter() {
  const [active, setActive] = useState(null);

  useEffect(() => {
    if (!active) return;
    const onKeyDown = (event) => {
      if (event.key === "Escape") setActive(null);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [active]);

  return (
    <>
      <footer className="mt-9 flex flex-wrap items-center justify-between gap-3 text-[11px] text-[#64748B]">
        <span>جميع الحقوق محفوظة © 2025 كلية الدراسات المتوسطة - جامعة الأزهر - غزة</span>
        <div className="flex flex-wrap items-center gap-3 text-[#09379A]">
          <button type="button" onClick={() => setActive("guide")} className="hover:underline">دليل الجهة للتدريب الميداني</button>
          <span aria-hidden="true">•</span>
          <button type="button" onClick={() => setActive("support")} className="hover:underline">الدعم الفني والأكاديمي</button>
        </div>
      </footer>

      {active && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#0F172A]/45 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) setActive(null); }}>
          <div dir="rtl" role="dialog" aria-modal="true" aria-labelledby="provider-help-title" className="relative w-full max-w-[520px] rounded-[14px] bg-white p-7 text-right font-['Cairo'] text-[#17233B] shadow-2xl sm:p-9">
            <button type="button" aria-label="إغلاق النافذة" onClick={() => setActive(null)} className="absolute left-4 top-4 rounded-lg p-1.5 text-[#64748B] hover:bg-[#F1F5F9]"><X size={18}/></button>
            <span className="mb-5 flex h-[56px] w-[56px] items-center justify-center rounded-full bg-[#E7EDF8] text-[#09379A]">
              {active === "guide" ? <BookOpen size={27} strokeWidth={1.8}/> : <Headset size={27} strokeWidth={1.8}/>}
            </span>
            {active === "guide" ? (
              <>
                <h2 id="provider-help-title" className="text-[22px] font-bold">دليل الجهة للتدريب الميداني</h2>
                <p className="mt-3 text-[14px] leading-8 text-[#64748B]">يشرح الدليل خطوات استقبال المتدربين ومتابعتهم وتقييمهم، ومواعيد التسليم المعتمدة لدى الكلية.</p>
                <div className="mt-7 flex flex-wrap gap-3">
                  <button type="button" disabled title="ملف الدليل غير مرفق بعد" className="flex h-[44px] items-center gap-2 rounded-[8px] bg-[#09379A] px-5 text-[13px] font-semibold text-white opacity-60 cursor-not-allowed"><Download size={17}/>تحميل الدليل (PDF)</button>
                  <button type="button" onClick={() => setActive(null)} className="h-[44px] rounded-[8px] border border-[#E0E7F2] px-5 text-[13px]">إغلاق</button>
                </div>
                <p className="mt-3 text-[11px] text-[#64748B]">سيُفعّل التحميل بعد إضافة ملف الدليل الرسمي.</p>
              </>
            ) : (
              <>
                <h2 id="provider-help-title" className="text-[22px] font-bold">الدعم الفني والأكاديمي</h2>
                <p className="mt-3 text-[14px] leading-8 text-[#64748B]">لأي استفسار تواصل مع مكتب التدريب الميداني في الكلية.</p>
                <dl className="mt-5 space-y-4 text-[13px]">
                  <div><dt className="text-[#64748B]">البريد الإلكتروني</dt><dd dir="ltr" className="mt-1 text-right font-semibold">{helpEmail}</dd></div>
                  <div><dt className="text-[#64748B]">الهاتف</dt><dd dir="ltr" className="mt-1 text-right font-semibold">08 282 0100</dd></div>
                  <div><dt className="text-[#64748B]">ساعات العمل</dt><dd className="mt-1 font-semibold">الأحد - الخميس، 8:00 ص - 3:00 م</dd></div>
                </dl>
                <div className="mt-7 flex justify-start"><button type="button" onClick={() => setActive(null)} className="h-[44px] rounded-[8px] border border-[#E0E7F2] px-5 text-[13px]">إغلاق</button></div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
