import { DEMO_USERS, readDemoDb, writeDemoDb } from "../api/demoMode";
import { isRecord, readJson, writeJson } from "./storage";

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
  if (
    evaluation.score !== undefined &&
    evaluation.score !== null &&
    evaluation.score !== "" &&
    Number.isFinite(score)
  ) {
    return score >= PASSING_SCORE;
  }
  const result = resultOf(evaluation);
  return result ? result === "pass" : null;
}

export function evaluatorLabel(evaluation) {
  return evaluation?.by === "admin" ? "اعتمدها المشرف الأكاديمي" : "اعتمدتها جهة التدريب";
}

// ---- the paper forms the student uploads (kept in the student's browser in demo mode) ----
const readForms = () => readJson(FORMS_KEY, {}, { accept: isRecord });
const writeForms = (all) => writeJson(FORMS_KEY, all, { events: [FORMS_EVENT], required: true });

/** The forms one student uploaded: [{ code, name, size, dataUrl, status, uploadedAt }]. */
export function getStudentForms(studentId, codes = []) {
  const all = readForms();
  const id = String(studentId || "");
  const list = [];
  if (all[id]) list.push({ code: codes.length === 1 ? codes[0] : "", key: id, ...all[id] });
  codes.forEach((code) => {
    if (all[`${id}:${code}`]) list.push({ code, key: `${id}:${code}`, ...all[`${id}:${code}`] });
  });
  return list;
}

/** Move uploaded forms from one owner key to another: [[from, to], …]. */
export function moveStudentForms(moves) {
  const all = readForms();
  const moved = {};
  moves
    .filter(([from, to]) => from !== to)
    .forEach(([from, to]) =>
      Object.keys(all)
        .filter((key) => key === from || key.startsWith(`${from}:`))
        .forEach((key) => {
          moved[to + key.slice(from.length)] = all[key];
          delete all[key];
        }),
    );
  if (Object.keys(moved).length) writeForms({ ...all, ...moved });
}

export const FORMS_EVENT = "tadreeb-student-forms-updated";

/** The academic supervisor sends the uploaded form(s) back to the student with a reason. */
export function returnStudentForms(studentId, note) {
  const all = readForms();
  const id = String(studentId || "");
  const at = new Date().toISOString();
  Object.keys(all).forEach((key) => {
    if (key === id || key.startsWith(`${id}:`))
      all[key] = { ...all[key], status: "returned", returnNote: note, returnedAt: at };
  });
  writeForms(all);
}

/** Adds a notification for one student (identified by university ID) in the demo database. */
// `ref` links a notification to what it is about (e.g. a chat message id) so it can be updated later.
export function notifyStudent(universityId, { title, message, target_path = "/student/training-profile", ref }) {
  try {
    const db = readDemoDb();
    const user = DEMO_USERS.find((item) => String(item.university_id) === String(universityId));
    const student = db.students?.find((item) => String(item.university_id) === String(universityId));
    const nextId = Math.max(0, ...(db.notifications || []).map((item) => Number(item.id) || 0)) + 1;
    db.notifications = [
      {
        id: nextId,
        student: user?.id ?? student?.user ?? universityId,
        title,
        message,
        kind: "training",
        target_path,
        is_read: false,
        created_at: new Date().toISOString(),
        ...(ref ? { ref } : {}),
      },
      ...(db.notifications || []),
    ];
    writeDemoDb(db);
  } catch {
    /* notifications are best effort */
  }
}

/** Replace the text of the student notifications created with this `ref`. */
export function updateStudentNotificationsByRef(ref, message) {
  const db = readDemoDb();
  let changed = false;
  (db.notifications || []).forEach((item) => {
    if (item.ref === ref && item.message !== message) {
      item.message = message;
      changed = true;
    }
  });
  if (changed) writeDemoDb(db);
}

export function markStudentFormsApproved(studentId) {
  const all = readForms();
  const id = String(studentId || "");
  Object.keys(all).forEach((key) => {
    if (key === id || key.startsWith(`${id}:`)) all[key] = { ...all[key], status: "approved" };
  });
  writeForms(all);
}
