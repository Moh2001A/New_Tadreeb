// Brings the rows the signed-in account may see from Supabase into the browser stores the pages read.
// The pages stay simple (they read synchronously), and the database decides what each account receives.
import { readDemoDb, writeDemoDb } from "./demoMode";
import { must, supabase } from "./supabase";
import { setOrganizations } from "../pages/admin/trainingOrganizationsStore";
import { clearActiveProviderOrganization, setActiveProviderOrganization } from "../services/providerOrganization";
import { isRecord, readJson, readText, removeKey, writeJson, writeText } from "../services/storage";
import { joinCourses } from "../services/studentCourses";
import { cacheStudentPhoto, clearStudentPhotos } from "../services/studentPhoto";
import { setStudentRegistrations } from "../services/studentRegistrations";
import { setUniversityRecords } from "../services/universityStudentService";

export const USER_KEY = "tadreeb-user-v1";
const PHOTO_PATH_KEY = "tadreeb-student-photo-path";
const PAGE = 1000; // Supabase returns at most this many rows per request

// Raised by clearAccount: a sync that started before a logout must not bring the account back.
let session = 0;
let running = null;

/** `ended` means the account may not stay signed in (as opposed to a network problem). */
const ended = (message) => Object.assign(new Error(message), { ended: true });

async function readAll(table, columns, key) {
  const rows = [];
  for (;;) {
    const page = await must(
      supabase
        .from(table)
        .select(columns)
        .order(key)
        .range(rows.length, rows.length + PAGE - 1),
    );
    rows.push(...page);
    if (page.length < PAGE) return rows;
  }
}

const toRegistration = (student, profile) => ({
  id: student.user_id,
  userId: student.user_id,
  fullName: profile?.full_name || student.university_id,
  university: student.university,
  universityId: student.university_id,
  specialty: student.specialization,
  course: joinCourses(student.courses),
  email: profile?.email || "",
  phone: profile?.phone || "",
  status: student.status,
  reviewNote: student.review_note,
  createdAt: student.created_at,
  reviewedAt: student.reviewed_at || "",
});

const toStudentUser = (r) => ({
  id: r.userId,
  username: r.universityId,
  full_name: r.fullName,
  role: "student",
  email: r.email,
  phone: r.phone,
  university_id: r.universityId,
  university: r.university,
  specialization_name: r.specialty,
  registered_course: r.course,
  training_type: r.course,
  is_active: true,
});

const toStudentRow = (r) => ({
  ...toStudentUser(r),
  user: r.userId,
  student_name: r.fullName,
  department_name: r.specialty,
  status: "active",
});

const toOrganization = (row) => ({
  id: String(row.id),
  name: row.name,
  type: row.type,
  sector: row.type,
  city: row.city,
  address: row.address,
  location: row.location,
  email: row.email,
  phone: row.phone,
  contact_phone: row.phone,
  contact_name: row.contact_name,
  supervisor: row.contact_name,
  bio: row.bio,
  description: row.bio,
  capacity: row.capacity,
  seats: row.capacity,
  offers: row.offers,
  specializations: row.specializations,
  logoPath: row.logo_path,
  logoData: row.logo_path ? supabase.storage.from("images").getPublicUrl(row.logo_path).data.publicUrl : "",
  status: row.status,
  reviewNote: row.review_note,
  rejection_reason: row.review_note,
  created_at: row.created_at,
  resubmittedAt: row.resubmitted_at || "",
  source: "self-registration",
});

const reason = (note) => (note ? ` السبب: ${note.trim().replace(/[.،]+$/, "")}.` : "");

