import { getCurrentUser } from "../../api/auth";

const STORAGE_KEY = "tadreeb-student-messages-v1";
export const MESSAGES_EVENT = "tadreeb-student-messages-updated";

function currentUserKey() {
  const user = getCurrentUser();
  return String(user?.id || user?.username || "student");
}

function makeSeed() {
  const now = Date.now();
  const minutesAgo = (minutes) => new Date(now - minutes * 60_000).toISOString();
  return [
    {
      id: "supervisor-1",
      name: "د. سمير مصطفى خليل",
      role: "المشرف الأكاديمي",
      avatar: "س",
      presence: "online",
      lastSeenAt: null,
      unreadCount: 2,
      closed: false,
      reference: "طلب تدريب رقم TR-2026-045#",
      messages: [
        { id: "s1", sender: "them", type: "text", text: "مرحباً أمل، يرجى إرسال تقرير الأسبوع الأول قبل نهاية الأسبوع.", createdAt: minutesAgo(52), status: "read" },
        { id: "s2", sender: "me", type: "text", text: "حاضر دكتور، سأرسله اليوم.", createdAt: minutesAgo(44), status: "read" },
        { id: "s3", sender: "me", type: "file", fileName: "تقرير_الأسبوع_الأول.pdf", fileSize: "1.2 MB", createdAt: minutesAgo(43), status: "delivered" },
        { id: "s3b", sender: "me", type: "text", text: "سأرسل النسخة النهائية بعد مراجعة الملاحظات.", createdAt: minutesAgo(35), status: "sent" },
        { id: "s4", sender: "them", type: "text", text: "يرجى التأكد من إضافة توقيع المشرف الميداني قبل الإرسال النهائي.", createdAt: minutesAgo(8), status: "delivered", unread: true },
        { id: "s5", sender: "them", type: "text", text: "هل تمكنتِ من مراجعة الملاحظات؟", createdAt: minutesAgo(5), status: "delivered", unread: true },
      ],
    },
    {
      id: "provider-1",
      name: "شركة التقنية الحديثة",
      role: "جهة التدريب",
      avatar: "ت",
      presence: "offline",
      lastSeenAt: minutesAgo(15),
      unreadCount: 1,
      closed: false,
      reference: "طلب تدريب رقم TR-2026-045#",
      messages: [
        { id: "p1", sender: "them", type: "text", text: "تم استلام طلبك، وسيتم مراجعة البيانات وإبلاغك بالتحديثات.", createdAt: minutesAgo(24), status: "read" },
        { id: "p2", sender: "them", type: "text", text: "يرجى إحضار نسخة من الهوية عند بدء التدريب.", createdAt: minutesAgo(12), status: "delivered", unread: true },
      ],
    },
    {
      id: "closed-1",
      name: "وحدة التدريب الميداني",
      role: "إدارة التدريب",
      avatar: "و",
      presence: "offline",
      lastSeenAt: minutesAgo(60 * 24),
      unreadCount: 0,
      closed: true,
      reference: "طلب تدريب رقم TR-2026-012#",
      messages: [
        { id: "c1", sender: "them", type: "text", text: "تم إغلاق هذه المحادثة بعد انتهاء إجراءات الطلب.", createdAt: minutesAgo(60 * 26), status: "read" },
      ],
    },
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
