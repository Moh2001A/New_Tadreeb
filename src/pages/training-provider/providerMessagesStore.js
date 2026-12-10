import { getCurrentUser } from "../../api/auth";

const STORAGE_KEY = "tadreeb-provider-messages-v1";
export const MESSAGES_EVENT = "tadreeb-provider-messages-updated";

function currentUserKey() {
  const user = getCurrentUser();
  return String(user?.id || user?.username || "provider");
}

function makeSeed() {
  const now = Date.now();
  const minutesAgo = (minutes) => new Date(now - minutes * 60_000).toISOString();
  return [
    { id: "student-1", name: "هبة سامي القدرة", role: "طالبة", presence: "offline", lastSeenAt: minutesAgo(20), unreadCount: 1, closed: false, reference: "متابعة مواعيد التدريب", messages: [
      { id: "s1", sender: "them", type: "text", text: "مرحباً، هل يمكن مشاركة مواعيد تدريب تطوير الويب؟", createdAt: minutesAgo(35), status: "read" },
      { id: "s2", sender: "me", type: "text", text: "أهلاً هبة، التدريب في مقر الشركة. سنشارك تفاصيل الدوام بعد مراجعة الطلب.", createdAt: minutesAgo(27), status: "read" },
      { id: "s3", sender: "them", type: "text", text: "شكراً لكم، سأتابع حالة الطلب من البوابة.", createdAt: minutesAgo(22), status: "delivered", unread: true }
    ] },
    { id: "academic-1", name: "د. سامر النجار", role: "مشرف أكاديمي", presence: "offline", lastSeenAt: minutesAgo(1440), unreadCount: 0, closed: false, reference: "متابعة الطلاب المقبولين", messages: [
      { id: "a1", sender: "them", type: "text", text: "صباح الخير، هل يمكن مشاركة قائمة الطلاب المقبولين في فرص هذا الفصل؟", createdAt: minutesAgo(1454), status: "read" },
      { id: "a2", sender: "me", type: "text", text: "صباح النور دكتور سامر، سنشارك القائمة بعد الانتهاء من مراجعة الطلبات.", createdAt: minutesAgo(1446), status: "read" },
      { id: "a3", sender: "them", type: "text", text: "شكراً لكم، يرجى تضمين أسماء المشرفين الميدانيين عند توفرها.", createdAt: minutesAgo(1440), status: "read" }
    ] }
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
