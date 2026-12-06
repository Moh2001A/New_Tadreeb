import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertCircle,
  ArrowUpLeft,
  ArrowRight,
  Check,
  CheckCheck,
  FileText,
  LockKeyhole,
  Mail,
  Paperclip,
  Search,
  Send,
  UserRound,
  X,
  RefreshCw,
} from "lucide-react";
import Header from "../../components/student/Header";
import Sidebar from "../../components/student/Sidebar";
import {
  getConversations,
  markConversationRead,
  MESSAGES_EVENT,
  retryLocalMessage,
  sendLocalMessage,
} from "./studentMessagesStore";

const formatTime = (value) => {
  if (!value) return "";
  return new Intl.DateTimeFormat("ar-PS", { hour: "2-digit", minute: "2-digit" }).format(new Date(value));
};

function formatLastSeen(value) {
  if (!value) return "غير متصل";
  const minutes = Math.max(1, Math.floor((Date.now() - new Date(value).getTime()) / 60000));
  if (minutes < 60) return `آخر ظهور منذ ${minutes} دقيقة`;
  if (minutes < 1440) return `آخر ظهور منذ ${Math.floor(minutes / 60)} ساعة`;
  return `آخر ظهور ${new Intl.DateTimeFormat("ar-PS", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }).format(new Date(value))}`;
}

function MessageStatus({ status }) {
  if (status === "read") return <CheckCheck size={14} className="text-[#22C55E]" aria-label="تمت القراءة" />;
  if (status === "delivered") return <CheckCheck size={14} className="text-white/75" aria-label="تم التسليم" />;
  return <Check size={14} className="text-white/75" aria-label="تم الإرسال" />;
}

