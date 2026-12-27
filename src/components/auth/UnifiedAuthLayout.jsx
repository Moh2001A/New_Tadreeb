import { Link } from "react-router-dom";
import { ArrowRight, BriefcaseBusiness, CheckCircle2, Users } from "lucide-react";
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
  mode = "login",
  // Short pages: the content sits in the middle of the screen's height on computers.
  centered = false,
}) {
  return (
    <main
      dir="rtl"
      className={`min-h-dvh w-full lg:h-dvh lg:overflow-hidden bg-white font-['Cairo'] text-[#172338] ${mode === "register" ? "h-dvh overflow-hidden" : ""}`}
    >
      <div
        dir="ltr"
        className={`grid w-full lg:h-dvh lg:min-h-0 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:overflow-hidden ${mode === "register" ? "h-full min-h-0 grid-rows-[minmax(0,1fr)] overflow-hidden" : "min-h-dvh"}`}
      >
        {/* LEFT: BRAND */}
        <section
          dir="rtl"
          className="hidden min-h-0 min-w-0 grid-rows-[minmax(0,1fr)_auto] overflow-hidden bg-[#103B9B] px-8 text-white lg:grid"
        >
          <div className="flex min-h-0 flex-col items-center justify-center text-center">
            <img
              src="/logo.svg"
              alt="شعار بوابة التدريب الميداني"
              className="h-[clamp(76px,20dvh,140px)] w-[clamp(76px,20dvh,140px)] shrink-0 object-contain"
            />

            <h2 className="mt-5 text-[28px] font-bold xl:text-[32px]">بوابة التدريب الميداني</h2>

            <p className="mt-2 text-[18px] font-medium xl:text-[18px]">كلية الدراسات المتوسطة - الأزهر</p>

            <p className="mt-3 text-[14px] text-white/85">"معاً نحو مستقبل مهني أفضل"</p>
          </div>

          <div className="mx-2 mb-7 border-t border-white/20 pt-5 xl:mx-4">
            <div className="grid grid-cols-3 gap-3">
              {featureItems.map(({ icon: Icon, text }) => (
                <div key={text} className="flex flex-col items-center gap-2 text-center">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10">
                    <Icon size={21} strokeWidth={1.8} />
                  </span>

                  <span className="text-[11px] leading-5 text-white/95 xl:text-[11px]">{text}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* RIGHT: LOGIN FORM */}
        <section
          dir="rtl"
          className={`relative flex min-w-0 flex-col bg-white lg:h-dvh lg:min-h-0 lg:overflow-hidden ${mode === "register" ? "h-full min-h-0 overflow-hidden" : "min-h-dvh"}`}
        >
          <div
            dir="ltr"
            className={`${centered ? "lg:flex lg:flex-col" : ""} min-h-0 flex-1 overflow-x-hidden overflow-y-auto px-5 pb-8 sm:px-8 lg:px-10 xl:px-16 ${mode === "register" ? "overscroll-y-contain pt-6 lg:pt-8" : "lg:overscroll-y-contain pt-5 sm:pt-6 lg:pt-[7vh]"}`}
            style={{
              scrollbarGutter: "stable both-edges",
              ...(mode === "register" ? { touchAction: "pan-y", WebkitOverflowScrolling: "touch" } : {}),
            }}
          >
            <div
              dir="rtl"
              className={`mx-auto w-full ${centered ? "lg:my-auto" : ""} ${mode === "register" ? "max-w-[560px]" : "max-w-[480px]"}`}
            >
              {/* Back to the home page: inside the form column so it lines up with the title and fields. */}
              {mode === "login" && (
                <Link
                  to="/"
                  aria-label="العودة إلى الصفحة الرئيسية"
                  title="العودة إلى الصفحة الرئيسية"
                  className="group mb-5 inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#E0E7F2] bg-white text-[#103B9B] transition-all hover:border-[#B9C9E8] hover:bg-[#F0F3F9] hover:shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#103B9B]"
                >
                  <ArrowRight
                    size={21}
                    strokeWidth={2}
                    aria-hidden="true"
                    className="transition-transform motion-safe:group-hover:translate-x-0.5"
                  />
                </Link>
              )}
              {/* MOBILE LOGO */}
              <div className="mb-6 flex flex-col items-center text-center lg:hidden">
                <img
                  src="/logo-colored.svg"
                  alt="شعار بوابة التدريب الميداني"
                  className="h-[76px] w-[76px] object-contain"
                />

                <h2 className="mt-2 text-lg font-bold text-[#103B9B]">بوابة التدريب الميداني</h2>

                <p className="mt-1 text-xs text-[#64748B]">كلية الدراسات المتوسطة - الأزهر</p>
              </div>

              {/* FIXED TITLE POSITION */}
              {mode === "login" && (
                <>
                  <header className="mb-5 min-h-[82px] text-right">
                    <h1 className="text-[28px] font-bold leading-tight text-[#172338] sm:text-[28px]">
                      مرحباً بك مجدداً
                    </h1>

                    <p className="mt-2 min-h-[24px] text-[13px] leading-6 text-[#64748B]">{subtitle}</p>
                  </header>

                  {/* FIXED ROLE NAVIGATION */}
                  <nav
                    aria-label="اختيار بوابة الدخول"
                    className="mb-5 grid h-[50px] grid-cols-3 gap-1 rounded-lg bg-[#F0F3F9] p-1"
                  >
                    {portals.map((portal) => (
                      <Link
                        key={portal.id}
                        to={portal.to}
                        aria-current={activeRole === portal.id ? "page" : undefined}
                        className={`
                      flex h-[42px] items-center justify-center
                      rounded-lg px-2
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
                </>
              )}

              {/* ROLE FORM */}
              {children}
            </div>
          </div>

          <div className="shrink-0 px-4 pb-3 text-center text-[11px] leading-5 text-[#94A3B8] sm:text-[11px]">
            <AcademicFooter audience="provider" compact />
          </div>
        </section>
      </div>
    </main>
  );
}
