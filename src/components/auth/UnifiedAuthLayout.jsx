
import { Link } from "react-router-dom";
import {
  ArrowRight,
  BriefcaseBusiness,
  CheckCircle2,
  Users,
} from "lucide-react";
import AcademicFooter from "../../components/shared/AcademicFooter";

const portals = [
  { id: "student", label: "الطالب", to: "/student/login" },
  { id: "supervisor", label: "المشرف", to: "/admin/login" },
  { id: "provider", label: "جهة التدريب", to: "/training-provider/login" },
];

const featureItems = [
  { icon: CheckCircle2, text: "متابعة مستمرة للمتدربين" },
  { icon: BriefcaseBusiness, text: "فرص تدريبية متنوعة" },
  { icon: Users, text: "إدارة ومتابعة التدريب" },
];

export default function UnifiedAuthLayout({
  activeRole,
  subtitle = "اختر دورك ثم أدخل بياناتك للمتابعة",
  children,
}) {
  return (
    <main
      dir="rtl"
      className="min-h-dvh w-full bg-white font-['Cairo'] text-[#172338]"
    >
      <div
        dir="ltr"
        className="grid min-h-dvh w-full lg:h-dvh lg:min-h-0 lg:grid-cols-2 lg:overflow-hidden"
      >

        {/* LEFT: BRAND */}
        <section
          dir="rtl"
          className="relative hidden min-h-0 flex-col items-center justify-center overflow-hidden bg-[#103B9B] px-8 text-white lg:flex"
        >
          <div className="flex -translate-y-5 flex-col items-center text-center">
            <img
              src="/logo.svg"
              alt="شعار بوابة التدريب الميداني"
              className="h-[116px] w-[116px] object-contain"
            />

            <h2 className="mt-5 text-[30px] font-bold xl:text-[34px]">
              بوابة التدريب الميداني
            </h2>

            <p className="mt-2 text-[17px] font-medium xl:text-[19px]">
              كلية الدراسات المتوسطة - الأزهر
            </p>

            <p className="mt-3 text-[14px] text-white/85">
              "معاً نحو مستقبل مهني أفضل"
            </p>
          </div>

          <div className="absolute inset-x-10 bottom-7 border-t border-white/20 pt-5 xl:inset-x-12">
            <div className="grid grid-cols-3 gap-3">
              {featureItems.map(({ icon: Icon, text }) => (
                <div
                  key={text}
                  className="flex flex-col items-center gap-2 text-center"
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10">
                    <Icon size={21} strokeWidth={1.8} />
                  </span>

                  <span className="text-[10px] leading-5 text-white/95 xl:text-[11px]">
                    {text}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* RIGHT: LOGIN FORM */}
        <section
          dir="rtl"
          className="relative flex min-h-dvh min-w-0 flex-col bg-white lg:h-dvh lg:min-h-0 lg:overflow-hidden"
        >
          <Link
            to="/"
            aria-label="العودة إلى الصفحة الرئيسية"
            title="العودة إلى الصفحة الرئيسية"
            className="group absolute right-5 top-2 z-10 inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#E0E7F2] bg-white text-[#103B9B] transition-all hover:border-[#B9C9E8] hover:bg-[#F0F3F9] hover:shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#103B9B] sm:right-8 lg:right-10 lg:top-4 xl:right-16"
          >
            <ArrowRight size={21} strokeWidth={2} aria-hidden="true" className="transition-transform motion-safe:group-hover:translate-x-0.5" />
          </Link>
          <div
            className="
              flex min-h-0 flex-1
              justify-center
              overflow-y-auto
              px-5 pb-8 pt-8
              sm:px-8 sm:pt-10
              lg:px-10 lg:pt-[12vh] lg:pb-8
              xl:px-16
            "
          >
            <div className="w-full max-w-[480px]">

              {/* MOBILE LOGO */}
              <div className="mb-6 flex flex-col items-center text-center lg:hidden">
                <img
                  src="/logo-colored.svg"
                  alt="شعار بوابة التدريب الميداني"
                  className="h-[76px] w-[76px] object-contain"
                />

                <h2 className="mt-2 text-lg font-bold text-[#103B9B]">
                  بوابة التدريب الميداني
                </h2>

                <p className="mt-1 text-xs text-[#64748B]">
                  كلية الدراسات المتوسطة - الأزهر
                </p>
              </div>

              {/* FIXED TITLE POSITION */}
              <header className="mb-5 min-h-[82px] text-right">
                <h1 className="text-[28px] font-bold leading-tight text-[#172338] sm:text-[30px]">
                  مرحباً بك مجدداً
                </h1>

                <p className="mt-2 min-h-[24px] text-[13px] leading-6 text-[#64748B]">
                  {subtitle}
                </p>
              </header>

              {/* FIXED ROLE NAVIGATION */}
              <nav
                aria-label="اختيار بوابة الدخول"
                className="mb-5 grid h-[50px] grid-cols-3 gap-1 rounded-[9px] bg-[#F0F3F9] p-1"
              >
                {portals.map((portal) => (
                  <Link
                    key={portal.id}
                    to={portal.to}
                    aria-current={
                      activeRole === portal.id ? "page" : undefined
                    }
                    className={`
                      flex h-[42px] items-center justify-center
                      rounded-[7px] px-2
                      text-[12px] font-semibold
                      transition sm:text-[13px]
                      ${
                        activeRole === portal.id
                          ? "bg-[#103B9B] text-white shadow-sm"
                          : "text-[#475569] hover:bg-white hover:text-[#103B9B]"
                      }
                    `}
                  >
                    {portal.label}
                  </Link>
                ))}
              </nav>

              {/* ROLE FORM */}
              {children}

            </div>
          </div>

          <footer className="shrink-0 px-4 pb-3 text-center text-[10px] leading-5 text-[#94A3B8] sm:text-[11px]">
            <AcademicFooter audience="provider" compact />
          </footer>
        </section>
      </div>
    </main>
  );
}
