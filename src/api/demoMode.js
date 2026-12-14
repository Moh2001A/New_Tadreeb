import { pushRoleNotification } from "../services/roleNotifications";
import { MOCK_TRAINING_OPPORTUNITIES } from "../data/mockTrainingOpportunities";
// Enable isolated frontend testing by default. Set VITE_DEMO_MODE=false to use the live API.
export const DEMO_MODE = import.meta.env.VITE_DEMO_MODE !== "false";

export const DEMO_USERS = [
  {
    id: 101,
    username: "202600101",
    full_name: "محمد الكفارنة",
    role: "student",
    email: "student101@demo.tadreeb.local",
    password: "Tadreeb@2026",
    university_id: "202600101",
    specialization_name: "برمجيات وقواعد البيانات",
    registered_course: "تدريب ميداني",
    training_type: "تدريب ميداني",
    phone: "0590000101",
    is_active: true,
  },
  {
    id: 102,
    username: "202600102",
    full_name: "هبة مطر",
    role: "student",
    email: "student102@demo.tadreeb.local",
    password: "Tadreeb@2026",
    university_id: "202600102",
    specialization_name: "تصميم ومونتاج",
    registered_course: "تدريب ميداني 2",
    training_type: "تدريب ميداني 2",
    phone: "0590000102",
    is_active: true,
  },
  {
    id: 103,
    username: "202600103",
    full_name: "حسين الكفارنة",
    role: "student",
    email: "student103@demo.tadreeb.local",
    password: "Tadreeb@2026",
    university_id: "202600103",
    specialization_name: "الهيدروليك والنيوماتيك",
    registered_course: "تدريب ميداني",
    training_type: "تدريب ميداني",
    phone: "0590000103",
    is_active: true,
  },
  {
    id: 104,
    username: "202600104",
    full_name: "معزوزة حسين",
    role: "student",
    email: "student104@demo.tadreeb.local",
    password: "Tadreeb@2026",
    university_id: "202600104",
    specialization_name: "تصميم ومونتاج",
    registered_course: "تدريب ميداني 1",
    training_type: "تدريب ميداني 1",
    phone: "0590000104",
    is_active: true,
  },
  {
    id: 105,
    username: "202600105",
    full_name: "أمل أبو زيد",
    role: "student",
    email: "student105@demo.tadreeb.local",
    password: "Tadreeb@2026",
    university_id: "202600105",
    specialization_name: "التصميم الجرافيكي للفضائيات",
    registered_course: "تدريب ميداني",
    training_type: "تدريب ميداني",
    phone: "0590000105",
    is_active: true,
  },
  {
    id: 106,
    username: "202600106",
    full_name: "حلا أبو سيدو",
    role: "student",
    email: "student106@demo.tadreeb.local",
    password: "Tadreeb@2026",
    university_id: "202600106",
    specialization_name: "إلكترونيات صناعية",
    registered_course: "ورشة هندسية",
    training_type: "ورشة هندسية",
    phone: "0590000106",
    is_active: true,
  },
  {
    id: 107,
    username: "202600107",
    full_name: "مريم ساق الله",
    role: "student",
    email: "student107@demo.tadreeb.local",
    password: "Tadreeb@2026",
    university_id: "202600107",
    specialization_name: "برمجيات وقواعد البيانات",
    registered_course: "تدريب ميداني",
    training_type: "تدريب ميداني",
    phone: "0590000107",
    is_active: true,
  },
  {
    id: 108,
    username: "202600108",
    full_name: "وفاء الحايك",
    role: "student",
    email: "student108@demo.tadreeb.local",
    password: "Tadreeb@2026",
    university_id: "202600108",
    specialization_name: "الهيدروليك والنيوماتيك",
    registered_course: "ورشة هندسية",
    training_type: "ورشة هندسية",
    phone: "0590000108",
    is_active: true,
  },
  // Test account: engineering-workshop course, hydraulics, with a workshop already running.
  {
    id: 111,
    username: "202600111",
    full_name: "أحمد سالم",
    role: "student",
    email: "student111@demo.tadreeb.local",
    password: "Tadreeb@2026",
    university_id: "202600111",
    specialization_name: "الهيدروليك والنيوماتيك",
    registered_course: "ورشة هندسية",
    training_type: "ورشة هندسية",
    phone: "0590000111",
    is_active: true,
  },
  {
    id: 109,
    username: "202600109",
    full_name: "لامز مهاني",
    role: "student",
    email: "student109@demo.tadreeb.local",
    password: "Tadreeb@2026",
    university_id: "202600109",
    specialization_name: "إلكترونيات صناعية",
    registered_course: "ورشة هندسية",
    training_type: "ورشة هندسية",
    phone: "0590000109",
    is_active: true,
  },
  {
    id: 110,
    username: "202600110",
    full_name: "يزن خالد",
    role: "student",
    email: "student110@demo.tadreeb.local",
    password: "Tadreeb@2026",
    university_id: "202600110",
    specialization_name: "تكنولوجيا المعلومات",
    phone: "0590000110",
    is_active: true,
  },
  {
    id: 2,
    username: "20261001",
    full_name: "مسؤول النظام",
    role: "coordinator",
    password: "Admin@2026",
    is_active: true,
  },
  {
    id: 3,
    username: "demo_provider",
    full_name: "جهة التدريب التجريبية",
    role: "provider",
    email: "demo_provider@demo.tadreeb.local",
    password: "Demo12345!",
    is_active: true,
  },
];