/** The user the pages know, or an explanation when the account may not enter yet. */
function toUser(profile, students, organizations) {
  if (profile.role === "admin")
    return {
      id: profile.id,
      username: profile.email,
      email: profile.email,
      full_name: profile.full_name,
      role: "coordinator",
      is_active: true,
    };

  if (profile.role === "student") {
    const mine = students.find((item) => item.id === profile.id);
    if (!mine) throw ended("تعذر العثور على بيانات حسابك. تواصل مع إدارة التدريب الميداني.");
    if (mine.status === "pending")
      throw ended("طلب تسجيلك قيد المراجعة عند المشرف الأكاديمي. ستتمكن من الدخول بعد قبول الطلب.");
    if (mine.status === "rejected")
      throw ended(
        `تم رفض طلب تسجيلك.${reason(mine.reviewNote)} يمكنك إنشاء حساب جديد بنفس البريد وكلمة المرور بعد تصحيح بياناتك.`,
      );
    return toStudentUser(mine);
  }

  const organization = organizations[0];
  if (!organization) throw ended("تعذر العثور على بيانات جهة التدريب المرتبطة بهذا الحساب.");
  if (organization.status === "rejected")
    throw ended(
      `تم رفض طلب اعتماد الجهة.${reason(organization.reviewNote)} يمكنكم إنشاء حساب جديد بنفس البريد وكلمة المرور بعد تصحيح البيانات.`,
    );
  if (organization.status !== "approved")
    throw ended("طلب تسجيل الجهة قيد المراجعة. ستتمكن من الدخول بعد اعتماد الطلب من الإدارة.");
  return {
    id: `provider-${organization.id}`,
    username: profile.email,
    email: profile.email,
    full_name: organization.name,
    role: "provider",
    organization_id: organization.id,
    is_active: true,
  };
}

function storeStudents(registrations, userRow) {
  setStudentRegistrations(registrations);
  const approved = registrations.filter((item) => item.status === "approved");
  setUniversityRecords(
    Object.fromEntries(
      approved.map((r) => [
        r.universityId,
        {
          studentId: r.universityId,
          fullName: r.fullName,
          specialization: r.specialty,
          isTrainingCourseRegistered: true,
          registeredCourse: r.course,
        },
      ]),
    ),
  );
  const db = readDemoDb();
  const students = approved.map(toStudentRow);
  const users = [...(userRow && userRow.role !== "student" ? [userRow] : []), ...approved.map(toStudentUser)];
  if (JSON.stringify([db.students, db.users]) !== JSON.stringify([students, users]))
    writeDemoDb({ ...db, students, users });
}

async function storeMyPhoto(user, path) {
  if (readText(PHOTO_PATH_KEY) === (path || "")) return;
  let photo = "";
  if (path) {
    const blob = await must(supabase.storage.from("files").download(path));
    photo = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(blob);
    });
  }
  cacheStudentPhoto(user, photo);
  writeText(PHOTO_PATH_KEY, path || "");
}

async function sync() {
  const started = session;
  const { data } = await supabase.auth.getSession();
  const id = data.session?.user.id;
  if (!id) throw ended("انتهت الجلسة. سجّل الدخول من جديد.");

  const profile = await must(supabase.from("profiles").select("*").eq("id", id).maybeSingle());
  if (!profile) throw ended("هذا الحساب غير مفعّل في البوابة. تواصل مع إدارة التدريب الميداني.");
  const isAdmin = profile.role === "admin";
  const [studentRows, profiles, organizationRows] = await Promise.all([
    profile.role === "provider" ? [] : readAll("students", "*", "user_id"),
    isAdmin ? readAll("profiles", "*", "id") : [profile],
    readAll("organizations", "*", "id"),
  ]);
  const byId = new Map(profiles.map((item) => [item.id, item]));
  const registrations = studentRows.map((row) => toRegistration(row, byId.get(row.user_id)));
  const organizations = organizationRows.map(toOrganization);
  const user = toUser(profile, registrations, organizations);
  if (started !== session) throw ended("تم تسجيل الخروج.");

  storeStudents(registrations, user);
  setOrganizations(organizations);
  if (user.role === "provider") setActiveProviderOrganization(user.organization_id);
  if (JSON.stringify(readJson(USER_KEY, null)) !== JSON.stringify(user)) writeJson(USER_KEY, user);
  if (user.role === "student") await storeMyPhoto(user, studentRows[0]?.photo_path).catch(() => {});
  return user;
}

/** Refresh this browser from the database. `fresh` starts again even when a refresh is already running. */
export async function syncAccount({ fresh = false } = {}) {
  if (fresh && running) await running.catch(() => {});
  running ??= sync().finally(() => {
    running = null;
  });
  return running;
}

/** Forget the account and every other person's details kept in this browser. */
export function clearAccount() {
  session += 1;
  removeKey(USER_KEY);
  removeKey(USER_KEY, { session: true });
  removeKey(PHOTO_PATH_KEY);
  clearActiveProviderOrganization();
  clearStudentPhotos();
  storeStudents([], null);
  setOrganizations([]);
}

export const getStoredUser = () => readJson(USER_KEY, null, { accept: isRecord });
