import { MOCK_TRAINING_OPPORTUNITIES } from "../data/mockTrainingOpportunities";
// Enable isolated frontend testing by default. Set VITE_DEMO_MODE=false to use the live API.
export const DEMO_MODE = import.meta.env.VITE_DEMO_MODE !== "false";

export const DEMO_USERS = [
  { id: 1, username: "120260010", full_name: "أحمد محمد - طالب تجريبي", role: "student", email: "student@demo.tadreeb.local", password: "Demo12345!", university_id: "120260010", specialization_name: "تكنولوجيا المعلومات", phone: "0590000001", is_active: true },
  { id: 4, username: "120260011", full_name: "طالب تجريبي غير مسجل 1", role: "student", email: "student011@demo.tadreeb.local", password: "Demo12345!", university_id: "120260011", specialization_name: "تكنولوجيا المعلومات", phone: "0590000011", is_active: true },
  { id: 5, username: "120260012", full_name: "طالب تجريبي 2", role: "student", email: "student012@demo.tadreeb.local", password: "Demo12345!", university_id: "120260012", specialization_name: "تكنولوجيا المعلومات", phone: "0590000012", is_active: true },
  { id: 6, username: "120260013", full_name: "طالب تجريبي غير مسجل 2", role: "student", email: "student013@demo.tadreeb.local", password: "Demo12345!", university_id: "120260013", specialization_name: "تكنولوجيا المعلومات", phone: "0590000013", is_active: true },
  { id: 7, username: "120260014", full_name: "يزن خالد - طالب غير مسجل في مساق التدريب", role: "student", email: "student014@demo.tadreeb.local", password: "Tadreeb@2026", university_id: "120260014", specialization_name: "تكنولوجيا المعلومات", phone: "0590000014", is_active: true },
  { id: 2, username: "demo_coordinator", full_name: "مدير النظام التجريبي", role: "coordinator", email: "coordinator@demo.tadreeb.local", password: "Demo12345!", is_active: true },
  { id: 3, username: "demo_provider", full_name: "جهة التدريب التجريبية", role: "provider", email: "demo_provider@demo.tadreeb.local", password: "Demo12345!", is_active: true },
];

const KEY = "tadreeb-demo-db-v1";
const clone = (value) => JSON.parse(JSON.stringify(value));

const initialData = () => ({
  students: DEMO_USERS.filter(user => user.role === "student").map((user, index) => ({
    id: index + 1,
    user: user.id,
    username: user.username,
    university_id: user.university_id,
    full_name: user.full_name,
    student_name: user.full_name,
    specialization_name: user.specialization_name,
    department_name: user.specialization_name,
    phone: user.phone,
    email: user.email,
    gpa: index === 0 ? 85 : 80,
    status: "active",
  })),
  applications: [],
  opportunities: MOCK_TRAINING_OPPORTUNITIES.map(item => ({ ...item })), 
  users: DEMO_USERS.map(({ password, ...user }) => user),
  notifications: [
    { id: 1, title: "فتح باب التسجيل في دورات تدريبية جديدة", message: "اطلع على الدورات التدريبية الجديدة وتفاصيل التسجيل المتاحة.", kind: "announcement", is_read: false, created_at: "2026-11-18T09:00:00.000Z" },
    { id: 2, title: "إعلان عن ورشة كتابة السيرة الذاتية", message: "تعرف على تفاصيل ورشة كتابة السيرة الذاتية وكيفية المشاركة.", kind: "announcement", is_read: false, created_at: "2026-11-15T10:30:00.000Z" },
    { id: 3, title: "تحديث سياسة التدريب الميداني", message: "راجع آخر التحديثات على سياسة التدريب الميداني.", kind: "training", is_read: true, created_at: "2026-11-10T08:15:00.000Z" }
  ], dailyLogs: [], providerDailyLogs: [], certificates: [], departments: [{ id: 1, name: "تكنولوجيا المعلومات" }],
});

