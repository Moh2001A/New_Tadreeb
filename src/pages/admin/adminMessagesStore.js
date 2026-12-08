import { getCurrentUser } from "../../api/auth";

const STORAGE_KEY = "tadreeb-admin-messages-v1";
export const MESSAGES_EVENT = "tadreeb-admin-messages-updated";

function currentUserKey() {
  const user = getCurrentUser();
  return String(user?.id || user?.username || "admin");
}

function makeSeed() {
  const now = Date.now();
  const minutesAgo = (minutes) => new Date(now - minutes * 60_000).toISOString();
  return [
    { id: "student-1", name: "أمل أحمد ضياء أبو زيد", role: "طالبة · 20231234 · برمجيات وقواعد بيانات", presence: "offline", lastSeenAt: minutesAgo(60), unreadCount: 1, closed: false, reference: "متابعة التقرير الأسبوعي", messages: [
      { id: "a1", sender: "me", type: "text", text: "يرجى رفع التقرير الأسبوعي عند الانتهاء من مراجعته.", createdAt: minutesAgo(120), status: "read" },
      { id: "a2", sender: "them", type: "text", text: "شكراً دكتور، تم رفع التقرير الأسبوعي.", createdAt: minutesAgo(60), status: "delivered", unread: true }
    ] },
    { id: "provider-1", name: "شركة التقنية الحديثة", role: "جهة تدريب", presence: "offline", lastSeenAt: minutesAgo(1440), unreadCount: 0, closed: false, reference: "متابعة اعتماد الجهة", messages: [{ id: "p1", sender: "them", type: "text", text: "نرجو اعتماد الجهة في أقرب وقت.", createdAt: minutesAgo(1440), status: "read" }] },
    { id: "student-2", name: "أنس كمال البيطار", role: "طالب", presence: "offline", lastSeenAt: minutesAgo(2880), unreadCount: 0, closed: false, reference: "متابعة التدريب", messages: [{ id: "b1", sender: "them", type: "text", text: "هل يمكن تحديد موعد للمتابعة؟", createdAt: minutesAgo(2880), status: "read" }] }
  ];
}

function readAll() {
  try {
    const raw = localStorage.getItem(`${STORAGE_KEY}:${currentUserKey()}`);
    if (!raw) return makeSeed();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : makeSeed();
  } catch {
    return makeSeed();
  }
}

function writeAll(conversations) {
  try {
    localStorage.setItem(`${STORAGE_KEY}:${currentUserKey()}`, JSON.stringify(conversations));
    window.dispatchEvent(new CustomEvent(MESSAGES_EVENT, { detail: { userKey: currentUserKey() } }));
  } catch {
    // The page remains usable for this session if browser storage is unavailable.
  }
}

export function getConversations() {
  const conversations = readAll();
  try {
    if (!localStorage.getItem(`${STORAGE_KEY}:${currentUserKey()}`)) writeAll(conversations);
  } catch { /* Storage may be disabled. */ }
  return conversations;
}

export function getUnreadMessageCount() {
  return getConversations().reduce((total, conversation) => total + (conversation.unreadCount || 0), 0);
}

export function markConversationRead(conversationId) {
  const conversations = getConversations().map((conversation) => {
    if (conversation.id !== conversationId) return conversation;
    return {
      ...conversation,
      unreadCount: 0,
      messages: conversation.messages.map((message) =>
        message.sender === "them" ? { ...message, unread: false, status: "read" } : message
      ),
    };
  });
  writeAll(conversations);
  return conversations;
}

export function sendLocalMessage(conversationId, payload) {
  const conversations = getConversations().map((conversation) => {
    if (conversation.id !== conversationId || conversation.closed) return conversation;
    return {
      ...conversation,
      messages: [
        ...conversation.messages,
        {
          id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          sender: "me",
          ...payload,
          createdAt: new Date().toISOString(),
          status: "delivered",
        },
      ],
    };
  });
  writeAll(conversations);
  return conversations;
}


export function updateLocalMessage(conversationId, messageId, text) {
  const cleanText = String(text || "").trim();
  if (!cleanText) return getConversations();
  const conversations = getConversations().map((conversation) => {
    if (conversation.id !== conversationId) return conversation;
    return {
      ...conversation,
      messages: conversation.messages.map((message) =>
        message.id === messageId && message.sender === "me" && message.type === "text"
          ? { ...message, text: cleanText, editedAt: new Date().toISOString() }
          : message
      ),
    };
  });
  writeAll(conversations);
  return conversations;
}

export function deleteLocalMessage(conversationId, messageId) {
  const conversations = getConversations().map((conversation) => {
    if (conversation.id !== conversationId) return conversation;
    return {
      ...conversation,
      pinnedMessageId: conversation.pinnedMessageId === messageId ? null : conversation.pinnedMessageId,
      messages: conversation.messages.filter((message) =>
        !(message.id === messageId && message.sender === "me")
      ),
    };
  });
  writeAll(conversations);
  return conversations;
}

export function togglePinnedLocalMessage(conversationId, messageId) {
  const conversations = getConversations().map((conversation) => {
    if (conversation.id !== conversationId) return conversation;
    return {
      ...conversation,
      pinnedMessageId: conversation.pinnedMessageId === messageId ? null : messageId,
    };
  });
  writeAll(conversations);
  return conversations;
}

export function retryLocalMessage(conversationId, messageId) {
  const conversations = getConversations().map((conversation) => {
    if (conversation.id !== conversationId) return conversation;
    return {
      ...conversation,
      messages: conversation.messages.map((message) =>
        message.id === messageId ? { ...message, status: "delivered" } : message
      ),
    };
  });
  writeAll(conversations);
  return conversations;
}

export function restoreLocalMessage(conversationId, message, index, wasPinned) {
  const conversations = getConversations().map(conversation => {
    if (conversation.id !== conversationId || message.sender !== "me" || conversation.messages.some(m => m.id === message.id)) return conversation;
    const messages = [...conversation.messages];
    messages.splice(Math.max(0, Math.min(index, messages.length)), 0, message);
    return { ...conversation, messages, pinnedMessageId: wasPinned && !conversation.pinnedMessageId ? message.id : conversation.pinnedMessageId };
  });
  localStorage.setItem(`${STORAGE_KEY}:${currentUserKey()}`, JSON.stringify(conversations));
  window.dispatchEvent(new CustomEvent(MESSAGES_EVENT, { detail: { userKey: currentUserKey() } }));
  return conversations;
}
