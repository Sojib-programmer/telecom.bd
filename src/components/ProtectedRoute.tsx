import { Navigate, useLocation } from "react-router-dom";
import { useAuth, AppRole, hasRole } from "@/contexts/AuthContext";
import { Loader2 } from "lucide-react";

interface Props {
  children: React.ReactNode;
  requireRole?: AppRole | AppRole[];
}

export function ProtectedRoute({ children, requireRole }: Props) {
  const { session, roles, loading, rolesLoading } = useAuth();
  const location = useLocation();

  if (loading || (session && rolesLoading)) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  if (!session) {
    return <Navigate to="/auth" state={{ from: location.pathname + location.search }} replace />;
  }

  if (requireRole && !hasRole(roles, requireRole)) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
}
