// Internal training (a provider's opportunity): at the end of the training the provider uploads the
// signed evaluation form; the academic supervisor reviews it, grades the student and ends the training.
// The provider never grades the student and never changes the student's pages by itself.
import { readDemoDb, writeDemoDb } from "../api/demoMode";
import { evaluationPassed } from "./trainingEvaluation";
import { withCourse } from "./studentCourses";
import { pushRoleNotification } from "./roleNotifications";

const opportunityOf = (db, a) =>
  db.opportunities.find(
    (o) => String(o.id) === String(a.placement?.opportunity ?? a.preferences?.[0]?.opportunity ?? a.opportunity),
  );
const resultLabel = (evaluation) =>
  evaluation?.score != null ? `${evaluation.score} من 100` : evaluationPassed(evaluation) ? "ناجح" : "راسب";

function notify(db, studentUserId, title, message, target_path = "/student/training-profile") {
  const nextId = Math.max(0, ...(db.notifications || []).map((item) => Number(item.id) || 0)) + 1;
  db.notifications = [
    {
      id: nextId,
      student: studentUserId,
      title,
      message,
      kind: "training",
      target_path,
      is_read: false,
      created_at: new Date().toISOString(),
    },
    ...(db.notifications || []),
  ];
}

// Applies `change` to one application and saves. Notifications to the admin/provider queued with
// notifyRole are sent only after the save succeeded, so nobody is told about a change that was lost.
// A failed save (e.g. an uploaded form too large for the browser storage) throws a clear message.
function update(applicationId, change) {
  const db = readDemoDb();
  const a = db.applications.find((item) => String(item.id) === String(applicationId));
  if (!a) throw new Error("طلب التدريب غير موجود.");
  const queued = [];
  const result = change(a, db, (notification) => queued.push(notification));
  writeDemoDb(db, { required: true });
  queued.forEach(pushRoleNotification);
  return result ?? a;
}

/** The provider sends the filled, signed and stamped form to the administration. */
export function submitProviderForm(applicationId, form) {
  return update(applicationId, (a, db, notifyRole) => {
    if (["completed", "certified"].includes(a.status)) throw new Error("انتهى تدريب هذا الطالب.");
    const resent = a.provider_form?.status === "returned";
    a.provider_form = {
      ...form,
      status: "submitted",
      uploadedAt: new Date().toISOString(),
      returnNote: "",
      returnedAt: "",
    };
    notifyRole({
      audience: "admin",
      kind: "form",
      title: resent ? "أعادت جهة تدريب رفع استمارة" : "استمارة تقييم جديدة من جهة تدريب",
      message: `${a.placement?.provider_name || "جهة التدريب"} — استمارة تقييم الطالب ${a.student_name || ""}. راجعها واعتمد النتيجة.`,
      target: `/admin/incoming-forms/${encodeURIComponent(`APP:${a.id}`)}`,
    });
  });
}

/** The academic supervisor sends the form back to the provider (unclear, unsigned, missing stamp…). */
export function returnProviderForm(applicationId, note) {
  if (!String(note || "").trim()) throw new Error("اكتب سبب إعادة الاستمارة.");
  return update(applicationId, (a, db, notifyRole) => {
    if (!a.provider_form) throw new Error("لم تُرفع استمارة لهذا الطالب.");
    a.provider_form = {
      ...a.provider_form,
      status: "returned",
      returnNote: note.trim(),
      returnedAt: new Date().toISOString(),
    };
    notifyRole({
      audience: "provider",
      organizationId: a.placement?.provider,
      kind: "form",
      title: "أُعيدت استمارة تقييم للتعديل",
      message: `أعاد المشرف الأكاديمي استمارة الطالب ${a.student_name || ""}: ${note.trim()}. ارفع نسخة صحيحة.`,
      target: "/training-provider/requests",
    });
  });
}

/** Grading the form ends the training; the student's pages and certificate follow. */
export function completeInternalTraining(applicationId, evaluation) {
  return update(applicationId, (a, db, notifyRole) => {
    if (a.status === "completed") throw new Error("تم تقييم هذا التدريب وإنهاؤه مسبقاً.");
    if (!a.provider_form || a.provider_form.status === "returned")
      throw new Error("بانتظار استمارة التقييم من جهة التدريب.");
    const o = opportunityOf(db, a);
    const now = new Date().toISOString();
    a.evaluation = { ...evaluation, by: "admin", at: now };
    a.status = "completed";
    a.status_display = "مكتمل";
    a.completed_at = now;
    a.completed_hours = Number(o?.required_hours || a.placement?.required_hours) || 120;
    a.provider_form = { ...a.provider_form, status: "approved" };
    const passed = evaluationPassed(evaluation);
    notifyRole({
      audience: "provider",
      organizationId: o?.provider ?? a.placement?.provider,
      kind: "evaluation",
      title: "اعتُمدت نتيجة طالب وانتهى تدريبه",
      message: `اعتمد المشرف الأكاديمي استمارة الطالب ${a.student_name || ""}: النتيجة ${resultLabel(evaluation)}.`,
      target: "/training-provider/requests",
    });
    notify(
      db,
      a.student,
      passed ? "اكتمل تدريبك — شهادتك جاهزة" : "صدرت نتيجة تدريبك",
      `راجع المشرف الأكاديمي استمارة تقييمك من ${o?.provider_name || "جهة التدريب"}: النتيجة ${resultLabel(evaluation)}.${passed ? " يمكنك الآن تحميل شهادة إنجاز التدريب." : ""}`,
      withCourse(passed ? "/student/certificate" : "/student/training-profile", a.course),
    );
  });
}

export function updateInternalEvaluation(applicationId, evaluation) {
  return update(applicationId, (a, db) => {
    if (a.status !== "completed") throw new Error("لم يُقيَّم هذا التدريب بعد.");
    const now = new Date().toISOString();
    a.evaluation = { ...evaluation, by: "admin", at: a.evaluation?.at || now, editedAt: now };
    notify(
      db,
      a.student,
      "تم تعديل نتيجة تدريبك",
      `عدّل المشرف الأكاديمي نتيجة تدريبك: النتيجة الآن ${resultLabel(evaluation)}.`,
      withCourse(evaluationPassed(evaluation) ? "/student/certificate" : "/student/training-profile", a.course),
    );
  });
}
