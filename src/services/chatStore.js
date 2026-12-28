// One shared store of conversations between the three portals (student, training provider,
// academic supervisor). Each conversation has exactly two participants and both read the same
// messages, so a message sent from one portal appears in the other one. The database checks who may
// write to whom and notifies the other side (supabase/04_training.sql).
//
// Participant ids: "student:<universityId>", "provider:<organizationId>", "admin".
import { getCurrentUser } from "../api/auth";
import { syncMessages } from "../api/accountSync";
import { readDemoDb } from "../api/demoMode";
import { must, supabase, uploadFile } from "../api/supabase";
import { getActiveProviderOrganizationId } from "./providerOrganization";
import { getOrganization, getOrganizations } from "../pages/admin/trainingOrganizationsStore";
import { isList, readJson, replaceJson } from "./storage";

const KEY = "tadreeb-chat-v1";
export const CHAT_EVENT = "tadreeb-chat-updated";
export const ADMIN_ID = "admin";

const ROLE_LABEL = { student: "طالب", provider: "جهة التدريب", admin: "المشرف الأكاديمي" };

const readAll = () => readJson(KEY, [], { accept: isList });
/** Replace this browser's copy with the database's rows (api/accountSync.js). */
export const setConversations = (items) => replaceJson(KEY, items, { events: [CHAT_EVENT] });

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

const db = readDemoDb;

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
    // Only the supervisor may open the students' photos.
    photoPath: currentParticipant() === ADMIN_ID ? student?.photo_path || "" : "",
    role: `${ROLE_LABEL.student} · ${idOf(participantId)}${student?.specialization_name ? ` · ${student.specialization_name}` : ""}`,
    initials: name
      .split(" ")
      .slice(0, 2)
      .map((w) => w[0])
      .join(""),
  };
}

/** The students and organizations that may write to each other: an application links them until it is withdrawn. */
const links = () =>
  db()
    .applications.filter((a) => a.status !== "withdrawn" && a.preferences[0].provider)
    .map((a) => ({
      student: `student:${a.student_university_id}`,
      provider: `provider:${a.preferences[0].provider}`,
      title: a.preferences[0].opportunity_title,
    }));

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

/** A sender may edit a message for this long after sending it. Deleting has no time limit. */
export const EDIT_WINDOW_MS = 15 * 60 * 1000;
export const DELETED_TEXT = "تم حذف هذه الرسالة";

const isUnreadFor = (m, me) => m.from !== me && !m.deleted && !(m.readBy || []).includes(me);
export const canEditMessage = (m, me, now = Date.now()) =>
  m.from === me && !m.deleted && now - new Date(m.at).getTime() <= EDIT_WINDOW_MS;
export const canDeleteMessage = (m, me) => m.from === me && !m.deleted;

/** Files attached to a message: at most this many, each at most MAX_ATTACHMENT_BYTES. */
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
  if (!/^image\/(?!svg)/.test(file?.type || "") && !ALLOWED_EXTENSIONS.includes(extension))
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

/** The current user's conversations, newest first. */
export function getMyConversations(me = currentParticipant()) {
  const lastActivity = (c) => String(c.last?.at || c.createdAt);
  return readAll()
    .filter((c) => c.participants.includes(me))
    .map((c) => {
      const other = c.participants.find((p) => p !== me);
      const last = c.messages[c.messages.length - 1];
      const unread = c.messages.filter((m) => isUnreadFor(m, me)).length;
      return { ...c, other, otherInfo: describe(other), last, unread };
    })
    .sort((a, b) => lastActivity(b).localeCompare(lastActivity(a)));
}

export const getConversation = (id) => readAll().find((c) => c.id === id) || null;

/** Opens (or creates) the conversation with another participant. Returns its id. */
export async function openConversationWith(other, me = currentParticipant()) {
  const existing = readAll().find((c) => c.participants.includes(me) && c.participants.includes(other));
  if (existing) return existing.id;
  const student = db().students.find((s) => `student:${s.university_id}` === other);
  if (typeOf(other) === "student" && !student) throw new Error("لا يمكنك مراسلة هذا الطرف.");
  const id = await must(
    supabase.rpc("open_conversation", {
      p_student: student?.user ?? null,
      p_organization: typeOf(other) === "provider" ? Number(idOf(other)) : null,
    }),
  );
  await syncMessages();
  return String(id);
}

const change = async (name, args) => {
  const result = await must(supabase.rpc(name, args));
  await syncMessages().catch(() => {}); // saved already: the next refresh shows it
  return result;
};

/** Send a message. `replyTo` is the id of a message in the same conversation being answered. */
export async function sendChatMessage(id, text, { replyTo = "", attachments = [] } = {}) {
  const files = await Promise.all(
    attachments.slice(0, MAX_ATTACHMENTS).map(async ({ name, type, size, file }) => ({
      name,
      type,
      size,
      path: await uploadFile(file),
    })),
  );
  await change("send_message", {
    p_conversation: Number(id),
    p_body: String(text || "").trim(),
    p_attachments: files,
    p_reply_to: replyTo ? Number(replyTo) : null,
  });
}

/** Edit one of my messages within EDIT_WINDOW_MS of sending it. */
export const editChatMessage = (messageId, text) =>
  change("edit_message", { p_message: Number(messageId), p_body: String(text || "").trim() });

/** Delete one of my messages for both sides: it stays in place as "تم حذف هذه الرسالة". */
export const deleteChatMessage = (messageId) => change("delete_message", { p_message: Number(messageId) });

/** Undo a delete, for a few minutes. */
export const restoreChatMessage = (messageId) => change("restore_message", { p_message: Number(messageId) });

/** Pin or unpin a message for both participants. Returns the new state (true = pinned). */
export const togglePinMessage = (messageId) => change("toggle_message_pin", { p_message: Number(messageId) });

export const isMessagePinned = (conversation, messageId) =>
  (conversation?.pinnedMessages || []).some((p) => p.id === messageId);

/** The conversation's pinned messages that still exist, most recently pinned first. */
export function pinnedMessagesOf(conversation) {
  return (conversation?.pinnedMessages || [])
    .map((pin) => ({ ...pin, message: conversation.messages.find((m) => m.id === pin.id) }))
    .filter((pin) => pin.message && !pin.message.deleted)
    .sort((a, b) => String(b.at).localeCompare(String(a.at)));
}

/** Marks the other side's messages as read here at once, then in the database. */
export function markConversationRead(id, me = currentParticipant()) {
  setConversations(
    readAll().map((c) =>
      c.id === id
        ? { ...c, messages: c.messages.map((m) => (isUnreadFor(m, me) ? { ...m, readBy: [...m.readBy, me] } : m)) }
        : c,
    ),
  );
  must(supabase.rpc("mark_conversation_read", { p_conversation: Number(id) })).catch(() => {});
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
