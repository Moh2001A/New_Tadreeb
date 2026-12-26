import { useEffect, useState } from "react";
import PortalHeader from "../shared/PortalHeader";
import { getCurrentUser } from "../../api/auth";
import { getProviderProfile, PROFILE_EVENT } from "../../pages/training-provider/providerProfileStore";
import { PROVIDER_ORGANIZATION_EVENT } from "../../services/providerOrganization";

// The organization's logo (uploaded in "ملف الجهة") is the avatar of the provider's header.
const currentLogo = () => {
  try {
    return getProviderProfile().logoData || "";
  } catch {
    return "";
  }
};

export default function Header({ onMenu, onUnavailable }) {
  const organizationName = getCurrentUser()?.full_name || "جهة التدريب";
  const [logo, setLogo] = useState(currentLogo);
  useEffect(() => {
    const refresh = () => setLogo(currentLogo());
    const events = [PROFILE_EVENT, PROVIDER_ORGANIZATION_EVENT, "storage"];
    events.forEach((name) => window.addEventListener(name, refresh));
    return () => events.forEach((name) => window.removeEventListener(name, refresh));
  }, []);
  return (
    <PortalHeader
      role="provider"
      name={organizationName}
      subtitle="حساب جهة التدريب"
      initials={organizationName.slice(0, 2)}
      avatar={logo}
      toggleEvent="toggle-training-provider-sidebar"
      logoutPath="/training-provider/login"
      onMenu={onMenu}
      onUnavailable={onUnavailable}
    />
  );
}
