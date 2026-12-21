import { offersOf, offersText } from "../../services/providerOffers";
import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import {
  Building2,
  Check,
  Tag,
  X,
  Clock3,
  CalendarDays,
  Users,
  BookOpen,
  FileCheck2,
  BriefcaseBusiness,
  MapPin,
  Phone,
  Mail,
  UserRound,
  ChevronLeft,
} from "lucide-react";
import AdminHeader from "../../components/admin/Header";
import Sidebar from "../../components/admin/Sidebar";
import AcademicFooter from "../../components/shared/AcademicFooter";
import { getOrganization, saveOrganization, ORGANIZATIONS_EVENT } from "./trainingOrganizationsStore";
import { getProviderRegistrationDocument } from "../../services/providerOrganization";

const statusConfig = {
  pending: { label: "بانتظار الاعتماد", cls: "bg-[#FFF3C4] text-[#A16207]" },
  review: { label: "بانتظار الاعتماد", cls: "bg-[#FFF3C4] text-[#A16207]" },
  approved: { label: "معتمدة", cls: "bg-[#D1FAE5] text-[#047857]" },
  rejected: { label: "مرفوضة", cls: "bg-[#FEE2E2] text-[#B91C1C]" },
  renewal: { label: "بانتظار الاعتماد", cls: "bg-[#FFF3C4] text-[#A16207]" },
};

const valueOrDash = (value) => (value === null || value === undefined || value === "" ? "—" : value);
const joinValues = (value) => (Array.isArray(value) ? (value.length ? value.join("، ") : "—") : valueOrDash(value));

