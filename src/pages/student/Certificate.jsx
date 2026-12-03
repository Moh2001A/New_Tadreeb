
import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  Award,
  CheckCircle2,
  Clock3,
  Download,
  GraduationCap,
  Info,
  LockKeyhole,
  Printer,
} from "lucide-react";

import Header from "../../components/student/Header";
import Sidebar from "../../components/student/Sidebar";
import { getCurrentUser } from "../../api/auth";

// بيانات تجريبية - تستبدل لاحقاً ببيانات Backend
// const trainingProgress = {
//   organization: "شركة التقنية الحديثة",
//   major: "برمجيات وقواعد بيانات",
//   studentName: "أمل أحمد ضياء أبو زيد",

//   completedHours: 120,
//   requiredHours: 150,

//   weeklyReports: 3,
//   requiredReports: 3,

//   supervisorEvaluationCompleted: false,
//   trainingCompleted: false,

//   completionDate: "2027/02/15",
// };
const trainingProgress = {
  completedHours: 150,
  requiredHours: 150,
  weeklyReports: 3,
  requiredReports: 3,
  supervisorEvaluationCompleted: true,
  trainingCompleted: true,
};

export default function Certificate() {
  const navigate = useNavigate();
  const user = getCurrentUser();

  const progress = trainingProgress;

  const isCertificateReady = useMemo(() => {
    return (
      progress.completedHours >= progress.requiredHours &&
      progress.weeklyReports >= progress.requiredReports &&
      progress.supervisorEvaluationCompleted &&
      progress.trainingCompleted
    );
  }, [progress]);

  const percentage = Math.min(
    100,
    Math.round(
      (progress.completedHours / progress.requiredHours) * 100
    )
  );

  const studentName =
    user?.full_name ||
    user?.student_name ||
    progress.studentName;

  const remainingHours = Math.max(
    0,
    progress.requiredHours - progress.completedHours
  );

  const requirements = [
    {
      label: `تقديم ${progress.requiredReports} تقارير أسبوعية على الأقل`,
      completed:
        progress.weeklyReports >= progress.requiredReports,
    },
    {
      label: `إكمال ${progress.requiredHours} ساعة تدريب (متبقي ${remainingHours} ساعة)`,
      completed:
        progress.completedHours >= progress.requiredHours,
    },
    {
      label: "تقييم المشرف",
      completed: progress.supervisorEvaluationCompleted,
    },
    {
      label: "إنهاء التدريب",
      completed: progress.trainingCompleted,
    },
  ];

  const handleDownload = () => {
    if (!isCertificateReady) return;
    window.print();
  };

  const handlePrint = () => {
    if (!isCertificateReady) return;
    window.print();
  };

  return (
    <div
      dir="rtl"
      className="flex h-dvh w-full overflow-hidden bg-[#F8FAFC] font-['Cairo'] text-[#1E293B]"
    >
      <Sidebar />

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <div className="shrink-0">
          <Header />
        </div>

        <main className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-4 pb-8 pt-5 sm:px-6 xl:px-10">
          <div className="mx-auto w-full max-w-[1080px]">

            {/* Breadcrumb */}
            <nav className="flex items-center gap-2 text-[12px] text-[#64748B]">
              <button
                onClick={() => navigate("/student/dashboard")}
                className="transition hover:text-[#103B9B]"
              >
                الرئيسية
              </button>
              <span>›</span>
              <span>الشهادة</span>
            </nav>

            {/* Page heading */}
            <header className="mt-7 mb-6 text-right">
              <h1 className="text-[26px] font-bold text-[#172338] sm:text-[29px]">
                الشهادة
              </h1>

              <p className="mt-4 text-[13px] leading-6 text-[#64748B]">
                شهادة إنجاز التدريب الميداني الصادرة عن جهة التدريب
              </p>
            </header>

            {!isCertificateReady ? (

              /* ===============================
                 الحالة الأولى: غير مكتمل
              =============================== */

              <section className="rounded-[13px] border border-[#E0E5EC] bg-white p-5 shadow-sm sm:p-6">

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="text-[18px] font-bold text-[#263244]">
                    شهادة إنجاز التدريب
                  </h2>

                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F1F5F9] px-3 py-1.5 text-[11px] font-semibold text-[#64748B]">
                    <LockKeyhole size={14} />
                    غير متاحة بعد
                  </span>
                </div>

                {/* Hours progress */}
                <div className="mt-7">
                  <div className="mb-3 flex items-center justify-between gap-3 text-[13px]">
                    <span className="font-semibold text-[#263244]">
                      الساعات المنجزة
                    </span>

                    <span className="font-bold text-[#263244]" dir="ltr">
                      {progress.completedHours} / {progress.requiredHours} ساعة
                    </span>
                  </div>

                  <div
                    className="h-[9px] w-full overflow-hidden rounded-full bg-[#EDF1F5]"
                    role="progressbar"
                    aria-valuenow={percentage}
                    aria-valuemin={0}
                    aria-valuemax={100}
                  >
                    <div
                      className="h-full rounded-full bg-[#103B9B] transition-all duration-500"
                      style={{ width: `${percentage}%` }}
                    />
                  </div>

                  <p className="mt-2 text-left text-[11px] text-[#64748B]" dir="rtl">
                    نسبة الإنجاز: {percentage}%
                  </p>
                </div>

                {/* Requirements */}
                <div className="mt-5 space-y-4">
                  {requirements.map((item, index) => (
                    <div
                      key={index}
                      className="flex items-center gap-3 text-[13px] text-[#475569]"
                    >
                      {item.completed ? (
                        <CheckCircle2
                          size={21}
                          className="shrink-0 text-[#07845B]"
                        />
                      ) : (
                        <Clock3
                          size={21}
                          className="shrink-0 text-[#B7791F]"
                        />
                      )}

                      <span>{item.label}</span>
                    </div>
                  ))}
                </div>

                {/* Information */}
                <div className="mt-6 flex items-center gap-3 rounded-[11px] border border-[#D8DDF5] bg-[#F0F2FF] px-4 py-4 text-[#244A9B]">
                  <Info size={19} className="shrink-0" />

                  <p className="text-[12px] leading-6">
                    تصبح الشهادة متاحة للتحميل فور استكمال جميع الشروط أعلاه.
                  </p>
                </div>

                {/* Disabled download */}
                <div className="mt-4 flex justify-end">
                  <button
                    disabled
                    className="inline-flex h-[44px] cursor-not-allowed items-center gap-2 rounded-[10px] bg-[#8299C7] px-6 text-[13px] font-semibold text-white opacity-90"
                  >
                    <Award size={17} />
                    تحميل الشهادة
                  </button>
                </div>

              </section>

            ) : (

              /* ===============================
                 الحالة الثانية: مكتمل
              =============================== */

              <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">

                {/* Certificate preview */}
                <section
                  id="certificate-print"
                  className="relative overflow-hidden rounded-[13px] border-2 border-[#103B9B] bg-white px-5 py-9 text-center shadow-sm sm:px-9 sm:py-10"
                >
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-[0.035]">
                    <GraduationCap size={300} />
                  </div>

                  <div className="relative z-10">

                    <div className="mx-auto flex h-[76px] w-[76px] items-center justify-center rounded-full bg-[#103B9B] text-white">
                      <GraduationCap size={43} />
                    </div>

                    <p className="mt-5 text-[13px] text-[#64748B]">
                      جامعة الأزهر - كلية الدراسات المتوسطة
                    </p>

                    <h2 className="mt-7 text-[25px] font-bold leading-relaxed text-[#103B9B] sm:text-[31px]">
                      شهادة إنجاز التدريب الميداني
                    </h2>

                    <p className="mt-6 text-[14px] leading-8 text-[#475569]">
                      تشهد{" "}
                      <strong className="text-[#103B9B]">
                        {progress.organization}
                      </strong>
                      {" "}أن الطالبة
                    </p>

                    <h3 className="mt-2 text-[22px] font-bold text-[#103B9B] sm:text-[27px]">
                      {studentName}
                    </h3>

                    <p className="mx-auto mt-5 max-w-[560px] text-[14px] leading-8 text-[#475569]">
                      قد أنجزت {progress.requiredHours} ساعة في تدريب
                      {" "}
                      <strong className="text-[#103B9B]">
                        {progress.major}
                      </strong>
                      {" "}لدى جهة التدريب، واستوفت جميع متطلبات التدريب الميداني.
                    </p>

                    <div className="mt-12 grid grid-cols-2 gap-5 text-[12px] text-[#64748B]">
                      <div>
                        <p>ختم جهة التدريب</p>
                        <p className="mt-6 text-[#94A3B8]">
                          __________________
                        </p>
                      </div>

                      <div>
                        <p>تاريخ إصدار الشهادة</p>
                        <p className="mt-6 font-semibold text-[#263244]" dir="ltr">
                          {progress.completionDate}
                        </p>
                      </div>
                    </div>

                  </div>
                </section>

                {/* Certificate actions */}
                <aside className="rounded-[13px] border border-[#E0E5EC] bg-white p-5">

                  <h3 className="text-[17px] font-bold text-[#263244]">
                    حالة الشهادة
                  </h3>

                  <span className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#DDF7EA] px-3 py-2 text-[12px] font-semibold text-[#087B50]">
                    <CheckCircle2 size={16} />
                    جاهزة للتحميل
                  </span>

                  <p className="mt-4 text-[12px] leading-7 text-[#64748B]">
                    أُصدرت الشهادة بعد إتمام التدريب واعتماد جميع المتطلبات.
                  </p>

                  <button
                    onClick={handleDownload}
                    className="mt-5 flex h-[44px] w-full items-center justify-center gap-2 rounded-[10px] bg-[#103B9B] text-[13px] font-semibold text-white transition hover:bg-[#0B3286]"
                  >
                    <Download size={17} />
                    تحميل PDF
                  </button>

                  <button
                    onClick={handlePrint}
                    className="mt-3 flex h-[44px] w-full items-center justify-center gap-2 rounded-[10px] border border-[#103B9B] bg-white text-[13px] font-semibold text-[#103B9B] transition hover:bg-[#F0F4FF]"
                  >
                    <Printer size={17} />
                    طباعة
                  </button>

                </aside>
              </div>
            )}

          </div>
        </main>
      </div>

      {/* Print styling */}
      <style>{`
        @media print {
          @page {
            size: A4 landscape;
            margin: 12mm;
          }

          body {
            background: white !important;
          }

          body * {
            visibility: hidden !important;
          }

          #certificate-print,
          #certificate-print * {
            visibility: visible !important;
          }

          #certificate-print {
            position: absolute !important;
            top: 0 !important;
            right: 0 !important;
            width: 100% !important;
            border: 2px solid #103B9B !important;
            box-shadow: none !important;
            print-color-adjust: exact;
            -webkit-print-color-adjust: exact;
          }
        }
      `}</style>
    </div>
  );
}
