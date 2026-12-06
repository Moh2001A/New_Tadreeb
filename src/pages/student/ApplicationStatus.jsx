import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowRight, FileText, Info as InfoIcon, MapPin, CalendarDays, Clock3, X, AlertTriangle } from 'lucide-react';
import Header from '../../components/student/Header';
import Sidebar from '../../components/student/Sidebar';
import AcademicFooter from '../../components/shared/AcademicFooter';
import { useApi } from '../../api/useApi';
import { fetchMyApplications, withdrawApplication } from '../../api/student';
import { selectOpportunity } from './studentApplicationDraft';

const formatDate = value => value ? new Date(value).toLocaleDateString('ar-EG', { day: 'numeric', month: 'long', year: 'numeric' }) : '—';

export default function ApplicationStatus() {
  const navigate = useNavigate();
  const { id } = useParams();
  const { data: applications, loading } = useApi(fetchMyApplications, [], []);
  const [showWithdrawConfirm, setShowWithdrawConfirm] = useState(false);
  const [withdrawing, setWithdrawing] = useState(false);
  const [actionError, setActionError] = useState('');
  const [withdrawn, setWithdrawn] = useState(false);

  const application = (applications || []).find(row => row.id === String(id)) || null;
  const isPending = application && ['draft', 'submitted', 'under_review', 'needs_changes'].includes(application.backendStatus);
  const canWithdraw = Boolean(application && !withdrawn && (
    application.allowedActions?.includes('withdraw') || isPending
  ));

  const handleWithdraw = async () => {
    if (!application || withdrawing) return;
    setWithdrawing(true);
    setActionError('');
    try {
      await withdrawApplication(application.id);
      setWithdrawn(true);
      setShowWithdrawConfirm(false);
    } catch (error) {
      setActionError(error?.message || 'تعذر سحب الطلب حاليًا. يرجى المحاولة مرة أخرى.');
    } finally {
      setWithdrawing(false);
    }
  };

  const handleOpportunityDetails = () => {
    if (!application?.opportunityId) {
      setActionError('لا تتوفر تفاصيل الفرصة المرتبطة بهذا الطلب.');
      return;
    }
    selectOpportunity(application.opportunityId);
    navigate('/student/opportunities/details');
  };

  if (loading && !application) return null;

  return (
    <div dir="rtl" className="flex h-dvh overflow-hidden bg-[#F8FAFC] font-['Cairo'] text-[#17233B]">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <Header />
        <main dir="rtl" className="min-h-0 flex-1 overflow-y-auto px-4 py-6 sm:px-6 lg:px-8 student-page-main">
          <div className="mx-auto max-w-[1240px]">
            <button data-tadreeb-motion="button"
              type="button"
              onClick={() => navigate('/student/applications')}
              className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-[#09379A] transition-colors hover:text-[#072E81]"
            >
              <ArrowRight size={17} /> العودة إلى طلباتي
            </button>

            {!application ? (
              <section className="rounded-xl border border-[#E0E7F2] bg-white p-8 text-center">
                <FileText className="mx-auto mb-3 text-[#09379A]" size={32} />
                <h1 className="text-xl font-bold">الطلب غير موجود</h1>
                <p className="mt-2 text-sm text-[#64748B]">لا يوجد طلب بهذا الرقم مرتبط بحسابك الحالي.</p>
              </section>
            ) : (
              <>
                <div className="mb-6">
                  <h1 className="text-2xl font-bold text-[#102C61]">طلبي</h1>
                  <p className="mt-2 text-sm text-[#64748B]">تابع حالة طلب التدريب الحالي.</p>
                </div>

                <section className="rounded-xl border border-[#E0E7F2] bg-white p-5 sm:p-7">
                  <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                    <h2 className="text-lg font-bold">{application.opportunityTitle}</h2>
                    <span className={`inline-flex items-center gap-1 rounded-full px-4 py-2 text-xs font-bold ${
                      withdrawn || application.backendStatus === 'withdrawn'
                        ? 'bg-rose-50 text-rose-700'
                        : application.overallStatus === 'accepted'
                          ? 'bg-emerald-50 text-emerald-700'
                          : application.overallStatus === 'rejected'
                            ? 'bg-red-50 text-red-700'
                            : 'bg-amber-50 text-amber-700'
                    }`}>
                      {withdrawn ? 'تم سحب الطلب' : application.statusDisplay}
                    </span>
                  </div>

                  <div className="mb-6 grid gap-4 sm:grid-cols-3">
                    <ApplicationInfo icon={MapPin} label="جهة التدريب" value={application.organizationName} />
                    <ApplicationInfo icon={FileText} label="التخصص" value={application.preferences?.[0]?.specialization_name || 'حسب بيانات الفرصة'} />
                    <ApplicationInfo icon={Clock3} label="ساعات التدريب" value={application.placement?.required_hours ? `${application.placement.required_hours} ساعة` : 'تحددها جهة التدريب'} />
                    <ApplicationInfo icon={CalendarDays} label="تاريخ التقديم" value={formatDate(application.submittedAt)} />
                    <ApplicationInfo icon={CalendarDays} label="بداية التدريب" value={formatDate(application.startDate)} />
                    <ApplicationInfo icon={MapPin} label="الموقع" value={application.location || '—'} />
                  </div>

                  {application.note && application.note !== application.statusDisplay && (
                    <div role="status" className="mb-6 flex items-start gap-3 rounded-xl border border-[#DBE3F1] bg-[#F0F3FF] p-4 text-sm leading-7 text-[#123B87]">
                      <InfoIcon size={19} className="mt-1 shrink-0" />
                      <span>{application.note}</span>
                    </div>
                  )}

                  <h3 className="mb-4 text-base font-bold">مراحل الطلب</h3>
                  <ol className="mb-7 flex items-start gap-2">
                    {[
                      { label: 'تم التقديم', done: true },
                      { label: 'قيد المراجعة', done: ['under_review', 'accepted', 'rejected'].includes(application.backendStatus), current: application.backendStatus === 'under_review' },
                      { label: 'القرار', done: ['accepted', 'rejected'].includes(application.backendStatus), current: ['accepted', 'rejected'].includes(application.backendStatus) },
                    ].map((step, index) => (
                      <li key={step.label} className="flex min-w-0 flex-1 flex-col items-center text-center">
                        <div className={`flex h-8 w-8 items-center justify-center rounded-full border-2 text-xs font-bold ${
                          step.done ? 'border-[#09379A] bg-[#09379A] text-white' : 'border-[#CBD5E1] bg-white text-[#94A3B8]'
                        }`}>{step.done ? '✓' : index + 1}</div>
                        <span className="mt-2 text-[11px] text-[#64748B]">{step.label}</span>
                        {index < 2 && <span className="sr-only">المرحلة التالية</span>}
                      </li>
                    ))}
                  </ol>

                  {actionError && <p role="alert" className="mb-4 rounded-lg bg-rose-50 px-4 py-3 text-sm text-rose-700">{actionError}</p>}
                  {withdrawn && <p role="status" className="mb-4 rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-700">تم سحب طلبك بنجاح.</p>}

                  <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-start">
                    {canWithdraw && (
                      <button data-tadreeb-motion="button"
                        type="button"
                        onClick={() => { setActionError(''); setShowWithdrawConfirm(true); }}
                        className="inline-flex min-h-[44px] items-center justify-center rounded-[10px] border border-[#B91C1C] bg-white px-5 text-sm font-semibold text-[#B91C1C] transition-all duration-200 hover:-translate-y-px hover:bg-[var(--color-brand-faint)] hover:shadow-sm active:translate-y-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B91C1C] motion-reduce:transform-none motion-reduce:transition-none"
                      >
                        سحب الطلب
                      </button>
                    )}
                    <button data-tadreeb-motion="button"
                      type="button"
                      onClick={handleOpportunityDetails}
                      className="inline-flex min-h-[44px] items-center justify-center rounded-[10px] border border-[#09379A] bg-white px-5 text-sm font-semibold text-[#09379A] transition-all duration-200 hover:-translate-y-px hover:bg-[var(--color-brand-faint)] hover:shadow-sm active:translate-y-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#09379A] motion-reduce:transform-none motion-reduce:transition-none"
                    >
                      عرض تفاصيل الفرصة
                    </button>
                  </div>
                </section>
              </>
            )}
            <AcademicFooter audience="student" />
          </div>
        </main>
      </div>

      {showWithdrawConfirm && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center bg-[#07152F]/60 p-4 backdrop-blur-[2px]">
          <section role="dialog" aria-modal="true" aria-labelledby="withdraw-title" className="w-full max-w-[420px] rounded-2xl bg-white p-6 text-center shadow-2xl">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-rose-50 text-rose-600"><AlertTriangle size={27} /></div>
            <h2 id="withdraw-title" className="mt-4 text-lg font-bold text-[#17233B]">تأكيد سحب الطلب</h2>
            <p className="mt-2 text-sm leading-7 text-[#64748B]">هل أنت متأكد من سحب طلب التدريب؟ قد لا تتمكن من استعادته بعد السحب.</p>
            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row">
              <button data-tadreeb-motion="button" type="button" disabled={withdrawing} onClick={() => setShowWithdrawConfirm(false)} className="min-h-11 flex-1 rounded-lg border border-[#CBD5E1] bg-white px-4 text-sm font-semibold text-[#475569] transition-all duration-200 ease-out hover:-translate-y-px hover:bg-[var(--color-brand-faint)] active:translate-y-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#09379A] disabled:opacity-60 motion-reduce:transform-none motion-reduce:transition-none">إلغاء</button>
              <button data-tadreeb-motion="button" type="button" disabled={withdrawing} onClick={handleWithdraw} className="min-h-11 flex-1 rounded-lg bg-[#B91C1C] px-4 text-sm font-bold text-white transition-all duration-200 ease-out hover:-translate-y-px hover:bg-[#991B1B] hover:shadow-[0_6px_16px_rgba(185,28,28,0.28)] active:translate-y-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B91C1C] disabled:cursor-wait disabled:opacity-60 motion-reduce:transform-none motion-reduce:transition-none">{withdrawing ? 'جارٍ سحب الطلب...' : 'تأكيد السحب'}</button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

function ApplicationInfo({ icon: Icon, label, value }) {
  return (
    <div className="min-w-0">
      <p className="mb-2 flex items-center gap-2 text-xs text-[#64748B]">{Icon && <Icon size={14} />}{label}</p>
      <p className="text-sm font-bold text-[#17233B]">{value || '—'}</p>
    </div>
  );
}
