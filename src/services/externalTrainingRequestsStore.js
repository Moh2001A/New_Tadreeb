import { evaluationPassed, markStudentFormsApproved, notifyStudent, returnStudentForms } from "./trainingEvaluation";
import { pushRoleNotification } from "./roleNotifications";
import { coursesOfStudent, courseKind, courseOfRecord, formOwner, withCourse } from "./studentCourses";
import { isList, readJson, writeJson } from "./storage";

const STORAGE_KEY = "tadreeb-external-training-approval-requests-v1";

function resultLabel(evaluation) {
  if (evaluation?.score != null) return `${evaluation.score} من 100`;
  return evaluationPassed(evaluation) ? "ناجح" : "راسب";
}
const UPDATED_EVENT = "tadreeb-external-training-requests-updated";

const readAll = () => readJson(STORAGE_KEY, [], { accept: isList });

// Throws a clear message when the browser storage is full (e.g. a large questionnaire file).
// Student pages reload their data on tadreeb-demo-data-changed (see useApi).
const writeAll = (items) =>
  writeJson(STORAGE_KEY, items, { events: [UPDATED_EVENT, "tadreeb-demo-data-changed"], required: true });

export function getExternalTrainingRequests() {
  return readAll();
}

export const courseOfRequest = (request) => courseOfRecord(request, coursesOfStudent(request?.studentId));

/** Save the course on the student's older proposals, before the student's list of courses changes. */
export function stampRequestCourses(studentId, courses) {
  const items = readAll();
  const old = items.filter((item) => String(item.studentId) === String(studentId) && !item.course);
  if (!old.length) return;
  old.forEach((item) => (item.course = courseOfRecord(item, courses)));
  writeAll(items);
}

/** The student's proposal for one course (a workshop proposal and a training one are separate). */
export function getStudentExternalTrainingRequest(studentId, course) {
  const id = String(studentId || "");
  const courses = coursesOfStudent(id);
  return (
    readAll().find((item) => String(item.studentId) === id && (!course || courseOfRecord(item, courses) === course)) ||
    null
  );
}

export function createExternalTrainingRequest(request) {
  const items = readAll();
  const existing = items.find(
    (item) =>
      String(item.studentId) === String(request.studentId) &&
      !["rejected", "withdrawn"].includes(item.status) &&
      (!request.course || courseOfRequest(item) === request.course),
  );
  if (existing && existing.status !== "needs_changes") {
    throw new Error("لديك اقتراح قائم لهذا المساق بالفعل.");
  }
  const saved = {
    ...request,
    kind: courseKind(request.course),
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
    title: existing
      ? `أعاد طالب إرسال اقتراح ${saved.kind === "workshop" ? "ورشة" : "فرصة"} بعد التعديل`
      : saved.kind === "workshop"
        ? "طلب اعتماد ورشة جديد"
        : "طلب اعتماد فرصة خارجية جديد",
    message: `${saved.studentName || "طالب"} — ${saved.organizationName || "جهة تدريب"}. راجع الطلب واتخذ قرارك.`,
    target: "/admin/external-training-requests",
  });
  return saved;
}

export function updateExternalTrainingRequest(id, status, adminNote = "") {
  const items = readAll();
  const index = items.findIndex((item) => String(item.id) === String(id));
  if (index < 0) throw new Error("طلب التدريب غير موجود.");
  if (["approved", "rejected", "withdrawn"].includes(items[index].status))
    throw new Error("تم اتخاذ قرار نهائي لهذا الطلب.");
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

/** The student leaves an approved external training; the proposal stays in the administration's records. */
export function withdrawExternalTraining(id) {
  const items = readAll();
  const index = items.findIndex((item) => String(item.id) === String(id));
  if (index < 0) throw new Error("طلب التدريب غير موجود.");
  if (items[index].status !== "approved" || items[index].trainingCompleted)
    throw new Error("لا يمكن الانسحاب من هذا التدريب.");
  const now = new Date().toISOString();
  items[index] = {
    ...items[index],
    status: "withdrawn",
    statusLabel: "انسحب الطالب",
    withdrawnAt: now,
    updatedAt: now,
  };
  writeAll(items);
  pushRoleNotification({
    audience: "admin",
    kind: "training",
    title: "انسحب طالب من تدريبه",
    message: `انسحب ${items[index].studentName || "طالب"} من تدريبه الخارجي لدى ${items[index].organizationName}.`,
    target: "/admin/external-training-requests",
  });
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
  const course = courseOfRequest(items[index]);
  markStudentFormsApproved(formOwner(items[index].studentId, course));
  const passed = evaluationPassed(evaluation);
  notifyStudent(
    items[index].studentId,
    passed
      ? {
          title: "اكتمل تدريبك — شهادتك جاهزة",
          message: `قيّم المشرف الأكاديمي استمارة تدريبك لدى ${items[index].organizationName}: النتيجة ${resultLabel(evaluation)}. يمكنك الآن تحميل شهادة إنجاز التدريب.`,
          target_path: withCourse("/student/certificate", course),
        }
      : {
          title: "صدرت نتيجة تدريبك",
          message: `قيّم المشرف الأكاديمي استمارة تدريبك لدى ${items[index].organizationName}: النتيجة ${resultLabel(evaluation)}. اطّلع على التفاصيل في صفحة تدريبي.`,
          target_path: withCourse("/student/training-profile", course),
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
    target_path: withCourse(
      evaluationPassed(evaluation) ? "/student/certificate" : "/student/training-profile",
      courseOfRequest(items[index]),
    ),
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
  const course = courseOfRequest(items[index]);
  returnStudentForms(formOwner(items[index].studentId, course), note.trim());
  notifyStudent(items[index].studentId, {
    title: "أُعيدت استمارة التقييم للتعديل",
    message: `أعاد المشرف الأكاديمي استمارة تدريبك: ${note.trim()} — ارفع نسخة صحيحة من صفحة تدريبي.`,
    target_path: withCourse("/student/training-profile", course),
  });
  return items[index];
}

export const EXTERNAL_TRAINING_REQUESTS_EVENT = UPDATED_EVENT;
