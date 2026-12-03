import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useApi } from "../../api/useApi";
import { fetchMyApplications } from "../../api/student";
import Header from "../../components/student/Header";
import Sidebar from "../../components/student/Sidebar";
import AcademicFooter from "../../components/shared/AcademicFooter";
import {
  ArrowLeft, ArrowRight, Check, CheckCircle2, Clock3, FileText,
  Info, MapPin, X, AlertTriangle, Hourglass,
} from "lucide-react";

const ACCEPTED = ["accepted", "assigned", "in_training", "completed", "approved", "certified"];
const REJECTED = ["rejected", "withdrawn"];

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString("en-CA");
}

function Detail({ label, value }) {
  return (
    <div className="min-w-0 text-right">
      <p className="mb-1 text-[11px] text-[#94A3B8]">{label}</p>
      <p className="m-0 break-words text-[14px] font-bold text-[#263449]">{value || "—"}</p>
    </div>
  );
}

function Progress({ status }) {
  const rejected = REJECTED.includes(status);
  const accepted = ACCEPTED.includes(status);
  const steps = [
    { label: "تم التقديم", state: "done" },
    { label: "قيد المراجعة", state: "done" },
    { label: accepted ? "تم القبول" : rejected ? "مرفوض" : "القرار", state: accepted ? "accepted" : rejected ? "rejected" : "pending" },
  ];
  return (
    <div className="mb-5 flex items-start" dir="rtl">
      {steps.map((step, index) => (
        <div key={step.label} className={`relative flex flex-1 flex-col items-center ${index < 2 ? "after:absolute after:right-1/2 after:top-[15px] after:h-[2px] after:w-full after:bg-[#17449D]" : ""}`}>
          <span className={`relative z-[1] flex h-[32px] w-[32px] items-center justify-center rounded-full border-2 text-[12px] font-bold ${
            step.state === "accepted" ? "border-[#07865B] bg-[#07865B] text-white" :
            step.state === "rejected" ? "border-[#B91C1C] bg-[#B91C1C] text-white" :
            step.state === "done" ? "border-[#17449D] bg-[#17449D] text-white" :
            "border-[#CBD5E1] bg-white text-[#64748B]"
          }`}>
            {step.state === "done" || step.state === "accepted" ? <Check size={17} /> : step.state === "rejected" ? <X size={17} /> : "3"}
          </span>
          <span className={`mt-2 text-[12px] ${step.state === "pending" ? "text-[#64748B]" : "font-semibold text-[#334155]"}`}>{step.label}</span>
        </div>
      ))}
    </div>
  );
}

