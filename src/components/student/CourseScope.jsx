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

const COURSE_PAGES = /^\/student\/(dashboard|applications|training-profile|certificate)/;

/**
 * For students registered in more than one course: which course the page shows. It sits inside the
 * header on wide screens (`inHeader`) and in its own row under it on smaller ones.
 */
export function CourseSwitch({ inHeader = false }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const listing = pathname.match(/^\/student\/(opportunities|workshops)/)?.[1];
  const courses = myCourses().filter((course) =>
    listing ? courseKind(course) === (listing === "workshops" ? "workshop" : "training") : COURSE_PAGES.test(pathname),
  );
  if (courses.length < 2) return null;
  const active = getActiveCourse();
  return (
    <div
      role="group"
      aria-label="المساق المعروض"
      dir="rtl"
      className={
        inHeader
          ? "flex items-center gap-3 font-['Cairo']"
          : "flex flex-wrap items-center gap-2 border-b border-[#E2E8F0] bg-white px-4 py-2 sm:px-6 xl:hidden"
      }
    >
      <span className="text-[12px] text-[#64748B]">المساق:</span>
      <div
        className={
          inHeader ? "flex items-center gap-1 rounded-lg border border-[#D7DFEB] bg-[#F5F8FF] p-1" : "contents"
        }
      >
        {courses.map((course) => (
          <button
            key={course}
            type="button"
            aria-pressed={course === active}
            onClick={() => {
              setActiveCourse(course);
              navigate(pathname.replace(/\/details$/, ""), { replace: true });
            }}
            className={`h-[34px] whitespace-nowrap px-4 text-[12px] font-semibold transition ${
              inHeader ? "rounded-md" : "rounded-lg border border-[#103B9B]"
            } ${
              course === active
                ? "bg-[#103B9B] text-white"
                : `text-[#103B9B] ${inHeader ? "hover:bg-[#E3EBFB]" : "bg-white hover:bg-[#F0F4FF]"}`
            }`}
          >
            {course}
          </button>
        ))}
      </div>
    </div>
  );
}
