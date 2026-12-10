import PortalHeader from "../shared/PortalHeader";
import { getCurrentUser } from "../../api/auth";

export default function Header({ onMenu, onUnavailable }) {
  const organizationName = getCurrentUser()?.full_name || "جهة التدريب";
  return (
    <PortalHeader
      role="provider"
      name={organizationName}
      subtitle="حساب جهة التدريب"
      initials={organizationName.slice(0, 2)}
      toggleEvent="toggle-training-provider-sidebar"
      logoutPath="/training-provider/login"
      onMenu={onMenu}
      onUnavailable={onUnavailable}
    />
  );
}
