import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, Inbox, FileText, Star, BadgeCheck, CalendarCheck, Check, ChevronLeft, X } from 'lucide-react';
import { Page, btn, primary } from './ProviderPageUI';
import { getProviderNotifications, markProviderNotificationRead, markAllProviderNotificationsRead, subscribeProviderNotifications } from './providerNotificationsStore';

const visuals = {
  request: [Inbox, 'bg-[#EEF4FF] text-[#09379A]'],
  application: [Inbox, 'bg-[#EEF4FF] text-[#09379A]'],
  log: [FileText, 'bg-[#F1F5F9] text-[#475569]'],
  evaluation: [Star, 'bg-[#FFF0D9] text-[#B54708]'],
  approval: [BadgeCheck, 'bg-[#DCFCE7] text-[#15803D]'],
  attendance: [CalendarCheck, 'bg-[#ECFEFF] text-[#0891B2]'],
  training: [CalendarCheck, 'bg-[#ECFEFF] text-[#0891B2]'],
};

const enabled = new Set(['/training-provider/requests','/training-provider/trainees','/training-provider/opportunities','/training-provider/profile','/training-provider/attendance','/training-provider/evaluations']);

export default function Notifications() {
  const navigate = useNavigate();
  const [items, setItems] = useState(getProviderNotifications);
  const [filter, setFilter] = useState('all');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    const refresh = () => setItems(getProviderNotifications());
    const unsubscribe = subscribeProviderNotifications(refresh);
    refresh();
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(''), 4000);
    return () => clearTimeout(timer);
  }, [notice]);

  const unread = items.filter(item => !item.read).length;
  const visible = filter === 'unread' ? items.filter(item => !item.read) : items;

  function openItem(item) {
    if (!item.read) void markProviderNotificationRead(item.id);
    if (enabled.has(item.path)) navigate(item.path);
    else setNotice('تفاصيل هذا الإشعار غير متاحة حالياً.');
  }

  return <Page title="الإشعارات" subtitle="تابع آخر المستجدات المتعلقة بطلبات التدريب والطلبة والمشرفين.">
    <section className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" data-tadreeb-motion="button" aria-pressed={filter === 'all'}
          className={filter === 'all' ? primary : btn} onClick={() => setFilter('all')}>الكل</button>
        <button type="button" data-tadreeb-motion="button" aria-pressed={filter === 'unread'}
          className={filter === 'unread' ? primary : btn} onClick={() => setFilter('unread')}>
          غير المقروءة
          {unread > 0 && <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#F97316] px-1 text-[10px] text-white">{unread}</span>}
        </button>
      </div>
      <button type="button" data-tadreeb-motion="button" onClick={() => void markAllProviderNotificationsRead()}
        disabled={!unread}
        className="inline-flex h-[40px] items-center gap-2 rounded-[8px] border border-[#D8E0EA] bg-white px-4 text-[11px] font-semibold text-[#103B9B] transition hover:bg-[#EEF3FF] disabled:cursor-not-allowed disabled:opacity-40">
        <Check size={15}/>تحديد الكل كمقروء
      </button>
    </section>

    <section className="mt-[27px] flex flex-col gap-[15px] sm:gap-4">
      {visible.length ? visible.map(item => {
        const [Icon, iconStyle] = visuals[item.kind] || visuals.request;
        return <article key={item.id}
          className={'w-full overflow-hidden rounded-[14px] border bg-white transition ' +
            (item.read ? 'border-[#E2E8F0]' : 'border-[#D8E4F5] shadow-[0_2px_7px_rgba(15,23,42,0.04)]')}>
          <div className="flex flex-col gap-4 px-4 py-4 sm:px-[18px] sm:py-[17px] md:flex-row md:items-center md:justify-between md:gap-5 xl:min-h-[116px] xl:px-5 xl:py-[18px]">
            <div className="flex min-w-0 flex-1 items-start gap-3 sm:gap-[14px]">
              <div className={'flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] sm:h-12 sm:w-12 ' + iconStyle}>
                <Icon size={21} strokeWidth={1.7}/>
              </div>
              <div className="min-w-0 flex-1 text-right">
                <div className="flex flex-wrap items-center gap-2">
                  {!item.read && <span aria-label="غير مقروء" className="h-2 w-2 shrink-0 rounded-full bg-[#FF6B35] ring-4 ring-[#FFF0E9]"/>}
                  <h2 className="m-0 text-[14px] font-bold leading-[22px] text-[#1E293B] sm:text-[15px]">{item.title}</h2>
                </div>
                <p className="m-0 mt-[5px] break-words text-[11px] leading-[21px] text-[#64748B] sm:text-[12px] sm:leading-[23px]">{item.description}</p>
                <div className="mt-[9px] flex flex-wrap items-center gap-x-[10px] gap-y-[7px]">
                  <span className="inline-flex min-h-6 items-center rounded-[6px] bg-[#EEF4FF] px-[9px] text-[9px] font-bold text-[#2563EB] sm:text-[10px]">{item.category}</span>
                  <span className="hidden h-1 w-1 rounded-full bg-[#CBD5E1] sm:block"/>
                  <span className="text-[9px] text-[#94A3B8] sm:text-[10px]">{item.time}</span>
                </div>
              </div>
            </div>
            <button type="button" data-tadreeb-motion="button" onClick={() => openItem(item)}
              aria-label={'فتح ' + item.title}
              className="flex h-[38px] w-full shrink-0 items-center justify-center gap-2 rounded-[8px] border border-[#103B9B] bg-white text-[11px] font-bold text-[#103B9B] transition hover:bg-[#F0F4FF] md:h-[40px] md:w-auto md:min-w-[124px] md:px-4">
              فتح الإشعار <ChevronLeft size={17} strokeWidth={1.7}/>
            </button>
          </div>
        </article>;
      }) : <div className="flex min-h-[320px] flex-col items-center justify-center rounded-[14px] border border-[#DDE5EF] bg-white px-6 py-10 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#EEF4FF] text-[#09379A]"><Bell size={25} strokeWidth={1.7}/></span>
        <h2 className="m-0 mt-[14px] text-[16px] font-bold text-[#1E293B]">{filter === 'unread' ? 'لا توجد إشعارات غير مقروءة' : 'لا توجد إشعارات'}</h2>
        <p className="m-0 mt-[5px] text-[12px] leading-5 text-[#64748B]">{filter === 'unread' ? 'جميع الإشعارات مقروءة.' : 'ستظهر هنا إشعارات جهة التدريب عند ورودها.'}</p>
      </div>}
    </section>
    {notice && <div role="status" className="fixed bottom-6 left-6 z-[100] flex max-w-[360px] items-center gap-3 rounded-[10px] bg-[#111C2D] px-5 py-3 text-[13px] text-white shadow-xl"><span>{notice}</span><button type="button" aria-label="إغلاق" onClick={() => setNotice('')}><X size={16}/></button></div>}
  </Page>;
}
