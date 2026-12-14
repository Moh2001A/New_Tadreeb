import PortalSidebar from "../shared/PortalSidebar";
export default function Sidebar(props) {
  return <PortalSidebar {...props} role="provider" onLogout={undefined} />;
}
