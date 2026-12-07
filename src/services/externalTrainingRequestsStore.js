const STORAGE_KEY = "tadreeb-external-training-approval-requests-v1";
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
    (item) => String(item.studentId) === String(request.studentId) &&
      !["approved", "rejected"].includes(item.status)
  );
  if (existing) {
    throw new Error("لديك طلب اعتماد تدريب خارجي قيد المراجعة بالفعل.");
  }
  const saved = {
    ...request,
    id: `EXT-${Date.now()}`,
    status: "pending",
    statusLabel: "جديد",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    adminNote: "",
  };
  writeAll([saved, ...items]);
  return saved;
}

export function updateExternalTrainingRequest(id, status, adminNote = "") {
  const items = readAll();
  const index = items.findIndex((item) => String(item.id) === String(id));
  if (index < 0) throw new Error("طلب التدريب غير موجود.");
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

export const EXTERNAL_TRAINING_REQUESTS_EVENT = UPDATED_EVENT;
