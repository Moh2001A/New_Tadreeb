// Browser-only eligibility check for the student demo. Backend must recheck atomically.
import { readText, removeKey, writeText } from "./storage";

const SESSION_KEY = "tadreeb-active-student-id-v1";
const DEMO_STUDENT_ID = "20231234";

export function getActiveStudentId() {
  return String(readText(SESSION_KEY, { session: true }) || DEMO_STUDENT_ID).trim();
}

export function setActiveStudentId(id) {
  writeText(SESSION_KEY, String(id || "").trim(), { session: true });
}

export function clearActiveStudentId() {
  removeKey(SESSION_KEY, { session: true });
}
