// Training at a provider: the provider accepts the student, starts or ends the training and uploads the signed
// evaluation form; the academic supervisor reviews it, grades the student and ends the training.
// The database checks each step and notifies the other sides (supabase/04_training.sql).
import { runAndSync } from "../api/accountSync";
import { removePicture, uploadFile } from "../api/supabase";

export const acceptApplication = (id) => runAndSync("decide_application", { p_application: id, p_accept: true });
export const rejectApplication = (id, reason) =>
  runAndSync("decide_application", { p_application: id, p_accept: false, p_reason: reason });

/** Start the training for every accepted student of the opportunity. Returns how many started. */
export const startTraining = (opportunityId) => runAndSync("start_training", { p_opportunity: opportunityId });

/** Cancel an acceptance, or end a training that already started. The student may then apply elsewhere. */
export const endTrainingByProvider = (id, reason) =>
  runAndSync("end_training", { p_application: id, p_reason: reason });

/** The provider sends the filled, signed and stamped form; `form` is { file, note }. */
export async function submitProviderForm(application, { file, note }) {
  const path = await uploadFile(file);
  await runAndSync("submit_application_form", {
    p_application: application.id,
    p_path: path,
    p_name: file.name,
    p_note: note,
  });
  removePicture("files", application.provider_form?.path);
}

/** The academic supervisor sends the form back to the provider (unclear, unsigned, missing stamp…). */
export const returnProviderForm = (id, note) =>
  runAndSync("return_application_form", { p_application: id, p_note: note });

/** The result: it ends the training, and after that it corrects the saved result. */
export const gradeInternalTraining = (id, evaluation) =>
  runAndSync("grade_application", { p_application: id, p_evaluation: evaluation });
