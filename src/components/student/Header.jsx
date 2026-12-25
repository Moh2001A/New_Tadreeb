import PortalHeader from "../shared/PortalHeader";
import { CourseSwitch } from "./CourseScope";
import { useNavigate } from "react-router-dom";
import { clearActiveStudentId } from "../../services/studentTrainingEligibility";
import { getCurrentUser } from "../../api/auth";
import { initialsOf, useStudentPhoto } from "../../services/studentPhoto";

export default function Header() {
  const navigate = useNavigate();
  const user = getCurrentUser();
  const displayName = user?.full_name || (user ? `طالب ${user.username}` : "طالب");
  const avatar = useStudentPhoto(user);

  return (
    <>
      <PortalHeader
        role="student"
        name={displayName}
        subtitle="طالب"
        initials={initialsOf(displayName) || "ط"}
        avatar={avatar}
        toggleEvent="toggle-student-sidebar"
        logoutPath="/student/login"
        onLogout={() => {
          clearActiveStudentId();
          navigate("/student/login");
        }}
        onUnavailable={(name) => window.dispatchEvent(new CustomEvent("portal-unavailable", { detail: name }))}
      >
        <CourseSwitch inHeader />
      </PortalHeader>
      <CourseSwitch />
    </>
  );
}
