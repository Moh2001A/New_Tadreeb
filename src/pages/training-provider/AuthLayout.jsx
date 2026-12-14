import UnifiedAuthLayout from "../../components/auth/UnifiedAuthLayout";

export default function AuthLayout({ children }) {
  return (
    <UnifiedAuthLayout activeRole="provider" mode="recovery">
      {children}
    </UnifiedAuthLayout>
  );
}