const KEY = "tadreeb-demo-db-v1";
const clone = (value) => JSON.parse(JSON.stringify(value));

const initialData = () => ({
  students: DEMO_USERS.filter((user) => user.role === "student").map((user, index) => ({
    id: index + 1,
    user: user.id,
    username: user.username,
    university_id: user.university_id,
    full_name: user.full_name,
    student_name: user.full_name,
    specialization_name: user.specialization_name,
    department_name: user.specialization_name,
    registered_course: user.registered_course || "",
    training_type: user.training_type || "",
    phone: user.phone,
    email: user.email,
    gpa: index === 0 ? 85 : 80,
    status: "active",
  })),
  applications: [],
  opportunities: MOCK_TRAINING_OPPORTUNITIES.map((item) => ({ ...item })),
  users: DEMO_USERS.map(({ password, ...user }) => user),
  notifications: [
    {
      id: 1,
      title: "فتح باب التسجيل في دورات تدريبية جديدة",
      message: "اطلع على الدورات التدريبية الجديدة وتفاصيل التسجيل المتاحة.",
      kind: "announcement",
      target_path: "/student/opportunities",
      is_read: false,
      created_at: "2026-11-18T09:00:00.000Z",
    },
    {
      id: 2,
      title: "إعلان عن ورشة كتابة السيرة الذاتية",
      message: "تعرف على تفاصيل ورشة كتابة السيرة الذاتية وكيفية المشاركة.",
      kind: "announcement",
      target_path: "/workshops-announcements?event=2",
      is_read: false,
      created_at: "2026-11-15T10:30:00.000Z",
    },
  ],
  dailyLogs: [],
  providerDailyLogs: [],
  certificates: [],
  departments: [{ id: 1, name: "تكنولوجيا المعلومات" }],
});

