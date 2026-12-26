import { pushRoleNotification, removeProviderNotifications } from "../services/roleNotifications";
import { kindOf } from "../constants/trainingKinds";
import { isList, isRecord, readJson, readText, writeJson, writeText } from "../services/storage";
// The portal runs on this local demo database (localStorage) only.

// Only the academic supervisor has a ready account. Students and training providers
// register themselves and get in after the supervisor approves them.
export const DEMO_USERS = [
  {
    id: 2,
    username: "20261001",
    full_name: "مسؤول النظام",
    role: "coordinator",
    password: "Admin@2026",
    is_active: true,
  },
];

// Accounts that earlier demo builds created; removed from browsers that still have them.
const LEGACY_DEMO_USER_IDS = new Set([
  "3",
  "101",
  "102",
  "103",
  "104",
  "105",
  "106",
  "107",
  "108",
  "109",
  "110",
  "111",
]);
const LEGACY_DEMO_UNIVERSITY_IDS = new Set(
  ["01", "02", "03", "04", "05", "06", "07", "08", "09", "10", "11"].map((n) => `2026001${n}`),
);
const isLegacyDemoRow = (row) =>
  [row?.student, row?.student_id, row?.user].some((v) => v != null && LEGACY_DEMO_USER_IDS.has(String(v))) ||
  [row?.university_id, row?.student_university_id].some((v) => v != null && LEGACY_DEMO_UNIVERSITY_IDS.has(String(v)));

// Sample opportunities that earlier demo builds added: [id, organization name].
const SAMPLE_OPPORTUNITIES = new Set(
  [
    ["1", "شركة التقنية الحديثة"],
    ["2", "استوديو الإبداع للمونتاج والإنتاج"],
    ["3", "شركة الأمل للإلكترونيات الصناعية"],
    ["4", "مصنع الريادة للأنظمة الهيدروليكية"],
    ["5", "قناة النور الفضائية"],
    ["6", "شركة الحلول الرقمية"],
    ["7", "منصة ألوان للإنتاج الإعلامي"],
    ["8", "مركز الابتكار الصناعي"],
    ["9", "ورش الهندسة التطبيقية"],
    ["10", "استوديو الرؤية للإنتاج التلفزيوني"],
  ].map(([id, name]) => `${id}|${name}`),
);
const isSampleOpportunity = (item) => SAMPLE_OPPORTUNITIES.has(`${item?.id}|${item?.provider_name}`);

