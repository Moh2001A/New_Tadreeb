import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Ban,
  Check,
  CheckCheck,
  Copy,
  MessageSquarePlus,
  MoreVertical,
  Pencil,
  Pin,
  PinOff,
  Search,
  Send,
  Trash2,
  X,
} from "lucide-react";
import {
  allowedContacts,
  canDeleteMessage,
  canEditMessage,
  currentParticipant,
  deleteChatMessage,
  describe,
  editChatMessage,
  getConversation,
  getMyConversations,
  isPinnedBy,
  markConversationRead,
  messagePreview,
  openConversationWith,
  restoreChatMessage,
  sendChatMessage,
  subscribeChat,
  togglePinConversation,
} from "../../services/chatStore";
import { toast } from "../../services/toast";

function timeLabel(value) {
  if (!value) return "";
  const date = new Date(value);
  const today = new Date();
  return date.toDateString() === today.toDateString()
    ? date.toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" })
    : date.toLocaleDateString("ar-EG", { day: "numeric", month: "short" });
}

/** The options menu of one message (edit / copy / delete), opened under the message on its side. */
function MessageMenu({ mine, editable, deletable, onEdit, onCopy, onDelete, onClose }) {
  const ref = useRef(null);
  const [upward, setUpward] = useState(false);
  // Open upward when there is no room below (e.g. the last message, just above the composer).
  // Measured before the browser paints, so the menu never flickers in the wrong place.
  useLayoutEffect(() => {
    const menu = ref.current?.getBoundingClientRect();
    const box = ref.current?.closest("[data-chat-thread]")?.getBoundingClientRect();
    if (menu && box && menu.bottom > box.bottom && menu.top - box.top > menu.height) setUpward(true);
  }, []);
  useEffect(() => {
    const outside = (event) => {
      if (ref.current && !ref.current.contains(event.target)) onClose();
    };
    const escape = (event) => event.key === "Escape" && onClose();
    document.addEventListener("mousedown", outside);
    document.addEventListener("keydown", escape);
    ref.current?.querySelector("button")?.focus({ preventScroll: true });
    return () => {
      document.removeEventListener("mousedown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [onClose]);
  const item = "flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-right text-[12px] hover:bg-[#F5F8FF]";
  return (
    <div
      ref={ref}
      role="menu"
      className={`absolute z-20 w-40 rounded-lg border border-[#E2E8F0] bg-white p-1 shadow-lg ${upward ? "bottom-full mb-1" : "top-full mt-1"} ${mine ? "right-0" : "left-0"}`}
    >
      {editable && (
        <button type="button" role="menuitem" onClick={onEdit} className={`${item} text-[#172033]`}>
          <Pencil size={14} /> تعديل
        </button>
      )}
      <button type="button" role="menuitem" onClick={onCopy} className={`${item} text-[#172033]`}>
        <Copy size={14} /> نسخ النص
      </button>
      {deletable && (
        <button type="button" role="menuitem" onClick={onDelete} className={`${item} text-red-600 hover:bg-red-50`}>
          <Trash2 size={14} /> حذف للطرفين
        </button>
      )}
    </div>
  );
}

function Avatar({ info, size = 44 }) {
  return (
    <span
      style={{ width: size, height: size }}
      className="flex shrink-0 items-center justify-center rounded-full bg-[#EAF0FC] text-[13px] font-bold text-[#103B9B]"
    >
      {info.initials || "؟"}
    </span>
  );
}

/**
 * The messaging page shared by the three portals. ?to=<participant> opens (or starts) the
 * conversation with that participant; ?c=<id> opens an existing conversation.
 */
export default function ChatPanel() {
  const me = currentParticipant();
  const navigate = useNavigate();
  const location = useLocation();
  const [conversations, setConversations] = useState(() => getMyConversations(me));
  const [activeId, setActiveId] = useState("");
  const [query, setQuery] = useState("");
  const [draft, setDraft] = useState("");
  const [picker, setPicker] = useState(false);
  const [pickerQuery, setPickerQuery] = useState("");
  const [error, setError] = useState("");
  const [menuFor, setMenuFor] = useState("");
  const [editing, setEditing] = useState(null); // { id, text } of the message being edited
  const endRef = useRef(null);
  const composerRef = useRef(null);

  useEffect(() => subscribeChat(() => setConversations(getMyConversations(me))), [me]);

  // Deep links from the "مراسلة" buttons and from notifications.
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const to = params.get("to");
    const c = params.get("c");
    try {
      if (to) setActiveId(openConversationWith(to, me));
      else if (c) setActiveId(c);
      setError("");
    } catch (err) {
      setError(err.message);
    }
    if (to || c) setConversations(getMyConversations(me));
  }, [location.search, me]);

  const active = useMemo(() => {
    const found = conversations.find((c) => c.id === activeId);
    if (found) return found;
    const raw = activeId ? getConversation(activeId) : null;
    if (!raw || !raw.participants.includes(me)) return null;
    const other = raw.participants.find((p) => p !== me);
    return { ...raw, other, otherInfo: describe(other), unread: 0 };
  }, [conversations, activeId, me]);

  useEffect(() => {
    if (!active) return;
    if (active.unread) markConversationRead(active.id, me);
    endRef.current?.scrollIntoView({ block: "end" });
  }, [active?.id, active?.messages?.length]);

  // Leaving a conversation cancels an edit in progress.
  useEffect(() => {
    setEditing(null);
    setMenuFor("");
  }, [active?.id]);

  const shown = conversations.filter((c) => !query.trim() || c.otherInfo.name.includes(query.trim()));
  const contacts = picker
    ? allowedContacts(me).filter((c) => !pickerQuery.trim() || `${c.name} ${c.role}`.includes(pickerQuery.trim()))
    : [];

  const open = (id) => {
    setActiveId(id);
    navigate(`${location.pathname}?c=${encodeURIComponent(id)}`, { replace: true });
  };
  const startWith = (other) => {
    try {
      open(openConversationWith(other, me));
      setPicker(false);
      setPickerQuery("");
      setConversations(getMyConversations(me));
    } catch (err) {
      setError(err.message);
    }
  };
  const send = (event) => {
    event.preventDefault();
    if (!active || !draft.trim()) return;
    try {
      if (editing) {
        editChatMessage(active.id, editing.id, draft, me);
        setEditing(null);
        toast({ title: "تم تعديل الرسالة", tone: "success", duration: 2500 });
      } else sendChatMessage(active.id, draft, me);
      setDraft("");
      setError("");
    } catch (err) {
      setError(err.message);
    }
  };

  const startEdit = (m) => {
    setMenuFor("");
    setEditing({ id: m.id, text: m.text });
    setDraft(m.text);
    setError("");
    requestAnimationFrame(() => composerRef.current?.focus());
  };
  const cancelEdit = () => {
    setEditing(null);
    setDraft("");
  };
  const copyMessage = async (m) => {
    setMenuFor("");
    try {
      await navigator.clipboard.writeText(m.text);
      toast({ title: "تم نسخ نص الرسالة", tone: "success", duration: 2000 });
    } catch {
      toast({ title: "تعذّر النسخ", message: "انسخ النص يدوياً.", tone: "error" });
    }
  };
  // Deleting needs no confirmation dialog: the toast offers an immediate undo.
  const removeMessage = (m) => {
    setMenuFor("");
    if (editing?.id === m.id) cancelEdit();
    try {
      const conversationId = active.id;
      const original = deleteChatMessage(conversationId, m.id, me);
      toast({
        title: "تم حذف الرسالة للطرفين",
        tone: "success",
        duration: 6000,
        action: {
          label: "تراجع",
          onClick: () => {
            try {
              restoreChatMessage(conversationId, m.id, original, me);
              toast({ title: "تمت استعادة الرسالة", tone: "success", duration: 2500 });
            } catch (err) {
              toast({ title: "تعذّرت الاستعادة", message: err.message, tone: "error" });
            }
          },
        },
      });
    } catch (err) {
      toast({ title: "تعذّر حذف الرسالة", message: err.message, tone: "error" });
    }
  };
  const togglePin = () => {
    try {
      const pinned = togglePinConversation(active.id, me);
      toast({
        title: pinned ? "تم تثبيت المحادثة في أعلى القائمة" : "تم إلغاء تثبيت المحادثة",
        tone: "success",
        duration: 2500,
      });
    } catch (err) {
      toast({ title: "تعذّر التثبيت", message: err.message, tone: "error" });
    }
  };
  const activePinned = active ? isPinnedBy(active, me) : false;

  return (
    <div
      dir="rtl"
      className="flex h-[calc(100dvh-210px)] min-h-[520px] overflow-hidden rounded-xl border border-[#E2E8F0] bg-white"
    >
      {/* Conversation list */}
      <aside
        className={`${active ? "hidden md:flex" : "flex"} w-full shrink-0 flex-col border-l border-[#E2E8F0] md:w-[320px]`}
      >
        <div className="space-y-3 border-b border-[#E2E8F0] p-4">
          <button
            type="button"
            onClick={() => setPicker(true)}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#103B9B] text-[13px] font-semibold text-white hover:bg-[#0A2C78]"
          >
            <MessageSquarePlus size={17} /> محادثة جديدة
          </button>
          <label className="flex h-10 items-center gap-2 rounded-lg border border-[#E2E8F0] px-3">
            <Search size={15} className="text-[#94A3B8]" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="ابحث في المحادثات..."
              className="h-full min-w-0 flex-1 bg-transparent text-[12px] outline-none"
            />
          </label>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">
          {shown.length ? (
            shown.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => open(c.id)}
                className={`flex w-full items-center gap-3 border-b border-[#F1F5F9] px-4 py-3 text-right transition hover:bg-[#F5F8FF] ${active?.id === c.id ? "bg-[#EEF3FF]" : ""}`}
              >
                <Avatar info={c.otherInfo} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-2">
                    <b className="flex min-w-0 items-center gap-1.5 text-[13px] text-[#172033]">
                      <span className="truncate">{c.otherInfo.name}</span>
                      {c.pinned && <Pin size={12} className="shrink-0 text-[#103B9B]" aria-label="مثبتة" />}
                    </b>
                    <span className="shrink-0 text-[11px] text-[#94A3B8]">{timeLabel(c.last?.at || c.createdAt)}</span>
                  </span>
                  <span className="mt-0.5 flex items-center justify-between gap-2">
                    <span className={`truncate text-[11px] text-[#64748B] ${c.last?.deleted ? "italic" : ""}`}>
                      {c.last ? `${c.last.from === me ? "أنت: " : ""}${messagePreview(c.last)}` : c.otherInfo.role}
                    </span>
                    {c.unread > 0 && (
                      <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-[#F97316] px-1.5 text-[11px] font-bold text-white">
                        {c.unread}
                      </span>
                    )}
                  </span>
                </span>
              </button>
            ))
          ) : (
            <p className="p-8 text-center text-[12px] leading-6 text-[#94A3B8]">
              {conversations.length ? "لا توجد نتائج." : "لا توجد محادثات بعد. ابدأ محادثة جديدة."}
            </p>
          )}
        </div>
      </aside>

      {/* Thread */}
      <section className={`${active ? "flex" : "hidden md:flex"} min-w-0 flex-1 flex-col`}>
        {active ? (
          <>
            <header className="flex items-center gap-3 border-b border-[#E2E8F0] px-4 py-3">
              <button
                type="button"
                onClick={() => {
                  setActiveId("");
                  navigate(location.pathname, { replace: true });
                }}
                aria-label="رجوع"
                className="rounded-lg p-1.5 text-[#64748B] hover:bg-slate-100 md:hidden"
              >
                <ArrowRight size={18} />
              </button>
              <Avatar info={active.otherInfo} size={40} />
              <div className="min-w-0 flex-1">
                <h2 className="truncate text-[14px] font-bold text-[#172033]">{active.otherInfo.name}</h2>
                <p className="truncate text-[11px] text-[#64748B]">{active.otherInfo.role}</p>
              </div>
              <button
                type="button"
                onClick={togglePin}
                aria-pressed={activePinned}
                title={activePinned ? "إلغاء تثبيت المحادثة" : "تثبيت المحادثة في أعلى القائمة"}
                aria-label={activePinned ? "إلغاء تثبيت المحادثة" : "تثبيت المحادثة"}
                className={`shrink-0 rounded-lg p-2 transition hover:bg-slate-100 ${activePinned ? "text-[#103B9B]" : "text-[#64748B]"}`}
              >
                {activePinned ? <PinOff size={18} /> : <Pin size={18} />}
              </button>
            </header>
            <div data-chat-thread className="min-h-0 flex-1 space-y-2 overflow-y-auto bg-[#F8FAFC] px-4 py-4">
              {active.messages.length ? (
                active.messages.map((m) => {
                  const mine = m.from === me;
                  const seen = (m.readBy || []).some((p) => p !== me);
                  const beingEdited = editing?.id === m.id;
                  if (m.deleted)
                    return (
                      <div key={m.id} className={`flex ${mine ? "justify-start" : "justify-end"}`}>
                        <div className="flex max-w-[78%] items-center gap-2 rounded-xl border border-dashed border-[#CBD5E1] bg-white/70 px-3.5 py-2 text-[12px] italic text-[#94A3B8]">
                          <Ban size={14} aria-hidden="true" />
                          {mine ? "حذفت هذه الرسالة" : "تم حذف هذه الرسالة"}
                          <span className="not-italic text-[11px]">· {timeLabel(m.deletedAt || m.at)}</span>
                        </div>
                      </div>
                    );
                  return (
                    <div
                      key={m.id}
                      className={`group relative flex items-start gap-1 ${mine ? "flex-row justify-start" : "flex-row-reverse justify-start"}`}
                    >
                      <div
                        className={`max-w-[78%] rounded-xl px-3.5 py-2 text-[13px] leading-6 shadow-sm ${mine ? "rounded-br-[4px] bg-[#103B9B] text-white" : "rounded-bl-[4px] border border-[#E2E8F0] bg-white text-[#172033]"} ${beingEdited ? "ring-2 ring-[#F97316] ring-offset-2" : ""}`}
                      >
                        <p className="whitespace-pre-wrap break-words">{m.text}</p>
                        <span
                          className={`mt-0.5 flex items-center justify-end gap-1 text-[11px] ${mine ? "text-white/70" : "text-[#94A3B8]"}`}
                        >
                          {m.editedAt && <span title={`عُدّلت ${timeLabel(m.editedAt)}`}>مُعدّلة ·</span>}
                          {timeLabel(m.at)}
                          {mine && (seen ? <CheckCheck size={13} /> : <Check size={13} />)}
                        </span>
                      </div>
                      <div className="shrink-0">
                        <button
                          type="button"
                          onClick={() => setMenuFor((v) => (v === m.id ? "" : m.id))}
                          aria-label="خيارات الرسالة"
                          aria-haspopup="menu"
                          aria-expanded={menuFor === m.id}
                          className={`rounded-md p-1 text-[#94A3B8] transition hover:bg-slate-200 hover:text-[#475569] focus:opacity-100 md:opacity-0 md:group-hover:opacity-100 ${menuFor === m.id ? "md:opacity-100" : ""}`}
                        >
                          <MoreVertical size={16} />
                        </button>
                        {menuFor === m.id && (
                          <MessageMenu
                            mine={mine}
                            editable={canEditMessage(m, me)}
                            deletable={canDeleteMessage(m, me)}
                            onEdit={() => startEdit(m)}
                            onCopy={() => copyMessage(m)}
                            onDelete={() => removeMessage(m)}
                            onClose={() => setMenuFor("")}
                          />
                        )}
                      </div>
                    </div>
                  );
                })
              ) : (
                <p className="pt-16 text-center text-[12px] text-[#94A3B8]">
                  ابدأ المحادثة مع {active.otherInfo.name}.
                </p>
              )}
              <div ref={endRef} />
            </div>
            {editing && (
              <div className="flex items-center gap-2 border-t border-[#FED7AA] bg-[#FFF7ED] px-4 py-2 text-[12px]">
                <Pencil size={14} className="shrink-0 text-[#EA580C]" aria-hidden="true" />
                <span className="min-w-0 flex-1">
                  <b className="text-[#9A3412]">تعديل الرسالة</b>
                  <span className="block truncate text-[#7C2D12]/80">{editing.text}</span>
                </span>
                <button
                  type="button"
                  onClick={cancelEdit}
                  aria-label="إلغاء التعديل"
                  className="rounded-md p-1 text-[#9A3412] hover:bg-[#FFEDD5]"
                >
                  <X size={15} />
                </button>
              </div>
            )}
            <form onSubmit={send} className="flex items-end gap-2 border-t border-[#E2E8F0] p-3">
              <textarea
                ref={composerRef}
                rows={1}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) send(e);
                  if (e.key === "Escape" && editing) cancelEdit();
                }}
                placeholder={editing ? "عدّل رسالتك ثم اضغط Enter للحفظ" : "اكتب رسالتك..."}
                className="max-h-32 min-h-[44px] flex-1 resize-none rounded-lg border border-[#E2E8F0] px-3 py-2.5 text-[13px] outline-none focus:border-[#103B9B]"
              />
              <button
                type="submit"
                disabled={!draft.trim()}
                aria-label={editing ? "حفظ التعديل" : "إرسال"}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#103B9B] text-white hover:bg-[#0A2C78] disabled:opacity-40"
              >
                {editing ? <Check size={19} /> : <Send size={18} className="-scale-x-100" />}
              </button>
            </form>
          </>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center p-8 text-center text-[#94A3B8]">
            <MessageSquarePlus size={34} />
            <p className="mt-3 text-[13px]">اختر محادثة من القائمة أو ابدأ محادثة جديدة.</p>
          </div>
        )}
        {error && (
          <p role="alert" className="border-t border-red-100 bg-red-50 px-4 py-2 text-[12px] text-red-700">
            {error}
          </p>
        )}
      </section>

      {picker && (
        <div
          className="fixed inset-0 z-[150] flex items-center justify-center bg-[#07152F]/55 p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setPicker(false);
          }}
        >
          <div
            dir="rtl"
            role="dialog"
            aria-modal="true"
            className="flex max-h-[80vh] w-full max-w-md flex-col rounded-2xl bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#E2E8F0] px-5 py-4">
              <h2 className="text-[16px] font-bold text-[#172033]">محادثة جديدة</h2>
              <button
                type="button"
                onClick={() => setPicker(false)}
                aria-label="إغلاق"
                className="rounded-lg p-1.5 text-[#64748B] hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>
            <div className="p-4">
              <label className="flex h-10 items-center gap-2 rounded-lg border border-[#E2E8F0] px-3">
                <Search size={15} className="text-[#94A3B8]" />
                <input
                  autoFocus
                  value={pickerQuery}
                  onChange={(e) => setPickerQuery(e.target.value)}
                  placeholder="ابحث بالاسم..."
                  className="h-full min-w-0 flex-1 bg-transparent text-[12px] outline-none"
                />
              </label>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-3">
              {contacts.length ? (
                contacts.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => startWith(c.id)}
                    className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-right hover:bg-[#F5F8FF]"
                  >
                    <Avatar info={c} size={38} />
                    <span className="min-w-0">
                      <b className="block truncate text-[13px] text-[#172033]">{c.name}</b>
                      <span className="block truncate text-[11px] text-[#64748B]">
                        {c.role}
                        {c.context ? ` · ${c.context}` : ""}
                      </span>
                    </span>
                  </button>
                ))
              ) : (
                <p className="p-6 text-center text-[12px] leading-6 text-[#94A3B8]">
                  لا يوجد من يمكنك مراسلته حالياً. تظهر جهة التدريب هنا بعد التقديم على إحدى فرصها.
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
