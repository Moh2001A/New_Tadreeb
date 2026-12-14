// Browser-only eligibility check for the student demo. Backend must recheck atomically.

const SESSION_KEY = "tadreeb-active-student-id-v1";
const DEMO_STUDENT_ID = "20231234";

export function getActiveStudentId() {
  if (typeof window === "undefined") return DEMO_STUDENT_ID;
  return String(sessionStorage.getItem(SESSION_KEY) || DEMO_STUDENT_ID).trim();
}

export function setActiveStudentId(id) {
  if (typeof window !== "undefined") sessionStorage.setItem(SESSION_KEY, String(id || "").trim());
}

export function clearActiveStudentId() {
  if (typeof window !== "undefined") sessionStorage.removeItem(SESSION_KEY);
}