export function readDemoDb() {
  try {
    const stored = localStorage.getItem(KEY);
    if (stored) {
      const db = JSON.parse(stored);
      let changed = false;
      // Ensure newly-added demo accounts also have profile records in an existing browser demo DB.
      const knownStudentIds = new Set((db.students || []).map(student => String(student.university_id || student.username || "")));
      const newDemoStudents = DEMO_USERS.filter(user => user.role === "student" && !knownStudentIds.has(String(user.university_id))).map((user, index) => ({
        id: Math.max(0, ...(db.students || []).map(student => Number(student.id) || 0)) + index + 1,
        user: user.id,
        username: user.username,
        university_id: user.university_id,
        full_name: user.full_name,
        student_name: user.full_name,
        specialization_name: user.specialization_name,
        department_name: user.specialization_name,
        phone: user.phone,
        email: user.email,
        gpa: 80,
        status: "active",
      }));
      if (newDemoStudents.length) {
        db.students = [...(db.students || []), ...newDemoStudents];
        changed = true;
      }
      const knownDemoUsers = new Set((db.users || []).map(user => String(user.id)));
      const newDemoUsers = DEMO_USERS.filter(user => !knownDemoUsers.has(String(user.id))).map(({ password, ...user }) => user);
      if (newDemoUsers.length) {
        db.users = [...(db.users || []), ...newDemoUsers];
        changed = true;
      }
      // Start the nine demo student accounts with no pre-existing applications.
      const emptyDemoApplicationsKey = "tadreeb-nine-students-empty-applications-v1";
      if (localStorage.getItem(emptyDemoApplicationsKey) !== "done") {
        const demoUserIds = new Set(["101", "102", "103", "104", "105", "106", "107", "108", "109"]);
        const demoUniversityIds = new Set(["202600101", "202600102", "202600103", "202600104", "202600105", "202600106", "202600107", "202600108", "202600109"]);
        if (Array.isArray(db.applications)) {
          db.applications = db.applications.filter(app =>
            !demoUserIds.has(String(app.student)) &&
            !demoUniversityIds.has(String(app.university_id || app.student_university_id || ""))
          );
          changed = true;
        }
        localStorage.setItem(emptyDemoApplicationsKey, "done");
      }
      if (!Array.isArray(db.notifications) || db.notifications.length === 0) {
        db.notifications = [
          { id: 1, title: "فتح باب التسجيل في دورات تدريبية جديدة", message: "اطلع على الدورات التدريبية الجديدة وتفاصيل التسجيل المتاحة.", kind: "announcement", is_read: false, created_at: "2026-11-18T09:00:00.000Z" },
          { id: 2, title: "إعلان عن ورشة كتابة السيرة الذاتية", message: "تعرف على تفاصيل ورشة كتابة السيرة الذاتية وكيفية المشاركة.", kind: "announcement", is_read: false, created_at: "2026-11-15T10:30:00.000Z" },
          { id: 3, title: "تحديث سياسة التدريب الميداني", message: "راجع آخر التحديثات على سياسة التدريب الميداني.", kind: "training", is_read: true, created_at: "2026-11-10T08:15:00.000Z" }
        ];
        changed = true;
      }
      if (Array.isArray(db.opportunities)) {
        const legacyDemoTitles = new Set(["تطوير تطبيقات الويب", "الدعم الفني والشبكات"]);
        if (db.opportunities.length > 0 && db.opportunities.every(item => legacyDemoTitles.has(item.title))) {
          db.opportunities = MOCK_TRAINING_OPPORTUNITIES.map(item => ({ ...item }));
          changed = true;
        } else {
          const existingIds = new Set(db.opportunities.map(item => String(item.id)));
          const missingSamples = MOCK_TRAINING_OPPORTUNITIES.filter(item => !existingIds.has(String(item.id)));
          if (missingSamples.length) {
            db.opportunities.push(...missingSamples.map(item => ({ ...item })));
            changed = true;
          }
        }
        db.opportunities = db.opportunities.map((item) => {
          const normalized = {
            ...item,
            status: item.status === "open" ? "published" : item.status,
            specialty: item.specialty || item.specialization_name || "تكنولوجيا المعلومات",
            organizationName: item.organizationName || item.provider_name || "جهة التدريب",
            freeSeats: item.freeSeats ?? item.free_seats ?? 0,
            mode: item.mode || "حضوري",
          };
          if (
            normalized.status !== item.status ||
            normalized.specialty !== item.specialty ||
            normalized.organizationName !== item.organizationName ||
            normalized.freeSeats !== item.freeSeats ||
            normalized.mode !== item.mode
          ) changed = true;
          return normalized;
        });
      }
      if (changed) writeDemoDb(db);
      return db;
    }
  } catch { /* use fresh demo data */ }
  const fresh = initialData();
  writeDemoDb(fresh);
  return fresh;
}

export function writeDemoDb(db) {
  try { localStorage.setItem(KEY, JSON.stringify(db)); } catch { /* storage unavailable */ }
  window.dispatchEvent(new Event("tadreeb-demo-data-changed"));
}

export function resetDemoData() {
  writeDemoDb(initialData());
}

