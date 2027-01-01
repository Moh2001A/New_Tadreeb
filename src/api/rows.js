// The database rows in the shapes the pages use.
import { supabase } from "./supabase";
import { joinCourses, ownerKey, splitCourses } from "../services/studentCourses";

const publicUrl = (path) => (path ? supabase.storage.from("images").getPublicUrl(path).data.publicUrl : "");

export const toRegistration = (student, profile) => ({
  id: student.user_id,
  userId: student.user_id,
  fullName: profile?.full_name || student.university_id,
  university: student.university,
  universityId: student.university_id,
  specialty: student.specialization,
  course: joinCourses(student.courses),
  email: profile?.email || "",
  phone: profile?.phone || "",
  photoPath: student.photo_path || "",
  status: student.status,
  reviewNote: student.review_note,
  createdAt: student.created_at,
  reviewedAt: student.reviewed_at || "",
});

export const toStudentUser = (r) => ({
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

export const toStudentRow = (r) => ({
  ...toStudentUser(r),
  user: r.userId,
  student_name: r.fullName,
  department_name: r.specialty,
  photo_path: r.photoPath,
  status: "active",
});

export const toOrganization = (row) => ({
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
  aliases: row.aliases || [],
  logoPath: row.logo_path,
  logoData: publicUrl(row.logo_path),
  status: row.status,
  reviewNote: row.review_note,
  rejection_reason: row.review_note,
  created_at: row.created_at,
  resubmittedAt: row.resubmitted_at || "",
  source: "self-registration",
});

// Before 14_supervisor_specialties.sql a supervisor had one specialty.
const specialtiesOf = (row) => (row.specializations?.length ? row.specializations : [row.specialization]);

export const toSupervisor = (row) => ({
  id: String(row.id),
  organizationId: String(row.organization_id),
  name: row.name,
  title: row.title,
  // Every specialty the supervisor covers; `department` is the same as one text, for display.
  specialties: specialtiesOf(row),
  department: specialtiesOf(row).join("، "),
  email: row.email,
  phone: row.phone,
  capacity: 100,
});

export function toOpportunity(row, organization) {
  const free = Math.max(0, row.seats - row.seats_taken);
  const name = organization?.name || "جهة التدريب";
  return {
    id: row.id,
    kind: row.kind,
    provider: String(row.organization_id),
    provider_name: name,
    organizationName: name,
    title: row.title,
    description: row.description,
    requirements: row.requirements,
    specialization_name: row.specialization,
    specialty: row.specialization,
    supervisor_id: row.supervisor_id ? String(row.supervisor_id) : "",
    supervisor_name: row.supervisor_name,
    supervisor: row.supervisor_name,
    mode: row.mode,
    location: row.location,
    period: row.period,
    start_time: (row.start_time || "").slice(0, 5),
    end_time: (row.end_time || "").slice(0, 5),
    start_date: row.start_date || "",
    end_date: row.end_date || "",
    application_deadline: row.application_deadline || "",
    required_hours: row.required_hours || "",
    seats: row.seats,
    free_seats: free,
    freeSeats: free,
    image: publicUrl(row.image_path),
    image_path: row.image_path,
    status: row.status,
    closure_reason: row.closure_reason,
    created_at: row.created_at,
  };
}

const APPLICATION_LABELS = {
  submitted: "قيد المراجعة",
  accepted: "مقبول من جهة التدريب",
  in_training: "قيد التدريب",
  rejected: "مرفوض",
  completed: "مكتمل",
};

export function toApplication(row, opportunity, registration) {
  const choice = {
    opportunity: row.opportunity_id,
    opportunity_title: row.opportunity_title,
    provider: String(row.organization_id ?? ""),
    provider_name: row.organization_name,
    specialization_name: opportunity?.specialization_name || "",
    location: opportunity?.location || "",
    required_hours: opportunity?.required_hours || "",
  };
  const left = row.status === "withdrawn" && Boolean(row.accepted_at);
  return {
    id: row.id,
    student: row.student_id,
    course: row.course,
    kind: row.kind,
    student_university_id: registration?.universityId || "",
    university_id: registration?.universityId || "",
    student_name: registration?.fullName || "طالب",
    student_phone: registration?.phone || "",
    student_email: registration?.email || "",
    specialization_name: registration?.specialty || choice.specialization_name,
    organization_name: row.organization_name,
    status: row.status,
    status_display:
      row.status === "withdrawn"
        ? row.ended_by_provider
          ? "أنهته الجهة"
          : left
            ? "انسحب من التدريب"
            : "تم سحب الطلب"
        : APPLICATION_LABELS[row.status],
    status_reason: row.status_reason,
    ended_by_provider: row.ended_by_provider,
    left_training: left,
    providerDecision: ["accepted", "in_training", "completed"].includes(row.status)
      ? "accepted"
      : row.status === "rejected"
        ? "rejected"
        : "",
    preferences: [{ rank: 1, ...choice }],
    ...(row.accepted_at
      ? { placement: { ...choice, start_date: row.start_date || "", end_date: row.end_date || "" } }
      : {}),
    fieldSupervisorId: row.supervisor_id ? String(row.supervisor_id) : "",
    supervisor_name: row.supervisor_name,
    ...(row.form_status
      ? {
          provider_form: {
            name: row.form_name,
            path: row.form_path,
            note: row.form_note,
            status: row.form_status,
            uploadedAt: row.form_uploaded_at,
            returnNote: row.form_return_note,
            returnedAt: row.form_returned_at || "",
          },
        }
      : {}),
    evaluation: row.evaluation,
    completed_hours: row.completed_hours ?? undefined,
    completed_at: row.completed_at || "",
    submitted_at: row.submitted_at,
    created_at: row.submitted_at,
    withdrawn_at: row.withdrawn_at || "",
  };
}

const REQUEST_LABELS = {
  pending: "جديد",
  under_review: "قيد المراجعة",
  needs_changes: "بحاجة إلى تعديل",
  approved: "معتمد",
  rejected: "مرفوض",
  withdrawn: "انسحب الطالب",
};

/** A student's own proposal. `number` is its id in the database. */
export function toExternalRequest(row, registration, forms) {
  const returned = forms.find((form) => form.status === "returned");
  return {
    id: `EXT-${row.id}`,
    number: row.id,
    studentId: registration?.universityId || "",
    studentName: registration?.fullName || "طالب",
    specialization: registration?.specialty || "",
    course: row.course,
    kind: row.kind,
    organizationName: row.organization_name,
    organizationType: row.organization_type,
    department: row.department,
    location: row.location,
    contactPerson: row.contact_person,
    contactPhone: row.contact_phone,
    notes: row.details?.notes || "",
    startDate: row.start_date || "",
    endDate: row.end_date || "",
    requiredHours: String(row.required_hours || 120),
    status: row.status,
    statusLabel: row.completed_at ? "منتهٍ" : REQUEST_LABELS[row.status],
    adminNote: row.admin_note,
    evaluation: row.evaluation,
    trainingCompleted: Boolean(row.completed_at),
    completedAt: row.completed_at || "",
    completedHours: row.completed_hours ?? undefined,
    withdrawnAt: row.withdrawn_at || "",
    formReturn: returned ? { note: returned.return_note, at: returned.returned_at } : null,
    suggestionSettled: row.suggestion_settled,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/** The forms students uploaded, under the key getStudentForms reads: the student and the course. */
export const toStudentForms = (forms, requests) =>
  Object.fromEntries(
    forms.flatMap((row) => {
      const request = requests.find((item) => item.row.id === row.request_id);
      if (!request?.registration) return [];
      const { universityId, course } = request.registration;
      const owner = ownerKey(universityId, request.row.course, splitCourses(course));
      return [
        [
          row.code ? `${owner}:${row.code}` : owner,
          {
            name: row.file_name,
            path: row.file_path,
            size: row.file_size,
            status: row.status,
            returnNote: row.return_note,
            returnedAt: row.returned_at || "",
            uploadedAt: row.uploaded_at,
          },
        ],
      ];
    }),
  );

export const toSuggestion = (row) => ({
  id: String(row.id),
  name: row.name,
  type: row.type,
  location: row.location,
  phone: row.phone,
  contactPerson: row.contact_person,
  field: row.field,
  note: row.note,
  offers: row.offers,
  specializations: row.specializations,
  aliases: row.aliases || [],
  source: row.source,
  hidden: row.hidden,
  createdAt: row.created_at,
});

export const toNotification = (row) => ({
  id: row.id,
  kind: row.kind,
  title: row.title,
  message: row.message,
  target_path: row.target,
  is_read: row.is_read,
  created_at: row.created_at,
});

/** `universityIdOf` gives the university ID of a student's account. */
export function toConversation(row, messages, universityIdOf) {
  const student = row.student_id ? universityIdOf(row.student_id) : "";
  if (row.student_id && !student) return null;
  const sides = {
    student: `student:${student}`,
    provider: `provider:${row.organization_id}`,
    admin: "admin",
  };
  const participants = [
    row.student_id ? sides.student : sides.admin,
    row.organization_id ? sides.provider : sides.admin,
  ];
  return {
    id: String(row.id),
    participants,
    createdAt: row.created_at,
    messages: messages.map((m) => ({
      id: String(m.id),
      from: sides[m.sender_role],
      text: m.body,
      at: m.created_at,
      readBy: m.read_at ? participants : [sides[m.sender_role]],
      ...(m.reply_to ? { replyTo: String(m.reply_to) } : {}),
      ...(m.attachments.length ? { attachments: m.attachments } : {}),
      ...(m.edited_at ? { editedAt: m.edited_at } : {}),
      ...(m.deleted_at ? { deleted: true, deletedAt: m.deleted_at } : {}),
    })),
    pinnedMessages: messages.filter((m) => m.pinned_at).map((m) => ({ id: String(m.id), at: m.pinned_at })),
  };
}
