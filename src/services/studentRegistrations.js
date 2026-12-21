// Student self-registration: a student fills the registration form, the request waits for the
// academic supervisor, and only an approved student can log in to the portal.
// Demo storage (localStorage); a backend would keep the password hashed, never as plain text.
import { DEMO_USERS, readDemoDb, writeDemoDb } from "../api/demoMode";
import { PROVIDER_SPECIALTIES, sameSpecialty } from "../constants/providerSpecialties";
import { pushRoleNotification } from "./roleNotifications";
import { courseKind, splitCourses, withCourse } from "./studentCourses";
import { isList, isRecord, readJson, writeJson } from "./storage";

const KEY = "tadreeb-student-registrations-v1";
const UNIVERSITY_RECORDS_KEY = "tadreeb-university-students-v1";
export const STUDENT_REGISTRATIONS_EVENT = "tadreeb-student-registrations-updated";

// Universities that can register students. University IDs are unique only inside one university.
export const UNIVERSITIES = ["كلية الدراسات المتوسطة - جامعة الأزهر"];
// The demo students already in the system all belong to the first university.
const DEFAULT_UNIVERSITY = UNIVERSITIES[0];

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
const writeAll = (items, { required = false } = {}) =>
  writeJson(KEY, items, { events: [STUDENT_REGISTRATIONS_EVENT], required });

export function getStudentRegistrations() {
  return readAll().sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
}

export function pendingStudentRegistrationsCount() {
  return readAll().filter((item) => item.status === "pending").length;
}

const sameId = (a, b) => String(a || "").trim() === String(b || "").trim();

/** True when this university ID is already used at this university (existing student or open/approved request). */
export function isUniversityIdTaken(university, universityId) {
  const id = String(universityId || "").trim();
  if (!id) return false;
  if (
    readAll().some(
      (item) => item.status !== "rejected" && item.university === university && sameId(item.universityId, id),
    )
  )
    return true;
  if (university !== DEFAULT_UNIVERSITY) return false;
  if (DEMO_USERS.some((user) => user.role === "student" && sameId(user.university_id, id))) return true;
  try {
    return (readDemoDb().students || []).some(
      (student) => (student.university || DEFAULT_UNIVERSITY) === university && sameId(student.university_id, id),
    );
  } catch {
    return false;
  }
}

/** `exceptUserId` skips that student's own account, when they edit their email. */
export function isStudentEmailTaken(email, exceptUserId = null) {
  const value = String(email || "")
    .trim()
    .toLowerCase();
  if (!value) return false;
  return (
    readAll().some(
      (item) =>
        item.status !== "rejected" &&
        item.email === value &&
        !(exceptUserId && String(item.userId) === String(exceptUserId)),
    ) || DEMO_USERS.some((user) => String(user.email || "").toLowerCase() === value)
  );
}

export function registerStudent({ fullName, university, universityId, specialty, course, email, phone, password }) {
  if (isUniversityIdTaken(university, universityId)) throw new Error("هذا الرقم الجامعي مسجل مسبقاً في هذه الجامعة.");
  if (isStudentEmailTaken(email)) throw new Error("هذا البريد الإلكتروني مستخدم في حساب آخر.");
  const item = {
    id: `SR-${Date.now()}`,
    fullName: String(fullName).trim(),
    university,
    universityId: String(universityId).trim(),
    specialty,
    course,
    email: String(email).trim().toLowerCase(),
    phone,
    password,
    status: "pending",
    reviewNote: "",
    createdAt: new Date().toISOString(),
    reviewedAt: "",
    userId: null,
  };
  writeAll([item, ...readAll()], { required: true });
  pushRoleNotification({
    audience: "admin",
    title: "طلب تسجيل طالب جديد",
    message: `${item.fullName} (${item.universityId}) - ${item.specialty} - ${item.course}`,
    kind: "approval",
    target: "/admin/students?status=requests",
  });
  return item;
}

