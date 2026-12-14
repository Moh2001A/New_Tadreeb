import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Users, BriefcaseBusiness, Inbox, FileText, Plus, Mail, Activity, Award } from "lucide-react";
import Sidebar from "../../components/training-provider/Sidebar";
import Header from "../../components/training-provider/Header";
import ProviderFooter from "../../components/training-provider/ProviderFooter";
import { getOpportunities, getProviderApplications, getTrainees, subscribeProviderData } from "../../api/provider";
import { getSupervisors, subscribeSupervisors } from "./supervisorsStore";
import { getProviderNotifications, subscribeProviderNotifications } from "./providerNotificationsStore";
import { getCurrentUser } from "../../api/auth";
import { getActiveProviderOrganization } from "../../services/providerOrganization";
const base = "/training-provider";
const button =
  "inline-flex min-h-[42px] items-center justify-center gap-2 rounded-[8px] border border-[#E0E7F2] bg-white px-4 text-[12px] font-semibold text-[#103B9B] transition hover:bg-[#EEF3FF] motion-safe:hover:-translate-y-px hover:shadow-sm";
const panel = "min-w-0 rounded-[13px] border border-[#E2E8F0] bg-white";
export default function Dashboard() {
  const navigate = useNavigate();
  const [, refresh] = useState(0);
  useEffect(() => {
    const update = () => refresh((v) => v + 1);
    const stops = [subscribeProviderData(update), subscribeSupervisors(update), subscribeProviderNotifications(update)];
    return () => stops.forEach((stop) => stop?.());
  }, []);
  const name = getCurrentUser()?.full_name || getActiveProviderOrganization()?.name || "جهة التدريب";
  const opportunities = getOpportunities(),
    requests = getProviderApplications(),
    trainees = getTrainees(),
    notifications = getProviderNotifications();
  const recent = [...requests].sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 3);
  const byStage = (stage) => requests.filter((x) => x.stage === stage).length;
  const stats = [
    ["فرص تدريب منشورة", opportunities.filter((x) => x.status === "published").length, BriefcaseBusiness, "#15803D"],
    ["طلبات طلاب جديدة", byStage("new"), Inbox, "#B54708"],
    ["مقبولون لم يبدأوا", byStage("accepted"), Users, "#0369A1"],
    ["قيد التدريب", byStage("active"), Activity, "#103B9B"],
    ["أنهوا التدريب", byStage("completed"), Award, "#047857"],
  ];
  const stageChip = {
    new: ["جديد", "bg-[#E7EDF8] text-[#103B9B]"],
    accepted: ["مقبول — لم يبدأ", "bg-sky-100 text-sky-700"],
    active: ["قيد التدريب", "bg-[#E7EDF8] text-[#103B9B]"],
    completed: ["أنهى التدريب", "bg-green-100 text-green-700"],
    rejected: ["مرفوض", "bg-red-100 text-red-700"],
  };
  return (
    <div dir="rtl" className="flex h-dvh w-full overflow-hidden bg-[#F8FAFC] font-['Cairo'] text-[#111C2D]">
      <Sidebar />
      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        <Header />
        <main className="min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto bg-[#F8FAFC] px-4 pb-8 pt-5 sm:px-5 sm:pt-6 md:px-6 md:pt-7 xl:px-[40px] xl:pb-[40px] xl:pt-[14px] student-page-main">
          <div className="mx-auto flex min-h-full w-full max-w-[1240px] flex-col">
            <div className="rounded-[12px] bg-[#103B9B] px-5 py-6 text-white sm:px-7">
              <h1 className="m-0 text-[24px] font-bold leading-[1.5] sm:text-[28px]">مرحباً بكم، {name}</h1>
              <p className="m-0 mt-[6px] text-[13px] leading-6 text-white/90">
                إدارة فرص التدريب وطلبات الطلاب والمشرفين من مكان واحد.
              </p>
            </div>
            <div className="mt-5 grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-5">
              {stats.map(([label, value, Icon, color]) => (
                <article key={label} className={`${panel} min-h-[114px] px-4 py-5`}>
                  <div className="flex items-center gap-2">
                    <Icon size={21} style={{ color }} className="shrink-0" />
                    <span className="text-[12px] font-semibold leading-6">{label}</span>
                  </div>
                  <strong className="mt-2 block text-[24px] font-bold leading-8 text-[#092B78]">{value}</strong>
                </article>
              ))}
            </div>
            <section className="mt-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <h2 className="m-0 text-[16px] font-bold text-[#092B78]">أحدث طلبات الطلاب</h2>
                <button className={button} onClick={() => navigate(base + "/requests")}>
                  عرض جميع الطلبات
                </button>
              </div>
              <div className={`${panel} overflow-hidden`}>
                <div className="overflow-x-auto">
                  <table className="rt w-full min-w-[620px] text-right text-[13px]">
                    <thead className="bg-[#F0F4F9] text-[#64748B]">
                      <tr>
                        {["الطالب", "فرصة التدريب", "تاريخ الطلب", "الحالة", "إجراءات"].map((x) => (
                          <th key={x} className="px-4 py-3 font-medium">
                            {x}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {recent.map((r) => (
                        <tr key={r.id} className="border-b border-[#E2E8F0]">
                          <td className="px-4 py-3">
                            <b>{r.name}</b>
                            <p className="m-0 text-[11px] text-[#64748B]">{r.major}</p>
                          </td>
                          <td className="px-4 py-3">
                            {r.opportunityTitle || opportunities.find((o) => o.id === r.opportunityId)?.title || "—"}
                          </td>
                          <td className="px-4 py-3">{r.date || "—"}</td>
                          <td className="px-4 py-3">
                            <span
                              className={`whitespace-nowrap rounded-full px-3 py-1 text-[11px] ${r.stage === "completed" && r.passed === false ? "bg-red-100 text-red-700" : (stageChip[r.stage] || stageChip.new)[1]}`}
                            >
                              {r.stage === "completed" && r.passed === false
                                ? "أنهى التدريب — راسب"
                                : (stageChip[r.stage] || stageChip.new)[0]}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <button className={button} onClick={() => navigate(base + "/requests")}>
                              التفاصيل
                            </button>
                          </td>
                        </tr>
                      ))}
                      {!recent.length && (
                        <tr>
                          <td colSpan={5} className="py-12 text-center text-[#64748B]">
                            لا توجد طلبات طلاب حالياً.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
                <p className="m-0 px-4 py-3 text-[11px] text-[#64748B]">عدد السجلات المعروضة: {recent.length}</p>
              </div>
            </section>
            <div className="mt-5 grid items-start gap-4 lg:grid-cols-2">
              <section className={`${panel} p-5`}>
                <h2 className="m-0 mb-4 text-[16px] font-bold text-[#092B78]">آخر النشاطات والإشعارات</h2>
                {notifications.slice(0, 3).map((n) => (
                  <div key={n.id} className="flex items-center gap-3 border-b border-[#E2E8F0] py-3 last:border-0">
                    <span className="h-2 w-2 shrink-0 rounded-full bg-[#103B9B]" />
                    <div className="min-w-0 flex-1">
                      <b className="text-[13px]">{n.title}</b>
                      <p className="m-0 text-[11px] text-[#64748B]">{n.time}</p>
                    </div>
                    <button className={button} onClick={() => navigate(base + "/notifications")}>
                      عرض
                    </button>
                  </div>
                ))}
                {!notifications.length && <p className="py-4 text-[13px] text-[#64748B]">لا توجد إشعارات جديدة.</p>}
              </section>
              <section className={`${panel} p-5`}>
                <h2 className="m-0 text-[16px] font-bold text-[#092B78]">إجراءات سريعة</h2>
                <p className="my-3 text-[13px] text-[#64748B]">أنشئ فرصة جديدة أو انتقل إلى إدارة الطلاب والمشرفين.</p>
                <div className="flex flex-wrap gap-2">
                  <button
                    className={`${button} !bg-[#103B9B] !text-white`}
                    onClick={() => navigate(base + "/opportunities/add")}
                  >
                    <Plus size={16} />
                    إضافة فرصة تدريب
                  </button>
                  <button className={button} onClick={() => navigate(base + "/supervisors")}>
                    المشرفون
                  </button>
                  <button className={button} onClick={() => navigate(base + "/trainees")}>
                    المتدربون
                  </button>
                </div>
              </section>
            </div>
            <div className="mt-auto shrink-0">
              <ProviderFooter />
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
