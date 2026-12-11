// Shared rules for the final training evaluation.
// Internal training (a provider's opportunity): the training provider evaluates the student.
// External training (a student proposal): the student uploads the signed paper form and the
// administration (academic supervisor) evaluates it. Either way the evaluation ends the training.

export const PASSING_SCORE = 60;
export const DEFAULT_REQUIRED_HOURS = 120;

const FORMS_KEY = "cis-student-training-questionnaire-v1";

export function localToday() {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

/** "YYYY-MM-DD" in the user's own time zone, for an ISO timestamp or a date string. */
export function localDate(value) {
  if (!value) return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(String(value))) return String(value);
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value).slice(0, 10);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

const PASS_WORDS = ["pass", "passed", "ناجح", "ناجحة", "نجاح"];
const FAIL_WORDS = ["fail", "failed", "راسب", "راسبة"];

export function resultOf(entry) {
  const value = String(entry?.result || entry?.decision || "").toLowerCase();
  if (PASS_WORDS.includes(value)) return "pass";
  if (FAIL_WORDS.includes(value)) return "fail";
  return "";
}

/** true / false once the evaluation is complete, null while it is not. */
export function evaluationPassed(evaluation) {
  if (!evaluation) return null;
  if (evaluation.stages && Object.keys(evaluation.stages).length) {
    const results = Object.values(evaluation.stages).map(resultOf);
    if (results.some((r) => !r)) return null;
    return results.every((r) => r === "pass");
  }
  const score = Number(evaluation.score);
  if (evaluation.score !== undefined && evaluation.score !== null && evaluation.score !== "" && Number.isFinite(score)) {
    return score >= PASSING_SCORE;
  }
  const result = resultOf(evaluation);
  return result ? result === "pass" : null;
}

export function evaluatorLabel(evaluation) {
  return evaluation?.by === "admin" ? "اعتمدها المشرف الأكاديمي" : "اعتمدتها جهة التدريب";
}

// ---- the paper forms the student uploads (kept in the student's browser in demo mode) ----
function readForms() {
  try {
    const value = JSON.parse(localStorage.getItem(FORMS_KEY) || "{}");
    return value && typeof value === "object" ? value : {};
  } catch {
    return {};
  }
}

/** The forms one student uploaded: [{ code, name, size, dataUrl, status, uploadedAt }]. */
export function getStudentForms(studentId, codes = []) {
  const all = readForms();
  const id = String(studentId || "");
  const list = [];
  if (all[id]) list.push({ code: codes.length === 1 ? codes[0] : "", key: id, ...all[id] });
  codes.forEach((code) => { if (all[`${id}:${code}`]) list.push({ code, key: `${id}:${code}`, ...all[`${id}:${code}`] }); });
  return list;
}

export function markStudentFormsApproved(studentId) {
  const all = readForms();
  const id = String(studentId || "");
  Object.keys(all).forEach((key) => {
    if (key === id || key.startsWith(`${id}:`)) all[key] = { ...all[key], status: "approved" };
  });
  try { localStorage.setItem(FORMS_KEY, JSON.stringify(all)); } catch { /* storage full */ }
}
