import { getCurrentUser } from "../api/auth";

const BASE_KEY = "tadreeb-student-messages-v1";

export function getStudentMessagesStorageKey() {
  const user = getCurrentUser();
  const userKey = user?.id || user?.username || "guest";
  return `${BASE_KEY}:${userKey}`;
}

export function getUnreadStudentMessagesCount() {
  try {
    const conversations = JSON.parse(
      localStorage.getItem(getStudentMessagesStorageKey()) || "null"
    );
    if (!Array.isArray(conversations)) return 3;
    return conversations.reduce(
      (total, conversation) => total + Math.max(0, Number(conversation.unread) || 0),
      0
    );
  } catch {
    return 0;
  }
}