export default function Messages() {
  const navigate = useNavigate();
  const [conversations, setConversations] = useState(() => getConversations());
  const [selectedId, setSelectedId] = useState(() => getConversations()[0]?.id || null);
  const [mobileShowConversation, setMobileShowConversation] = useState(false);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [draft, setDraft] = useState("");
  const [attachment, setAttachment] = useState(null);
  const [error, setError] = useState("");
  const fileRef = useRef(null);
  const bottomRef = useRef(null);

  const selected = conversations.find((item) => item.id === selectedId) || null;

  const refresh = () => setConversations(getConversations());

  useEffect(() => {
    const onUpdate = () => refresh();
    window.addEventListener(MESSAGES_EVENT, onUpdate);
    window.addEventListener("storage", onUpdate);
    return () => {
      window.removeEventListener(MESSAGES_EVENT, onUpdate);
      window.removeEventListener("storage", onUpdate);
    };
  }, []);

  useEffect(() => {
    if (!selectedId) return;
    const next = markConversationRead(selectedId);
    setConversations(next);
  }, [selectedId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [selectedId, selected?.messages?.length]);

  const visibleConversations = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("ar");
    return conversations.filter((conversation) => {
      const matchesSearch = !query || `${conversation.name} ${conversation.role} ${conversation.messages.at(-1)?.text || conversation.messages.at(-1)?.fileName || ""}`.toLocaleLowerCase("ar").includes(query);
      const matchesFilter = filter === "all" || (conversation.unreadCount || 0) > 0;
      return matchesSearch && matchesFilter;
    });
  }, [conversations, search, filter]);

  const openConversation = (id) => {
    setSelectedId(id);
    setMobileShowConversation(true);
    setError("");
    setAttachment(null);
    const next = markConversationRead(id);
    setConversations(next);
  };

  const send = (event) => {
    event?.preventDefault();
    if (!selected || selected.closed || (!draft.trim() && !attachment)) return;
    try {
      const payload = attachment
        ? { type: "file", fileName: attachment.name, fileSize: attachment.sizeLabel, dataUrl: attachment.dataUrl }
        : { type: "text", text: draft.trim() };
      const next = sendLocalMessage(selected.id, payload);
      setConversations(next);
      setDraft("");
      setAttachment(null);
      setError("");
    } catch {
      setError("تعذر إرسال الرسالة. تحقق من اتصالك ثم أعد المحاولة.");
    }
  };

  const chooseAttachment = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setError("حجم المرفق التجريبي يجب ألا يتجاوز 2 ميجابايت.");
      event.target.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setAttachment({
        name: file.name,
        sizeLabel: file.size < 1024 * 1024 ? `${Math.max(1, Math.round(file.size / 1024))} KB` : `${(file.size / (1024 * 1024)).toFixed(1)} MB`,
        dataUrl: String(reader.result || ""),
      });
      setError("");
    };
    reader.onerror = () => setError("تعذرت قراءة الملف. حاول اختيار ملف آخر.");
    reader.readAsDataURL(file);
    event.target.value = "";
  };

  const unreadTotal = conversations.reduce((sum, item) => sum + (item.unreadCount || 0), 0);

  return (
    <div dir="rtl" className="flex h-dvh w-full overflow-hidden bg-[#F8FAFC] font-['Cairo'] text-[#1E293B]">
      <Sidebar />
      <div className="flex h-dvh min-w-0 flex-1 flex-col overflow-hidden bg-[#F8FAFC]">
        <div className="relative shrink-0"><Header /></div>
        <main className="student-page-main min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-y-contain bg-[#F8FAFC] px-4 pb-8 pt-5 sm:px-5 sm:pt-6 md:px-6 xl:px-[40px] xl:pb-[40px] xl:pt-[14px]">
          <div className="mx-auto w-full max-w-[1240px]">
            <nav aria-label="مسار التنقل" className="mb-2 flex items-center gap-[7px] text-[11px] font-medium sm:text-[12px] xl:mb-[5px] xl:text-[13px] tadreeb-page-breadcrumb">
              <button type="button" onClick={() => navigate("/student/dashboard")} className="hover:text-[#103B9B]">الرئيسية</button>
              <span className="text-[#94A3B8]">‹</span><span className="font-bold text-[#103B9B]">الرسائل</span>
            </nav>
            <header className="mb-5 text-right">
              <h1 className="m-0 text-[23px] font-bold leading-[34px] text-[#172033] sm:text-[25px] xl:text-[28px] xl:leading-[40px]">الرسائل</h1>
              <p className="m-0 mt-[2px] text-[13px] leading-[22px] text-[#64748B] sm:text-[14px]">تواصل مع مشرفك الأكاديمي أو جهة التدريب بعد تقديم طلبك لديها.</p>
            </header>

            <div dir="ltr" className="mt-4 grid min-h-0 grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_344px]">
              {/* Conversation thread: left side on desktop */}
              <section dir="rtl" className={`${mobileShowConversation ? "flex" : "hidden"} order-2 h-[calc(100dvh-220px)] min-h-[420px] min-w-0 flex-col overflow-hidden rounded-[13px] border border-[#E0E5EC] bg-white shadow-[0_2px_10px_rgba(15,23,42,0.025)] lg:order-1 lg:flex lg:h-[500px] lg:min-h-0`}>
                {selected ? (
                  <>
                    <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[#E8EDF3] px-3 py-3 sm:px-5 sm:py-4">
                      <div className="flex min-w-0 items-center gap-3">
                        <button
                          type="button"
                          onClick={() => setMobileShowConversation(false)}
                          aria-label="العودة إلى قائمة المحادثات"
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#E2E8F0] text-[#475569] transition hover:bg-[#F8FAFC] lg:hidden"
                        >
                          <ArrowRight size={18} />
                        </button>
                        <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#EAF0FF] text-[14px] font-bold text-[#103B9B]">
                          <UserRound size={21} strokeWidth={1.8} />
                          <span className={`absolute bottom-0 left-0 h-[10px] w-[10px] rounded-full border-2 border-white ${selected.presence === "online" ? "bg-[#22C55E]" : "bg-[#94A3B8]"}`} />
                        </div>
                        <div className="min-w-0">
                          <h2 className="truncate text-[14px] font-bold text-[#1E293B]">{selected.name}</h2>
                          <p className="mt-0.5 text-[11px] text-[#64748B]">{selected.presence === "online" ? <span className="font-semibold text-[#16A34A]">متصل الآن</span> : formatLastSeen(selected.lastSeenAt)} · {selected.role}</p>
                        </div>
                      </div>
                      <span className={`shrink-0 rounded-full px-3 py-1 text-[10px] font-semibold ${selected.closed ? "bg-[#F1F5F9] text-[#64748B]" : "bg-[#F1F5F9] text-[#64748B]"}`}>{selected.closed ? "مغلقة" : selected.presence === "online" ? "متصل" : "غير متصل"}</span>
                    </div>
                    <div className="flex shrink-0 items-center gap-2 bg-[#F0F3FF] px-4 py-2.5 text-[11px] text-[#244A9B] sm:px-5">
                      <FileText size={14} />
                      <span>{selected.reference}</span>
                    </div>
                    <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-y-contain bg-white px-5 py-6 sm:px-6">
                      {selected.messages.map((message) => {
                        const mine = message.sender === "me";
                        return (
                          <div key={message.id} className={`flex ${mine ? "justify-start" : "justify-end"}`}>
                            <div className={`max-w-[88%] rounded-[17px] px-4 py-3 sm:max-w-[76%] ${mine ? "rounded-br-[5px] bg-[#103B9B] text-white" : "rounded-bl-[5px] border border-[#E5E7EB] bg-white text-[#263244]"}`}>
                              {message.type === "file" ? (
                                <a href={message.dataUrl || "#"} download={message.fileName} onClick={(event) => { if (!message.dataUrl) event.preventDefault(); }} className={`flex items-center gap-2 text-[12px] ${mine ? "text-white" : "text-[#103B9B]"}`}>
                                  <FileText size={18} />
                                  <span className="min-w-0 break-all">مرفق: {message.fileName}</span>
                                  {message.fileSize && <span className="shrink-0 text-[10px] opacity-70">{message.fileSize}</span>}
                                </a>
                              ) : <p className="m-0 whitespace-pre-wrap break-words text-[12px] leading-6">{message.text}</p>}
                              <div className={`mt-1.5 flex items-center justify-end gap-1 text-[9px] ${mine ? "text-white/65" : "text-[#94A3B8]"}`}>
                                <span>{formatTime(message.createdAt)}</span>
                                {mine && <MessageStatus status={message.status} />}
                              </div>
                              {mine && message.status === "failed" && <button type="button" onClick={() => setConversations(retryLocalMessage(selected.id, message.id))} className="mt-2 flex items-center gap-1 text-[10px] text-white underline"><RefreshCw size={12}/> إعادة المحاولة</button>}
                            </div>
                          </div>
                        );
                      })}
                      <div ref={bottomRef} />
                    </div>

                    {selected.closed ? (
                      <div className="flex shrink-0 items-center gap-2 border-t border-[#E8EDF3] bg-[#F1F5F9] px-4 py-4 text-[11px] text-[#64748B] sm:px-5">
                        <LockKeyhole size={16} className="shrink-0" />
                        <span>هذه المحادثة مغلقة بعد انتهاء التدريب، ولا يمكن إرسال رسائل جديدة.</span>
                      </div>
                    ) : (
                      <>
                        {error && <div role="alert" className="flex items-center justify-between gap-3 border-t border-[#F5CACA] bg-[#FFF1F1] px-4 py-2.5 text-[11px] text-[#B4232D]"><span className="flex items-center gap-2"><AlertCircle size={15}/>{error}</span><button type="button" onClick={() => setError("")} aria-label="إغلاق التنبيه"><X size={15}/></button></div>}
                        {attachment && <div className="flex items-center justify-between gap-2 border-t border-[#E8EDF3] bg-[#F8FAFC] px-4 py-2 text-[11px]"><span className="truncate">المرفق: {attachment.name} · {attachment.sizeLabel}</span><button type="button" onClick={() => setAttachment(null)} aria-label="إزالة المرفق" className="text-[#B4232D]"><X size={15}/></button></div>}
                        <form onSubmit={send} className="flex shrink-0 items-center gap-2 border-t border-[#E8EDF3] px-3 py-3 sm:px-4">
                          <button type="submit" disabled={!draft.trim() && !attachment} aria-label="إرسال الرسالة" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#103B9B] text-white transition hover:bg-[#0B3286] disabled:cursor-not-allowed disabled:opacity-45"><Send size={18}/></button>
                          <div className="flex min-w-0 flex-1 items-center rounded-[11px] border border-[#E0E5EC] bg-[#F8FAFC] px-3 focus-within:border-[#103B9B]">
                            <textarea value={draft} onChange={(event) => setDraft(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); send(); } }} rows={1} placeholder="اكتب رسالتك..." className="max-h-24 min-h-[40px] min-w-0 flex-1 resize-y bg-transparent py-2.5 text-[12px] outline-none placeholder:text-[#94A3B8]" />
                            <input ref={fileRef} type="file" className="hidden" onChange={chooseAttachment} />
                            <button type="button" onClick={() => fileRef.current?.click()} aria-label="إرفاق ملف" className="flex h-9 w-8 shrink-0 items-center justify-center text-[#64748B] hover:text-[#103B9B]"><Paperclip size={19}/></button>
                          </div>
                        </form>
                        <p className="px-4 pb-2 text-center text-[9px] text-[#A0AAB8]">نظام تجريبي محلي — ستتم مزامنة الرسائل وحالات القراءة بعد ربط الخادم.</p>
                      </>
                    )}
                  </>
                ) : (
                  <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
                    <div className="flex h-[72px] w-[72px] items-center justify-center rounded-[18px] bg-[#EAF0FF] text-[#103B9B]"><Send size={31}/></div>
                    <h2 className="mt-4 text-[18px] font-bold text-[#1E293B]">لا توجد رسائل</h2>
                    <p className="mt-2 max-w-[360px] text-[12px] leading-6 text-[#7B8797]">اختر محادثة من القائمة أو ابدأ بمراسلة مشرفك الأكاديمي.</p>
                  </div>
                )}
              </section>

              {/* Conversation list: right side on desktop */}
              <aside dir="rtl" className={`${mobileShowConversation ? "hidden" : "flex"} order-1 h-[500px] min-h-0 min-w-0 flex-col overflow-hidden rounded-[13px] border border-[#E0E5EC] bg-white p-4 shadow-[0_2px_10px_rgba(15,23,42,0.025)] lg:order-2 lg:flex`}>
                <div className="relative">
                  <Search size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#94A3B8]" />
                  <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="بحث في المحادثات" className="h-10 w-full rounded-[10px] border border-[#E0E5EC] bg-[#FAFBFC] pr-9 pl-3 text-[12px] outline-none focus:border-[#103B9B]" />
                </div>
                <div className="mt-3 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setFilter("all")}
                    className={`min-h-[34px] rounded-[9px] border px-3 text-[11px] font-medium transition sm:px-4 ${
                      filter === "all"
                        ? "border-[#103B9B] bg-[#103B9B] text-white"
                        : "border-[#103B9B] bg-white text-[#103B9B] hover:bg-[#F0F4FF]"
                    }`}
                  >
                    الكل
                  </button>
                  <button
                    type="button"
                    onClick={() => setFilter("unread")}
                    className={`min-h-[34px] rounded-[9px] border px-3 text-[11px] font-medium transition sm:px-4 ${
                      filter === "unread"
                        ? "border-[#103B9B] bg-[#103B9B] text-white"
                        : "border-[#103B9B] bg-white text-[#103B9B] hover:bg-[#F0F4FF]"
                    }`}
                  >
                    غير مقروءة {unreadTotal > 0 ? `(${unreadTotal})` : ""}
                  </button>
                </div>
                <div className="mt-3 min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-y-contain">
                  {visibleConversations.length ? visibleConversations.map((conversation) => {
                    const last = conversation.messages.at(-1);
                    const active = selectedId === conversation.id;
                    const preview = last?.type === "file" ? `مرفق: ${last.fileName}` : last?.text || "لا توجد رسائل بعد";
                    return (
                      <button key={conversation.id} type="button" onClick={() => openConversation(conversation.id)} className={`flex w-full items-start gap-3 rounded-[12px] px-3 py-3 text-right transition ${active ? "bg-[#F0F2FF]" : "hover:bg-[#F8FAFC]"}`}>
                        <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#EAF0FF] text-[13px] font-bold text-[#103B9B]"><UserRound size={20} strokeWidth={1.8} /><span className={`absolute bottom-0 left-0 h-[9px] w-[9px] rounded-full border-2 border-white ${conversation.presence === "online" ? "bg-[#22C55E]" : "bg-[#94A3B8]"}`}/></span>
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center justify-between gap-2"><span className="truncate text-[12px] font-bold text-[#263244]">{conversation.name}</span><span className="shrink-0 text-[9px] text-[#94A3B8]">{last ? formatTime(last.createdAt) : ""}</span></span>
                          <span className="mt-1 block text-[10px] text-[#64748B]">{conversation.role}{conversation.closed ? " · مغلقة" : ""}</span>
                          <span className="mt-1 block truncate text-[10px] text-[#94A3B8]">{preview}</span>
                        </span>
                        {conversation.unreadCount > 0 && <span className="mt-1 flex h-[20px] min-w-[20px] shrink-0 items-center justify-center rounded-full bg-[#FF713D] px-1 text-[10px] font-bold text-white">{conversation.unreadCount}</span>}
                      </button>
                    );
                  }) : (
                    <div className="flex min-h-[210px] flex-col items-center justify-center px-3 text-center">
                      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#EAF0FF] text-[#103B9B]"><Mail size={22}/></div>
                      <h3 className="mt-3 text-[13px] font-bold text-[#263244]">لا توجد محادثات</h3>
                      <p className="mt-1 text-[11px] leading-5 text-[#94A3B8]">ستظهر هنا محادثاتك مع المشرف وجهة التدريب.</p>
                    </div>
                  )}
                </div>
                <div className="mt-3 flex items-start gap-2 rounded-[9px] bg-[#FFF4C7] px-3 py-3 text-[10px] leading-5 text-[#8A5A12]"><AlertCircle size={14} className="mt-0.5 shrink-0"/><span>يمكنك مراسلة الأطراف المرتبطة بطلباتك التدريبية فقط.</span></div>
              </aside>
            </div>
            <p className="mt-3 text-center text-[10px] text-[#A0AAB8]">حالات الاتصال والقراءة المعروضة حالياً تجريبية ومحفوظة على هذا الجهاز.</p>
          </div>
        </main>
      </div>
    </div>
  );
}
