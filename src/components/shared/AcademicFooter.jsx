import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { BookOpen, Download, Headset, Mail, MapPin, Phone, X } from "lucide-react";

// TODO (Backend/University): Replace with approved contacts and role-specific official guides.
const CONTACT = {
  email: "training@alzahar.edu.ps",
  phone: "08 282 0100",
  hours: "الأحد - الخميس، 8:00 ص - 3:00 م",
};

const ROLE_GUIDES = {
  student: {
    title: "دليل الطالب للتدريب الميداني",
    description:
      "يشرح الدليل خطوات التقديم لفرص التدريب، ومتابعة الطلبات، وتسجيل الحضور والسجلات، ومتطلبات إنهاء التدريب.",
  },
  admin: {
    title: "دليل المشرف الأكاديمي للتدريب الميداني",
    description: "يشرح الدليل آلية مراجعة الطلبات، ومتابعة الطلاب والجهات، وتقييم التدريب واعتماد إنهائه.",
  },
  provider: {
    title: "دليل الجهة للتدريب الميداني",
    description: "يشرح الدليل خطوات استقبال المتدربين ومتابعتهم وتقييمهم، ومواعيد التسليم المعتمدة لدى الكلية.",
  },
};

// Contacts shown on the public (blue) footer of the home page.
const PUBLIC_CONTACT = {
  address: "غزة - شارع جمال عبد الناصر",
  phone: "+970 8 2641895",
  email: "Cis@Alazhar.Edu.Ps",
};

