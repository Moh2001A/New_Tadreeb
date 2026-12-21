import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { BriefcaseBusiness, CheckCircle2, Info, Lock, Wrench } from "lucide-react";
import { getCurrentUser } from "../../api/auth";
import Header from "../../components/student/Header";
import Sidebar from "../../components/student/Sidebar";
import AcademicFooter from "../../components/shared/AcademicFooter";
import { courseLock, courseOptions, saveStudentCourses } from "../../services/courseRegistration";
import { courseKind, coursesOfStudent } from "../../services/studentCourses";

/** The student's registered courses; with more than one course in the specialty, the student can change them. */
export default function Courses() {
  const navigate = useNavigate();
  const user = getCurrentUser();
  const studentId = String(user?.university_id || user?.username || "");
  const registered = coursesOfStudent(studentId);
  const options = courseOptions(studentId);
  const [chosen, setChosen] = useState(registered);
  const [message, setMessage] = useState(null);
  const changed = options.some((course) => chosen.includes(course) !== registered.includes(course));

  const toggle = (course) => {
    setMessage(null);
    setChosen((current) =>
      current.includes(course) ? current.filter((item) => item !== course) : [...current, course],
    );
  };
  const save = () => {
    try {
      setChosen(saveStudentCourses(studentId, chosen));
      setMessage({ ok: true, text: "تم حفظ مساقاتك، وتحدّثت القائمة الجانبية حسب اختيارك." });
    } catch (error) {
      setMessage({ ok: false, text: error.message });
    }
  };

  return (
    <div dir="rtl" className="flex h-dvh w-full overflow-hidden bg-[#F8FAFC] font-['Cairo'] text-[#172033]">
      <Sidebar />
      <div className="flex h-dvh min-w-0 flex-1 flex-col overflow-hidden">
        <Header />
        <main className="min-h-0 flex-1 overflow-y-auto student-page-main px-4 pb-8 pt-5 sm:px-5 sm:pt-6 md:px-6 md:pt-7 xl:px-[40px] xl:pb-[40px] xl:pt-[14px]">
          <div className="mx-auto w-full max-w-[1240px]">
            <nav className="mb-5 flex items-center gap-2 text-[12px] text-[#94A3B8] student-page-breadcrumb tadreeb-page-breadcrumb">
              <button onClick={() => navigate("/student/dashboard")} className="bg-transparent p-0 text-inherit">
                الرئيسية
              </button>
              <span>›</span>
              <span className="font-semibold text-[#64748B]">المساقات المسجلة</span>
            </nav>
            <header className="mb-6 text-right">
              <h1 className="m-0 text-[24px] font-bold leading-[1.4] text-[#172033] sm:text-[28px]">
                المساقات المسجلة
              </h1>
              <p className="mt-2 text-[14px] text-[#94A3B8]">
                {options.length > 1
                  ? "اختر مساقاً واحداً أو أكثر لهذا الفصل، ثم احفظ التعديل."
                  : "المساق المتاح لتخصصك في هذا الفصل."}
              </p>
            </header>

            <section className="rounded-xl border border-[#E2E8F0] bg-white p-5 sm:p-6">
              <div role="group" aria-label="المساقات" className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {options.map((course) => {
                  const checked = chosen.includes(course);
                  const isRegistered = registered.includes(course);
                  const lock = courseLock(studentId, course);
                  const disabled = options.length < 2 || Boolean(lock);
                  const Icon = courseKind(course) === "workshop" ? Wrench : BriefcaseBusiness;
                  return (
                    <label
                      key={course}
                      className={`flex items-start gap-3 rounded-xl border p-4 transition ${
                        checked ? "border-[#103B9B] bg-[#F5F8FF]" : "border-[#D7DFEB] bg-white"
                      } ${disabled ? "" : "cursor-pointer hover:border-[#103B9B]"}`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={disabled}
                        onChange={() => toggle(course)}
                        className="mt-3 h-4 w-4 shrink-0 accent-[#103B9B]"
                      />
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#EAF0FC] text-[#103B9B]">
                        <Icon size={19} aria-hidden="true" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center justify-between gap-2">
                          <b className="text-[15px] text-[#172033]">{course}</b>
                          <span
                            className={`rounded-full px-3 py-1 text-[11px] font-semibold ${
                              isRegistered ? "bg-[#DCFCE7] text-[#15803D]" : "bg-slate-100 text-slate-600"
                            }`}
                          >
                            {isRegistered ? "مسجّل" : "غير مسجّل"}
                          </span>
                        </span>
                        {lock && (
                          <span className="mt-2 flex items-start gap-1.5 text-[12px] leading-6 text-[#64748B]">
                            <Lock size={13} className="mt-1.5 shrink-0" aria-hidden="true" />
                            لا يمكن إلغاؤه الآن: {lock}
                          </span>
                        )}
                      </span>
                    </label>
                  );
                })}
              </div>

              {message && (
                <p
                  role={message.ok ? "status" : "alert"}
                  className={`mt-4 flex items-start gap-2 rounded-lg p-3 text-[13px] leading-6 ${
                    message.ok ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700"
                  }`}
                >
                  {message.ok ? (
                    <CheckCircle2 size={17} className="mt-1 shrink-0" />
                  ) : (
                    <Info size={17} className="mt-1 shrink-0" />
                  )}
                  {message.text}
                </p>
              )}

              {options.length > 1 && (
                <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-[#E2E8F0] pt-5">
                  <button
                    type="button"
                    onClick={save}
                    disabled={!changed || !chosen.length}
                    className="inline-flex h-11 items-center justify-center rounded-lg bg-[#103B9B] px-6 text-[13px] font-semibold text-white transition hover:bg-[#0A2C78] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    حفظ التعديل
                  </button>
                  {changed && (
                    <button
                      type="button"
                      onClick={() => {
                        setChosen(registered);
                        setMessage(null);
                      }}
                      className="inline-flex h-11 items-center justify-center rounded-lg border border-[#103B9B] bg-white px-6 text-[13px] font-semibold text-[#103B9B] hover:bg-[#F0F4FF]"
                    >
                      تراجع
                    </button>
                  )}
                  {!chosen.length && <span className="text-[12px] text-red-700">يجب أن يبقى مساق واحد على الأقل.</span>}
                </div>
              )}
            </section>
            <AcademicFooter audience="student" />
          </div>
        </main>
      </div>
    </div>
  );
}
