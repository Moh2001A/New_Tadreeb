import { getCurrentUser } from "./auth";
import { DEMO_USERS } from "./demoMode";
import { DEMO_MODE } from "./demoMode";
import {
  MOCK_TRAINING_OPPORTUNITIES,
  getMockOpportunity,
  getDemoApplication,
  saveDemoApplication,
} from "../data/mockTrainingOpportunities";
// Student data from the backend, shaped like the fields the student pages already use.
// Field names on the backend: docs/API_MAP.md, section 3.
import { api, apiDownload, apiList } from "./client";
import { getUniversityStudentRecord } from "../services/universityStudentService";
import { getStudentExternalTrainingRequest } from "../services/externalTrainingRequestsStore";
import { getWorkshopEvaluation, studentWorkshopProfile, workshopForStudent } from "../services/engineeringWorkshops";

// A student-proposed (external) training is handled exactly like an application:
// pending/under review -> the request is open; approved -> accepted, and the training
// starts on the start date the student entered in the proposal form.
const EXTERNAL_STATUS = { pending: "submitted", under_review: "under_review", approved: "accepted" };

function externalApplicationRaw(request) {
  const status =
    request?.status === "approved" && request.trainingCompleted ? "completed" : EXTERNAL_STATUS[request?.status];
  if (!status) return null; // needs_changes / rejected: no open request
  const title = `تدريب خارجي${request.department ? ` — ${request.department}` : ""}`;
  const target = {
    opportunity: request.id,
    opportunity_title: title,
    provider_name: request.organizationName,
    location: request.location,
    required_hours: request.requiredHours,
    specialization_name: request.specialization,
  };
  return {
    id: request.id,
    is_external: true,
    status,
    status_display: request.statusLabel || (status === "accepted" ? "معتمد من الإدارة" : "قيد المراجعة"),
    status_reason: request.adminNote || "",
    submitted_at: request.createdAt,
    created_at: request.createdAt,
    supervisor_name: request.contactPerson || "",
    preferences: [{ rank: 1, ...target }],
    placement: ["accepted", "completed"].includes(status)
      ? { ...target, start_date: request.startDate, end_date: request.endDate }
      : null,
    completed_hours: request.completedHours,
    evaluation: request.evaluation || null,
    completed_at: request.completedAt || "",
  };
}

// A student registered in the engineering-workshop course trains in the college's workshop, not at
// a provider: the workshop is shown as the student's training, and the admin's grade ends it.
function currentWorkshopApplication(universityId) {
  const workshop = workshopForStudent(universityId);
  if (!workshop) return null;
  const now = new Date();
  const today = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  const evaluation = getWorkshopEvaluation(workshop.id, universityId);
  const status = evaluation ? "completed" : String(workshop.date || "") <= today ? "in_training" : "accepted";
  const target = {
    opportunity: workshop.id,
    opportunity_title: workshop.title,
    provider_name: "كلية الدراسات المتوسطة — ورشة هندسية",
    location: workshop.location,
    required_hours: workshop.hours,
  };
  return toApplication({
    id: `WS-${workshop.id}`,
    is_workshop: true,
    status,
    status_display: { completed: "مكتمل", in_training: "قيد الورشة", accepted: "مسجل في الورشة" }[status],
    created_at: workshop.date,
    supervisor_name: workshop.trainer || "",
    preferences: [{ rank: 1, ...target }],
    placement: { ...target, start_date: workshop.date, end_date: workshop.endDate || "" },
    evaluation,
    completed_at: evaluation?.at || "",
    completed_hours: evaluation ? Number(workshop.hours) || 120 : 0,
    workshop_schedule: workshop.time || "",
    workshop_description: workshop.description || "",
  });
}

function currentExternalApplication() {
  const user = getCurrentUser();
  const studentId = user?.university_id || user?.username;
  if (!studentId) return null;
  const raw = externalApplicationRaw(getStudentExternalTrainingRequest(studentId));
  return raw ? toApplication(raw) : null;
}

// Backend lifecycle → the three states the student pages show.
const ACCEPTED = ["accepted", "assigned", "in_training", "completed", "approved", "certified"];
const REJECTED = ["rejected", "withdrawn"];

export function overallStatus(status) {
  if (ACCEPTED.includes(status)) return "accepted";
  if (REJECTED.includes(status)) return "rejected";
  return "pending";
}