export function readDemoDb() {
  try {
    const stored = localStorage.getItem(KEY);
    if (stored) {
      const db = JSON.parse(stored);
      let changed = false;
      // Ensure all current demo accounts exist in older browser snapshots.
      const demoStudents = DEMO_USERS.filter((user) => user.role === "student");
      if (!Array.isArray(db.students)) db.students = [];
      for (const user of demoStudents) {
        const exists = db.students.some(
          (student) => String(student.university_id || student.username) === user.university_id,
        );
        if (!exists) {
          db.students.push({
            id: db.students.reduce((max, student) => Math.max(max, Number(student.id) || 0), 0) + 1,
            user: user.id,
            username: user.username,
            university_id: user.university_id,
            full_name: user.full_name,
            student_name: user.full_name,
            specialization_name: user.specialization_name,
            department_name: user.specialization_name,
            registered_course: user.registered_course || "",
            training_type: user.training_type || "",
            phone: user.phone,
            email: user.email,
            gpa: 80,
            status: "active",
          });
          changed = true;
        } else {
          const existing = db.students.find(
            (student) => String(student.university_id || student.username) === user.university_id,
          );
          if (existing) {
            const nextFields = {
              full_name: user.full_name,
              student_name: user.full_name,
              specialization_name: user.specialization_name,
              department_name: user.specialization_name,
              registered_course: user.registered_course || "",
              training_type: user.training_type || "",
              email: user.email,
            };
            for (const [field, value] of Object.entries(nextFields)) {
              if (existing[field] !== value) {
                existing[field] = value;
                changed = true;
              }
            }
          }
        }
      }
      if (!Array.isArray(db.users)) db.users = [];
      for (const user of DEMO_USERS) {
        if (!db.users.some((existing) => String(existing.username) === String(user.username))) {
          const { password, ...safeUser } = user;
          db.users.push(safeUser);
          changed = true;
        }
      }
      if (!Array.isArray(db.applications)) db.applications = [];
      // Start the nine registered demo students with no pre-existing applications.
      const emptyDemoApplicationsKey = "tadreeb-nine-students-empty-applications-v2";
      if (localStorage.getItem(emptyDemoApplicationsKey) !== "done") {
        const demoUserIds = new Set(["101", "102", "103", "104", "105", "106", "107", "108", "109"]);
        const demoUniversityIds = new Set([
          "202600101",
          "202600102",
          "202600103",
          "202600104",
          "202600105",
          "202600106",
          "202600107",
          "202600108",
          "202600109",
        ]);
        if (Array.isArray(db.applications)) {
          db.applications = db.applications.filter(
            (app) =>
              !demoUserIds.has(String(app.student)) &&
              !demoUniversityIds.has(String(app.university_id || app.student_university_id || "")),
          );
          changed = true;
        }
        localStorage.setItem(emptyDemoApplicationsKey, "done");
      }
      // Keep only notifications that have a real destination in the student portal.
      // Also overwrite stale destinations saved by older demo builds while preserving read state.
      if (Array.isArray(db.notifications)) {
        const beforeCount = db.notifications.length;
        db.notifications = db.notifications
          .filter((item) => !String(item.title || "").includes("تحديث سياسة التدريب الميداني"))
          .map((item) => {
            let targetPath = item.target_path;
            if (String(item.title || "").includes("فتح باب التسجيل")) targetPath = "/student/opportunities";
            if (String(item.title || "").includes("ورشة كتابة السيرة الذاتية"))
              targetPath = "/workshops-announcements?event=2";
            if (targetPath !== item.target_path) changed = true;
            return { ...item, target_path: targetPath };
          });
        if (db.notifications.length !== beforeCount) changed = true;
      }
      if (!Array.isArray(db.notifications) || db.notifications.length === 0) {
        db.notifications = [
          {
            id: 1,
            title: "فتح باب التسجيل في دورات تدريبية جديدة",
            message: "اطلع على الدورات التدريبية الجديدة وتفاصيل التسجيل المتاحة.",
            kind: "announcement",
            target_path: "/student/opportunities",
            is_read: false,
            created_at: "2026-11-18T09:00:00.000Z",
          },
          {
            id: 2,
            title: "إعلان عن ورشة كتابة السيرة الذاتية",
            message: "تعرف على تفاصيل ورشة كتابة السيرة الذاتية وكيفية المشاركة.",
            kind: "announcement",
            target_path: "/workshops-announcements?event=2",
            is_read: false,
            created_at: "2026-11-15T10:30:00.000Z",
          },
        ];
        changed = true;
      }
      if (Array.isArray(db.opportunities)) {
        const legacyDemoTitles = new Set(["تطوير تطبيقات الويب", "الدعم الفني والشبكات"]);
        if (
          db.opportunities.length > 0 &&
          !db.deletedOpportunityIds?.length &&
          db.opportunities.every((item) => legacyDemoTitles.has(item.title))
        ) {
          db.opportunities = MOCK_TRAINING_OPPORTUNITIES.map((item) => ({ ...item }));
          changed = true;
        } else {
          const existingIds = new Set(db.opportunities.map((item) => String(item.id)));
          const missingSamples = MOCK_TRAINING_OPPORTUNITIES.filter(
            (item) => !existingIds.has(String(item.id)) && !(db.deletedOpportunityIds || []).includes(String(item.id)),
          );
          if (missingSamples.length) {
            db.opportunities.push(...missingSamples.map((item) => ({ ...item })));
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
          )
            changed = true;
          return normalized;
        });
      }
      // Repair provider decisions saved by earlier demo builds.
      for (const a of db.applications) {
        if (a.providerDecision !== "accepted" || ["rejected", "withdrawn", "draft"].includes(a.status)) continue;
        if (["submitted", "under_review", "needs_changes"].includes(a.status)) {
          a.status = "accepted";
          a.status_display = "مقبول من جهة التدريب";
          a.status_reason = "";
          changed = true;
        }
        const o = db.opportunities.find(
          (x) => String(x.id) === String(a.placement?.opportunity ?? a.preferences?.[0]?.opportunity ?? a.opportunity),
        );
        if (o && !a.seat_reserved) {
          const seats = Number(o.free_seats ?? o.freeSeats ?? o.seats);
          if (Number.isFinite(seats)) {
            o.free_seats = o.freeSeats = Math.max(0, seats - 1);
            a.seat_reserved = true;
            changed = true;
          }
        }
      }
      if (changed) writeDemoDb(db);
      return db;
    }
  } catch {
    /* use fresh demo data */
  }
  const fresh = initialData();
  writeDemoDb(fresh);
  return fresh;
}

