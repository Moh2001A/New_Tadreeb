// Brings the rows the signed-in account may see from Supabase into the browser stores the pages read.
// The pages stay simple (they read synchronously), and the database decides what each account receives.
import { readDemoDb, writeDemoDb } from "./demoMode";
import {
  toApplication,
  toConversation,
  toExternalRequest,
  toNotification,
  toOpportunity,
  toOrganization,
  toRegistration,
  toStudentForms,
  toStudentRow,
  toStudentUser,
  toSuggestion,
  toSupervisor,
} from "./rows";
import { must, supabase } from "./supabase";
import { setOrganizations } from "../pages/admin/trainingOrganizationsStore";
import { setWorkshopEvents } from "../pages/admin/workshopsStore";
import { setSupervisors } from "../pages/training-provider/supervisorsStore";
import { setConversations } from "../services/chatStore";
import { setExternalTrainingRequests } from "../services/externalTrainingRequestsStore";
import { clearActiveProviderOrganization, setActiveProviderOrganization } from "../services/providerOrganization";
import { isRecord, readJson, readText, removeKey, writeJson, writeText } from "../services/storage";
import { cacheStudentPhoto, clearStudentPhotos } from "../services/studentPhoto";
import { setStudentRegistrations } from "../services/studentRegistrations";
import { setSuggestedOrganizations } from "../services/suggestedOrganizations";
import { setStudentForms } from "../services/trainingEvaluation";
import { setUniversityRecords } from "../services/universityStudentService";

export const USER_KEY = "tadreeb-user-v1";
const PHOTO_PATH_KEY = "tadreeb-student-photo-path";
const NOTIFICATIONS = 200; // the newest ones shown on the notifications pages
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
  writeDemoDb({
    students: approved.map(toStudentRow),
    users: [...(userRow && userRow.role !== "student" ? [userRow] : []), ...approved.map(toStudentUser)],
  });
}

// The order the conversations were asked for: a slow older answer must not replace a newer one.
let asked = 0;
let stored = 0;

async function readConversations() {
  const order = ++asked;
  const [conversations, messages] = await Promise.all([
    readAll("conversations", "*", "id"),
    readAll("messages", "*", "id"),
  ]);
  return { order, conversations, messages };
}

function storeConversations({ order = ++asked, conversations, messages }) {
  if (order < stored) return;
  stored = order;
  const ids = new Map(readDemoDb().students.map((student) => [student.user, student.university_id]));
  const byConversation = new Map(conversations.map((row) => [row.id, []]));
  messages.forEach((message) => byConversation.get(message.conversation_id)?.push(message));
  setConversations(
    conversations
      .map((row) => toConversation(row, byConversation.get(row.id), (user) => ids.get(user)))
      .filter(Boolean),
  );
}

/** Opportunities, applications, proposals and the rest, once the people they belong to are stored. */
function storeTraining(rows, registrations, organizations) {
  const students = new Map(registrations.map((item) => [item.userId, item]));
  const names = new Map(organizations.map((item) => [item.id, item]));
  const opportunities = rows.opportunities.map((row) => toOpportunity(row, names.get(String(row.organization_id))));
  const byId = new Map(opportunities.map((item) => [item.id, item]));
  const requests = rows.requests.map((row) => ({ row, registration: students.get(row.student_id) }));

  setSupervisors(rows.supervisors.map(toSupervisor));
  setStudentForms(toStudentForms(rows.forms, requests));
  setExternalTrainingRequests(
    requests
      .map(({ row, registration }) =>
        toExternalRequest(
          row,
          registration,
          rows.forms.filter((form) => form.request_id === row.id),
        ),
      )
      .reverse(),
  );
  setSuggestedOrganizations(rows.suggestions.map(toSuggestion).reverse());
  setWorkshopEvents(rows.events);
  writeDemoDb({
    opportunities: opportunities.reverse(),
    applications: rows.applications.map((row) =>
      toApplication(row, byId.get(row.opportunity_id), students.get(row.student_id)),
    ),
    notifications: rows.notifications.map(toNotification),
  });
  storeConversations(rows.chat);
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
  const isProvider = profile.role === "provider";
  const [
    studentRows,
    profiles,
    organizationRows,
    opportunities,
    applications,
    notifications,
    events,
    chat,
    supervisors,
    requests,
    forms,
    suggestions,
  ] = await Promise.all([
    readAll("students", "*", "user_id"),
    readAll("profiles", "*", "id"),
    readAll("organizations", "*", "id"),
    readAll("opportunities", "*", "id"),
    readAll("applications", "*", "id"),
    must(supabase.from("notifications").select("*").order("id", { ascending: false }).limit(NOTIFICATIONS)),
    readAll("events", "*", "id"),
    readConversations(),
    isProvider ? readAll("field_supervisors", "*", "id") : [],
    isProvider ? [] : readAll("external_requests", "*", "id"),
    isProvider ? [] : readAll("student_forms", "*", "id"),
    isProvider ? [] : readAll("suggested_organizations", "*", "id"),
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
  storeTraining(
    { opportunities, applications, notifications, events, chat, supervisors, requests, forms, suggestions },
    registrations,
    organizations,
  );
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

/** Runs one of the database's functions, then refreshes this browser. */
export async function runAndSync(name, args, fallback) {
  const result = await must(supabase.rpc(name, args), fallback);
  await refreshAfterSaving();
  return result;
}

/** The change is already saved, so a failed refresh is not an error: the next one brings it. */
export const refreshAfterSaving = () => syncAccount({ fresh: true }).catch(() => {});

/** Refresh the conversations only: often, while the messages page is open. */
export async function syncMessages() {
  const started = session;
  const chat = await readConversations();
  if (started === session) storeConversations(chat);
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
  storeTraining(
    {
      opportunities: [],
      applications: [],
      notifications: [],
      events: [],
      chat: { conversations: [], messages: [] },
      supervisors: [],
      requests: [],
      forms: [],
      suggestions: [],
    },
    [],
    [],
  );
}

export const getStoredUser = () => readJson(USER_KEY, null, { accept: isRecord });
