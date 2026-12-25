import { getCurrentUser } from "./auth";
import { DEMO_USERS } from "./demoMode";
// Student data from the demo database, shaped like the fields the student pages use.
import { api, apiList } from "./client";
import { getUniversityStudentRecord } from "../services/universityStudentService";
import { getStudentExternalTrainingRequest, withdrawExternalTraining } from "../services/externalTrainingRequestsStore";
import { activeKind, courseKind, courseOfRecord, getActiveCourse, myCourses, tx } from "../services/studentCourses";
import { isOffered } from "../services/providerOffers";
import { kindOf } from "../constants/trainingKinds";

// A student-proposed (external) training is handled exactly like an application:
// pending/under review -> the request is open; approved -> accepted, and the training
// starts on the start date the student entered in the proposal form.
const EXTERNAL_STATUS = { pending: "submitted", under_review: "under_review", approved: "accepted" };

function externalApplicationRaw(request) {
  const status =
    request?.status === "approved" && request.trainingCompleted ? "completed" : EXTERNAL_STATUS[request?.status];
  if (!status) return null; // needs_changes / rejected: no open request
  const title = `${kindOf(request) === "workshop" ? "ورشة مقترحة" : "تدريب خارجي"}${request.department ? ` — ${request.department}` : ""}`;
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
    kind: request.kind,
    course: request.course,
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

function currentExternalApplication() {
  const user = getCurrentUser();
  const studentId = user?.university_id || user?.username;
  if (!studentId) return null;
  const raw = externalApplicationRaw(getStudentExternalTrainingRequest(studentId, getActiveCourse()));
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
    // Shift chosen by the provider: "صباحية" | "مسائية", with the daily start and end time ("08:00").
    period: o.period || "",
    startTime: o.start_time || "",
    endTime: o.end_time || "",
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
    leftTraining: Boolean(a.left_training),
    isExternal: Boolean(a.is_external),
    isWorkshop: courseKind(courseOfRecord(a, myCourses())) === "workshop",
    academicDecision: status === "accepted" ? "approved" : status,
    note: a.status_reason || a.status_display,
  };
}

