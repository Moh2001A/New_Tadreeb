import { evaluationPassed, markStudentFormsApproved, notifyStudent, returnStudentForms } from "./trainingEvaluation";
import { pushRoleNotification } from "./roleNotifications";

const STORAGE_KEY = "tadreeb-external-training-approval-requests-v1";

function resultLabel(evaluation) {
  if (evaluation?.score != null) return `${evaluation.score} من 100`;
  return evaluationPassed(evaluation) ? "ناجح" : "راسب";
}
const UPDATED_EVENT = "tadreeb-external-training-requests-updated";

function readAll() {
  if (typeof window === "undefined") return [];
  try {
    const value = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

function writeAll(items) {
  if (typeof window === "undefined") throw new Error("التخزين غير متاح.");
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  window.dispatchEvent(new Event(UPDATED_EVENT));
  // Student pages reload their data on this event (see useApi).
  window.dispatchEvent(new Event("tadreeb-demo-data-changed"));
}

export function getExternalTrainingRequests() {
  return readAll();
}

export function getStudentExternalTrainingRequest(studentId) {
  const id = String(studentId || "");
  return readAll().find((item) => String(item.studentId) === id) || null;
}

export function createExternalTrainingRequest(request) {
  const items = readAll();
  const existing = items.find(
    (item) => String(item.studentId) === String(request.studentId) && item.status !== "rejected",
  );
  if (existing && existing.status !== "needs_changes") {
    throw new Error("لديك طلب اعتماد تدريب خارجي قيد المراجعة بالفعل.");
  }
  const saved = {
    ...request,
    id: existing?.id || `EXT-${Date.now()}`,
    status: "pending",
    statusLabel: "جديد",
    createdAt: existing?.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    adminNote: "",
  };
  writeAll([saved, ...items.filter((item) => item.id !== saved.id)]);
  pushRoleNotification({
    audience: "admin",
    kind: "review",
    title: existing ? "أعاد طالب إرسال اقتراح فرصة بعد التعديل" : "طلب اعتماد فرصة خارجية جديد",
    message: `${saved.studentName || "طالب"} — ${saved.organizationName || "جهة تدريب"}. راجع الطلب واتخذ قرارك.`,
    target: "/admin/external-training-requests",
  });
  return saved;
}

export function updateExternalTrainingRequest(id, status, adminNote = "") {
  const items = readAll();
  const index = items.findIndex((item) => String(item.id) === String(id));
  if (index < 0) throw new Error("طلب التدريب غير موجود.");
  if (["approved", "rejected"].includes(items[index].status)) throw new Error("تم اتخاذ قرار نهائي لهذا الطلب.");
  if (!["under_review", "needs_changes", "approved", "rejected"].includes(status)) throw new Error("حالة غير صالحة.");
  if (["needs_changes", "rejected"].includes(status) && !adminNote.trim()) throw new Error("الملاحظة مطلوبة.");
  const labels = {
    under_review: "قيد المراجعة",
    needs_changes: "بحاجة إلى تعديل",
    approved: "معتمد",
    rejected: "مرفوض",
  };
  items[index] = {
    ...items[index],
    status,
    statusLabel: labels[status] || "قيد المراجعة",
    adminNote,
    updatedAt: new Date().toISOString(),
  };
  writeAll(items);
  return items[index];
}

/** The administration grades the uploaded paper form; this ends the external training. */
export function completeExternalTraining(id, evaluation) {
  const items = readAll();
  const index = items.findIndex((item) => String(item.id) === String(id));
  if (index < 0) throw new Error("طلب التدريب غير موجود.");
  if (items[index].status !== "approved") throw new Error("لا يمكن تقييم تدريب غير معتمد.");
  if (items[index].trainingCompleted) throw new Error("تم تقييم هذا التدريب وإنهاؤه مسبقاً.");
  const now = new Date().toISOString();
  items[index] = {
    ...items[index],
    evaluation: { ...evaluation, by: "admin", at: now },
    trainingCompleted: true,
    completedAt: now,
    completedHours: Number(items[index].requiredHours) || 120,
    statusLabel: "منتهٍ",
    formReturn: null,
    updatedAt: now,
  };
  writeAll(items);
  markStudentFormsApproved(items[index].studentId);
  const passed = evaluationPassed(evaluation);
  notifyStudent(
    items[index].studentId,
    passed
      ? {
          title: "اكتمل تدريبك — شهادتك جاهزة",
          message: `قيّم المشرف الأكاديمي استمارة تدريبك لدى ${items[index].organizationName}: النتيجة ${resultLabel(evaluation)}. يمكنك الآن تحميل شهادة إنجاز التدريب.`,
          target_path: "/student/certificate",
        }
      : {
          title: "صدرت نتيجة تدريبك",
          message: `قيّم المشرف الأكاديمي استمارة تدريبك لدى ${items[index].organizationName}: النتيجة ${resultLabel(evaluation)}. اطّلع على التفاصيل في صفحة تدريبي.`,
        },
  );
  return items[index];
}

/** Correct the result after the training was ended. */
export function updateExternalEvaluation(id, evaluation) {
  const items = readAll();
  const index = items.findIndex((item) => String(item.id) === String(id));
  if (index < 0) throw new Error("طلب التدريب غير موجود.");
  if (!items[index].trainingCompleted) throw new Error("لم يُقيَّم هذا التدريب بعد.");
  const now = new Date().toISOString();
  items[index] = {
    ...items[index],
    evaluation: { ...evaluation, by: "admin", at: items[index].evaluation?.at || now, editedAt: now },
    updatedAt: now,
  };
  writeAll(items);
  notifyStudent(items[index].studentId, {
    title: "تم تعديل نتيجة تدريبك",
    message: `عدّل المشرف الأكاديمي نتيجة تدريبك لدى ${items[index].organizationName}: النتيجة الآن ${resultLabel(evaluation)}.`,
    target_path: evaluationPassed(evaluation) ? "/student/certificate" : "/student/training-profile",
  });
  return items[index];
}

/** Send the uploaded form back to the student (unclear, unsigned, missing stamp...). */
export function returnExternalForm(id, note) {
  const items = readAll();
  const index = items.findIndex((item) => String(item.id) === String(id));
  if (index < 0) throw new Error("طلب التدريب غير موجود.");
  if (items[index].trainingCompleted) throw new Error("انتهى هذا التدريب ولا يمكن إعادة استمارته.");
  if (!String(note || "").trim()) throw new Error("اكتب سبب إعادة الاستمارة ليظهر للطالب.");
  const now = new Date().toISOString();
  items[index] = { ...items[index], formReturn: { note: note.trim(), at: now }, updatedAt: now };
  writeAll(items);
  returnStudentForms(items[index].studentId, note.trim());
  notifyStudent(items[index].studentId, {
    title: "أُعيدت استمارة التقييم للتعديل",
    message: `أعاد المشرف الأكاديمي استمارة تدريبك: ${note.trim()} — ارفع نسخة صحيحة من صفحة تدريبي.`,
  });
  return items[index];
}

export const EXTERNAL_TRAINING_REQUESTS_EVENT = UPDATED_EVENT;
