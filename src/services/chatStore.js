// One shared store of conversations between the three portals (student, training provider,
// academic supervisor). Each conversation has exactly two participants and both read the same
// messages, so a message sent from one portal appears in the other one.
//
// Participant ids: "student:<universityId>", "provider:<organizationId>", "admin".
import { getCurrentUser } from "../api/auth";
import { readDemoDb } from "../api/demoMode";
import { getActiveProviderOrganizationId } from "./providerOrganization";
import { getOrganization, getOrganizations } from "../pages/admin/trainingOrganizationsStore";
import { pushRoleNotification, updateRoleNotificationsByRef } from "./roleNotifications";
import { notifyStudent, updateStudentNotificationsByRef } from "./trainingEvaluation";
import { isList, readJson, writeJson } from "./storage";

const KEY = "tadreeb-chat-v1";
export const CHAT_EVENT = "tadreeb-chat-updated";
export const ADMIN_ID = "admin";

const ROLE_LABEL = { student: "طالب", provider: "جهة التدريب", admin: "المشرف الأكاديمي" };
export const MESSAGES_PATH = {
  student: "/student/messages",
  provider: "/training-provider/messages",
  admin: "/admin/messages",
};

const readAll = () => readJson(KEY, [], { accept: isList });
const writeAll = (items) => writeJson(KEY, items, { events: [CHAT_EVENT], required: true });

export const typeOf = (participantId) => String(participantId || "").split(":")[0];
const idOf = (participantId) =>
  String(participantId || "")
    .split(":")
    .slice(1)
    .join(":");

/** The signed-in user as a chat participant. */
export function currentParticipant() {
  const user = getCurrentUser();
  if (!user) return "";
  if (user.role === "student") return `student:${user.university_id || user.username}`;
  if (user.role === "provider") return `provider:${getActiveProviderOrganizationId() || user.organization_id || "1"}`;
  return ADMIN_ID;
}

function db() {
  try {
    return readDemoDb();
  } catch {
    return { students: [], applications: [], opportunities: [] };
  }
}

/** Display name and role of any participant. */
export function describe(participantId) {
  const type = typeOf(participantId);
  if (type === "admin") return { name: "المشرف الأكاديمي", role: "إدارة التدريب الميداني", initials: "م أ" };
  if (type === "provider") {
    const org = getOrganization(idOf(participantId));
    const fromOpportunity = db().opportunities?.find((o) => String(o.provider) === idOf(participantId))?.provider_name;
    // The name students see on the opportunities first, so both sides of a conversation agree.
    const name = fromOpportunity || org?.name || "جهة التدريب";
    return {
      name,
      role: ROLE_LABEL.provider,
      initials: name
        .split(" ")
        .slice(0, 2)
        .map((w) => w[0])
        .join(""),
    };
  }
  const student = db().students?.find((s) => String(s.university_id) === idOf(participantId));
  const name = student?.full_name || "طالب";
  return {
    name,
    role: `${ROLE_LABEL.student} · ${idOf(participantId)}${student?.specialization_name ? ` · ${student.specialization_name}` : ""}`,
    initials: name
      .split(" ")
      .slice(0, 2)
      .map((w) => w[0])
      .join(""),
  };
}

/** Applications that link a student and a provider (submitted, accepted, in training or done). */
function links() {
  const data = db();
  return (data.applications || [])
    .filter((a) => !["draft"].includes(a.status))
    .map((a) => {
      const opportunityId = a.placement?.opportunity ?? a.preferences?.[0]?.opportunity;
      const opportunity = data.opportunities?.find((o) => String(o.id) === String(opportunityId));
      const providerId = opportunity?.provider ?? a.placement?.provider ?? a.preferences?.[0]?.provider;
      const universityId =
        a.student_university_id ||
        a.university_id ||
        data.students?.find((s) => String(s.user) === String(a.student))?.university_id;
      return providerId && universityId
        ? {
            student: `student:${universityId}`,
            provider: `provider:${providerId}`,
            title: opportunity?.title || a.placement?.opportunity_title || a.preferences?.[0]?.opportunity_title || "",
          }
        : null;
    })
    .filter(Boolean);
}

/** Who the current user may start a conversation with. */
export function allowedContacts(me = currentParticipant()) {
  const type = typeOf(me);
  const list = new Map();
  const add = (id, context = "") => {
    if (id && id !== me && !list.has(id)) list.set(id, { id, context, ...describe(id) });
  };
  if (type === "student") {
    add(ADMIN_ID, "المشرف الأكاديمي للتدريب الميداني");
    links()
      .filter((l) => l.student === me)
      .forEach((l) => add(l.provider, l.title));
  } else if (type === "provider") {
    add(ADMIN_ID, "المشرف الأكاديمي للتدريب الميداني");
    links()
      .filter((l) => l.provider === me)
      .forEach((l) => add(l.student, l.title));
  } else {
    (db().students || []).forEach((s) => add(`student:${s.university_id}`, s.specialization_name || ""));
    getOrganizations()
      .filter((o) => o.status === "approved")
      .forEach((o) => add(`provider:${o.id}`, o.type || o.sector || "جهة تدريب"));
  }
  return [...list.values()];
}