export function toOpportunity(o) {
  const requirements = Array.isArray(o.requirements)
    ? o.requirements
    : String(o.requirements || "")
        .split(/\r?\n/)
        .filter(Boolean);
  const skills = Array.isArray(o.skills)
    ? o.skills
    : String(o.skills || "")
        .split(/\r?\n/)
        .filter(Boolean);
  // Backend/provider and demo sources may use different names for an open opportunity.
  // In particular, `active` must not be interpreted as `closed`.
  const rawStatus = String(o.status ?? o.state ?? "")
    .trim()
    .toLowerCase();
  const closedStatuses = [
    "closed",
    "full",
    "archived",
    "inactive",
    "unavailable",
    "cancelled",
    "canceled",
    "expired",
    "مغلقة",
    "مغلق",
  ];
  const openStatuses = ["open", "published", "available", "active", "approved", "مفتوحة", "متاحة", "نشطة"];
  const explicitClosed =
    o.is_closed === true ||
    o.is_closed === 1 ||
    o.is_closed === "true" ||
    o.closed === true ||
    o.closed === 1 ||
    o.closed === "true";
  const explicitOpen =
    o.is_closed === false ||
    o.is_closed === 0 ||
    o.is_closed === "false" ||
    o.closed === false ||
    o.closed === 0 ||
    o.closed === "false";
  const seats = o.free_seats ?? o.freeSeats ?? o.available_seats ?? o.availableSeats ?? o.remainingSeats;
  const fullyBooked =
    seats !== undefined && seats !== null && seats !== "" && Number.isFinite(Number(seats)) && Number(seats) <= 0;
  const closed =
    explicitClosed ||
    closedStatuses.includes(rawStatus) ||
    fullyBooked ||
    (!explicitOpen && !!rawStatus && !openStatuses.includes(rawStatus));
  return {
    id: String(o.id),
    title: o.title || "فرصة تدريبية",
    specialty: o.specialization_name || o.specialty || "—",
    specializationId: o.specialization,
    organization: o.provider_name || o.organization || "جهة التدريب",
    organizationName: o.provider_name || o.organization_name || o.organization || "جهة التدريب",
    organizationId: String(o.provider ?? o.organization_id ?? ""),
    location: o.location || "غير محدد",
    organizationLocation: o.location || "",
    mode: o.mode || o.training_mode || "حضوري",
    startDate: o.start_date || o.startDate || "",
    endDate: o.end_date || o.endDate || "",
    applicationDeadline: o.application_deadline || o.applicationDeadline || "",
    capacity: o.seats ?? o.capacity ?? 0,
    freeSeats: seats ?? null,
    requiredHours: o.required_hours ?? o.requiredHours ?? o.hours ?? 0,
    hours: o.required_hours ?? o.requiredHours ?? o.hours ?? 0,
    description: o.description || o.tasks || "",
    organizationDescription: o.organization_description || o.provider_description || "",
    tasks: o.tasks || "",
    requirements,
    skills,
    status: closed ? "closed" : "published",
    statusDisplay: closed ? "مغلقة" : "متاحة",
    is_closed: closed,
    closure_reason: o.closure_reason || o.closed_reason || o.closureReason || o.close_reason || o.status_reason || "",
    imageUrl: o.image_url || o.image || "",
    // Field supervisor chosen by the training provider for this opportunity.
    supervisor_name:
      o.supervisor_name || o.supervisorName || (typeof o.supervisor === "string" ? o.supervisor : "") || "",
    supervisorName:
      o.supervisor_name || o.supervisorName || (typeof o.supervisor === "string" ? o.supervisor : "") || "",
  };
}

export function toApplication(a) {
  const first = a.preferences?.[0];
  const status = overallStatus(a.status);
  return {
    id: String(a.id),
    backendStatus: a.status,
    statusDisplay: a.status_display,
    opportunityId: String(a.placement?.opportunity ?? first?.opportunity ?? ""),
    opportunityTitle: a.placement?.opportunity_title || first?.opportunity_title || "لم تُحدد فرصة بعد",
    organizationName: a.placement?.provider_name || first?.provider_name || "جهة التدريب",
    organization: a.placement?.provider_name || first?.provider_name || "",
    specialization: a.placement?.specialization_name || first?.specialization_name || first?.specialization || "",
    location: a.placement?.location || first?.location || "—",
    requiredHours: a.placement?.required_hours || first?.required_hours || "",
    startDate: a.placement?.start_date || "",
    endDate: a.placement?.end_date || "",
    submittedAt: a.submitted_at || a.created_at,
    date: (a.submitted_at || a.created_at || "").slice(0, 10),
    supervisor: a.supervisor_name || "",
    placement: a.placement,
    preferences: a.preferences || [],
    documents: a.documents || [],
    history: a.history || [],
    allowedActions: a.allowed_actions || [],
    overallStatus: status,
    // Completion data recorded on the request (evaluation, approved hours, weekly reports).
    evaluation: a.evaluation || a.final_evaluation || null,
    completedHours: a.completed_hours ?? a.confirmed_hours,
    providerFormStatus: a.provider_form?.status || "",
    reportsSubmitted: a.reports_submitted ?? a.weekly_reports,
    completedAt: a.completed_at || "",
    isExternal: Boolean(a.is_external),
    isWorkshopCourse: Boolean(a.is_workshop),
    workshopSchedule: a.workshop_schedule || "",
    workshopDescription: a.workshop_description || "",
    academicDecision: status === "accepted" ? "approved" : status,
    note: a.status_reason || a.status_display,
  };
}

