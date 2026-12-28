// Dedicated API service module for Student Management (FR-03, FR-05, FR-06).

export function normalizeStudent(s) {
  return {
    id: String(s.university_id || s.id),
    profileId: s.id,
    userId: s.user_id,
    universityId: String(s.university_id || ""),
    name: s.full_name || s.university_id || "—",
    fullName: s.full_name || s.university_id || "—",
    email: s.email || "—",
    phone: s.phone || "—",
    photoPath: s.photo_path || "",
    major: s.specialization_name || "—",
    specializationId: s.specialization,
    specializationName: s.specialization_name || "—",
    departmentId: s.department,
    departmentName: s.department_name || "—",
    gpa: s.gpa || "—",
    academicStatus: s.academic_status || "active",
    completedCreditHours: s.completed_credit_hours || 0,
    status: s.training_status || "لم يبدأ",
    backendStatus: s.backend_training_status || null,
    organization: s.organization || "—",
    supervisor: s.supervisor || "—",
    supervisorId: s.supervisor_id || null,
    startDate: s.start_date || "—",
    eligibility: s.eligibility || null,
  };
}
