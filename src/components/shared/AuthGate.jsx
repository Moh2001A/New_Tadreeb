import { useEffect, useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { getCurrentUser, HOME_BY_ROLE, logout } from "../../api/auth";
import { syncAccount } from "../../api/accountSync";
import PageLoader from "./PageLoader";

// Pages anyone can open without logging in.
const PUBLIC_PATHS = [
  /^\/$/,
  /^\/(student\/)?login$/,
  /^\/student\/register$/,
  /^\/(forgot|reset)-password/,
  /^\/admin\/(login|forgot-password|reset-password)/,
  /^\/training-provider\/(login|register|forgot-password|reset-password)/,
];

// Each portal, the roles allowed in it, and its login page.
const PORTALS = [
  { prefix: "/student", roles: ["student"], login: "/student/login" },
  { prefix: "/admin", roles: ["coordinator", "admin", "supervisor"], login: "/admin/login" },
  { prefix: "/training-provider", roles: ["provider"], login: "/training-provider/login" },
];

const REFRESH_MS = 60_000;
const FIRST_REFRESH_LIMIT_MS = 6_000; // on a slow connection the saved copy is shown instead of waiting

/** Keeps each portal for its own roles. The database still checks every request (NFR-18). */
export default function AuthGate({ children }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const portal = PORTALS.find((item) => pathname.startsWith(item.prefix));
  // A returning account waits for the current data once, then it is refreshed in the background.
  const [ready, setReady] = useState(() => !getCurrentUser());

  useEffect(() => {
    const refresh = async () => {
      if (!getCurrentUser() || document.hidden) return;
      try {
        await syncAccount();
      } catch (error) {
        // Offline: keep the saved copy. Otherwise the account may no longer stay signed in.
        if (error.ended && getCurrentUser()) window.dispatchEvent(new Event("tadreeb-session-expired"));
      }
    };
    const limit = setTimeout(() => setReady(true), FIRST_REFRESH_LIMIT_MS);
    refresh().finally(() => setReady(true));
    const timer = setInterval(refresh, REFRESH_MS);
    window.addEventListener("focus", refresh);
    return () => {
      clearTimeout(limit);
      clearInterval(timer);
      window.removeEventListener("focus", refresh);
    };
  }, []);

  useEffect(() => {
    const onExpired = () => {
      logout();
      navigate(portal?.login || "/student/login", { replace: true });
    };
    window.addEventListener("tadreeb-session-expired", onExpired);
    return () => window.removeEventListener("tadreeb-session-expired", onExpired);
  }, [navigate, portal]);

  if (PUBLIC_PATHS.some((pattern) => pattern.test(pathname)) || !portal) return children;

  if (!ready) return <PageLoader />;
  const user = getCurrentUser();
  if (!user) return <Navigate to={portal.login} replace />;
  if (!portal.roles.includes(user.role)) return <Navigate to={HOME_BY_ROLE[user.role] || portal.login} replace />;
  return children;
}