/** The student's applications in the active course; each course has its own request and training. */
export async function fetchMyApplications() {
  const active = getActiveCourse();
  const courses = myCourses();
  const rows = (await apiList("/applications/")) || [];
  // A withdrawn request (or training) is gone for the student, as if they never applied.
  const applications = rows
    .filter((row) => row.status !== "withdrawn" && courseOfRecord(row, courses) === active)
    .map((row) =>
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
  const external = currentExternalApplication();
  return external ? [external, ...applications] : applications;
}

/** Withdraw an application (clears only the current student's saved request). */
export async function withdrawApplication(applicationId) {
  return api(`/applications/${applicationId}/withdraw/`, { method: "POST" });
}

/** Leave the current training; the student can then apply again in this course. */
export async function withdrawFromTraining(training) {
  const current = await fetchMyApplication();
  if (String(current?.id) !== String(training.applicationId) || current.overallStatus !== "accepted")
    throw new Error("تغيّرت حالة تدريبك. حدّث الصفحة وحاول مرة أخرى.");
  if (["completed", "certified"].includes(current.backendStatus) || current.providerFormStatus)
    throw new Error("أُرسلت استمارة تقييمك، ولا يمكنك الانسحاب الآن.");
  return current.isExternal ? withdrawExternalTraining(current.id) : withdrawApplication(current.id);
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

/** FR-07: the opportunities (or workshops, in a workshop course) of the student's specialization. */
export async function fetchOpportunities() {
  const studentSpecialization = await getCurrentStudentSpecialization();
  const rows = await apiList("/opportunities/");
  return (rows || [])
    .filter(
      (item) =>
        kindOf(item) === activeKind() &&
        isOffered(item) &&
        opportunityMatchesSpecialization(item, studentSpecialization),
    )
    .map(toOpportunity);
}

export async function fetchOpportunity(id) {
  const studentSpecialization = await getCurrentStudentSpecialization();
  const row = await api(`/opportunities/${id}/`);
  if (row && row.id !== undefined && opportunityMatchesSpecialization(row, studentSpecialization))
    return toOpportunity(row);
  throw new Error(tx("هذه الفرصة غير متاحة لتخصصك."));
}

const opportunityIdOf = (item) => String(item.placement?.opportunity ?? item.preferences?.[0]?.opportunity);

/** The student's open or finished applications in the courses other than the active one. */
function applicationsOfOtherCourses(applications) {
  const course = getActiveCourse();
  const courses = myCourses();
  return applications.filter(
    (item) =>
      courseOfRecord(item, courses) !== course &&
      courses.includes(courseOfRecord(item, courses)) &&
      !["rejected", "withdrawn", "draft"].includes(item.status),
  );
}

/**
 * FR-06 + one open application at a time in each course: {canApply, reason, application, takenIn}.
 * takenIn: the opportunities chosen in another course, {opportunity id: course}; they are closed in this one.
 */
export async function fetchApplyEligibility() {
  const applications = await fetchMyApplications();
  const courses = myCourses();
  const takenIn = Object.fromEntries(
    applicationsOfOtherCourses((await apiList("/applications/")) || []).map((item) => [
      opportunityIdOf(item),
      courseOfRecord(item, courses),
    ]),
  );
  const open = applications.find((item) => !["rejected", "withdrawn", "draft"].includes(item.backendStatus));
  return open
    ? {
        canApply: false,
        reason: open.isExternal
          ? tx(`لديك اقتراح قائم لدى ${open.organizationName}، ولا يمكنك التقديم على فرصة أخرى.`)
          : "لديك طلب قائم في هذا المساق، ولا يمكنك التقديم على جهة أخرى.",
        application: open,
        takenIn,
      }
    : { canApply: true, reason: "", application: null, takenIn };
}

export function fetchProfile() {
  return api("/students/me/");
}

/** "13:30" → "1:30 م" */
function clock(time) {
  const [hours, minutes] = String(time).split(":");
  return `${hours % 12 || 12}:${minutes || "00"} ${hours < 12 ? "ص" : "م"}`;
}

/** Two opportunities the student cannot attend together: their dates and their daily hours overlap. */
function schedulesOverlap(a, b) {
  // Without complete dates and hours there is nothing to compare.
  const known = (item) => item.start_date && item.end_date && item.start_time && item.end_time;
  if (!known(a) || !known(b)) return false;
  return (
    a.start_date <= b.end_date && b.start_date <= a.end_date && a.start_time < b.end_time && b.start_time < a.end_time
  );
}

/** Create the draft with up to 3 ranked opportunities, then submit it (FR-08, FR-09). */
export async function applyForTraining(opportunityIds, { submit = true } = {}) {
  const studentSpecialization = await getCurrentStudentSpecialization();
  const selectedIds = (opportunityIds || []).slice(0, 3);
  if (!selectedIds.length) throw new Error(tx("اختر فرصة تدريب واحدة على الأقل."));

  const opportunities = await apiList("/opportunities/");
  const selected = selectedIds.map((id) => opportunities.find((item) => String(item.id) === String(id)));
  if (selected.some((item) => !item || !opportunityMatchesSpecialization(item, studentSpecialization))) {
    throw new Error("إحدى الفرص المختارة غير متاحة لتخصصك.");
  }
  if (!selected.every(isOffered)) throw new Error(tx("لم تعد الجهة تقدّم هذه الفرصة."));
  // It may have been closed, or its last seat taken, while the page was open.
  if (selected.some((item) => toOpportunity(item).is_closed))
    throw new Error(tx("أُغلق التقديم على هذه الفرصة. اختر فرصة أخرى."));
  const course = getActiveCourse();
  const courses = myCourses();
  const mine = await apiList("/applications/");
  const others = applicationsOfOtherCourses(mine);
  if (others.some((item) => selectedIds.map(String).includes(opportunityIdOf(item))))
    throw new Error("قدّمت على هذه الفرصة في مساقك الآخر. اختر فرصة مختلفة لهذا المساق.");
  for (const item of others) {
    if (["completed", "certified"].includes(item.status)) continue;
    const other = opportunities.find((row) => String(row.id) === opportunityIdOf(item));
    // An accepted application keeps its own dates (the provider may have started it early).
    const booked = other && {
      ...other,
      start_date: item.placement?.start_date || other.start_date,
      end_date: item.placement?.end_date || other.end_date,
    };
    if (booked && selected.some((row) => schedulesOverlap(row, booked)))
      throw new Error(
        `مواعيدها تتعارض مع «${other.title}» في مساق ${courseOfRecord(item, courses)} (من ${clock(other.start_time)} إلى ${clock(other.end_time)}). اختر دواماً أو فترة مختلفة.`,
      );
  }
  const existing = mine.find(
    (item) => ["draft", "needs_changes"].includes(item.status) && courseOfRecord(item, courses) === course,
  );
  const payload = { opportunity_ids: selectedIds.map(Number), course };
  const application = existing
    ? await api(`/applications/${existing.id}/`, { method: "PATCH", body: payload })
    : await api("/applications/", { method: "POST", body: payload });
  const submitted = submit ? await api(`/applications/${application.id}/submit/`, { method: "POST" }) : application;
  return submitted;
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
  if (!application?.placement || application.overallStatus === "rejected") return null;
  const progress = await api(`/daily-logs/progress/?application=${application.id}`).catch(() => null);
  // Lifecycle: accepted/assigned → not started until the start date; in_training → active;
  // completed/certified → finished. Anything else is treated as not started (never as finished).
  const backend = String(application.backendStatus || "").toLowerCase();
  const now = new Date();
  const today = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  // An external proposal without dates starts as soon as the supervisor approves it.
  const started = application.startDate
    ? String(application.startDate).slice(0, 10) <= today
    : Boolean(application.isExternal);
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
    isWorkshop: Boolean(application.isWorkshop),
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