export default function AcademicFooter({ audience = "student", compact = false, variant = "portal" }) {
  const [active, setActive] = useState(null);
  const guide = ROLE_GUIDES[audience] || ROLE_GUIDES.student;

  useEffect(() => {
    if (!active) return undefined;
    const onKeyDown = (event) => {
      if (event.key === "Escape") setActive(null);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [active]);

  const dialog = active
    ? createPortal(
        <div
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-[#0F172A]/45 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setActive(null);
          }}
        >
          <div
            dir="rtl"
            role="dialog"
            aria-modal="true"
            aria-labelledby="academic-footer-dialog-title"
            className="relative max-h-[calc(100dvh-32px)] w-full max-w-[520px] overflow-y-auto rounded-xl bg-white p-7 text-right font-['Cairo'] text-[#172033] shadow-2xl sm:p-9"
          >
            <button
              type="button"
              aria-label="إغلاق النافذة"
              onClick={() => setActive(null)}
              className="absolute left-4 top-4 rounded-lg p-1.5 text-[#64748B] hover:bg-[#F1F5F9]"
            >
              <X size={18} />
            </button>
            <span className="mb-5 flex h-[56px] w-[56px] items-center justify-center rounded-full bg-[#E7EDF8] text-[#103B9B]">
              {active === "guide" ? <BookOpen size={27} strokeWidth={1.8} /> : <Headset size={27} strokeWidth={1.8} />}
            </span>

            {active === "guide" ? (
              <>
                <h2 id="academic-footer-dialog-title" className="text-[20px] font-bold">
                  {guide.title}
                </h2>
                <p className="mt-3 text-[14px] leading-8 text-[#64748B]">{guide.description}</p>
                <div className="mt-7 flex flex-wrap justify-center gap-3">
                  {/* TODO (University): Add the university-approved PDF to public/ and enable download. */}
                  <button
                    type="button"
                    disabled
                    title="ملف الدليل الرسمي غير مرفق بعد"
                    className="flex h-[44px] cursor-not-allowed items-center gap-2 rounded-lg bg-[#103B9B] px-5 text-[13px] font-semibold text-white opacity-60"
                  >
                    <Download size={17} /> تحميل الدليل (PDF)
                  </button>
                  <button
                    type="button"
                    onClick={() => setActive(null)}
                    className="h-[44px] rounded-lg border border-[#E0E7F2] px-5 text-[13px]"
                  >
                    إغلاق
                  </button>
                </div>
                <p className="mt-3 text-[11px] text-[#64748B]">سيُفعّل التحميل بعد إضافة الدليل الرسمي المعتمد.</p>
              </>
            ) : (
              <>
                <h2 id="academic-footer-dialog-title" className="text-[20px] font-bold">
                  الدعم الفني والأكاديمي
                </h2>
                <p className="mt-3 text-[14px] leading-8 text-[#64748B]">
                  لأي استفسار تواصل مع مكتب التدريب الميداني في الكلية.
                </p>
                <dl className="mt-5 space-y-4 text-[13px]">
                  <div>
                    <dt className="text-[#64748B]">البريد الإلكتروني</dt>
                    <dd dir="ltr" className="mt-1 text-right font-semibold">
                      {CONTACT.email}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#64748B]">الهاتف</dt>
                    <dd dir="ltr" className="mt-1 text-right font-semibold">
                      {CONTACT.phone}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#64748B]">ساعات العمل</dt>
                    <dd className="mt-1 font-semibold">{CONTACT.hours}</dd>
                  </div>
                </dl>
                <div className="mt-7 flex justify-center">
                  <button
                    type="button"
                    onClick={() => setActive(null)}
                    className="h-[44px] rounded-lg border border-[#E0E7F2] px-5 text-[13px]"
                  >
                    إغلاق
                  </button>
                </div>
              </>
            )}
          </div>
        </div>,
        document.body,
      )
    : null;

  if (variant === "public") {
    // Home page: blue band — name, contacts and copyright on one row, then the guide/support links.
    // On phones everything is centred and stacked.
    return (
      <>
        <footer dir="rtl" className="bg-[#103B9B] font-['Cairo'] text-white">
          <div className="mx-auto max-w-[1080px] px-5 py-6 md:py-7">
            <div className="flex flex-col items-center gap-4 text-center md:flex-row md:justify-between md:gap-6 md:text-right">
              <div>
                <b className="block text-[15px] leading-6">بوابة التدريب الميداني</b>
                <span className="mt-1 block text-[12px] text-[#9FD2FF]">
                  كلية الدراسات المتوسطة - جامعة الأزهر - غزة
                </span>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-2 text-[12px] text-white">
                <span className="inline-flex items-center gap-2">
                  <MapPin size={15} strokeWidth={1.8} aria-hidden="true" />
                  {PUBLIC_CONTACT.address}
                </span>
                <span className="inline-flex items-center gap-2">
                  <Phone size={15} strokeWidth={1.8} aria-hidden="true" />
                  <span dir="ltr">{PUBLIC_CONTACT.phone}</span>
                </span>
                <span className="inline-flex items-center gap-2">
                  <Mail size={15} strokeWidth={1.8} aria-hidden="true" />
                  <span dir="ltr">{PUBLIC_CONTACT.email}</span>
                </span>
              </div>
              <span className="text-[12px] text-white">جميع الحقوق محفوظة © {new Date().getFullYear()}</span>
            </div>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 border-t border-white/15 pt-5 text-[12px] text-[#9FD2FF] md:justify-start">
              <button type="button" onClick={() => setActive("guide")} className="hover:text-white hover:underline">
                {guide.title}
              </button>
              <span aria-hidden="true" className="h-1 w-1 bg-white/40" />
              <button type="button" onClick={() => setActive("support")} className="hover:text-white hover:underline">
                الدعم الفني والأكاديمي
              </button>
            </div>
          </div>
        </footer>
        {dialog}
      </>
    );
  }

  return (
    <>
      <footer
        dir="rtl"
        className={
          compact
            ? "my-2 flex w-full items-center justify-center px-2 text-center text-[11px] leading-5 text-[#64748B] [container-type:inline-size]"
            : audience === "student"
              ? "mx-auto mt-auto flex w-full max-w-[1240px] flex-wrap items-center justify-between gap-3 pt-8 pb-3 text-[11px] leading-5 text-[#64748B]"
              : "mt-auto flex flex-wrap items-center justify-between gap-3 pt-8 pb-3 text-[11px] leading-5 text-[#64748B]"
        }
      >
        {/* Compact (login pages): always one line; the text shrinks with the footer's width instead of wrapping. */}
        <span className={compact ? "whitespace-nowrap text-[length:clamp(7px,calc(100cqw/32.5),11px)]" : undefined}>
          جميع الحقوق محفوظة © {new Date().getFullYear()} كلية الدراسات المتوسطة - جامعة الأزهر - غزة
        </span>

        {!compact && (
          <div className="flex flex-wrap items-center gap-3 text-[#103B9B]">
            <button type="button" onClick={() => setActive("guide")} className="hover:underline">
              {guide.title}
            </button>
            <span aria-hidden="true">•</span>
            <button type="button" onClick={() => setActive("support")} className="hover:underline">
              الدعم الفني والأكاديمي
            </button>
          </div>
        )}
      </footer>
      {!compact && dialog}
    </>
  );
}
