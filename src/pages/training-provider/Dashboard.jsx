import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Users, BriefcaseBusiness, Inbox, Plus, Activity, Award, Eye } from "lucide-react";
import Sidebar from "../../components/training-provider/Sidebar";
import Header from "../../components/training-provider/Header";
import ProviderFooter from "../../components/training-provider/ProviderFooter";
import { getOpportunities, getProviderApplications, getTrainees, subscribeProviderData } from "../../api/provider";
import { subscribeSupervisors } from "./supervisorsStore";
import { getProviderNotifications, subscribeProviderNotifications } from "./providerNotificationsStore";
import { getCurrentUser } from "../../api/auth";
import { myOffers } from "../../services/providerOffers";
import { getActiveProviderOrganization } from "../../services/providerOrganization";
import { btnSm } from "./ProviderPageUI";
import MobileRows from "../../components/shared/MobileRows";
const base = "/training-provider";
const button =
  "inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg border border-[#E0E7F2] bg-white px-4 text-[12px] font-semibold text-[#103B9B] transition hover:bg-[#EEF3FF] motion-safe:hover:-translate-y-px hover:shadow-sm";
const panel = "min-w-0 rounded-xl border border-[#E2E8F0] bg-white";
export default function Dashboard() {
  const navigate = useNavigate();
  const [, refresh] = useState(0);
  useEffect(() => {
    const update = () => refresh((v) => v + 1);
    const stops = [subscribeProviderData(update), subscribeSupervisors(update), subscribeProviderNotifications(update)];
    return () => stops.forEach((stop) => stop?.());
  }, []);
  const name = getCurrentUser()?.full_name || getActiveProviderOrganization()?.name || "جهة التدريب";
  const offers = myOffers();
  const only = offers.length === 1 ? offers[0] : "";
  // The wording for what the organization offers: opportunities, workshops or both.
  const pick = (training, workshop, both) => (only ? (only === "workshop" ? workshop : training) : both);
  const opportunities = getOpportunities().filter((x) => offers.includes(x.kind)),
    requests = getProviderApplications(),
    trainees = getTrainees(),
    notifications = getProviderNotifications();
  const recent = [...requests].sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 3);
  const byStage = (stage) => requests.filter((x) => x.stage === stage).length;
  const published = opportunities.filter((x) => x.status === "published").length;
  const drafts = opportunities.filter((x) => x.status === "draft").length;
  // The four student stages, shown stacked beside the large "published opportunities" card.
  const stats = [
    ["طلبات طلاب جديدة", byStage("new"), Inbox],
    ["مقبولون لم يبدأوا", byStage("accepted"), Users],
    [pick("قيد التدريب", "قيد الورشة", "قيد التدريب"), byStage("active"), Activity],
    [pick("أنهوا التدريب", "أنهوا الورشة", "أنهوا التدريب"), byStage("completed"), Award],
  ];
  const stageChip = {
    new: ["جديد", "bg-[#E7EDF8] text-[#103B9B]"],
    accepted: ["مقبول — لم يبدأ", "bg-sky-100 text-sky-700"],
    active: [pick("قيد التدريب", "قيد الورشة", "قيد التدريب"), "bg-[#E7EDF8] text-[#103B9B]"],
    completed: [pick("أنهى التدريب", "أنهى الورشة", "أنهى التدريب"), "bg-green-100 text-green-700"],
    rejected: ["مرفوض", "bg-red-100 text-red-700"],
  };
  return (
    <div dir="rtl" className="flex h-dvh w-full overflow-hidden bg-[#F8FAFC] font-['Cairo'] text-[#172033]">
      <Sidebar />
      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        <Header />
        <main className="min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto bg-[#F8FAFC] px-4 pb-8 pt-5 sm:px-5 sm:pt-6 md:px-6 md:pt-7 xl:px-[40px] xl:pb-[40px] xl:pt-[14px] student-page-main">
          <div className="mx-auto flex min-h-full w-full max-w-[1240px] flex-col">
            <div className="rounded-xl bg-[#103B9B] px-5 py-6 text-white sm:px-7">
              <h1 className="m-0 text-[20px] font-bold leading-[1.5] sm:text-[28px]">مرحباً بكم، {name}</h1>
              <p className="m-0 mt-[6px] text-[12px] leading-6 text-white/90 sm:text-[13px]">
                إدارة {pick("فرص التدريب", "الورشات", "فرص التدريب والورشات")} وطلبات الطلاب والمشرفين من مكان واحد.
              </p>
            </div>
            {/* Right (first in RTL): the large published-opportunities card. Left: the four student stages stacked. */}
            <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2">
              <article className={`${panel} flex flex-col items-center justify-center gap-5 p-6 text-center`}>
                <div className="flex flex-col items-center">
                  <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#EAF0FC]">
                    <BriefcaseBusiness size={26} className="text-[#103B9B]" aria-hidden="true" />
                  </span>
                  <h2 className="mt-4 text-[15px] font-bold text-[#172033] sm:text-[17px]">
                    {pick("فرص منشورة", "ورشات منشورة", "فرص وورشات منشورة")}
                  </h2>
                  <strong className="mt-1 block text-[40px] font-bold leading-none text-[#0A2C78] sm:text-[56px]">
                    {published}
                  </strong>
                  <p className="mt-3 text-[14px] leading-6 text-[#64748B]">
                    {opportunities.length
                      ? `من أصل ${opportunities.length}${drafts ? ` · ${drafts} ${drafts === 1 ? "مسودة" : "مسودات"}` : ""}`
                      : `لم تُضف أي ${pick("فرصة تدريب", "ورشة", "فرصة تدريب أو ورشة")} بعد.`}
                  </p>
                </div>
                <div className="flex flex-wrap justify-center gap-2">
                  {offers.map((kind) => (
                    <button
                      key={kind}
                      className={button}
                      onClick={() => navigate(base + (kind === "workshop" ? "/workshops" : "/opportunities"))}
                    >
                      {kind === "workshop" ? "إدارة الورشات" : "إدارة الفرص"}
                    </button>
                  ))}
                </div>
              </article>
              <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 md:grid-cols-1">
                {stats.map(([label, value, Icon]) => (
                  <article key={label} className={`${panel} flex items-center gap-3 px-4 py-3`}>
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#EAF0FC] text-[#103B9B]">
                      <Icon size={20} aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1 text-[13px] font-semibold leading-6 sm:text-[15px]">{label}</span>
                    <strong className="min-w-[36px] text-left text-[20px] font-bold leading-7 text-[#0A2C78] sm:text-[26px] sm:leading-8">
                      {value}
                    </strong>
                  </article>
                ))}
              </div>
            </div>
            <section className="mt-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <h2 className="m-0 text-[16px] font-bold text-[#0A2C78]">أحدث طلبات الطلاب</h2>
                <button className={button} onClick={() => navigate(base + "/requests")}>
                  عرض جميع الطلبات
                </button>
              </div>
              <div className={`${panel} overflow-hidden`}>
                <MobileRows
                  empty="لا توجد طلبات طلاب حالياً."
                  rows={recent.map((r) => {
                    const failed = r.stage === "completed" && r.passed === false;
                    const [label, cls] = failed
                      ? ["أنهى التدريب — راسب", "bg-red-100 text-red-700"]
                      : stageChip[r.stage] || stageChip.new;
                    return {
                      key: r.id,
                      title: r.name,
                      badge: (
                        <span className={`shrink-0 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] ${cls}`}>
                          {label}
                        </span>
                      ),
                      details: [
                        r.opportunityTitle || opportunities.find((o) => o.id === r.opportunityId)?.title,
                        r.date,
                      ],
                      onClick: () => navigate(base + "/requests"),
                    };
                  })}
                />
                <div className="hidden overflow-x-auto md:block">
                  <table className="rt w-full min-w-[620px] text-right text-[13px]">
                    <thead className="bg-[#F0F4F9] text-[#64748B]">
                      <tr>
                        {[
                          "الطالب",
                          pick("فرصة التدريب", "الورشة", "الفرصة / الورشة"),
                          "تاريخ الطلب",
                          "الحالة",
                          "إجراءات",
                        ].map((x) => (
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
                            <button className={btnSm} onClick={() => navigate(base + "/requests")}>
                              <Eye size={14} aria-hidden="true" />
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
                <h2 className="m-0 mb-4 text-[16px] font-bold text-[#0A2C78]">آخر النشاطات والإشعارات</h2>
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
                <h2 className="m-0 text-[16px] font-bold text-[#0A2C78]">إجراءات سريعة</h2>
                <p className="my-3 text-[13px] text-[#64748B]">
                  أنشئ {pick("فرصة", "ورشة", "فرصة أو ورشة")} جديدة أو انتقل إلى إدارة الطلاب والمشرفين.
                </p>
                <div className="flex flex-wrap gap-2">
                  {offers.map((kind) => (
                    <button
                      key={kind}
                      className={`${button} !bg-[#103B9B] !text-white`}
                      onClick={() => navigate(base + (kind === "workshop" ? "/workshops/add" : "/opportunities/add"))}
                    >
                      <Plus size={16} />
                      {kind === "workshop" ? "إضافة ورشة" : "إضافة فرصة تدريب"}
                    </button>
                  ))}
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
