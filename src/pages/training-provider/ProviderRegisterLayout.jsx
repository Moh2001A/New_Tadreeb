import UnifiedAuthLayout from "../../components/auth/UnifiedAuthLayout";

export default function ProviderRegisterLayout({ children }) {
  return (
    <UnifiedAuthLayout activeRole="provider" mode="register">
      {children}
    </UnifiedAuthLayout>
  );
}
