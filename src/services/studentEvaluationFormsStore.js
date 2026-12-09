const STORAGE_KEY = "tadreeb-student-evaluation-forms-v1";
const UPDATED_EVENT = "tadreeb-student-evaluation-forms-updated";

function readAll() {
  if (typeof window === "undefined") return [];
  try {
    const value = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(value) ? value : [];
  } catch { return []; }
}
function writeAll(rows) {
  if (typeof window === "undefined") throw new Error("التخزين غير متاح.");
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(rows));
  window.dispatchEvent(new Event(UPDATED_EVENT));
}
export function getStudentEvaluationForms() { return readAll(); }
export function getStudentEvaluationForm(studentId) {
  return readAll().find(row => String(row.studentId) === String(studentId)) || null;
}
export function submitStudentEvaluationForm(payload) {
  if (!payload?.studentId) throw new Error("تعذر تحديد الطالب صاحب الاستمارة.");
  const rows = readAll();
  const existing = rows.find(row => String(row.studentId) === String(payload.studentId));
  if (existing?.status === "approved") throw new Error("تم اعتماد استمارة التقييم بالفعل.");
  const saved = {
    ...payload,
    id: existing?.id || `EVAL-${Date.now()}`,
    status: "pending",
    statusLabel: "بانتظار مراجعة الإدارة",
    adminNote: "",
    createdAt: existing?.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  writeAll([saved, ...rows.filter(row => row.id !== saved.id)]);
  return saved;
}
export function updateStudentEvaluationForm(id, status, adminNote = "") {
  const rows = readAll();
  const index = rows.findIndex(row => String(row.id) === String(id));
  if (index < 0) throw new Error("استمارة التقييم غير موجودة.");
  if (!["approved", "needs_changes", "rejected"].includes(status)) throw new Error("حالة غير صالحة.");
  if (["needs_changes", "rejected"].includes(status) && !adminNote.trim()) throw new Error("يرجى كتابة ملاحظة للطالب.");
  const labels = { approved: "معتمدة", needs_changes: "بحاجة إلى تعديل", rejected: "مرفوضة" };
  rows[index] = { ...rows[index], status, statusLabel: labels[status], adminNote: adminNote.trim(), updatedAt: new Date().toISOString() };
  writeAll(rows);
  return rows[index];
}
export const STUDENT_EVALUATION_FORMS_EVENT = UPDATED_EVENT;
