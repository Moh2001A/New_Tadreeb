// A student can register in more than one course in the same semester (e.g. field training and an
// engineering workshop). Every course has its own application, training, evaluation and certificate.
// The student's pages show one course at a time: the active course.
import { getCurrentUser } from "../api/auth";
import { registeredCourseOf } from "../pages/student/trainingCoursePlan";
import { kindOf, textFor } from "../constants/trainingKinds";
import { readText, writeText } from "./storage";

const ACTIVE_KEY = "tadreeb-active-course-v1";
export const COURSE_EVENT = "tadreeb-active-course-changed";
const SEPARATOR = " + ";

/** "تدريب ميداني + ورشة هندسية" → ["تدريب ميداني", "ورشة هندسية"] */
export const splitCourses = (value) =>
  String(value || "")
    .split("+")
    .map((course) => course.trim())
    .filter(Boolean);
export const joinCourses = (courses) => courses.join(SEPARATOR);
export const courseKind = (course) => (/ورشة/.test(String(course || "")) ? "workshop" : "training");

export const coursesOfStudent = (universityId) => splitCourses(registeredCourseOf(universityId));

const currentStudentId = () => {
  const user = getCurrentUser();
  return String(user?.university_id || user?.username || "");
};
export const myCourses = () => coursesOfStudent(currentStudentId());

export function getActiveCourse() {
  const courses = myCourses();
  const saved = readText(`${ACTIVE_KEY}:${currentStudentId()}`, { session: true });
  return courses.includes(saved) ? saved : courses[0] || "";
}

/** Remember the course without telling the open page (used while the page is being opened). */
export function rememberActiveCourse(course) {
  if (getActiveCourse() !== course) writeText(`${ACTIVE_KEY}:${currentStudentId()}`, course, { session: true });
}
export function setActiveCourse(course) {
  rememberActiveCourse(course);
  window.dispatchEvent(new Event(COURSE_EVENT));
}

export const activeKind = () => courseKind(getActiveCourse());
/** Where the student looks for something to apply to in the active course. */
export const browsePath = () => (activeKind() === "workshop" ? "/student/workshops" : "/student/opportunities");
/** Student-page wording for the active course: "فرصة" becomes "ورشة" in a workshop course. */
export const tx = (text) => textFor(activeKind())(text);

/**
 * The course an application or an external proposal belongs to (older records did not save it).
 * It can be a course the student has removed since; such a record shows under no course.
 */
export function courseOfRecord(record, courses) {
  if (record?.course) return record.course;
  return courses.find((course) => courseKind(course) === kindOf(record)) || courses[0] || "";
}

/** A link that opens a student page on the course it is about. */
export const withCourse = (path, course) =>
  course ? `${path}${path.includes("?") ? "&" : "?"}course=${encodeURIComponent(course)}` : path;

/** Key of the forms a student uploaded for a course; the first course keeps the plain university ID. */
export const ownerKey = (universityId, course, courses) =>
  !course || course === courses[0] ? String(universityId || "") : `${universityId}|${course}`;
export const formOwner = (universityId, course) => ownerKey(universityId, course, coursesOfStudent(universityId));
