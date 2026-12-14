// One shared store of conversations between the three portals (student, training provider,
// academic supervisor). Each conversation has exactly two participants and both read the same
// messages, so a message sent from one portal appears in the other one.
//
// Participant ids: "student:<universityId>", "provider:<organizationId>", "admin".
import { getCurrentUser } from "../api/auth";
import { readDemoDb } from "../api/demoMode";
import { getActiveProviderOrganizationId } from "./providerOrganization";
import { getOrganization, getOrganizations } from "../pages/admin/trainingOrganizationsStore";
import { pushRoleNotification } from "./roleNotifications";
import { notifyStudent } from "./trainingEvaluation";

const KEY = "tadreeb-chat-v1";
export const CHAT_EVENT = "tadreeb-chat-updated";
export const ADMIN_ID = "admin";

const ROLE_LABEL = { student: "طالب", provider: "جهة التدريب", admin: "المشرف الأكاديمي" };
const MESSAGES_PATH = {
  student: "/student/messages",
  provider: "/training-provider/messages",
  admin: "/admin/messages",
};

function readAll() {
  try {
    const value = JSON.parse(localStorage.getItem(KEY) || "[]");
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

function writeAll(items) {
  try {
    localStorage.setItem(KEY, JSON.stringify(items));
  } catch {
    /* storage full */
  }
  window.dispatchEvent(new Event(CHAT_EVENT));
}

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

/** The current user's conversations, newest first. */
export function getMyConversations(me = currentParticipant()) {
  return readAll()
    .filter((c) => c.participants.includes(me))
    .map((c) => {
      const other = c.participants.find((p) => p !== me);
      const last = c.messages[c.messages.length - 1];
      const unread = c.messages.filter((m) => m.from !== me && !(m.readBy || []).includes(me)).length;
      return { ...c, other, otherInfo: describe(other), last, unread };
    })
    .sort((a, b) => String(b.last?.at || b.createdAt).localeCompare(String(a.last?.at || a.createdAt)));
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

export function sendChatMessage(id, text, me = currentParticipant()) {
  const body = String(text || "").trim();
  if (!body) return null;
  const all = readAll();
  const conversation = all.find((c) => c.id === id);
  if (!conversation || !conversation.participants.includes(me)) throw new Error("المحادثة غير موجودة.");
  const message = {
    id: `M-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    from: me,
    text: body,
    at: new Date().toISOString(),
    readBy: [me],
  };
  conversation.messages.push(message);
  writeAll(all);
  notifyRecipient(
    conversation.participants.find((p) => p !== me),
    me,
    body,
    id,
  );
  return message;
}

function notifyRecipient(to, from, body, id) {
  const sender = describe(from).name;
  const preview = body.length > 90 ? `${body.slice(0, 90)}…` : body;
  const target = `${MESSAGES_PATH[typeOf(to)]}?c=${encodeURIComponent(id)}`;
  const title = `رسالة جديدة من ${sender}`;
  if (typeOf(to) === "student") notifyStudent(idOf(to), { title, message: preview, target_path: target });
  else
    pushRoleNotification({
      audience: typeOf(to),
      organizationId: idOf(to),
      kind: "message",
      title,
      message: preview,
      target,
    });
}

export function markConversationRead(id, me = currentParticipant()) {
  const all = readAll();
  const conversation = all.find((c) => c.id === id);
  if (!conversation) return;
  let changed = false;
  conversation.messages.forEach((m) => {
    if (m.from !== me && !(m.readBy || []).includes(me)) {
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

/** Link to the messages page that opens the conversation with `other`. */
export function messagesLink(other) {
  return `${MESSAGES_PATH[typeOf(currentParticipant())] || "/student/messages"}?to=${encodeURIComponent(other)}`;
}
