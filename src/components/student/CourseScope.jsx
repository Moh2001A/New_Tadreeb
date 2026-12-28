import { Fragment, useEffect, useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import {
  COURSE_EVENT,
  courseKind,
  getActiveCourse,
  myCourses,
  rememberActiveCourse,
  setActiveCourse,
} from "../../services/studentCourses";

/**
 * Wraps a student page and opens it on the right course. `kind` limits the page to one kind of course
 * (the opportunities page is for field training, the workshops page for workshops); `?course=` in the
 * address, used by notifications, picks the course the link is about.
 */
export default function CourseScope({ kind, children }) {
  const { pathname, search } = useLocation();
  const [, refresh] = useState(0);
  useEffect(() => {
    const update = () => refresh((value) => value + 1);
    window.addEventListener(COURSE_EVENT, update);
    return () => window.removeEventListener(COURSE_EVENT, update);
  }, []);

  const courses = myCourses();
  const asked = new URLSearchParams(search).get("course");
  if (asked && courses.includes(asked)) rememberActiveCourse(asked);
  if (kind && courses.length && courseKind(getActiveCourse()) !== kind) {
    const other = courses.find((course) => courseKind(course) === kind);
    if (!other) {
      const [from, to] = kind === "workshop" ? ["workshops", "opportunities"] : ["opportunities", "workshops"];
      return <Navigate to={pathname.replace(`/student/${from}`, `/student/${to}`) + search} replace />;
    }
    rememberActiveCourse(other);
  }
  return <Fragment key={getActiveCourse()}>{children}</Fragment>;
}

const COURSE_PAGES = /^\/student\/(dashboard|opportunities|workshops|applications|training-profile|certificate)/;

/**
 * For students registered in more than one course: which course the page shows. It sits inside the
 * header on wide screens (`inHeader`) and in its own row under it on smaller ones.
 */
export function CourseSwitch({ inHeader = false }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const courses = myCourses();
  if (courses.length < 2 || !COURSE_PAGES.test(pathname)) return null;
  const active = getActiveCourse();
  const open = (course) => {
    // The opportunities page belongs to field training and the workshops page to workshops.
    const listing = courseKind(course) === "workshop" ? "workshops" : "opportunities";
    const path = pathname
      .replace(/\/details$/, "")
      .replace(/^\/student\/(opportunities|workshops)/, `/student/${listing}`);
    if (path.split("/")[2] === pathname.split("/")[2]) setActiveCourse(course);
    else rememberActiveCourse(course);
    navigate(path, { replace: true });
  };
  return (
    <div
      role="group"
      aria-label="المساق المعروض"
      dir="rtl"
      className={`flex items-center gap-2 font-['Cairo'] ${
        inHeader ? "" : "flex-wrap border-b border-[#E2E8F0] bg-white px-4 py-2 sm:px-6 xl:hidden"
      }`}
    >
      {courses.map((course) => (
        <button
          key={course}
          type="button"
          aria-pressed={course === active}
          onClick={() => open(course)}
          className={`h-[34px] whitespace-nowrap rounded-lg border border-[#103B9B] px-4 text-[12px] font-semibold transition ${
            course === active ? "bg-[#103B9B] text-white" : "bg-white text-[#103B9B] hover:bg-[#F0F4FF]"
          }`}
        >
          {course}
        </button>
      ))}
    </div>
  );
}