export function writeDemoDb(db) {
  try {
    localStorage.setItem(KEY, JSON.stringify(db));
  } catch {
    /* storage unavailable */
  }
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
  if (clean.startsWith("daily-logs") || clean.startsWith("provider-daily-logs"))
    return clean.startsWith("provider-") ? "providerDailyLogs" : "dailyLogs";
  if (clean.startsWith("certificates")) return "certificates";
  if (clean.startsWith("departments")) return "departments";
  return null;
};

export function demoRequest(path, { method = "GET", body, form } = {}) {
  const clean = normalize(path);
  const db = readDemoDb();
  const currentUser = (() => {
    try {
      return JSON.parse(localStorage.getItem("tadreeb-user-v1") || "null");
    } catch {
      return null;
    }
  })();
  const activeRole = currentUser?.role;

  if (clean === "stats" || clean === "stats/provider") {
    return clean === "stats/provider"
      ? {
          applications: db.applications.length,
          opportunities: db.opportunities.length,
          trainees: 0,
          pending: db.applications.filter((x) => x.status === "submitted").length,
        }
      : {
          students: db.students.length,
          applications: { by_status: {}, total: db.applications.length },
          providers: { approved: 1 },
          reports: { submitted: 0, graded: 0 },
          training: { pending_days: 0 },
        };
  }
  if (clean === "students/me") {
    const student =
      db.students.find((x) => String(x.user) === String(currentUser?.id)) ||
      db.students.find(
        (x) => String(x.university_id) === String(currentUser?.university_id || currentUser?.username),
      ) ||
      db.students[0];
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
  // Notifications addressed to one student (e.g. a rescheduled training) are only shown to that student.
  if (clean === "notifications" && method === "GET") {
    return (db.notifications || []).filter(
      (item) => item.student == null || String(item.student) === String(currentUser?.id),
    );
  }
  if (clean === "notifications/read-all" && method === "POST") {
    db.notifications = (db.notifications || []).map((item) => ({ ...item, is_read: true }));
    writeDemoDb(db);
    return { success: true };
  }
  const notificationReadMatch = clean.match(/^notifications\/(\d+)\/read$/);
  if (notificationReadMatch && method === "POST") {
    const notification = (db.notifications || []).find((item) => Number(item.id) === Number(notificationReadMatch[1]));
    if (notification) notification.is_read = true;
    writeDemoDb(db);
    return notification || { success: true };
  }
  if (clean === "applications" && method === "GET") {
    if (activeRole === "student")
      return db.applications.filter(
        (x) =>
          String(x.student) === String(currentUser?.id) ||
          String(x.student_university_id) === String(currentUser?.university_id || currentUser?.username),
      );
    return db.applications;
  }
  if (clean === "opportunities" && method === "GET") {
    if (activeRole === "student")
      return db.opportunities.filter((o) =>
        ["open", "published", "active", "approved"].includes(String(o.status || "").toLowerCase()),
      );
    if (activeRole === "provider") {
      const organizationId =
        currentUser?.organization_id || sessionStorage.getItem("cis-active-provider-organization-v1") || "1";
      return db.opportunities.filter((o) => String(o.provider || o.organization_id || "") === String(organizationId));
    }
    return db.opportunities;
  }
  if (clean === "users" && method === "GET") return db.users;
  if (clean === "departments" && method === "GET") return db.departments;

  const table = tableFor(path);
  if (!table) return null;
  let rows = db[table] || [];
  const match = clean.match(/\/(\d+)(?:\/|$)/);
  const id = match ? Number(match[1]) : null;
  if (method === "GET") {
    if (id) return rows.find((row) => Number(row.id) === id) || {};
    return rows;
  }
  if (method === "POST") {
    const payload = body || (form ? Object.fromEntries(form.entries()) : {});

    // A student's application is written once to the shared local demo database.
    if (clean === "applications" && activeRole === "student") {
      const selectedIds = payload.opportunity_ids || (payload.opportunity_id ? [payload.opportunity_id] : []);
      const opportunity = db.opportunities.find((item) => String(item.id) === String(selectedIds[0]));
      if (!opportunity) throw new Error("فرصة التدريب غير موجودة.");
      const student = db.students.find((item) => String(item.user) === String(currentUser?.id)) || {};
      const created = {
        id: Math.max(0, ...rows.map((row) => Number(row.id) || 0)) + 1,
        student: currentUser?.id,
        student_university_id: currentUser?.university_id || currentUser?.username || student.university_id,
        university_id: currentUser?.university_id || currentUser?.username || student.university_id,
        student_name: currentUser?.full_name || student.full_name || "طالب",
        organization_name: opportunity.provider_name || "جهة التدريب",
        student_phone: student.phone || currentUser?.phone || "",
        student_email: student.email || currentUser?.email || "",
        specialization_name:
          student.specialization_name || currentUser?.specialization_name || opportunity.specialization_name || "",
        status: "draft",
        preferences: selectedIds
          .map((opportunityId, index) => {
            const item = db.opportunities.find((row) => String(row.id) === String(opportunityId));
            return item
              ? {
                  rank: index + 1,
                  opportunity: item.id,
                  opportunity_title: item.title,
                  provider: item.provider,
                  provider_name: item.provider_name,
                  specialization_name: item.specialization_name,
                  location: item.location,
                  required_hours: item.required_hours,
                }
              : null;
          })
          .filter(Boolean),
        created_at: new Date().toISOString(),
      };
      rows.push(created);
      writeDemoDb(db);
      return created;
    }

    const providerOfApplication = (row) => {
      const opportunityId = row.placement?.opportunity ?? row.preferences?.[0]?.opportunity;
      const opportunity = db.opportunities.find((item) => String(item.id) === String(opportunityId));
      return {
        providerId: opportunity?.provider ?? row.preferences?.[0]?.provider,
        title: opportunity?.title || row.preferences?.[0]?.opportunity_title || "فرصة التدريب",
      };
    };
    const applicationRoute = clean.match(
      /^applications\/(\d+)\/(submit|confirm|transition|assign-supervisor|allocate|withdraw)$/,
    );
    if (applicationRoute) {
      const row = rows.find((item) => Number(item.id) === Number(applicationRoute[1]));
      if (!row) return {};
      const action = applicationRoute[2];
      if (action === "submit") {
        row.status = "submitted";
        row.submitted_at = new Date().toISOString();
        const { providerId, title } = providerOfApplication(row);
        pushRoleNotification({
          audience: "provider",
          organizationId: providerId,
          kind: "request",
          title: "طلب تدريب جديد",
          message: `قدّم ${row.student_name || "طالب"} طلباً على «${title}». راجع الطلب واتخذ قرارك.`,
          target: "/training-provider/requests",
        });
      }
      if (action === "confirm") {
        row.providerDecision = "accepted";
        row.provider_confirmed_at = new Date().toISOString();
      }
      if (action === "transition") {
        row.status = payload.status || row.status;
        row.status_reason = payload.reason || row.status_reason || "";
        row.academicDecision = row.status === "accepted" ? "approved" : row.status;
      }
      if (action === "assign-supervisor") {
        row.supervisor = payload.supervisor;
        row.supervisor_name =
          db.users.find((user) => String(user.id) === String(payload.supervisor))?.full_name || "المشرف الأكاديمي";
      }
      if (action === "allocate") {
        const opportunity = db.opportunities.find((item) => String(item.id) === String(payload.opportunity));
        if (opportunity)
          row.placement = {
            ...(row.placement || {}),
            opportunity: opportunity.id,
            opportunity_title: opportunity.title,
            provider: opportunity.provider,
            provider_name: opportunity.provider_name,
            start_date: opportunity.start_date || "",
            end_date: opportunity.end_date || "",
            location: opportunity.location || "",
          };
      }
      if (action === "withdraw") {
        row.status = "withdrawn";
        const { providerId, title } = providerOfApplication(row);
        pushRoleNotification({
          audience: "provider",
          organizationId: providerId,
          kind: "request",
          title: "سحب طالب طلبه",
          message: `سحب ${row.student_name || "طالب"} طلبه على «${title}».`,
          target: "/training-provider/requests",
        });
      }
      writeDemoDb(db);
      return row;
    }

    // New opportunities belong to the currently authenticated provider.
    if (clean === "opportunities" && activeRole === "provider") {
      const organizationId =
        currentUser?.organization_id || sessionStorage.getItem("cis-active-provider-organization-v1") || "1";
      const organization = (() => {
        try {
          return JSON.parse(localStorage.getItem("tadreeb-demo-organizations-v1") || "[]").find(
            (item) => String(item.id) === String(organizationId),
          );
        } catch {
          return null;
        }
      })();
      const specializationNames = {
        1: "البرمجيات وقواعد البيانات",
        2: "التصميم والمونتاج",
        3: "إلكترونيات صناعية وتحكم",
        4: "الهيدروليك والنيوماتيك",
        5: "التصميم الجرافيكي للفضائيات",
      };
      const created = {
        id: Math.max(0, ...rows.map((row) => Number(row.id) || 0)) + 1,
        ...payload,
        provider: organizationId,
        provider_name: organization?.name || currentUser?.full_name || "جهة التدريب",
        specialization_name:
          payload.specialization_name || specializationNames[payload.specialization] || "البرمجيات وقواعد البيانات",
        image: payload.image || "",
        status: payload.status || "closed",
        created_at: new Date().toISOString(),
      };
      rows.push(created);
      writeDemoDb(db);
      return created;
    }

    if (clean.endsWith("/read") && clean.startsWith("notifications/")) {
      const row = rows.find((item) => Number(item.id) === id);
      if (row) row.is_read = true;
      writeDemoDb(db);
      return row || { success: true };
    }
    const created = {
      id: Math.max(0, ...rows.map((row) => Number(row.id) || 0)) + 1,
      ...(payload || {}),
      created_at: new Date().toISOString(),
    };
    rows.push(created);
    writeDemoDb(db);
    return created;
  }
  if (method === "PATCH" || method === "PUT") {
    const index = rows.findIndex((row) => Number(row.id) === id);
    if (index < 0) return {};
    const payload = body || (form ? Object.fromEntries(form.entries()) : {});
    rows[index] = { ...rows[index], ...payload };
    writeDemoDb(db);
    return rows[index];
  }
  if (method === "DELETE") {
    db[table] = rows.filter((row) => Number(row.id) !== id);
    writeDemoDb(db);
    return null;
  }
  return {};
}
