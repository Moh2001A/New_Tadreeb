// The academic supervisor's queue of evaluation forms, for both training paths:
//  - internal: the training provider uploads the form at the end of the training;
//  - external: the student uploads the form signed and stamped by the outside organization.
// Used by the "الاستمارات" page and by the sidebar badge.
import { readDemoDb } from "../api/demoMode";
import {
  completeExternalTraining,
  courseOfRequest,
  getExternalTrainingRequests,
  returnExternalForm,
  updateExternalEvaluation,
} from "./externalTrainingRequestsStore";
import { completeInternalTraining, returnProviderForm, updateInternalEvaluation } from "./internalTrainingForms";
import { evaluationPassed, getStudentForms, localToday } from "./trainingEvaluation";
import { getCoursePlan } from "../pages/student/trainingCoursePlan";
import { courseOfRecord, formOwner, splitCourses } from "./studentCourses";

export const FORM_STATES = ["pending", "returned", "missing", "passed", "failed"];

function stateOf({ completed, passed, missing, returned }) {
  if (completed) return passed === false ? "failed" : "passed";
  if (missing) return returned ? "returned" : "missing";
  return "pending";
}

function externalRows() {
  return getExternalTrainingRequests()
    .filter((item) => item.status === "approved" && String(item.startDate || "") <= localToday())
    .map((item) => {
      const course = courseOfRequest(item);
      const plan = getCoursePlan(item.specialization, course);
      const forms = getStudentForms(formOwner(item.studentId, course), plan.codes);
      const current = forms.filter((form) => form.status !== "returned");
      const missing = plan.stages
        ? plan.stages.filter(({ code }) => !current.some((form) => form.code === code)).map((stage) => stage.code)
        : current.length
          ? []
          : plan.codes;
      const passed = evaluationPassed(item.evaluation);
      return {
        key: `EXT:${item.id}`,
        kind: "external",
        course,
        sourceId: item.id,
        studentName: item.studentName,
        studentId: item.studentId,
        specialization: item.specialization,
        organizationName: item.organizationName,
        department: item.department,
        startDate: item.startDate,
        endDate: item.endDate,
        plan,
        forms,
        missing,
        evaluation: item.evaluation,
        completedAt: item.completedAt,
        completed: Boolean(item.trainingCompleted),
        passed,
        returnInfo: item.formReturn,
        uploader: "الطالب",
        state: stateOf({
          completed: item.trainingCompleted,
          passed,
          missing: missing.length,
          returned: forms.some((f) => f.status === "returned"),
        }),
        uploadedAt:
          current
            .map((form) => form.uploadedAt)
            .sort()
            .pop() || "",
      };
    });
}

function internalRows() {
  const db = readDemoDb();
  return (db.applications || [])
    .filter(
      (a) =>
        a.provider_form ||
        ["in_training", "completed"].includes(a.status) ||
        (a.providerDecision === "accepted" &&
          a.placement?.start_date &&
          String(a.placement.start_date) <= localToday() &&
          !["rejected", "withdrawn"].includes(a.status)),
    )
    .map((a) => {
      const student = db.students.find(
        (s) => String(s.user) === String(a.student) || String(s.university_id) === String(a.student_university_id),
      );
      const o = db.opportunities.find(
        (x) => String(x.id) === String(a.placement?.opportunity ?? a.preferences?.[0]?.opportunity ?? a.opportunity),
      );
      const course = courseOfRecord(a, splitCourses(student?.registered_course));
      const specialization = a.specialization_name || student?.specialization_name || o?.specialization_name || "";
      const plan = getCoursePlan(specialization, course);
      const form = a.provider_form;
      const forms = form ? [{ key: `APP:${a.id}`, code: "", ...form }] : [];
      const missing = !form || form.status === "returned";
      const completed = a.status === "completed";
      const passed = evaluationPassed(a.evaluation);
      return {
        key: `APP:${a.id}`,
        kind: "internal",
        course,
        sourceId: a.id,
        studentName: a.student_name || student?.full_name || "طالب",
        studentId: a.student_university_id || student?.university_id,
        specialization,
        organizationName: o?.provider_name || a.placement?.provider_name || "جهة التدريب",
        department: o?.title || a.placement?.opportunity_title,
        startDate: a.placement?.start_date,
        endDate: a.placement?.end_date,
        plan,
        forms,
        missing: missing ? plan.codes : [],
        evaluation: a.evaluation,
        completedAt: a.completed_at,
        completed,
        passed,
        returnInfo: form?.status === "returned" ? { note: form.returnNote, at: form.returnedAt } : null,
        uploader: "جهة التدريب",
        hiring: form?.hiring,
        providerNote: form?.note,
        state: stateOf({ completed, passed, missing, returned: form?.status === "returned" }),
        uploadedAt: form?.uploadedAt || "",
      };
    });
}

export function getEvaluationFormRows() {
  return [...internalRows(), ...externalRows()].sort(
    (a, b) => FORM_STATES.indexOf(a.state) - FORM_STATES.indexOf(b.state),
  );
}

/** Forms uploaded and waiting for the academic supervisor's evaluation. */
export function pendingFormsCount() {
  return getEvaluationFormRows().filter((row) => row.state === "pending").length;
}

export function completeTraining(row, evaluation) {
  return row.kind === "internal"
    ? completeInternalTraining(row.sourceId, evaluation)
    : completeExternalTraining(row.sourceId, evaluation);
}
export function returnForm(row, note) {
  return row.kind === "internal" ? returnProviderForm(row.sourceId, note) : returnExternalForm(row.sourceId, note);
}
export function updateEvaluation(row, evaluation) {
  return row.kind === "internal"
    ? updateInternalEvaluation(row.sourceId, evaluation)
    : updateExternalEvaluation(row.sourceId, evaluation);
}
