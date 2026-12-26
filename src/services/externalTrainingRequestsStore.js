// The opportunities students found outside the portal, waiting for (or approved by) the administration.
// The database checks each step and notifies the other side (supabase/04_training.sql).
import { runAndSync } from "../api/accountSync";
import { removePicture, uploadFile } from "../api/supabase";
import { coursesOfStudent, courseOfRecord } from "./studentCourses";
import { isList, readJson, replaceJson } from "./storage";

const STORAGE_KEY = "tadreeb-external-training-approval-requests-v1";
export const EXTERNAL_TRAINING_REQUESTS_EVENT = "tadreeb-external-training-requests-updated";

export const getExternalTrainingRequests = () => readJson(STORAGE_KEY, [], { accept: isList });

/** Replace this browser's copy with the database's rows. Student pages reload on tadreeb-demo-data-changed. */
export const setExternalTrainingRequests = (items) =>
  replaceJson(STORAGE_KEY, items, { events: [EXTERNAL_TRAINING_REQUESTS_EVENT, "tadreeb-demo-data-changed"] });

const requestOf = (id) => {
  const request = getExternalTrainingRequests().find((item) => String(item.id) === String(id));
  if (!request) throw new Error("طلب التدريب غير موجود.");
  return request;
};

export const courseOfRequest = (request) => courseOfRecord(request, coursesOfStudent(request?.studentId));

/** The student's latest proposal for one course (a workshop proposal and a training one are separate). */
export const getStudentExternalTrainingRequest = (studentId, course) =>
  getExternalTrainingRequests().find(
    (item) => String(item.studentId) === String(studentId || "") && (!course || courseOfRequest(item) === course),
  ) || null;

/** Send a proposal, or send it again after the supervisor asked for a change. */
export async function createExternalTrainingRequest({ course, ...request }) {
  const number = await runAndSync("send_external_request", { p_course: course, p_request: request });
  return { ...request, course, id: `EXT-${number}`, status: "pending" };
}

/** The supervisor's decision: "under_review", "needs_changes", "approved" or "rejected". */
export async function updateExternalTrainingRequest(id, status, adminNote = "") {
  const request = requestOf(id);
  await runAndSync("review_external_request", { p_request: request.number, p_status: status, p_note: adminNote });
  return { ...request, status, adminNote };
}

/** The student leaves an approved external training; the proposal stays in the administration's records. */
export const withdrawExternalTraining = (id) =>
  runAndSync("withdraw_external_request", { p_request: requestOf(id).number });

/** The student uploads the signed evaluation form (it replaces the earlier one). */
export async function submitStudentForm(id, file, code = "") {
  const { number } = requestOf(id);
  const path = await uploadFile(file);
  const replaced = await runAndSync("submit_student_form", {
    p_request: number,
    p_path: path,
    p_name: file.name,
    p_size: file.size,
    p_code: code,
  });
  removePicture("files", replaced);
}

export async function removeStudentForm(id, code = "") {
  const removed = await runAndSync("remove_student_form", { p_request: requestOf(id).number, p_code: code });
  removePicture("files", removed);
}

/** Send the uploaded form back to the student (unclear, unsigned, missing stamp...). */
export const returnExternalForm = (id, note) =>
  runAndSync("return_student_form", { p_request: requestOf(id).number, p_note: note });

/** The result: it ends the external training, and after that it corrects the saved result. */
export const gradeExternalTraining = (id, evaluation) =>
  runAndSync("grade_external_request", { p_request: requestOf(id).number, p_evaluation: evaluation });