export default function TrainingOrganizationDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [organization, setOrganization] = useState(() => getOrganization(id) || location.state?.organization || null);
  const [modal, setModal] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [registrationDocument, setRegistrationDocument] = useState(null);
  const [documentLoading, setDocumentLoading] = useState(false);

  useEffect(() => {
    const refresh = () => {
      const fresh = getOrganization(id);
      if (fresh) setOrganization(fresh);
    };
    window.addEventListener(ORGANIZATIONS_EVENT, refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener(ORGANIZATIONS_EVENT, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, [id]);

  useEffect(() => {
    let cancelled = false;
    let objectUrl = "";
    async function loadDocument() {
      setRegistrationDocument(null);
      if (!organization?.documentId) return;
      setDocumentLoading(true);
      try {
        const saved = await getProviderRegistrationDocument(organization.documentId);
        if (cancelled || !saved?.blob) return;
        objectUrl = URL.createObjectURL(saved.blob);
        setRegistrationDocument({ ...saved, url: objectUrl });
      } catch {
        if (!cancelled)
          setRegistrationDocument({ unavailable: true, name: organization.documentName || "وثيقة التسجيل" });
      } finally {
        if (!cancelled) setDocumentLoading(false);
      }
    }
    loadDocument();
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [organization?.id, organization?.documentId]);

  const status = statusConfig[organization?.status] || statusConfig.pending;
  const canDecide = organization && ["pending", "review", "renewal"].includes(organization.status);

  const details = useMemo(() => {
    if (!organization) return [];
    const seats = Number(organization.seats ?? organization.capacity) || 0;
    // The registration form only asks for the name, type, location, description and contact details.
    // Anything else (added later from the provider's profile) is shown only once it has a value.
    return [
      { label: "نوع الجهة", value: valueOrDash(organization.type || organization.sector), Icon: Tag },
      { label: "ما تقدّمه الجهة", value: offersText(offersOf(organization)), Icon: BriefcaseBusiness },
      {
        label: "التخصصات المقدمة",
        value: joinValues(organization.specializations || organization.specialization),
        Icon: BookOpen,
      },
      {
        label: "المواد المتاحة",
        value: joinValues(
          organization.available_materials ||
            organization.availableMaterials ||
            organization.available_subjects ||
            organization.subjects,
        ),
        Icon: BookOpen,
      },
      {
        label: "نوع التدريب",
        value: valueOrDash(
          organization.training_type ||
            organization.trainingType ||
            organization.training_mode ||
            organization.trainingMode,
        ),
        Icon: BriefcaseBusiness,
      },
      {
        label: "الفترة",
        value: valueOrDash(
          organization.period ||
            organization.training_period ||
            organization.trainingPeriod ||
            organization.working_hours,
        ),
        Icon: Clock3,
      },
      { label: "عدد المقاعد", value: seats > 0 ? seats : "—", Icon: Users },
      {
        label: "تاريخ الطلب",
        value: valueOrDash(organization.requestDate || organization.created_at?.slice?.(0, 10)),
        Icon: CalendarDays,
      },
    ].filter((item) => item.value !== "—");
  }, [organization]);

  const decide = async () => {
    if (!organization || !modal || saving) return;
    if (modal === "reject" && !reason.trim()) {
      setError("سبب الرفض مطلوب قبل المتابعة.");
      return;
    }
    setSaving(true);
    setError("");
    const approved = modal === "approve";
    const updated = {
      ...organization,
      status: approved ? "approved" : "rejected",
      approvalStatus: approved ? "معتمدة" : "مرفوضة",
      rejection_reason: approved ? "" : reason.trim(),
      reviewNote: approved ? "" : reason.trim(),
      decisionDate: new Date().toLocaleDateString("en-CA"),
    };
    try {
      const saved = await saveOrganization(updated);
      setOrganization({ ...updated, ...(saved || {}) });
      setNotice(approved ? "تم اعتماد جهة التدريب بنجاح." : "تم رفض طلب الجهة وتسجيل السبب.");
      setModal("");
      setReason("");
    } catch {
      setError("تعذر حفظ القرار. يرجى المحاولة مرة أخرى.");
    } finally {
      setSaving(false);
    }
  };

  if (!organization) {
    return (
      <div dir="rtl" className="flex h-screen bg-[#F8FAFC] font-['Cairo']">
        <Sidebar />
        <div className="flex min-w-0 flex-1 flex-col">
          <AdminHeader />
          <main className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
            <Building2 size={36} className="text-[#103B9B]" />
            <h1 className="m-0 text-xl font-bold">جهة التدريب غير موجودة</h1>
            <p className="m-0 text-sm text-slate-500">قد يكون الطلب غير متاح أو تم تحديثه.</p>
            <button
              onClick={() => navigate("/admin/training-organizations")}
              className="mt-2 rounded-lg bg-[#103B9B] px-5 py-2.5 text-sm text-white"
            >
              العودة إلى جهات التدريب
            </button>
          </main>
        </div>
      </div>
    );
  }

  return (
    <div dir="rtl" className="flex h-dvh w-full overflow-hidden bg-[#F8FAFC] font-['Cairo'] text-[#172033]">
      <Sidebar />
      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        <AdminHeader />
        <main className="min-h-0 min-w-0 flex-1 student-page-main overflow-x-hidden overflow-y-auto px-4 pb-8 pt-5 sm:px-5 sm:pt-6 md:px-6 md:pt-7 xl:px-[40px] xl:pb-[40px] xl:pt-[14px]">
          <div className="mx-auto flex min-h-full w-full max-w-[1240px] flex-col">
            <div className="tadreeb-admin-breadcrumb mb-[10px] flex flex-wrap items-center gap-2 text-[12px] text-[#64748B]">
              <button type="button" onClick={() => navigate("/admin/dashboard")}>
                لوحة التحكم
              </button>
              <ChevronLeft size={15} />
              <button type="button" onClick={() => navigate("/admin/training-organizations")}>
                جهات التدريب
              </button>
              <ChevronLeft size={15} />
              <span aria-current="page" className="font-bold text-[#103B9B]">
                تفاصيل جهة التدريب
              </span>
            </div>

            <header className="mb-6">
              <h1 className="m-0 text-[24px] font-bold leading-[1.4] text-[#172033] sm:text-[28px]">
                تفاصيل جهة التدريب
              </h1>
            </header>

            {notice && (
              <div
                role="status"
                className="mb-4 flex items-center justify-between rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] px-4 py-3 text-[12px] text-[#047857]"
              >
                <span>{notice}</span>
                <button onClick={() => setNotice("")} aria-label="إغلاق">
                  <X size={16} />
                </button>
              </div>
            )}

            <section className="rounded-xl border border-[#E0E7F2] bg-white p-5 sm:p-7">
              <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <span className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-lg bg-[#EEF4FF] text-[#103B9B]">
                    {organization.logoData ? (
                      <img
                        src={organization.logoData}
                        alt={`شعار ${organization.name}`}
                        className="h-full w-full object-contain"
                      />
                    ) : (
                      <Building2 size={23} />
                    )}
                  </span>
                  <div>
                    <h2 className="m-0 text-[18px] font-bold">{organization.name || "جهة التدريب"}</h2>
                    <p className="m-0 mt-1 text-[12px] text-[#64748B]">
                      {valueOrDash(organization.location || organization.city)}
                    </p>
                  </div>
                </div>
                <span
                  className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-[11px] font-semibold ${status.cls}`}
                >
                  {organization.status === "approved" ? (
                    <Check size={13} />
                  ) : organization.status === "rejected" ? (
                    <X size={13} />
                  ) : (
                    <Clock3 size={13} />
                  )}
                  {status.label}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
                {details.map(({ label, value, Icon }) => (
                  <div key={label} className="min-w-0">
                    <div className="mb-2 flex items-center gap-2 text-[11px] text-[#64748B]">
                      <Icon size={15} />
                      {label}
                    </div>
                    <p className="m-0 break-words text-[13px] font-semibold text-[#172033]">{value}</p>
                  </div>
                ))}
              </div>

              {organization.description && (
                <div className="mt-6 border-t border-[#EEF2F7] pt-5">
                  <p className="m-0 mb-2 text-[11px] text-[#64748B]">نبذة عن الجهة</p>
                  <p className="m-0 whitespace-pre-line text-[13px] leading-7 text-[#172033]">
                    {organization.description}
                  </p>
                </div>
              )}

              <div className="mt-6 grid grid-cols-1 gap-5 border-t border-[#EEF2F7] pt-5 sm:grid-cols-2">
                {[
                  ["اسم المسؤول", organization.contact_name || organization.supervisor, UserRound],
                  ["الموقع", organization.location || organization.address, MapPin],
                  ["رقم التواصل", organization.contact_phone || organization.phone, Phone],
                  ["البريد الإلكتروني", organization.contact_email || organization.email, Mail],
                ]
                  .filter(([, value]) => value && value !== "—")
                  .map(([label, value, Icon]) => (
                    <Info key={label} label={label} value={value} Icon={Icon} />
                  ))}
              </div>

              {(organization.documentId || organization.documentName) && (
                <div className="mt-6 border-t border-[#EEF2F7] pt-5">
                  <h3 className="mb-3 flex items-center gap-2 text-[13px] font-bold text-[#172033]">
                    <BookOpen size={16} className="text-[#103B9B}" /> وثيقة إثبات نشاط الجهة
                  </h3>
                  {documentLoading ? (
                    <p className="text-[12px] text-[#64748B]">جارٍ تحميل الوثيقة...</p>
                  ) : registrationDocument?.url ? (
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#DCE5F2] bg-[#F8FAFC] p-4">
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#EEF4FF] text-[#103B9B]">
                          <FileCheck2 size={20} />
                        </span>
                        <div className="min-w-0">
                          <p className="m-0 break-all text-[12px] font-semibold text-[#172033]">
                            {registrationDocument.name}
                          </p>
                          <p className="m-0 mt-1 text-[11px] text-[#64748B]">
                            PDF · {(registrationDocument.size / (1024 * 1024)).toFixed(2)} MB
                          </p>
                        </div>
                      </div>
                      <div className="flex shrink-0 gap-2">
                        <a
                          href={registrationDocument.url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex h-9 items-center rounded-lg border border-[#103B9B] bg-white px-3 text-[12px] font-semibold text-[#103B9B] hover:bg-[#EEF4FF]"
                        >
                          عرض الوثيقة
                        </a>
                        <a
                          href={registrationDocument.url}
                          download={registrationDocument.name}
                          className="inline-flex h-9 items-center rounded-lg bg-[#103B9B] px-3 text-[12px] font-semibold text-white hover:bg-[#0A2C78]"
                        >
                          تحميل
                        </a>
                      </div>
                    </div>
                  ) : registrationDocument?.unavailable ? (
                    <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-[12px] text-amber-800">
                      تعذر العثور على الملف الفعلي. اسم الملف المسجل: {registrationDocument.name}
                    </p>
                  ) : organization.documentName ? (
                    <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-[12px] text-amber-800">
                      الوثيقة المسجلة ({organization.documentName}) أُضيفت قبل تفعيل حفظ الملفات الفعلية؛ يرجى إعادة
                      رفعها من طلب تسجيل جديد.
                    </p>
                  ) : null}
                </div>
              )}

              {organization.rejection_reason || organization.reviewNote ? (
                <div className="mt-5 rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-4">
                  <p className="m-0 mb-1 text-[11px] font-bold text-[#B91C1C]">سبب الرفض</p>
                  <p className="m-0 text-[12px] leading-6 text-[#7F1D1D]">
                    {organization.rejection_reason || organization.reviewNote}
                  </p>
                </div>
              ) : null}

              {canDecide && (
                <div className="mt-7 flex flex-wrap gap-3 border-t border-[#EEF2F7] pt-5">
                  <button
                    type="button"
                    onClick={() => {
                      setModal("approve");
                      setError("");
                    }}
                    className="inline-flex h-[44px] items-center gap-2 rounded-lg bg-[#07845B] px-5 text-[12px] font-semibold text-white transition hover:bg-[#066B4B]"
                  >
                    <Check size={16} /> اعتماد الجهة
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setModal("reject");
                      setReason("");
                      setError("");
                    }}
                    className="inline-flex h-[44px] items-center gap-2 rounded-lg border border-[#DC2626] bg-white px-5 text-[12px] font-semibold text-[#B91C1C] transition hover:bg-[#FEF2F2]"
                  >
                    <X size={16} /> رفض الجهة
                  </button>
                </div>
              )}
            </section>
            <div className="mt-auto shrink-0">
              <AcademicFooter audience="admin" />
            </div>
          </div>
        </main>
      </div>

      {modal && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#0F172A]/40 p-4"
          role="presentation"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && !saving) setModal("");
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="decision-title"
            className="w-full max-w-[480px] rounded-xl bg-white p-6 shadow-2xl"
          >
            {modal === "approve" ? (
              <>
                <h2 id="decision-title" className="m-0 text-[18px] font-bold">
                  اعتماد جهة التدريب
                </h2>
                <p className="mb-6 mt-3 text-[13px] leading-7 text-[#64748B]">
                  سيتم اعتماد «{organization.name}» وإتاحتها للطلبة للتقديم عليها.
                </p>
                {error && <p className="mb-3 text-[12px] text-red-600">{error}</p>}
                <div className="flex flex-wrap gap-3">
                  <button
                    disabled={saving}
                    onClick={decide}
                    className="inline-flex h-[42px] items-center gap-2 rounded-lg bg-[#07845B] px-5 text-[12px] font-semibold text-white disabled:opacity-60"
                  >
                    <Check size={15} />
                    {saving ? "جارٍ الحفظ..." : "تأكيد الاعتماد"}
                  </button>
                  <button
                    disabled={saving}
                    onClick={() => setModal("")}
                    className="h-[42px] rounded-lg border border-[#D7DFEA] px-5 text-[12px] text-[#334155]"
                  >
                    إلغاء
                  </button>
                </div>
              </>
            ) : (
              <>
                <h2 id="decision-title" className="m-0 text-[18px] font-bold">
                  رفض جهة التدريب
                </h2>
                <p className="mb-4 mt-2 text-[13px] text-[#64748B]">اكتب سبب الرفض، وهو حقل إلزامي.</p>
                <label htmlFor="rejection-reason" className="mb-2 block text-[12px] font-semibold">
                  سبب الرفض *
                </label>
                <textarea
                  id="rejection-reason"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  rows={4}
                  placeholder="اكتب السبب..."
                  className={`w-full resize-y rounded-lg border ${error ? "border-red-500" : "border-[#CBD5E1]"} p-3 text-[12px] outline-none focus:border-[#103B9B]`}
                />
                {error && <p className="mb-3 mt-1 text-[11px] text-red-600">{error}</p>}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <button
                    disabled={saving}
                    onClick={decide}
                    className="h-[42px] rounded-lg border border-[#DC2626] px-5 text-[12px] font-semibold text-[#B91C1C] disabled:opacity-60"
                  >
                    {saving ? "جارٍ الحفظ..." : "تأكيد الرفض"}
                  </button>
                  <button
                    disabled={saving}
                    onClick={() => setModal("")}
                    className="h-[42px] rounded-lg border border-[#D7DFEA] px-5 text-[12px] text-[#334155]"
                  >
                    إلغاء
                  </button>
                </div>
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

function Info({ label, value, Icon }) {
  return (
    <div className="min-w-0">
      <div className="mb-2 flex items-center gap-2 text-[11px] text-[#64748B]">
        <Icon size={14} />
        {label}
      </div>
      <p className="m-0 break-words text-[12px] font-semibold">{valueOrDash(value)}</p>
    </div>
  );
}