export async function fetchMyApplications() {
  if (DEMO_MODE) {
    const rows = await apiList("/applications/");
    const applications = (rows || []).map((row) =>
      toApplication({
        ...row,
        status_display:
          row.status_display ||
          {
            draft: "مسودة",
            submitted: "قيد المراجعة",
            under_review: "قيد المراجعة",
            accepted: "مقبول من الإدارة",
            rejected: "مرفوض",
            in_training: "قيد التدريب",
            completed: "مكتمل",
            withdrawn: "تم سحب الطلب",
          }[row.status] ||
          "قيد المراجعة",
      }),
    );
    const user = getCurrentUser();
    const universityId = user?.university_id || user?.username;
    if (studentWorkshopProfile(universityId)) {
      const workshop = currentWorkshopApplication(universityId);
      return workshop ? [workshop] : [];
    }
    const external = currentExternalApplication();
    return external ? [external, ...applications] : applications;
  }
  return (await apiList("/applications/")).map(toApplication);
}

/** Withdraw an application. In demo mode, clear only the current student's saved test request. */
export async function withdrawApplication(applicationId) {
  if (DEMO_MODE) return api(`/applications/${applicationId}/withdraw/`, { method: "POST" });
  return api(`/applications/${applicationId}/withdraw/`, { method: "POST" });
}

/** The student's open application (one at a time), or null. */
export async function fetchMyApplication() {
  const rows = await fetchMyApplications();
  // Prefer the live request (accepted / in training / under review) over closed ones.
  const rank = (row) =>
    ["in_training", "completed", "certified"].includes(row.backendStatus)
      ? 0
      : ["accepted", "assigned", "approved"].includes(row.backendStatus)
        ? 1
        : ["rejected", "withdrawn", "draft"].includes(row.backendStatus)
          ? 3
          : 2;
  return [...rows].sort((a, b) => rank(a) - rank(b))[0] || null;
}

const SPECIALIZATION_ALIASES = [
  { key: "it", names: ["برمجيات وقواعد البيانات", "برمجيات وقواعد بيانات", "البرمجيات وقواعد البيانات"] },
  { key: "media", names: ["تصميم ومونتاج", "التصميم والمونتاج"] },
  { key: "electronics", names: ["إلكترونيات صناعية", "إلكترونيات صناعية وتحكم"] },
  { key: "hydraulics", names: ["الهيدروليك والنيوماتيك", "هيدروليك", "الهيدروليك"] },
  {
    key: "broadcast",
    names: ["التصميم الجرافيكي للفضائيات", "تصميم جرافيكي للفضائيات", "التصميم الجرافيكي والفنون الرقمية"],
  },
];