export default function Applications() {
  const navigate = useNavigate();
  const { data, loading, error } = useApi(fetchMyApplications, [], []);
  const applications = useMemo(() => Array.isArray(data) ? data : [], [data]);
  const application = applications[0] || null;
  const status = String(application?.backendStatus || "").toLowerCase();
  const accepted = ACCEPTED.includes(status);
  const rejected = REJECTED.includes(status);
  const pending = !!application && !accepted && !rejected;
  const submitted = application?.submittedAt || application?.date || application?.created_at;
  const startDate = application?.startDate || application?.placement?.start_date;
  const hours = application?.requiredHours || application?.hours || application?.placement?.required_hours || "120 ساعة";
  const reason = application?.statusReason || application?.reason || application?.note || "";

  return (
    <div dir="rtl" className="flex h-dvh w-full overflow-hidden bg-[#F8FAFC] font-['Cairo'] text-[#1E293B]">
      <Sidebar />
      <div className="flex h-dvh min-w-0 flex-1 flex-col overflow-hidden">
        <Header />
        <main className="min-h-0 flex-1 overflow-y-auto px-4 pb-8 pt-5 sm:px-6 lg:px-8 xl:px-[40px]">
          <div className="mx-auto w-full max-w-[1080px]">
            <nav className="mb-5 flex items-center gap-2 text-[12px] text-[#94A3B8]">
              <button onClick={() => navigate("/student/dashboard")} className="bg-transparent p-0 text-inherit">الرئيسية</button>
              <span>›</span><span className="font-semibold text-[#64748B]">طلبي</span>
            </nav>
            <header className="mb-6 text-right">
              <h1 className="m-0 text-[28px] font-bold leading-tight text-[#17233B]">طلبي</h1>
              <p className="mt-2 text-[14px] text-[#94A3B8]">تابع حالة طلب التدريب الحالي.</p>
            </header>

            {loading ? (
              <section className="rounded-xl border border-[#E2E8F0] bg-white p-10 text-center text-sm text-[#64748B]">جارٍ تحميل طلبك...</section>
            ) : error && !application ? (
              <section className="rounded-xl border border-[#E2E8F0] bg-white p-10 text-center">
                <AlertTriangle className="mx-auto mb-3 text-amber-600" size={30} />
                <h2 className="text-lg font-bold">تعذر تحميل الطلب</h2>
                <p className="mt-2 text-sm text-[#64748B]">يرجى تحديث الصفحة والمحاولة مرة أخرى.</p>
              </section>
            ) : !application ? (
              <>
                <section className="flex min-h-[360px] flex-col items-center justify-center rounded-[14px] border border-[#E2E8F0] bg-white px-5 py-12 text-center">
                  <span className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-[#EEF3FF] text-[#17449D]"><FileText size={24} /></span>
                  <h2 className="m-0 text-[20px] font-bold text-[#1E293B]">لم تقدّمي طلب تدريب بعد</h2>
                  <p className="mt-4 text-[14px] text-[#94A3B8]">ابدئي باختيار فرصة تناسب تخصصك، ثم أرسلي طلبك وتابعيه من هنا.</p>
                  <div className="mt-5 flex flex-wrap justify-center gap-3">
                    <button onClick={() => navigate("/student/opportunities")} className="rounded-lg bg-[#103B9B] px-5 py-3 text-sm font-bold text-white">استكشاف فرص التدريب</button>
                    <button onClick={() => navigate("/student/opportunities")} className="rounded-lg border border-[#D9E2EC] bg-white px-5 py-3 text-sm font-bold text-[#17449D]">اقتراح جهة تدريب</button>
                  </div>
                </section>
                <section className="mt-5 rounded-xl bg-[#EAF0FF] p-5 text-right">
                  <h3 className="mb-2 text-sm font-bold text-[#17449D]">طلب واحد في كل مرة</h3>
                  <p className="m-0 text-[13px] leading-7 text-[#52627B]">يمكنك التقديم على فرصة واحدة فقط حتى يصدر القرار بشأنها. إذا لم تجدي فرصة مناسبة، يمكنك اقتراح جهة تدريب.</p>
                </section>
              </>
            ) : (
              <section className="rounded-[14px] border border-[#E2E8F0] bg-white p-5 sm:p-6">
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                  <h2 className="m-0 text-[18px] font-bold text-[#202B3D]">{application.opportunityTitle || application.organizationName || "طلب التدريب"}</h2>
                  <span className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[12px] font-bold ${
                    accepted ? "bg-[#D1FAE5] text-[#087A52]" : rejected ? "bg-[#FEE2E2] text-[#B91C1C]" : "bg-[#FEF3C7] text-[#B7791F]"
                  }`}>
                    {accepted ? <Check size={14}/> : rejected ? <X size={14}/> : <Hourglass size={14}/>}
                    {accepted ? "مقبول" : rejected ? "مرفوض" : "قيد المراجعة"}
                  </span>
                </div>

                <Progress status={status} />

                {pending && (
                  <div className="mb-5 flex items-start gap-3 rounded-xl border border-[#D5D0F3] bg-[#F1F0FF] px-4 py-4 text-[#17449D]">
                    <Info className="mt-0.5 shrink-0" size={19}/>
                    <p className="m-0 text-[13px] leading-6">تتم مراجعة طلبك من جهة التدريب، وسيصلك إشعار فور صدور القرار.</p>
                  </div>
                )}
                {accepted && (
                  <div className="mb-5 flex items-start gap-3 rounded-xl border border-[#6EE7B7] bg-[#D1FAE5] px-4 py-4 text-[#087A52]">
                    <CheckCircle2 className="mt-0.5 shrink-0" size={19}/>
                    <div className="text-[13px] leading-6"><p className="m-0 font-bold">تهانينا، تم قبول طلبك</p><p className="m-0">تبدأ فترة التدريب بتاريخ {formatDate(startDate)}، تواصلي مع المشرف قبل اليوم الأول.</p></div>
                  </div>
                )}
                {rejected && (
                  <>
                    <div className="mb-4 flex items-start gap-3 rounded-xl border border-[#FCA5A5] bg-[#FEE2E2] px-4 py-4 text-[#B91C1C]">
                      <AlertTriangle className="mt-0.5 shrink-0" size={19}/>
                      <div className="text-[13px] leading-6"><p className="m-0 font-bold">لم يتم قبول طلبك</p><p className="m-0">سبب الرفض: {reason || "لم يتم توضيح سبب الرفض."}</p></div>
                    </div>
                    <div className="mb-5 flex items-start gap-3 rounded-xl border border-[#D5D0F3] bg-[#F1F0FF] px-4 py-4 text-[#17449D]">
                      <Info className="mt-0.5 shrink-0" size={19}/>
                      <p className="m-0 text-[13px] leading-6">يمكنك الآن التقديم على جهة تدريب أخرى.</p>
                    </div>
                  </>
                )}

                <div className="grid grid-cols-1 gap-x-8 gap-y-6 py-1 sm:grid-cols-3">
                  <Detail label="جهة التدريب" value={application.organizationName}/>
                  <Detail label="التخصص" value={application.specialization || "برمجيات وقواعد بيانات"}/>
                  <Detail label="ساعات التدريب" value={typeof hours === "number" ? `${hours} ساعة` : hours}/>
                  <Detail label="تاريخ التقديم" value={formatDate(submitted)}/>
                  <Detail label="بداية التدريب" value={startDate ? formatDate(startDate) : "تُحدد عند القبول"}/>
                  <Detail label="الموقع" value={application.location || "غزة - الرمال"}/>
                </div>

                <div className="mt-6 flex flex-wrap justify-start gap-3 border-t border-[#E2E8F0] pt-5">
                  {accepted && <button onClick={() => navigate(`/student/applications/${encodeURIComponent(application.id)}/accepted`)} className="inline-flex items-center gap-2 rounded-lg bg-[#103B9B] px-5 py-3 text-sm font-bold text-white">الانتقال إلى تدريبي <ArrowLeft size={16}/></button>}
                  {rejected && <button onClick={() => navigate("/student/opportunities")} className="inline-flex items-center gap-2 rounded-lg bg-[#103B9B] px-5 py-3 text-sm font-bold text-white">استعراض فرص أخرى <ArrowLeft size={16}/></button>}
                  <button onClick={() => navigate("/student/opportunities/details", { state: { opportunityId: application.opportunityId } })} className="rounded-lg border border-[#17449D] bg-white px-5 py-3 text-sm font-semibold text-[#17449D]">عرض تفاصيل الفرصة</button>
                </div>
              </section>
            )}
            <AcademicFooter audience="student" />
          </div>
        </main>
      </div>
    </div>
  );
}