export function canMessage(me, other) {
  return allowedContacts(me).some((c) => c.id === other);
}

const conversationId = (a, b) => [a, b].sort().join("|");

/** A sender may edit a message for this long after sending it. Deleting has no time limit. */
export const EDIT_WINDOW_MS = 15 * 60 * 1000;
/** How many conversations one participant may pin to the top of the list. */
export const MAX_PINNED = 3;
export const DELETED_TEXT = "تم حذف هذه الرسالة";
/** Pinned messages are shared by both participants of a conversation, up to this many. */
export const MAX_PINNED_MESSAGES = 3;

const isUnreadFor = (m, me) => m.from !== me && !m.deleted && !(m.readBy || []).includes(me);
export const isPinnedBy = (conversation, me) => (conversation.pinnedBy || []).includes(me);
export const canEditMessage = (m, me, now = Date.now()) =>
  m.from === me && !m.deleted && now - new Date(m.at).getTime() <= EDIT_WINDOW_MS;
export const canDeleteMessage = (m, me) => m.from === me && !m.deleted;

/** One line describing a message in the conversation list and in notifications. */
/** Files attached to a message: at most this many, each at most MAX_ATTACHMENT_BYTES. They are kept
 *  in the browser storage with the message (no server in the demo), which is why they are limited. */
export const MAX_ATTACHMENTS = 3;
export const MAX_ATTACHMENT_BYTES = 2 * 1024 * 1024;
export const ATTACHMENT_ACCEPT =
  "image/*,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.zip,application/pdf,text/plain,application/zip";
const ALLOWED_EXTENSIONS = ["pdf", "doc", "docx", "xls", "xlsx", "ppt", "pptx", "txt", "zip"];

/** Why a picked file cannot be attached, or "" when it can. */
export function attachmentProblem(file) {
  const extension = String(file?.name || "")
    .split(".")
    .pop()
    .toLowerCase();
  if (!String(file?.type || "").startsWith("image/") && !ALLOWED_EXTENSIONS.includes(extension))
    return `نوع الملف «${file.name}» غير مدعوم. أرفق صورة أو PDF أو Word أو Excel أو PowerPoint أو نصاً أو ملفاً مضغوطاً.`;
  if (file.size > MAX_ATTACHMENT_BYTES) return `حجم «${file.name}» أكبر من 2 ميغابايت.`;
  return "";
}

const attachmentsOf = (m) => (Array.isArray(m?.attachments) ? m.attachments : []);

/** One line describing a message in the conversation list and in notifications. */
export const messagePreview = (m) => {
  if (!m) return "";
  if (m.deleted) return DELETED_TEXT;
  if (m.text) return m.text;
  const files = attachmentsOf(m);
  if (!files.length) return "";
  return files.length === 1 ? `مرفق: ${files[0].name}` : `${files.length} مرفقات`;
};

/** The current user's conversations: pinned ones first (most recently pinned first), then newest. */
export function getMyConversations(me = currentParticipant()) {
  const lastActivity = (c) => String(c.last?.at || c.createdAt);
  return readAll()
    .filter((c) => c.participants.includes(me))
    .map((c) => {
      const other = c.participants.find((p) => p !== me);
      const last = c.messages[c.messages.length - 1];
      const unread = c.messages.filter((m) => isUnreadFor(m, me)).length;
      return { ...c, other, otherInfo: describe(other), last, unread, pinned: isPinnedBy(c, me) };
    })
    .sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      if (a.pinned) return String(b.pinnedAt?.[me] || "").localeCompare(String(a.pinnedAt?.[me] || ""));
      return lastActivity(b).localeCompare(lastActivity(a));
    });
}

export function getConversation(id) {
  return readAll().find((c) => c.id === id) || null;
}

/** Opens (or creates) the conversation with another participant. Returns its id. */
export function openConversationWith(other, me = currentParticipant()) {
  if (!other || other === me) return "";
  const id = conversationId(me, other);
  const all = readAll();
  if (!all.some((c) => c.id === id)) {
    if (!canMessage(me, other)) throw new Error("لا يمكنك مراسلة هذا الطرف.");
    writeAll([{ id, participants: [me, other], createdAt: new Date().toISOString(), messages: [] }, ...all]);
  }
  return id;
}

