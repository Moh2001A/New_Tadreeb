import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Building2, MapPin, Phone, Search, Send, UserRound } from "lucide-react";
import { getCurrentUser } from "../../api/auth";
import { fetchApplyEligibility } from "../../api/student";
import { useApi } from "../../api/useApi";
import Header from "../../components/student/Header";
import Sidebar from "../../components/student/Sidebar";
import AcademicFooter from "../../components/shared/AcademicFooter";
import SearchFilterBox from "../../components/shared/SearchFilterBox";
import { offersText } from "../../services/providerOffers";
import { activeKind, browsePath, tx } from "../../services/studentCourses";
import { SUGGESTED_ORGANIZATIONS_EVENT, suggestionsFor } from "../../services/suggestedOrganizations";
import { ORGANIZATIONS_EVENT } from "../admin/trainingOrganizationsStore";

const SOURCES = { registered: "مسجلة في البوابة", admin: "من المشرف", student: "من اقتراح طالب" };
const REFRESH_EVENTS = [SUGGESTED_ORGANIZATIONS_EVENT, ORGANIZATIONS_EVENT, "tadreeb-demo-data-changed", "storage"];
const button =
  "inline-flex h-[40px] w-full items-center justify-center gap-2 rounded-lg border border-[#103B9B] px-4 text-[12px] font-semibold transition disabled:cursor-not-allowed disabled:border-[#E5EAF1] disabled:bg-[#E5EAF1] disabled:text-[#98A2B1]";

