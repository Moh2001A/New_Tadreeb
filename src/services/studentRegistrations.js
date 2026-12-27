// Student self-registration: a student fills the registration form, the request waits for the
// academic supervisor, and only an approved student can log in to the portal.
// The requests live in Supabase; this browser keeps a copy of the ones the account may see.
import { refreshAfterSaving, syncAccount } from "../api/accountSync";
import { endSession, must, readableError, supabase } from "../api/supabase";
import { PROVIDER_SPECIALTIES, sameSpecialty } from "../constants/providerSpecialties";
import { splitCourses } from "./studentCourses";
import { isList, readJson, writeJson } from "./storage";

const KEY = "tadreeb-student-registrations-v1";
export const STUDENT_REGISTRATIONS_EVENT = "tadreeb-student-registrations-updated";

// Universities that can register students. University IDs are unique only inside one university.
export const UNIVERSITIES = ["كلية الدراسات المتوسطة - جامعة الأزهر"];

export const STUDENT_SPECIALTIES = PROVIDER_SPECIALTIES;

/** The course(s) a specialty can register in. A student may take several of them in the same semester. */
export function coursesForSpecialty(specialty) {
  if (!specialty) return [];
  if (sameSpecialty(specialty, "التصميم والمونتاج")) return ["تدريب ميداني 1", "تدريب ميداني 2"];
  if (sameSpecialty(specialty, "الهيدروليك والنيوماتيك") || sameSpecialty(specialty, "إلكترونيات صناعية وتحكم"))
    return ["تدريب ميداني", "ورشة هندسية"];
  return ["تدريب ميداني"];
}

export const UNIVERSITY_ID_PATTERN = /^\d{6,12}$/;

const readAll = () => readJson(KEY, [], { accept: isList });

/** Replace this browser's copy with the database's rows. */
export function setStudentRegistrations(items) {
  if (JSON.stringify(readAll()) !== JSON.stringify(items))
    writeJson(KEY, items, { events: [STUDENT_REGISTRATIONS_EVENT] });
}

export function getStudentRegistrations() {
  return readAll().sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
}

export function pendingStudentRegistrationsCount() {
  return readAll().filter((item) => item.status === "pending").length;
}

/** True when this university ID already has an account or an open request at this university. */
export const isUniversityIdTaken = (university, universityId) =>
  must(
    supabase.rpc("is_university_id_taken", {
      p_university: university,
      p_university_id: String(universityId || "").trim(),
    }),
  );

const EMAIL_TAKEN = "هذا البريد الإلكتروني مستخدم في حساب آخر.";

/**
 * Create an account from a registration form. When the email already has an account, `again` runs
 * signed in to it, so a rejected request can be corrected and sent again.
 * Whoever registers is not left signed in: the account waits for the supervisor.
 */
export async function createAccount({ email, password, form, created, again }) {
  const address = String(email).trim().toLowerCase();
  const { data, error } = await supabase.auth.signUp({ email: address, password, options: { data: form } });
  const exists =
    ["user_already_exists", "email_exists"].includes(error?.code) || (!error && data.user?.identities?.length === 0);
  if (error && !exists) throw readableError(error, "تعذر إرسال طلب التسجيل. تحقق من البيانات ثم حاول مرة أخرى.");
  try {
    if (!exists) return data.session ? await created?.() : null;
    const signedIn = await supabase.auth.signInWithPassword({ email: address, password });
    if (signedIn.error) throw new Error(`${EMAIL_TAKEN} إذا رُفض طلبك السابق، استخدم كلمة المرور نفسها لإعادة إرساله.`);
    return await again();
  } finally {
    await endSession();
  }
}

export async function registerStudent({
  fullName,
  university,
  universityId,
  specialty,
  course,
  email,
  phone,
  password,
}) {
  if (await isUniversityIdTaken(university, universityId))
    throw new Error("هذا الرقم الجامعي مسجل مسبقاً في هذه الجامعة.");
  const name = String(fullName).trim();
  const id = String(universityId).trim();
  const courses = splitCourses(course);
  await createAccount({
    email,
    password,
    form: {
      role: "student",
      full_name: name,
      phone,
      university,
      university_id: id,
      specialization: specialty,
      courses,
    },
    again: () =>
      must(
        supabase.rpc("register_student_again", {
          p_full_name: name,
          p_university: university,
          p_university_id: id,
          p_specialization: specialty,
          p_courses: courses,
          p_phone: phone,
        }),
      ).catch((error) => {
        throw /لا يوجد طلب مرفوض/.test(error.message) ? new Error(EMAIL_TAKEN) : error;
      }),
  });
  return { fullName: name, universityId: id, specialty, course, email: String(email).trim().toLowerCase() };
}

async function review(id, approve, note) {
  await must(supabase.rpc("review_student", { p_student: id, p_approve: approve, p_note: note }));
  await syncAccount({ fresh: true });
}
/** Approve: the student can log in from now on. */
export const approveStudentRegistration = (id) => review(id, true, "");
export const rejectStudentRegistration = (id, reviewNote) => review(id, false, String(reviewNote || "").trim());

/** Delete the student with the login account and everything that belongs to it. */
export async function deleteStudent(userId) {
  await must(supabase.rpc("delete_student", { p_student: userId }));
  // Leftover files cannot be opened by anyone but the supervisor, so a failure here is not an error.
  const files = supabase.storage.from("files");
  const { data } = await files.list(userId, { limit: 1000 }).catch(() => ({ data: [] }));
  if (data?.length) await files.remove(data.map((file) => `${userId}/${file.name}`)).catch(() => {});
  await refreshAfterSaving();
}