function normalizeSpecialization(value) {
  return String(value || "")
    .trim()
    .replace(/[أإآ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/\s+/g, " ");
}

function specializationKeyFromName(name) {
  const normalized = normalizeSpecialization(name);
  return (
    SPECIALIZATION_ALIASES.find((item) => item.names.some((alias) => normalizeSpecialization(alias) === normalized))
      ?.key || ""
  );
}

async function getCurrentStudentSpecialization() {
  if (DEMO_MODE) {
    const user = getCurrentUser();
    if (!user || user.role !== "student") {
      throw new Error("انتهت جلسة الطالب التجريبية. سجّل الخروج ثم الدخول مجدداً.");
    }

    // Resolve the *authenticated student's* university ID, including older demo
    // sessions that only persisted the internal numeric account ID.
    const demoAccount = DEMO_USERS.find(
      (item) =>
        item.role === "student" &&
        (String(item.id) === String(user.id) ||
          String(item.username) === String(user.username) ||
          String(item.university_id) === String(user.university_id)),
    );
    const studentId =
      user.university_id || user.username || user.student_id || user.studentId || demoAccount?.university_id;
    if (!studentId) {
      throw new Error("تعذر تحديد الرقم الجامعي للحساب الحالي.");
    }

    const record = await getUniversityStudentRecord(studentId);
    // University registration data takes priority over the older demo login
    // profile, whose specialization_name used to be identical for all students.
    const name = String(record?.specialization || "").trim();
    const key = specializationKeyFromName(name);
    if (!key) {
      throw new Error("لا يوجد تخصص جامعي معتمد لهذا الطالب ضمن بيانات التجربة.");
    }
    return { name, key };
  }

  const profile = await fetchProfile();
  if (!profile) throw new Error("تعذر جلب تخصص الطالب من الخادم.");
  const name =
    profile.specialization_name ||
    profile.specialty ||
    (typeof profile.specialization === "string" && Number.isNaN(Number(profile.specialization))
      ? profile.specialization
      : "");
  const id = profile.specialization_id ?? profile.specializationId ?? profile.specialization;
  if (!name && (id === undefined || id === null || id === "")) {
    throw new Error("حساب الطالب لا يحتوي على تخصص. يرجى مراجعة بيانات الجامعة.");
  }
  return { name, id, key: specializationKeyFromName(name) };
}

function opportunityMatchesSpecialization(opportunity, studentSpecialization) {
  if (!studentSpecialization) return false;
  const opportunityId = opportunity.specialization ?? opportunity.specializationId;
  if (
    studentSpecialization.id !== undefined &&
    studentSpecialization.id !== null &&
    String(opportunityId ?? "") === String(studentSpecialization.id)
  )
    return true;

  const opportunityKey =
    specializationKeyFromName(
      opportunity.specialization_name || opportunity.specialty || opportunity.specializationName,
    ) ||
    (["it", "media", "electronics", "hydraulics", "broadcast"].includes(String(opportunityId))
      ? String(opportunityId)
      : "");
  if (studentSpecialization.key && opportunityKey) {
    return studentSpecialization.key === opportunityKey;
  }

  return Boolean(
    studentSpecialization.name &&
    normalizeSpecialization(opportunity.specialization_name || opportunity.specialty) ===
      normalizeSpecialization(studentSpecialization.name),
  );
}

function getMockOpportunitiesForSpecialization(studentSpecialization) {
  return MOCK_TRAINING_OPPORTUNITIES.filter((item) =>
    opportunityMatchesSpecialization(item, studentSpecialization),
  ).map(toOpportunity);
}

/** FR-07: only return opportunities belonging to the current student's specialization. */
export async function fetchOpportunities() {
  const studentSpecialization = await getCurrentStudentSpecialization();
  try {
    const filterValue = studentSpecialization.id ?? studentSpecialization.name;
    const query = !DEMO_MODE && filterValue ? `?specialization=${encodeURIComponent(filterValue)}` : "";
    const rows = await apiList(`/opportunities/${query}`);
    return (rows || [])
      .filter((item) => opportunityMatchesSpecialization(item, studentSpecialization))
      .map(toOpportunity);
  } catch (error) {
    if (DEMO_MODE) throw error;
    return getMockOpportunitiesForSpecialization(studentSpecialization);
  }
}

export async function fetchOpportunity(id) {
  const studentSpecialization = await getCurrentStudentSpecialization();
  try {
    const row = await api(`/opportunities/${id}/`);
    if (row && row.id !== undefined && opportunityMatchesSpecialization(row, studentSpecialization))
      return toOpportunity(row);
  } catch (error) {
    if (DEMO_MODE) throw error;
  }
  const mock = getMockOpportunity(id);
  if (!DEMO_MODE && mock && opportunityMatchesSpecialization(mock, studentSpecialization)) return toOpportunity(mock);
  throw new Error("هذه الفرصة غير متاحة لتخصصك.");
}

/** FR-06 + one open application at a time: {canApply, reason, application}. */
export async function fetchApplyEligibility() {
  if (DEMO_MODE) {
    const me = getCurrentUser();
    if (studentWorkshopProfile(me?.university_id || me?.username)) {
      return {
        canApply: false,
        reason: "مساقك هذا الفصل «ورشة هندسية» تقدمها الكلية، ولا يتطلب التقديم على فرص تدريب.",
        application: null,
        workshopCourse: true,
      };
    }
    const applications = await fetchMyApplications();
    const open = applications.find((item) => !["rejected", "withdrawn", "draft"].includes(item.backendStatus));
    return open
      ? {
          canApply: false,
          reason: open.isExternal
            ? `لديك اقتراح تدريب خارجي لدى ${open.organizationName}، ولا يمكنك التقديم على فرصة أخرى.`
            : "لديك طلب تدريب قائم، ولا يمكنك التقديم على جهة أخرى.",
          application: open,
        }
      : { canApply: true, reason: "", application: null };
  }
  try {
    const [profile, applications] = await Promise.all([fetchProfile(), fetchMyApplications()]);
    const open = applications.find(
      (a) => !["rejected", "withdrawn", "draft", "needs_changes"].includes(a.backendStatus),
    );
    if (!profile.eligibility?.is_eligible) {
      return {
        canApply: false,
        reason: profile.eligibility?.reasons?.join(" ") || "أنت غير مؤهل للتدريب حاليًا.",
        application: open || null,
      };
    }
    if (open) {
      return {
        canApply: false,
        reason: `لديك طلب تدريب حالته «${open.statusDisplay}»، ولا يمكنك التقديم على فرصة أخرى.`,
        application: open,
      };
    }
    return { canApply: true, reason: "", application: null };
  } catch {
    const demo = getDemoApplication(getCurrentUser());
    return demo
      ? { canApply: false, reason: "لديك طلب تدريب قائم، ولا يمكنك التقديم على جهة أخرى.", application: demo }
      : { canApply: true, reason: "", application: null };
  }
}

export function fetchProfile() {
  return api("/students/me/");
}

export function updateProfile(fields) {
  const form = new FormData();
  Object.entries(fields).forEach(([key, value]) => {
    if (value !== undefined && value !== null) form.append(key, value);
  });
  return api("/students/me/", { method: "PATCH", form });
}

/** Create the draft with up to 3 ranked opportunities, then submit it (FR-08, FR-09). */
export async function applyForTraining(opportunityIds, { submit = true } = {}) {
  const studentSpecialization = await getCurrentStudentSpecialization();
  const selectedIds = (opportunityIds || []).slice(0, 3);
  if (!selectedIds.length) throw new Error("اختر فرصة تدريب واحدة على الأقل.");

  if (DEMO_MODE) {
    const opportunities = await apiList("/opportunities/");
    const selected = selectedIds.map((id) => opportunities.find((item) => String(item.id) === String(id)));
    if (selected.some((item) => !item || !opportunityMatchesSpecialization(item, studentSpecialization))) {
      throw new Error("إحدى الفرص المختارة غير متاحة لتخصصك.");
    }
    const existing = (await apiList("/applications/")).find((item) => ["draft", "needs_changes"].includes(item.status));
    const payload = { opportunity_ids: selectedIds.map(Number) };
    const application = existing
      ? await api(`/applications/${existing.id}/`, { method: "PATCH", body: payload })
      : await api("/applications/", { method: "POST", body: payload });
    const submitted = submit ? await api(`/applications/${application.id}/submit/`, { method: "POST" }) : application;
    return submitted;
  }

  try {
    const existing = (await apiList("/applications/")).find((a) => ["draft", "needs_changes"].includes(a.status));
    const application = existing
      ? await api(`/applications/${existing.id}/`, { method: "PATCH", body: { opportunity_ids: selectedIds } })
      : await api("/applications/", { method: "POST", body: { opportunity_ids: selectedIds } });
    return submit ? api(`/applications/${application.id}/submit/`, { method: "POST" }) : application;
  } catch (error) {
    const opportunityId = String(selectedIds[0]);
    const opportunity = getMockOpportunity(opportunityId);
    if (!opportunity) throw error;
    const application = {
      id: `demo-app-${Date.now()}`,
      backendStatus: "submitted",
      statusDisplay: "قيد المراجعة",
      organizationName: opportunity.provider_name,
      opportunityTitle: opportunity.title,
      preferences: [
        { opportunity: opportunityId, provider_name: opportunity.provider_name, opportunity_title: opportunity.title },
      ],
      created_at: new Date().toISOString(),
      demo: true,
    };
    saveDemoApplication(application, getCurrentUser());
    return application;
  }
}

export function uploadApplicationDocument(applicationId, title, file) {
  const form = new FormData();
  form.append("application", applicationId);
  form.append("title", title);
  form.append("file", file);
  return api("/application-documents/", { method: "POST", form });
}

/** The current training, in the shape of the old trainee record. */
export async function fetchCurrentTraining() {
  const application = await fetchMyApplication();
  if (!application?.placement) return null;
  const progress = await api(`/daily-logs/progress/?application=${application.id}`).catch(() => null);
  // Lifecycle: accepted/assigned → not started until the start date; in_training → active;
  // completed/certified → finished. Anything else is treated as not started (never as finished).
  const backend = String(application.backendStatus || "").toLowerCase();
  const now = new Date();
  const today = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  const started = Boolean(application.startDate) && String(application.startDate).slice(0, 10) <= today;
  const status = ["completed", "certified"].includes(backend)
    ? "completed"
    : backend === "in_training"
      ? "active"
      : ["accepted", "assigned", "approved"].includes(backend) && started
        ? "active"
        : "not_started";
  return {
    id: application.id,
    applicationId: application.id,
    status,
    backendStatus: backend,
    isExternal: Boolean(application.isExternal),
    isWorkshopCourse: Boolean(application.isWorkshopCourse),
    workshopSchedule: application.workshopSchedule,
    workshopDescription: application.workshopDescription,
    organization: application.organizationName,
    location: application.location,
    providerId: application.placement?.provider ?? application.preferences?.[0]?.provider ?? "",
    opportunity: application.opportunityTitle,
    supervisor: application.supervisor,
    startDate: application.startDate,
    endDate: application.endDate,
    completedHours: progress?.confirmed_hours ?? application.completedHours ?? 0,
    requiredHours: progress?.required_hours ?? (Number(application.requiredHours) || 120),
    evaluation: application.evaluation || null,
    reportsSubmitted: application.reportsSubmitted,
    providerFormStatus: application.providerFormStatus || "",
    closedAt: status === "completed" ? application.completedAt || application.endDate || "" : "",
    remainingHours: progress?.remaining_hours ?? 0,
    percent: progress?.percent ?? 0,
  };
}

export function toDailyLog(log) {
  const tasks = String(log.tasks || "")
    .split(/\r?\n/)
    .map((t) => t.trim())
    .filter(Boolean);
  return {
    id: String(log.id),
    applicationId: String(log.application),
    date: log.date,
    hours: Number(log.hours) || 0,
    tasks,
    title: tasks[0] || log.absence_reason || "يوم تدريب",
    learning: log.notes || "",
    challenges: "",
    isExcused: log.is_excused,
    absenceReason: log.absence_reason,
    // BR-05: confirmed by the provider = approved, otherwise waiting for it.
    status: log.confirmed_at ? "approved" : "pending",
    confirmedAt: log.confirmed_at,
    reviewNote: "",
    createdAt: log.created_at,
  };
}

export async function fetchDailyLogs() {
  return (await apiList("/daily-logs/")).map(toDailyLog).sort((a, b) => b.date.localeCompare(a.date));
}

/** FR-20: one log per day; a confirmed day can't be changed. */
export function saveDailyLog({ id, applicationId, date, hours, tasks, notes = "" }) {
  const body = { date, hours, tasks: (Array.isArray(tasks) ? tasks : [tasks]).filter(Boolean).join("\n"), notes };
  return id
    ? api(`/daily-logs/${id}/`, { method: "PATCH", body })
    : api("/daily-logs/", { method: "POST", body: { ...body, application: Number(applicationId) } });
}

export function fetchAttendance(applicationId) {
  return api(`/daily-logs/attendance/${applicationId ? `?application=${applicationId}` : ""}`);
}

export function toNotification(n) {
  return {
    id: String(n.id),
    title: n.title,
    description: n.message,
    kind: n.kind,
    // Optional deep link supplied by the notification creator/API.
    targetPath: n.target_path || n.target_url || n.link || n.url || null,
    unread: !n.is_read,
    time: n.created_at,
  };
}

export async function fetchNotifications() {
  return (await apiList("/notifications/")).map(toNotification);
}

export function markNotificationRead(id) {
  return api(`/notifications/${id}/read/`, { method: "POST" });
}

export function markAllNotificationsRead() {
  return api("/notifications/read-all/", { method: "POST" });
}

export async function fetchMyCertificate() {
  return (await apiList("/certificates/"))[0] || null;
}

export function downloadCertificate(certificate) {
  return apiDownload(`/certificates/${certificate.id}/pdf/`, `certificate-${certificate.serial_number}.pdf`);
}

export function downloadPlacementLetter(placementId) {
  return apiDownload(`/placements/${placementId}/letter/`, "training-letter.pdf");
}