const KEY = "tadreeb-demo-db-v1";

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
  opportunities: [],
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
    const db = readJson(KEY, null, { accept: isRecord });
    if (db) {
      let changed = false;
      // Drop the ready-made demo students and the demo provider account from older snapshots.
      for (const table of [
        "students",
        "applications",
        "dailyLogs",
        "providerDailyLogs",
        "certificates",
        "notifications",
      ]) {
        if (!Array.isArray(db[table])) continue;
        const kept = db[table].filter((row) => !isLegacyDemoRow(row));
        if (kept.length !== db[table].length) {
          db[table] = kept;
          changed = true;
        }
      }
      if (Array.isArray(db.users)) {
        const keptUsers = db.users.filter((user) => !LEGACY_DEMO_USER_IDS.has(String(user.id)));
        if (keptUsers.length !== db.users.length) {
          db.users = keptUsers;
          changed = true;
        }
      }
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
      if (readText(emptyDemoApplicationsKey) !== "done") {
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
        writeText(emptyDemoApplicationsKey, "done");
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
        // Remove the sample opportunities of earlier demo builds (and applications to them).
        // Matched by id and organization name so real opportunities are never touched.
        const samples = db.opportunities.filter((item) => isSampleOpportunity(item));
        if (samples.length) {
          const sampleIds = new Set(samples.map((item) => String(item.id)));
          db.opportunities = db.opportunities.filter((item) => !isSampleOpportunity(item));
          if (Array.isArray(db.applications))
            db.applications = db.applications.filter(
              (app) => !sampleIds.has(String(app.opportunity ?? app.opportunity_id ?? "")),
            );
          changed = true;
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

const opportunityOfApplication = (db, row) =>
  db.opportunities.find(
    (item) => String(item.id) === String(row.placement?.opportunity ?? row.preferences?.[0]?.opportunity),
  );

/** The provider an application was sent to, and the title of its opportunity. */
export function providerOfApplication(db, row) {
  const opportunity = opportunityOfApplication(db, row);
  return {
    providerId: opportunity?.provider ?? row.placement?.provider ?? row.preferences?.[0]?.provider,
    title: opportunity?.title || row.preferences?.[0]?.opportunity_title || "فرصة التدريب",
  };
}

/** An accepted student is no longer in the opportunity (they left, or the provider ended it): free the seat. */
export function releaseSeat(db, row) {
  row.providerDecision = "";
  const opportunity = opportunityOfApplication(db, row);
  const seats = Number(opportunity?.free_seats ?? opportunity?.freeSeats);
  if (row.seat_reserved && Number.isFinite(seats)) opportunity.free_seats = opportunity.freeSeats = seats + 1;
  row.seat_reserved = false;
}

/** Remove the provider's notifications about a student who is no longer with them. */
export function forgetStudentForProvider(db, row) {
  const { providerId, title } = providerOfApplication(db, row);
  const stillThere = db.applications.some(
    (item) =>
      item.id !== row.id &&
      item.student === row.student &&
      !["withdrawn", "draft"].includes(item.status) &&
      String(providerOfApplication(db, item).providerId) === String(providerId),
  );
  const name = row.student_name || "طالب";
  removeProviderNotifications(
    providerId,
    (item) =>
      (item.message.includes(name) && item.message.includes(`«${title}»`)) ||
      (!stillThere && item.title === `رسالة جديدة من ${name}`),
  );
}

/**
 * Save the demo database. Returns false when the browser storage is full; with required: true it
 * throws a clear message instead (for saves that carry files, where the user must be told).
 */
export function writeDemoDb(db, { required = false } = {}) {
  return writeJson(KEY, db, { events: ["tadreeb-demo-data-changed"], required });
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

const ACTIVE_ORG_KEY = "cis-active-provider-organization-v1";

export function demoRequest(path, { method = "GET", body, form } = {}) {
  const clean = normalize(path);
  const db = readDemoDb();
  const currentUser = readJson("tadreeb-user-v1", null, { accept: isRecord });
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
      const organizationId = currentUser?.organization_id || readText(ACTIVE_ORG_KEY, { session: true }) || "1";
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
        course: payload.course || "",
        kind: kindOf(opportunity),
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
        const { providerId, title } = providerOfApplication(db, row);
        pushRoleNotification({
          audience: "provider",
          organizationId: providerId,
          kind: "request",
          title: kindOf(row) === "workshop" ? "طلب ورشة جديد" : "طلب تدريب جديد",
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
        const { title } = providerOfApplication(db, row);
        // Leaving a training (after the acceptance) also gives the seat back.
        const leaving = row.providerDecision === "accepted" || ["accepted", "in_training"].includes(row.status);
        row.status = "withdrawn";
        row.status_display = leaving ? "انسحب من التدريب" : "تم سحب الطلب";
        row.status_reason = "";
        row.withdrawn_at = new Date().toISOString();
        if (leaving) {
          row.left_training = true;
          releaseSeat(db, row);
          pushRoleNotification({
            audience: "admin",
            kind: "training",
            title: "انسحب طالب من تدريبه",
            message: `انسحب ${row.student_name || "طالب"} من «${title}» لدى ${row.placement?.provider_name || "جهة التدريب"}.`,
            target: "/admin/students",
          });
        }
        // For the provider the student is gone: no notice, and the earlier ones about them are removed.
        forgetStudentForProvider(db, row);
      }
      writeDemoDb(db);
      return row;
    }

    // New opportunities belong to the currently authenticated provider.
    if (clean === "opportunities" && activeRole === "provider") {
      const organizationId = currentUser?.organization_id || readText(ACTIVE_ORG_KEY, { session: true }) || "1";
      const organization = readJson("tadreeb-demo-organizations-v1", [], { accept: isList }).find(
        (item) => String(item.id) === String(organizationId),
      );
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