/** Send a message. `replyTo` is the id of a message in the same conversation being answered. */
export function sendChatMessage(id, text, me = currentParticipant(), { replyTo = "", attachments = [] } = {}) {
  const body = String(text || "").trim();
  const files = (attachments || []).slice(0, MAX_ATTACHMENTS).map(({ name, type, size, dataUrl }) => ({
    name,
    type,
    size,
    dataUrl,
  }));
  if (!body && !files.length) return null;
  const all = readAll();
  const conversation = all.find((c) => c.id === id);
  if (!conversation || !conversation.participants.includes(me)) throw new Error("المحادثة غير موجودة.");
  if (replyTo) {
    const original = conversation.messages.find((m) => m.id === replyTo);
    if (!original || original.deleted) throw new Error("الرسالة التي ترد عليها لم تعد متاحة.");
  }
  const message = {
    id: `M-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    from: me,
    text: body,
    at: new Date().toISOString(),
    readBy: [me],
    ...(replyTo ? { replyTo } : {}),
    ...(files.length ? { attachments: files } : {}),
  };
  conversation.messages.push(message);
  writeAll(all);
  notifyRecipient(
    conversation.participants.find((p) => p !== me),
    me,
    message,
    id,
  );
  return message;
}

// Finds one of my messages for an edit/delete, checking that it exists and is mine.
function findOwnMessage(all, conversationId, messageId, me) {
  const conversation = all.find((c) => c.id === conversationId);
  if (!conversation || !conversation.participants.includes(me)) throw new Error("المحادثة غير موجودة.");
  const message = conversation.messages.find((m) => m.id === messageId);
  if (!message) throw new Error("الرسالة غير موجودة.");
  if (message.from !== me) throw new Error("يمكنك تعديل أو حذف رسائلك فقط.");
  return message;
}

/** Edit one of my messages within EDIT_WINDOW_MS of sending it. */
export function editChatMessage(conversationId, messageId, text, me = currentParticipant()) {
  const body = String(text || "").trim();
  const all = readAll();
  const message = findOwnMessage(all, conversationId, messageId, me);
  // A message with files may lose its text; a text-only message may not become empty.
  if (!body && !attachmentsOf(message).length) throw new Error("لا يمكن أن تكون الرسالة فارغة.");
  if (message.deleted) throw new Error("لا يمكن تعديل رسالة محذوفة.");
  if (!canEditMessage(message, me)) throw new Error("انتهت مدة تعديل هذه الرسالة (15 دقيقة من إرسالها).");
  if (message.text === body) return message;
  message.text = body;
  message.editedAt = new Date().toISOString();
  writeAll(all);
  syncNotification(
    all.find((c) => c.id === conversationId),
    me,
    message,
  );
  return message;
}

/**
 * Delete one of my messages for both sides: it stays in place as "تم حذف هذه الرسالة".
 * Returns the original text so the sender can undo right away (restoreChatMessage).
 */
export function deleteChatMessage(conversationId, messageId, me = currentParticipant()) {
  const all = readAll();
  const message = findOwnMessage(all, conversationId, messageId, me);
  if (message.deleted) return null;
  const conversation = all.find((c) => c.id === conversationId);
  // A deleted message cannot stay pinned; the pin is kept in `original` so undo restores it too.
  const pin = (conversation.pinnedMessages || []).find((p) => p.id === messageId) || null;
  conversation.pinnedMessages = (conversation.pinnedMessages || []).filter((p) => p.id !== messageId);
  const original = { text: message.text, editedAt: message.editedAt, pin, attachments: message.attachments };
  message.deleted = true;
  message.deletedAt = new Date().toISOString();
  message.text = "";
  delete message.attachments; // deleted for both sides, files included
  delete message.editedAt;
  writeAll(all);
  syncNotification(
    all.find((c) => c.id === conversationId),
    me,
    message,
  );
  return original;
}

/** Undo a delete with the text deleteChatMessage returned. */
export function restoreChatMessage(conversationId, messageId, original, me = currentParticipant()) {
  if (!original) return;
  const all = readAll();
  const message = findOwnMessage(all, conversationId, messageId, me);
  if (!message.deleted) return;
  message.deleted = false;
  delete message.deletedAt;
  message.text = original.text;
  if (original.editedAt) message.editedAt = original.editedAt;
  if (original.attachments) message.attachments = original.attachments;
  const conversation = all.find((c) => c.id === conversationId);
  if (original.pin && !(conversation.pinnedMessages || []).some((p) => p.id === messageId))
    conversation.pinnedMessages = [...(conversation.pinnedMessages || []), original.pin];
  writeAll(all);
  syncNotification(
    all.find((c) => c.id === conversationId),
    me,
    message,
  );
}

/** Pin or unpin a conversation for me only (the other side keeps its own order). Returns the new state. */
export function togglePinConversation(conversationId, me = currentParticipant()) {
  const all = readAll();
  const conversation = all.find((c) => c.id === conversationId);
  if (!conversation || !conversation.participants.includes(me)) throw new Error("المحادثة غير موجودة.");
  const pinned = isPinnedBy(conversation, me);
  if (!pinned && all.filter((c) => isPinnedBy(c, me)).length >= MAX_PINNED)
    throw new Error(`يمكنك تثبيت ${MAX_PINNED} محادثات كحد أقصى. ألغِ تثبيت إحداها أولاً.`);
  conversation.pinnedBy = pinned
    ? (conversation.pinnedBy || []).filter((p) => p !== me)
    : [...(conversation.pinnedBy || []), me];
  conversation.pinnedAt = { ...(conversation.pinnedAt || {}) };
  if (pinned) delete conversation.pinnedAt[me];
  else conversation.pinnedAt[me] = new Date().toISOString();
  writeAll(all);
  return !pinned;
}

const shorten = (text) => (text.length > 90 ? `${text.slice(0, 90)}…` : text);

export const isMessagePinned = (conversation, messageId) =>
  (conversation?.pinnedMessages || []).some((p) => p.id === messageId);

/** The conversation's pinned messages that still exist, most recently pinned first. */
export function pinnedMessagesOf(conversation) {
  return (conversation?.pinnedMessages || [])
    .map((pin) => ({ ...pin, message: conversation.messages.find((m) => m.id === pin.id) }))
    .filter((pin) => pin.message && !pin.message.deleted)
    .sort((a, b) => String(b.at).localeCompare(String(a.at)));
}

/** Pin or unpin a message for both participants. Returns the new state (true = pinned). */
export function togglePinMessage(conversationId, messageId, me = currentParticipant()) {
  const all = readAll();
  const conversation = all.find((c) => c.id === conversationId);
  if (!conversation || !conversation.participants.includes(me)) throw new Error("المحادثة غير موجودة.");
  const message = conversation.messages.find((m) => m.id === messageId);
  if (!message || message.deleted) throw new Error("الرسالة غير موجودة.");
  const pins = conversation.pinnedMessages || [];
  if (pins.some((p) => p.id === messageId)) {
    conversation.pinnedMessages = pins.filter((p) => p.id !== messageId);
    writeAll(all);
    return false;
  }
  if (pinnedMessagesOf(conversation).length >= MAX_PINNED_MESSAGES)
    throw new Error(`يمكن تثبيت ${MAX_PINNED_MESSAGES} رسائل كحد أقصى في المحادثة. ألغِ تثبيت إحداها أولاً.`);
  conversation.pinnedMessages = [...pins, { id: messageId, by: me, at: new Date().toISOString() }];
  writeAll(all);
  return true;
}

function notifyRecipient(to, from, message, id) {
  const sender = describe(from).name;
  const preview = shorten(messagePreview(message));
  const target = `${MESSAGES_PATH[typeOf(to)]}?c=${encodeURIComponent(id)}`;
  const title = `رسالة جديدة من ${sender}`;
  // ref = the message id, so editing or deleting the message also updates this notification.
  if (typeOf(to) === "student")
    notifyStudent(idOf(to), { title, message: preview, target_path: target, ref: message.id });
  else
    pushRoleNotification({
      audience: typeOf(to),
      organizationId: idOf(to),
      kind: "message",
      title,
      message: preview,
      target,
      ref: message.id,
    });
}

// Keeps the recipient's notification in step with the message: a deleted message must not stay
// readable in the other side's notifications list. Best effort: the message change already saved.
function syncNotification(conversation, me, message) {
  try {
    const to = conversation.participants.find((p) => p !== me);
    const text = shorten(messagePreview(message));
    if (typeOf(to) === "student") updateStudentNotificationsByRef(message.id, text);
    else updateRoleNotificationsByRef(message.id, text);
  } catch {
    /* the notification keeps its old text */
  }
}

export function markConversationRead(id, me = currentParticipant()) {
  const all = readAll();
  const conversation = all.find((c) => c.id === id);
  if (!conversation) return;
  let changed = false;
  conversation.messages.forEach((m) => {
    if (isUnreadFor(m, me)) {
      m.readBy = [...(m.readBy || []), me];
      changed = true;
    }
  });
  if (changed) writeAll(all);
}

export function unreadChatCount(me = currentParticipant()) {
  if (!me) return 0;
  return getMyConversations(me).reduce((sum, c) => sum + c.unread, 0);
}

export function subscribeChat(callback) {
  const handler = (event) => {
    if (!event.key || event.key === KEY || event.type === CHAT_EVENT) callback();
  };
  window.addEventListener(CHAT_EVENT, handler);
  window.addEventListener("storage", handler);
  return () => {
    window.removeEventListener(CHAT_EVENT, handler);
    window.removeEventListener("storage", handler);
  };
}
