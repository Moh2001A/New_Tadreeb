import { useEffect, useState } from "react";
import PortalHeader from "../shared/PortalHeader";
import { CourseSwitch } from "./CourseScope";
import { useNavigate } from "react-router-dom";
import { clearActiveStudentId } from "../../services/studentTrainingEligibility";
import { getCurrentUser } from "../../api/auth";
import { readText } from "../../services/storage";

const PHOTO_KEY = "tadreeb-student-profile-photo-v1";
const PHOTO_EVENT = "student-profile-photo-updated";

const getStoredPhoto = (userKey) => readText(`${PHOTO_KEY}:${userKey}`) || "";

export default function Header() {
  const navigate = useNavigate();
  const user = getCurrentUser();
  const userKey = user?.id || user?.username || "student";
  const displayName = user?.full_name || (user ? `طالب ${user.username}` : "طالب");
  const initials = displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0])
    .join("");

  const [avatar, setAvatar] = useState(() => getStoredPhoto(userKey));

  useEffect(() => {
    const handlePhotoUpdate = (event) => {
      if (!event.detail || event.detail.userKey === userKey) {
        setAvatar(event.detail?.photo || getStoredPhoto(userKey));
      }
    };

    const handleStorage = (event) => {
      if (event.key === `${PHOTO_KEY}:${userKey}`) {
        setAvatar(event.newValue || "");
      }
    };

    setAvatar(getStoredPhoto(userKey));
    window.addEventListener(PHOTO_EVENT, handlePhotoUpdate);
    window.addEventListener("storage", handleStorage);

    return () => {
      window.removeEventListener(PHOTO_EVENT, handlePhotoUpdate);
      window.removeEventListener("storage", handleStorage);
    };
  }, [userKey]);

  return (
    <>
      <PortalHeader
        role="student"
        name={displayName}
        subtitle="طالب"
        initials={initials || "ط"}
        avatar={avatar}
        toggleEvent="toggle-student-sidebar"
        logoutPath="/student/login"
        onLogout={() => {
          clearActiveStudentId();
          navigate("/student/login");
        }}
        onUnavailable={(name) => window.dispatchEvent(new CustomEvent("portal-unavailable", { detail: name }))}
      />
      <CourseSwitch />
    </>
  );
}