/** Approve: create the student account so the student can log in, and record the course registration. */
export function approveStudentRegistration(id) {
  const all = readAll();
  const item = all.find((entry) => entry.id === id);
  if (!item || item.status === "approved") return item;

  const db = readDemoDb();
  const usedIds = [...(db.users || []), ...DEMO_USERS].map((user) => Number(user.id) || 0);
  const userId = Math.max(1000, ...usedIds) + 1;
  const user = {
    id: userId,
    username: item.universityId,
    full_name: item.fullName,
    role: "student",
    email: item.email,
    phone: item.phone || "",
    university_id: item.universityId,
    university: item.university,
    specialization_name: item.specialty,
    registered_course: item.course,
    training_type: item.course,
    is_active: true,
  };
  db.users = [...(db.users || []), user];
  db.students = [
    ...(db.students || []),
    {
      id: (db.students || []).reduce((max, student) => Math.max(max, Number(student.id) || 0), 0) + 1,
      user: userId,
      username: item.universityId,
      university_id: item.universityId,
      university: item.university,
      full_name: item.fullName,
      student_name: item.fullName,
      specialization_name: item.specialty,
      department_name: item.specialty,
      registered_course: item.course,
      training_type: item.course,
      email: item.email,
      phone: item.phone || "",
      status: "active",
    },
  ];
  const courses = splitCourses(item.course);
  const kinds = new Set(courses.map(courseKind));
  // Welcome notice in the student's own notifications (the demo shows it to this student only).
  db.notifications = [
    {
      id: (db.notifications || []).reduce((max, n) => Math.max(max, Number(n.id) || 0), 0) + 1,
      student: userId,
      title: "تم قبول طلب تسجيلك في بوابة التدريب الميداني",
      message: `مرحباً ${item.fullName}، تم تفعيل حسابك في ${courses.length > 1 ? "المساقات" : "مساق"}: ${courses.join(" و")}. يمكنك الآن تصفح ${[kinds.has("training") && "فرص التدريب", kinds.has("workshop") && "الورشات"].filter(Boolean).join(" و")} والتقديم عليها.`,
      kind: "announcement",
      target_path: withCourse(
        courseKind(courses[0]) === "workshop" ? "/student/workshops" : "/student/opportunities",
        courses[0],
      ),
      is_read: false,
      created_at: new Date().toISOString(),
    },
    ...(db.notifications || []),
  ];
  writeDemoDb(db, { required: true });

  // The portal checks the university course registration at login.
  const records = readJson(UNIVERSITY_RECORDS_KEY, {}, { accept: isRecord });
  records[item.universityId] = {
    studentId: item.universityId,
    fullName: item.fullName,
    specialization: item.specialty,
    isTrainingCourseRegistered: true,
    registeredCourse: item.course,
  };
  writeJson(UNIVERSITY_RECORDS_KEY, records);

  const next = { ...item, status: "approved", reviewNote: "", reviewedAt: new Date().toISOString(), userId };
  writeAll(all.map((entry) => (entry.id === id ? next : entry)));
  return next;
}

export function rejectStudentRegistration(id, reviewNote) {
  const all = readAll();
  const item = all.find((entry) => entry.id === id);
  if (!item || item.status === "approved") return item;
  const next = {
    ...item,
    status: "rejected",
    reviewNote: String(reviewNote || "").trim(),
    reviewedAt: new Date().toISOString(),
  };
  writeAll(all.map((entry) => (entry.id === id ? next : entry)));
  return next;
}

/**
 * The newest registration matching this university ID and password, if any.
 * Login uses it to let approved students in and to explain a pending or rejected request.
 */
export function findStudentRegistration(universityId, password) {
  return (
    getStudentRegistrations().find((item) => sameId(item.universityId, universityId) && item.password === password) ||
    null
  );
}

/** Save a student's new contact details ({ phone } or { email }) everywhere the account is kept. */
export function changeStudentContact(userId, contact) {
  const db = readDemoDb();
  const user = (db.users || []).find((entry) => String(entry.id) === String(userId));
  const student = (db.students || []).find((entry) => String(entry.user) === String(userId));
  if (!user && !student) throw new Error("تعذر العثور على بيانات حسابك.");
  [user, student].filter(Boolean).forEach((entry) => Object.assign(entry, contact));
  writeDemoDb(db, { required: true });
  writeAll(
    readAll().map((item) => (item.userId && String(item.userId) === String(userId) ? { ...item, ...contact } : item)),
  );
}

/** Change the signed-in student's password. Throws a message; `error.field` names the wrong field. */
export function changeStudentPassword(userId, current, next) {
  const all = readAll();
  const item = all.find((entry) => entry.status === "approved" && String(entry.userId) === String(userId));
  if (!item) throw new Error("تعذر العثور على بيانات حسابك.");
  if (item.password !== current) throw Object.assign(new Error("كلمة المرور الحالية غير صحيحة."), { field: "current" });
  item.password = next;
  writeAll(all, { required: true });
}

/** The account to sign in with once the registration is approved. */
export function approvedStudentUser(registration) {
  if (!registration || registration.status !== "approved" || !registration.userId) return null;
  const db = readDemoDb();
  return (db.users || []).find((user) => String(user.id) === String(registration.userId)) || null;
}
