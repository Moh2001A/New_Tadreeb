// The admin's queue of signed evaluation forms for external (student-proposed) trainings.
// Used by the "الاستمارات" page and by the sidebar badge.
import { getExternalTrainingRequests } from "./externalTrainingRequestsStore";
import { evaluationPassed, getStudentForms, localToday } from "./trainingEvaluation";
import { getCoursePlan } from "../pages/student/trainingCoursePlan";

export const FORM_STATES = ["pending", "returned", "missing", "passed", "failed"];

export function getExternalFormRows() {
  return getExternalTrainingRequests()
    .filter((item) => item.status === "approved" && String(item.startDate || "") <= localToday())
    .map((item) => {
      const plan = getCoursePlan(item.specialization);
      const forms = getStudentForms(item.studentId, plan.codes);
      const current = forms.filter((form) => form.status !== "returned");
      const missing = plan.stages
        ? plan.stages.filter(({ code }) => !current.some((form) => form.code === code)).map((stage) => stage.code)
        : current.length ? [] : plan.codes;
      const returned = forms.some((form) => form.status === "returned");
      const passed = evaluationPassed(item.evaluation);
      const state = item.trainingCompleted ? (passed === false ? "failed" : "passed")
        : missing.length ? (returned ? "returned" : "missing")
          : "pending";
      return { ...item, plan, forms, missing, state, passed, uploadedAt: current.map((form) => form.uploadedAt).sort().pop() || "" };
    })
    .sort((a, b) => FORM_STATES.indexOf(a.state) - FORM_STATES.indexOf(b.state));
}

/** Forms uploaded and waiting for the academic supervisor's evaluation. */
export function pendingFormsCount() {
  return getExternalFormRows().filter((row) => row.state === "pending").length;
}