/** Organizations the student can contact for a training (or a workshop) that is not published in the portal. */
export default function SuggestedOrganizations() {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [source, setSource] = useState("all");
  const [, refresh] = useState(0);
  useEffect(() => {
    const update = () => refresh((value) => value + 1);
    REFRESH_EVENTS.forEach((name) => window.addEventListener(name, update));
    return () => REFRESH_EVENTS.forEach((name) => window.removeEventListener(name, update));
  }, []);
  const { data: eligibility } = useApi(fetchApplyEligibility, [], { canApply: false, application: null });

  const user = getCurrentUser();
  const kind = activeKind();
  const organizations = suggestionsFor({
    specialization: user?.specialization_name || user?.specialization || "",
    kind,
  });
  const text = query.trim().toLocaleLowerCase();
  const shown = organizations.filter(
    (item) =>
      (source === "all" || item.source === source) &&
      [item.name, item.type, item.location, item.field].join(" ").toLocaleLowerCase().includes(text),
  );
  const count = (key) => organizations.filter((item) => item.source === key).length;

  return (
    <div dir="rtl" className="flex h-dvh w-full overflow-hidden bg-[#F8FAFC] font-['Cairo'] text-[#172033]">
      <Sidebar />
      <div className="flex h-dvh min-w-0 flex-1 flex-col overflow-hidden">
        <Header />
        <main className="student-page-main min-h-0 flex-1 overflow-x-hidden overflow-y-auto px-4 pb-8 pt-5 sm:px-5 sm:pt-6 md:px-6 md:pt-7 xl:px-[40px] xl:pb-[40px] xl:pt-[14px]">
          <div className="mx-auto w-full max-w-[1240px]">
            <nav
              aria-label="مسار التنقل"
              className="mb-2 flex items-center gap-[7px] text-[11px] font-medium sm:text-[12px] xl:mb-[5px] xl:text-[13px] tadreeb-page-breadcrumb"
            >
              <button
                type="button"
                onClick={() => navigate("/student/dashboard")}
                className="text-[#64748B] hover:text-[#103B9B]"
              >
                الرئيسية
              </button>
              <span className="text-[#94A3B8]">›</span>
              <button
                type="button"
                onClick={() => navigate(browsePath())}
                className="text-[#64748B] hover:text-[#103B9B]"
              >
                {tx("فرص التدريب")}
              </button>
              <span className="text-[#94A3B8]">›</span>
              <span className="font-bold text-[#103B9B]">جهات مقترحة</span>
            </nav>
            <header className="mb-5 text-right">
              <h1 className="m-0 text-[24px] font-bold leading-[1.4] text-[#172033] sm:text-[28px]">جهات مقترحة</h1>
              <p className="m-0 mt-[6px] text-[13px] leading-6 text-[#64748B]">
                جهات تناسب تخصصك. تواصل مع الجهة واتفق معها، ثم قدّم اقتراحك ليعتمده المشرف.
              </p>
            </header>
            <SearchFilterBox
              query={query}
              onQuery={setQuery}
              placeholder="ابحث باسم الجهة أو موقعها..."
              label="المصدر:"
              value={source}
              onChange={setSource}
              items={[
                ["all", `الكل (${organizations.length})`],
                ...Object.entries(SOURCES).map(([key, label]) => [key, `${label} (${count(key)})`]),
              ]}
            />
            {eligibility?.application && (
              <p role="status" className="m-0 mb-4 rounded-lg bg-[#FFF7DF] p-3 text-[12px] leading-6 text-[#916314]">
                لديك طلب قائم في هذا المساق. يمكنك تصفّح الجهات، لكن لا يمكنك تقديم اقتراح جديد معه.
              </p>
            )}
            {shown.length ? (
              <section className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                {shown.map((item) => (
                  <article key={item.id} className="flex flex-col rounded-xl border border-[#E1E7EF] bg-white p-5">
                    <div className="flex items-start gap-3">
                      <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#EAF0FC] text-[#103B9B]">
                        {item.logoData ? (
                          <img src={item.logoData} alt="" className="h-full w-full object-contain" />
                        ) : (
                          <Building2 size={22} aria-hidden="true" />
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <h2 className="m-0 text-[15px] font-bold leading-6 text-[#172033] [overflow-wrap:anywhere]">
                          {item.name}
                        </h2>
                        <p className="m-0 mt-0.5 text-[12px] text-[#64748B]">
                          {[item.type, item.field].filter(Boolean).join(" · ") || "—"}
                        </p>
                      </div>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      <span className="rounded-lg bg-[#EAF0FC] px-2.5 py-1 text-[11px] font-medium text-[#103B9B]">
                        {offersText(item.offers)}
                      </span>
                      <span className="rounded-lg bg-[#F1F4F8] px-2.5 py-1 text-[11px] text-[#64748B]">
                        {SOURCES[item.source]}
                      </span>
                    </div>
                    <ul className="m-0 mt-3 list-none space-y-1.5 p-0 text-[12px] text-[#475569]">
                      <li className="flex items-center gap-2">
                        <MapPin size={14} className="shrink-0 text-[#94A3B8]" aria-hidden="true" />
                        {item.location || "—"}
                      </li>
                      {item.contactPerson && (
                        <li className="flex items-center gap-2">
                          <UserRound size={14} className="shrink-0 text-[#94A3B8]" aria-hidden="true" />
                          {item.contactPerson}
                        </li>
                      )}
                      {item.phone && (
                        <li className="flex items-center gap-2">
                          <Phone size={14} className="shrink-0 text-[#94A3B8]" aria-hidden="true" />
                          <a dir="ltr" href={`tel:${item.phone}`} className="text-[#103B9B] hover:underline">
                            {item.phone}
                          </a>
                        </li>
                      )}
                    </ul>
                    {item.note && (
                      <p className="m-0 mt-3 line-clamp-3 text-[12px] leading-6 text-[#64748B]">{item.note}</p>
                    )}
                    <div className="mt-auto pt-4">
                      {item.openCount ? (
                        <button
                          type="button"
                          onClick={() => navigate(`${browsePath()}?q=${encodeURIComponent(item.name)}`)}
                          className={`${button} bg-white text-[#103B9B] hover:bg-[#F0F4FF]`}
                        >
                          {kind === "workshop" ? "عرض ورشاتها المتاحة" : "عرض فرصها المتاحة"} ({item.openCount})
                          <ArrowLeft size={15} />
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={!eligibility?.canApply}
                          onClick={() => navigate(browsePath(), { state: { proposeTo: item } })}
                          className={`${button} bg-[#103B9B] text-white hover:bg-[#0A2C78]`}
                        >
                          <Send size={14} /> قدّم اقتراح لهذه الجهة
                        </button>
                      )}
                    </div>
                  </article>
                ))}
              </section>
            ) : (
              <section className="flex flex-col items-center rounded-xl border border-[#E2E8F0] bg-white px-5 py-12 text-center">
                <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#F5F7FB] text-[#103B9B]">
                  <Search size={22} />
                </span>
                <h2 className="mb-0 mt-3 text-[16px] font-bold">
                  {organizations.length ? "لا توجد جهات مطابقة لبحثك" : "لا توجد جهات مقترحة لتخصصك حالياً"}
                </h2>
                {!organizations.length && (
                  <p className="m-0 mt-1 text-[12px] leading-6 text-[#64748B]">
                    إذا وجدت جهة بنفسك، قدّم اقتراحها من صفحة {tx("فرص التدريب")}.
                  </p>
                )}
              </section>
            )}
          </div>
          <AcademicFooter audience="student" />
        </main>
      </div>
    </div>
  );
}
