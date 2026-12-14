import Opportunities from "./Opportunities";
import { DEMO_MODE } from "../../api/demoMode";
import { createPortal } from "react-dom";
import ProviderFooter from "../../components/training-provider/ProviderFooter";
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Pencil, LockKeyhole, LockOpen, ChevronLeft, CheckCircle2, UserRound, X } from "lucide-react";
import Header from "../../components/training-provider/Header";
import Sidebar from "../../components/training-provider/Sidebar";
import {
  getProviderOpportunity,
  subscribeOpportunities,
  setOpportunityStatus,
  statusLabel,
} from "./opportunitiesStore";
const tone = {
  accepted: "bg-[#DCFCE7] text-[#15803D]",
  pending: "bg-[#FFE5DA] text-[#B93813]",
  rejected: "bg-[#FEE2E2] text-[#DC2626]",
};
function Panel({ title, children }) {
  return (
    <section className="rounded-xl border border-[#E0E7F2] bg-white p-5">
      <h2 className="mb-4 border-b border-[#E0E7F2] pb-4 text-[16px] font-bold text-[#103B9B]">{title}</h2>
      {children}
    </section>
  );
}
function LiveOpportunityDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [mobile, setMobile] = useState(false),
    [record, setRecord] = useState(() => getProviderOpportunity(id)),
    [confirm, setConfirm] = useState(false),
    [logout, setLogout] = useState(false),
    [notice, setNotice] = useState("");
  useEffect(() => {
    setRecord(getProviderOpportunity(id));
    return subscribeOpportunities(() => setRecord(getProviderOpportunity(id)));
  }, [id]);
  const unavailable = (name) => setNotice(`صفحة «${name}» لم تُنفذ بعد.`);
  const status = record?.status;
  return (
    <div dir="rtl" className="flex h-dvh overflow-hidden bg-[#F8FAFC] font-['Cairo'] text-[#172033]">
      <Sidebar
        open={mobile}
        onClose={() => setMobile(false)}
        onLogout={() => setLogout(true)}
        onUnavailable={unavailable}
      />
      <div className="provider-page-scroll h-dvh min-h-0 min-w-0 flex-1 overflow-y-auto overflow-x-hidden">
        <Header onMenu={() => setMobile(true)} onLogout={() => setLogout(true)} onUnavailable={unavailable} />
        <main className="mx-auto w-full max-w-[1320px] px-4 pb-8 pt-5 sm:px-5 sm:pt-6 md:px-6 md:pt-7 xl:px-[40px] xl:pb-[40px] xl:pt-[14px] student-page-main">
          <div className="mb-2 text-[12px] text-[#64748B]">
            <button onClick={() => navigate("/training-provider/dashboard")}>لوحة التحكم</button>
            <span aria-hidden="true" className="text-[#94A3B8]">
              ›
            </span>
            <button onClick={() => navigate("/training-provider/opportunities")}>فرص التدريب</button>
            <span aria-hidden="true" className="text-[#94A3B8]">
              ›
            </span>
            تفاصيل الفرصة
          </div>
          {!record ? (
            <div className="rounded-xl bg-white p-10">
              الفرصة غير موجودة.{" "}
              <button className="text-[#103B9B]" onClick={() => navigate("/training-provider/opportunities")}>
                العودة
              </button>
            </div>
          ) : (
            <>
              <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h1 className="font-bold m-0 text-[24px] font-bold leading-[1.4] text-[#172033] sm:text-[28px]">
                    {record.title}{" "}
                    <span
                      className={`rounded-full px-3 py-1 align-middle text-[11px] ${status === "published" ? "bg-green-100 text-green-700" : status === "draft" ? "bg-slate-100 text-slate-600" : "bg-red-100 text-red-600"}`}
                    >
                      ● {statusLabel[status]}
                    </span>
                  </h1>
                  <p className="m-0 mt-[6px] text-[13px] text-[#64748B]">
                    {record.specialty} • {record.mode}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => navigate(`/training-provider/opportunities/${id}/edit`)}
                    className="flex h-10 items-center gap-2 rounded-lg border border-[#E0E7F2] bg-white px-4 text-[13px]"
                  >
                    <Pencil size={16} />
                    تعديل
                  </button>
                  <button
                    onClick={() => (status === "closed" ? setOpportunityStatus(id, "published") : setConfirm(true))}
                    className="flex h-10 items-center gap-2 rounded-lg border border-[#E0E7F2] bg-white px-4 text-[13px]"
                  >
                    {status === "closed" ? <LockOpen size={16} /> : <LockKeyhole size={16} />}{" "}
                    {status === "closed" ? "إعادة فتح" : "إغلاق التقديم"}
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[1.6fr_1fr]">
                <div className="space-y-5">
                  <Panel title="وصف الفرصة">
                    <p className="text-[13px] leading-8">{record.description || "لم يضف وصف بعد."}</p>
                  </Panel>
                  <Panel title="الشروط والمتطلبات">
                    <div className="space-y-3">
                      {record.requirements?.length ? (
                        record.requirements.map((x, i) => (
                          <div key={i} className="flex items-center gap-2 text-[13px]">
                            <CheckCircle2 size={16} className="shrink-0 text-green-600" />
                            {x}
                          </div>
                        ))
                      ) : (
                        <p className="text-[13px] text-[#64748B]">لم تحدد شروط بعد.</p>
                      )}
                    </div>
                  </Panel>
                  <Panel title="المهارات المكتسبة">
                    <div className="flex flex-wrap gap-2">
                      {record.skills?.length ? (
                        record.skills.map((x) => (
                          <span key={x} className="rounded-full bg-[#F1F5F9] px-3 py-1 text-[12px] text-[#64748B]">
                            {x}
                          </span>
                        ))
                      ) : (
                        <span className="text-[13px] text-[#64748B]">لا توجد مهارات محددة</span>
                      )}
                    </div>
                  </Panel>
                  <Panel title={`الطلبات المقدمة (${record.applications || 0})`}>
                    <div className="space-y-1">
                      {record.applicants?.length ? (
                        record.applicants.map((x) => (
                          <div
                            key={x.id}
                            className="flex items-center gap-3 border-b border-[#E0E7F2] py-3 last:border-0"
                          >
                            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#E7EDF8] text-[#103B9B]">
                              <UserRound size={18} />
                            </span>
                            <div className="min-w-0 flex-1">
                              <p className="text-[12px] font-bold">{x.name}</p>
                              <p className="text-[11px] text-[#64748B]">
                                {x.applicationId} • {x.studentId}
                              </p>
                            </div>
                            <span className={`rounded-full px-3 py-1 text-[11px] ${tone[x.status] || tone.pending}`}>
                              ● {x.status === "accepted" ? "مقبول" : x.status === "rejected" ? "مرفوض" : "معلق"}
                            </span>
                          </div>
                        ))
                      ) : (
                        <div className="py-5 text-center text-[13px] text-[#64748B]">
                          لا يوجد طلبات مرتبطة بهذه الفرصة في البيانات التجريبية
                        </div>
                      )}
                    </div>
                    <button
                      onClick={() => navigate("/training-provider/requests")}
                      className="mt-3 rounded-lg border border-[#E0E7F2] px-3 py-2 text-[12px]"
                    >
                      إدارة الطلبات <ChevronLeft className="mr-1 inline" size={15} />
                    </button>
                  </Panel>
                </div>
                <div className="space-y-5">
                  <Panel title="معلومات التدريب">
                    <div className="grid grid-cols-2 gap-5">
                      {[
                        ["عدد الساعات", `${record.hours} ساعة`],
                        ["المقاعد الكلية", record.capacity],
                        ["المقاعد المشغولة", record.applicants?.filter((x) => x.status === "accepted").length || 0],
                        [
                          "المقاعد المتبقية",
                          Math.max(
                            0,
                            record.capacity - (record.applicants?.filter((x) => x.status === "accepted").length || 0),
                          ),
                        ],
                        ["آخر موعد للتقديم", record.deadline || "—"],
                        ["المشرف الميداني", record.supervisor || "—"],
                        ["بداية التدريب", record.startDate || "—"],
                        ["نهاية التدريب", record.endDate || "—"],
                      ].map(([k, v]) => (
                        <div key={k}>
                          <p className="text-[11px] text-[#64748B]">{k}</p>
                          <p className="mt-1 text-[12px] font-bold">{v}</p>
                        </div>
                      ))}
                    </div>
                    <div className="mt-4 h-2 overflow-hidden rounded-full bg-[#E7EDF8]">
                      <div
                        className="h-full bg-[#103B9B]"
                        style={{
                          width: `${Math.min(100, (100 * (record.applicants?.filter((x) => x.status === "accepted").length || 0)) / Math.max(1, record.capacity))}%`,
                        }}
                      />
                    </div>
                  </Panel>
                  <Panel
                    title={`المتدربون الحاليون (${record.applicants?.filter((x) => x.status === "accepted").length || 0})`}
                  >
                    {record.applicants?.filter((x) => x.status === "accepted").length ? (
                      record.applicants
                        .filter((x) => x.status === "accepted")
                        .map((x) => (
                          <div
                            key={x.id}
                            className="flex items-center gap-3 border-b border-[#E0E7F2] py-3 last:border-0"
                          >
                            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#E7EDF8] text-[#103B9B]">
                              {x.name[0]}
                            </span>
                            <div className="flex-1">
                              <p className="text-[12px] font-bold">{x.name}</p>
                              <p className="text-[11px] text-[#64748B]">{x.studentId}</p>
                            </div>
                            <span className="rounded-full bg-sky-100 px-3 py-1 text-[11px] text-sky-700">
                              قيد التدريب
                            </span>
                          </div>
                        ))
                    ) : (
                      <p className="text-[12px] text-[#64748B]">لا يوجد متدربون مرتبطون بهذه الفرصة.</p>
                    )}
                  </Panel>
                </div>
              </div>
            </>
          )}
          <ProviderFooter />
        </main>
      </div>
      {confirm &&
        createPortal(
          <div
            className="fixed inset-0 z-[90] grid place-items-center bg-black/40 p-4"
            onMouseDown={(e) => {
              if (e.target === e.currentTarget) setConfirm(false);
            }}
          >
            <div className="w-full max-w-[520px] rounded-xl bg-white p-7 text-right">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#FFE5DA] text-[#B93813]">
                <LockKeyhole />
              </div>
              <h2 className="text-xl font-bold">إغلاق باب التقديم</h2>
              <p className="my-4 text-[13px] leading-7 text-[#64748B]">
                لن يتمكن الطلاب من التقديم على «{record?.title}» بعد الإغلاق، وتبقى الطلبات الحالية كما هي.
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => {
                    setOpportunityStatus(id, "closed");
                    setConfirm(false);
                  }}
                  className="rounded-lg bg-[#103B9B] px-5 py-3 text-white"
                >
                  إغلاق الفرصة
                </button>
                <button onClick={() => setConfirm(false)} className="rounded-lg border px-5 py-3">
                  إلغاء
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}
      {logout &&
        createPortal(
          <div className="fixed inset-0 z-[90] grid place-items-center bg-black/40">
            <div className="rounded-xl bg-white p-7">
              <h2 className="font-bold">تسجيل الخروج</h2>
              <div className="mt-5 flex gap-3">
                <button
                  onClick={() => navigate("/training-provider/login")}
                  className="rounded bg-red-700 px-4 py-2 text-white"
                >
                  تسجيل الخروج
                </button>
                <button onClick={() => setLogout(false)}>إلغاء</button>
              </div>
            </div>
          </div>,
          document.body,
        )}
      {notice && (
        <div className="fixed bottom-5 left-5 rounded-lg bg-white p-4 shadow-xl">
          {notice}
          <button className="mr-3" onClick={() => setNotice("")}>
            ×
          </button>
        </div>
      )}
    </div>
  );
}

export default function OpportunityDetails() {
  return DEMO_MODE ? <Opportunities /> : <LiveOpportunityDetails />;
}
