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
  Reply,
  ArrowDown,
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
  isMessagePinned,
  isPinnedBy,
  markConversationRead,
  messagePreview,
  openConversationWith,
  pinnedMessagesOf,
  restoreChatMessage,
  sendChatMessage,
  subscribeChat,
  togglePinConversation,
  togglePinMessage,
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

/** The options menu of one message, opened under the message on its side. */
function MessageMenu({
  mine,
  canReply,
  pinned,
  editable,
  deletable,
  onReply,
  onTogglePin,
  onEdit,
  onCopy,
  onDelete,
  onClose,
}) {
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
      {canReply && (
        <button type="button" role="menuitem" onClick={onReply} className={`${item} text-[#172033]`}>
          <Reply size={14} /> رد
        </button>
      )}
      <button type="button" role="menuitem" onClick={onTogglePin} className={`${item} text-[#172033]`}>
        {pinned ? <PinOff size={14} /> : <Pin size={14} />} {pinned ? "إلغاء التثبيت" : "تثبيت الرسالة"}
      </button>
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
  const [replyingTo, setReplyingTo] = useState(""); // id of the other side's message being answered
  const [flashId, setFlashId] = useState(""); // message briefly highlighted after jumping to it
  const [pinIndex, setPinIndex] = useState(0); // which pinned message the bar shows
  const threadRef = useRef(null); // the scrolling message list (the page itself never scrolls for chat)
  const contentRef = useRef(null);
  const seenCount = useRef({ id: "", count: 0 });
  // Following the end of the list: true while I am at the latest message. `ourTop` is the position we
  // last scrolled to ourselves; if the list is elsewhere now, the user moved it (even if the browser
  // has not delivered that scroll event yet), so their position decides instead.
  const follow = useRef({ on: true, ourTop: 0 });
  const [newBelow, setNewBelow] = useState(0); // messages that arrived while reading older ones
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

  const NEAR_END = 80; // px from the end that still counts as "at the end"
  const prefersSmooth = () => !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const gapNow = () => {
    const el = threadRef.current;
    return el ? el.scrollHeight - el.scrollTop - el.clientHeight : 0;
  };
  /** Should the list stay at the end? Updates the decision if the user has moved the list. */
  const following = () => {
    const el = threadRef.current;
    if (el && Math.abs(el.scrollTop - follow.current.ourTop) >= 1) {
      follow.current = { on: gapNow() < NEAR_END, ourTop: el.scrollTop };
    }
    return follow.current.on;
  };
  const stickToEnd = () => {
    const el = threadRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
    follow.current = { on: true, ourTop: el.scrollTop };
  };
  // Scroll only the message list, never the page around it (scrollIntoView would move both).
  const scrollThread = (top, smooth) => threadRef.current?.scrollTo({ top, behavior: smooth ? "smooth" : "auto" });
  const scrollToEnd = (smooth) => {
    setNewBelow(0);
    if (!smooth) return stickToEnd();
    follow.current.on = true;
    // Smooth: start after the "new messages" button has been removed, since a layout change
    // during a smooth scroll makes the browser cancel it.
    requestAnimationFrame(() => scrollThread(threadRef.current?.scrollHeight || 0, true));
  };
  const onThreadScroll = () => {
    if (following() && gapNow() < NEAR_END) setNewBelow(0);
  };

  // Opening a conversation starts at its latest message (before paint, so there is no jump).
  useLayoutEffect(() => {
    if (!active) return;
    seenCount.current = { id: active.id, count: active.messages.length };
    setNewBelow(0);
    stickToEnd();
  }, [active?.id]);

  // While I am at the end, stay there when sizes change: the font finishing loading, the pinned or
  // reply bar opening above the composer, a new message... Reading older messages is left alone.
  useEffect(() => {
    const thread = threadRef.current;
    const content = contentRef.current;
    if (!thread || !content || typeof ResizeObserver === "undefined") return undefined;
    const keep = () => {
      if (following()) stickToEnd();
    };
    const observer = new ResizeObserver(keep);
    observer.observe(thread);
    observer.observe(content);
    return () => observer.disconnect();
  }, [active?.id]);

  // A new message: follow it if I sent it or was at the end; otherwise keep my place and show the
  // "new messages" button instead of pulling me away from what I am reading.
  useEffect(() => {
    if (!active) return;
    if (active.unread) markConversationRead(active.id, me);
    const before = seenCount.current.id === active.id ? seenCount.current.count : active.messages.length;
    seenCount.current = { id: active.id, count: active.messages.length };
    const added = active.messages.length - before;
    if (added <= 0) return;
    const last = active.messages[active.messages.length - 1];
    // An instant jump, like chat apps: a smooth scroll started while the new message is being laid
    // out gets cancelled by the browser and leaves the list short of the end.
    if (last?.from === me || following()) scrollToEnd(false);
    else setNewBelow((n) => n + added);
  }, [active?.id, active?.messages?.length]);

  // Leaving a conversation cancels an edit or reply in progress.
  useEffect(() => {
    setEditing(null);
    setReplyingTo("");
    setMenuFor("");
    setPinIndex(0);
  }, [active?.id]);

  const pins = active ? pinnedMessagesOf(active) : [];
  const shownPin = pins.length ? pins[pinIndex % pins.length] : null;
  const replyTarget = replyingTo ? active?.messages.find((m) => m.id === replyingTo) : null;
  // The message being answered was deleted meanwhile: drop the reply.
  useEffect(() => {
    if (replyingTo && (!replyTarget || replyTarget.deleted)) setReplyingTo("");
  }, [replyingTo, replyTarget]);

  const authorName = (m) => (m.from === me ? "أنت" : active?.otherInfo.name || "");

  /** Scroll to a message and highlight it for a moment (used by quotes and the pinned bar). */
  const jumpTo = (id) => {
    const node = document.getElementById(`msg-${id}`);
    if (!node) {
      toast({ title: "الرسالة لم تعد متاحة", tone: "info", duration: 2500 });
      return;
    }
    const thread = threadRef.current;
    const offset = node.getBoundingClientRect().top - thread.getBoundingClientRect().top;
    scrollThread(thread.scrollTop + offset - (thread.clientHeight - node.offsetHeight) / 2, prefersSmooth());
    setFlashId(id);
    setTimeout(() => setFlashId((v) => (v === id ? "" : v)), 1600);
  };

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
      } else {
        sendChatMessage(active.id, draft, me, { replyTo: replyingTo });
        setReplyingTo("");
      }
      setDraft("");
      setError("");
    } catch (err) {
      setError(err.message);
    }
  };

  const startReply = (m) => {
    setMenuFor("");
    if (editing) cancelEdit();
    setReplyingTo(m.id);
    setError("");
    requestAnimationFrame(() => composerRef.current?.focus({ preventScroll: true }));
  };
  const pinMessage = (m) => {
    setMenuFor("");
    try {
      const pinned = togglePinMessage(active.id, m.id, me);
      if (pinned) setPinIndex(0); // show the newly pinned message in the bar
      toast({
        title: pinned ? "تم تثبيت الرسالة للطرفين" : "تم إلغاء تثبيت الرسالة",
        tone: "success",
        duration: 2500,
      });
    } catch (err) {
      toast({ title: "تعذّر التثبيت", message: err.message, tone: "error" });
    }
  };
  const startEdit = (m) => {
    setMenuFor("");
    setReplyingTo("");
    setEditing({ id: m.id, text: m.text });
    setDraft(m.text);
    setError("");
    requestAnimationFrame(() => composerRef.current?.focus({ preventScroll: true }));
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
      className="flex h-[calc(100dvh-210px)] min-h-[340px] overflow-hidden rounded-xl border border-[#E2E8F0] bg-white"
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
            {shownPin && (
              <div className="flex items-center gap-2 border-b border-[#E2E8F0] bg-[#F5F8FF] px-4 py-2">
                <Pin size={14} className="shrink-0 text-[#103B9B]" aria-hidden="true" />
                <button
                  type="button"
                  onClick={() => {
                    jumpTo(shownPin.id);
                    if (pins.length > 1) setPinIndex((i) => (i + 1) % pins.length);
                  }}
                  title={pins.length > 1 ? "اضغط للانتقال إليها ثم إلى المثبتة التالية" : "اضغط للانتقال إلى الرسالة"}
                  className="min-w-0 flex-1 text-right"
                >
                  <span className="block text-[11px] font-bold text-[#103B9B]">
                    رسالة مثبتة{pins.length > 1 ? ` (${(pinIndex % pins.length) + 1} من ${pins.length})` : ""}
                  </span>
                  <span className="block truncate text-[12px] text-[#334155]">
                    {authorName(shownPin.message)}: {shownPin.message.text}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => pinMessage(shownPin.message)}
                  aria-label="إلغاء تثبيت الرسالة"
                  title="إلغاء تثبيت الرسالة"
                  className="shrink-0 rounded-md p-1.5 text-[#64748B] hover:bg-[#E2E8F0]"
                >
                  <PinOff size={15} />
                </button>
              </div>
            )}
            <div
              ref={threadRef}
              onScroll={onThreadScroll}
              data-chat-thread
              className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-[#F8FAFC] px-4 py-4"
            >
              <div ref={contentRef} className="space-y-2">
                {active.messages.length ? (
                  active.messages.map((m) => {
                    const mine = m.from === me;
                    const seen = (m.readBy || []).some((p) => p !== me);
                    const beingEdited = editing?.id === m.id;
                    const highlighted = beingEdited || replyingTo === m.id || flashId === m.id;
                    const pinned = isMessagePinned(active, m.id);
                    const quoted = m.replyTo ? active.messages.find((x) => x.id === m.replyTo) : null;
                    if (m.deleted)
                      return (
                        <div key={m.id} id={`msg-${m.id}`} className={`flex ${mine ? "justify-start" : "justify-end"}`}>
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
                        id={`msg-${m.id}`}
                        className={`group relative flex items-start gap-1 ${mine ? "flex-row justify-start" : "flex-row-reverse justify-start"}`}
                      >
                        <div
                          className={`max-w-[78%] rounded-xl px-3.5 py-2 text-[13px] leading-6 shadow-sm ${mine ? "rounded-br-[4px] bg-[#103B9B] text-white" : "rounded-bl-[4px] border border-[#E2E8F0] bg-white text-[#172033]"} ${highlighted ? "ring-2 ring-[#F97316] ring-offset-2" : ""} transition-shadow`}
                        >
                          {m.replyTo && (
                            <button
                              type="button"
                              onClick={() => quoted && !quoted.deleted && jumpTo(quoted.id)}
                              disabled={!quoted || quoted.deleted}
                              className={`mb-1.5 block w-full rounded-md border-r-[3px] px-2.5 py-1 text-right text-[12px] leading-5 ${mine ? "border-white/70 bg-white/15 text-white/90" : "border-[#103B9B] bg-[#F1F5F9] text-[#475569]"} enabled:cursor-pointer`}
                            >
                              <b className="block text-[11px]">{quoted ? authorName(quoted) : ""}</b>
                              <span className={`block truncate ${!quoted || quoted.deleted ? "italic" : ""}`}>
                                {!quoted ? "الرسالة غير متاحة" : messagePreview(quoted)}
                              </span>
                            </button>
                          )}
                          <p className="whitespace-pre-wrap break-words">{m.text}</p>
                          <span
                            className={`mt-0.5 flex items-center justify-end gap-1 text-[11px] ${mine ? "text-white/70" : "text-[#94A3B8]"}`}
                          >
                            {pinned && <Pin size={11} aria-label="مثبتة" />}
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
                              canReply={!mine}
                              pinned={pinned}
                              editable={canEditMessage(m, me)}
                              deletable={canDeleteMessage(m, me)}
                              onReply={() => startReply(m)}
                              onTogglePin={() => pinMessage(m)}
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
              </div>
              {newBelow > 0 && (
                <div className="pointer-events-none sticky bottom-1 flex justify-center">
                  <button
                    type="button"
                    onClick={() => scrollToEnd(prefersSmooth())}
                    className="pointer-events-auto flex items-center gap-1.5 rounded-full bg-[#103B9B] px-3.5 py-1.5 text-[12px] font-semibold text-white shadow-lg hover:bg-[#0A2C78]"
                  >
                    <ArrowDown size={14} />
                    {newBelow === 1 ? "رسالة جديدة" : `${newBelow} رسائل جديدة`}
                  </button>
                </div>
              )}
            </div>
            {replyTarget && (
              <div className="flex items-center gap-2 border-t border-[#BFDBFE] bg-[#EFF6FF] px-4 py-2 text-[12px]">
                <Reply size={14} className="shrink-0 text-[#103B9B]" aria-hidden="true" />
                <button type="button" onClick={() => jumpTo(replyTarget.id)} className="min-w-0 flex-1 text-right">
                  <b className="text-[#103B9B]">الرد على {authorName(replyTarget)}</b>
                  <span className="block truncate text-[#334155]">{replyTarget.text}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setReplyingTo("")}
                  aria-label="إلغاء الرد"
                  className="rounded-md p-1 text-[#103B9B] hover:bg-[#DBEAFE]"
                >
                  <X size={15} />
                </button>
              </div>
            )}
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
                  if (e.key === "Escape" && replyingTo) setReplyingTo("");
                }}
                placeholder={
                  editing ? "عدّل رسالتك ثم اضغط Enter للحفظ" : replyTarget ? "اكتب ردك..." : "اكتب رسالتك..."
                }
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