const normalize = (path) => path.split("?")[0].replace(/^\/+|\/+$/g, "");
const tableFor = (path) => {
  const clean = normalize(path);
  if (clean.startsWith("students")) return "students";
  if (clean.startsWith("applications")) return "applications";
  if (clean.startsWith("opportunities")) return "opportunities";
  if (clean.startsWith("users")) return "users";
  if (clean.startsWith("notifications")) return "notifications";
  if (clean.startsWith("daily-logs") || clean.startsWith("provider-daily-logs")) return clean.startsWith("provider-") ? "providerDailyLogs" : "dailyLogs";
  if (clean.startsWith("certificates")) return "certificates";
  if (clean.startsWith("departments")) return "departments";
  return null;
};

export function demoRequest(path, { method = "GET", body, form } = {}) {
  const clean = normalize(path);
  const db = readDemoDb();
  const currentUser = (() => { try { return JSON.parse(localStorage.getItem("tadreeb-user-v1") || "null"); } catch { return null; } })();
  const activeRole = currentUser?.role;

  if (clean === "stats" || clean === "stats/provider") {
    return clean === "stats/provider"
      ? { applications: db.applications.length, opportunities: db.opportunities.length, trainees: 0, pending: db.applications.filter(x => x.status === "submitted").length }
      : { students: db.students.length, applications: { by_status: {}, total: db.applications.length }, providers: { approved: 1 }, reports: { submitted: 0, graded: 0 }, training: { pending_days: 0 } };
  }
  if (clean === "students/me") {
    const student = db.students.find(x => String(x.user) === String(currentUser?.id)) || db.students.find(x => String(x.university_id) === String(currentUser?.university_id || currentUser?.username)) || db.students[0];
    if (method === "GET") return student || {};
    if ((method === "PATCH" || method === "PUT") && student) {
      const payload = body || (form ? Object.fromEntries(form.entries()) : {});
      // Only contact fields are editable from the student profile in demo mode.
      if (Object.prototype.hasOwnProperty.call(payload, "email")) student.email = String(payload.email || "");
      if (Object.prototype.hasOwnProperty.call(payload, "phone")) student.phone = String(payload.phone || "");
      writeDemoDb(db);
      return student;
    }
    return student || {};
  }
  if (clean === "notifications/read-all" && method === "POST") {
    db.notifications = (db.notifications || []).map(item => ({ ...item, is_read: true }));
    writeDemoDb(db);
    return { success: true };
  }
  const notificationReadMatch = clean.match(/^notifications\/(\d+)\/read$/);
  if (notificationReadMatch && method === "POST") {
    const notification = (db.notifications || []).find(item => Number(item.id) === Number(notificationReadMatch[1]));
    if (notification) notification.is_read = true;
    writeDemoDb(db);
    return notification || { success: true };
  }
  if (clean === "applications" && method === "GET") return activeRole === "student" ? db.applications.filter(x => String(x.student) === String(currentUser?.id)) : db.applications;
  if (clean === "opportunities" && method === "GET") return db.opportunities;
  if (clean === "users" && method === "GET") return db.users;
  if (clean === "departments" && method === "GET") return db.departments;

  const table = tableFor(path);
  if (!table) return null;
  let rows = db[table] || [];
  const match = clean.match(/\/(\d+)(?:\/|$)/);
  const id = match ? Number(match[1]) : null;
  if (method === "GET") {
    if (id) return rows.find(row => Number(row.id) === id) || {};
    return rows;
  }
  if (method === "POST") {
    const payload = body || (form ? Object.fromEntries(form.entries()) : {});
    if (clean.endsWith("/submit") || clean.endsWith("/confirm") || clean.includes("/transition") || clean.includes("/read")) {
      const row = rows.find(item => Number(item.id) === id);
      if (row) Object.assign(row, payload, { status: payload.status || (clean.includes("confirm") ? "confirmed" : row.status) });
      writeDemoDb(db); return row || { success: true };
    }
    const created = { id: Math.max(0, ...rows.map(row => Number(row.id) || 0)) + 1, ...(payload || {}), created_at: new Date().toISOString() };
    rows.push(created); writeDemoDb(db); return created;
  }
  if (method === "PATCH" || method === "PUT") {
    const index = rows.findIndex(row => Number(row.id) === id);
    if (index < 0) return {};
    const payload = body || (form ? Object.fromEntries(form.entries()) : {});
    rows[index] = { ...rows[index], ...payload }; writeDemoDb(db); return rows[index];
  }
  if (method === "DELETE") {
    db[table] = rows.filter(row => Number(row.id) !== id); writeDemoDb(db); return null;
  }
  return {};
}
