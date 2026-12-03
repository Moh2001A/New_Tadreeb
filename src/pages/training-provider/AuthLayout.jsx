import { Link } from "react-router-dom";
import { BriefcaseBusiness, CheckCircle2, Users } from "lucide-react";
import AcademicFooter from "../../components/shared/AcademicFooter";

const portals = [
  { id: "student", label: "الطالب", to: "/student/login" },
  { id: "supervisor", label: "المشرف", to: "/admin/login" },
  { id: "provider", label: "جهة التدريب", to: "/training-provider/login" },
];

export default function AuthLayout({ children }) {
  return (
    <main dir="rtl" className="min-h-dvh w-full bg-white font-['Cairo'] text-[#1E293B]">
      <div dir="ltr" className="grid min-h-dvh w-full lg:h-dvh lg:min-h-0 lg:grid-cols-2 lg:overflow-hidden">
        <section dir="rtl" className="relative hidden min-h-0 flex-col items-center justify-center overflow-hidden bg-[#09379A] px-8 text-white lg:flex">
          <div className="flex -translate-y-5 flex-col items-center text-center">
            <img src="/logo.svg" alt="شعار بوابة التدريب الميداني" className="h-[116px] w-[116px] object-contain" />
            <h2 className="mt-5 text-[30px] font-bold xl:text-[33px]">بوابة التدريب الميداني</h2>
            <p className="mt-2 text-[17px] font-medium xl:text-[19px]">كلية الدراسات المتوسطة - الأزهر</p>
            <p className="mt-3 text-[14px] text-white/85">"معاً نحو مستقبل مهني أفضل"</p>
          </div>
          <div className="absolute inset-x-10 bottom-7 border-t border-white/20 pt-5 xl:inset-x-12">
            <div className="grid grid-cols-3 gap-3">
              <Feature icon={<CheckCircle2 size={22}/>} text="متابعة مستمرة للمتدربين"/>
              <Feature icon={<BriefcaseBusiness size={22}/>} text="فرص تدريبية متنوعة"/>
              <Feature icon={<Users size={22}/>} text="إدارة ومتابعة التدريب"/>
            </div>
          </div>
        </section>

        <section dir="rtl" className="flex min-h-dvh min-w-0 flex-col bg-white lg:h-dvh lg:min-h-0 lg:overflow-hidden">
          <main className="flex min-h-0 flex-1 items-center justify-center overflow-y-auto px-5 py-6 sm:px-8 lg:px-10 lg:py-4 xl:px-14">
            <div className="w-full max-w-[500px]">
              <div className="mb-4 flex flex-col items-center text-center lg:hidden">
                <img src="/logo-colored.svg" alt="شعار بوابة التدريب الميداني" className="h-[76px] w-[76px] object-contain"/>
                <h2 className="mt-2 text-lg font-bold text-[#09379A]">بوابة التدريب الميداني</h2>
                <p className="mt-1 text-xs text-[#64748B]">كلية الدراسات المتوسطة - الأزهر</p>
              </div>
              <nav aria-label="اختيار بوابة الدخول" className="mb-5 grid grid-cols-3 gap-1 rounded-[9px] bg-[#F0F3F9] p-1">
                {portals.map(portal => (
                  <Link key={portal.id} to={portal.to} className={`flex h-10 items-center justify-center rounded-[7px] px-2 text-[12px] font-semibold transition sm:text-[13px] ${portal.id === "provider" ? "bg-[#09379A] text-white shadow-sm" : "text-[#475569] hover:bg-white hover:text-[#09379A]"}`}>
                    {portal.label}
                  </Link>
                ))}
              </nav>
              {children}
            </div>
          </main>
          <footer className="shrink-0 px-4 pb-3 text-center text-[10px] leading-5 text-[#94A3B8] sm:text-[11px]">
            <AcademicFooter audience="provider" compact />
          </footer>
        </section>
      </div>
    </main>
  );
}

function Feature({ icon, text }) {
  return (
    <div className="flex min-w-0 flex-col items-center gap-2 text-center">
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-white">{icon}</div>
      <p className="m-0 text-[10px] font-medium leading-5 text-white/95 xl:text-[11px]">{text}</p>
    </div>
  );
}
