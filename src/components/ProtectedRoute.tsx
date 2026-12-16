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
        <Loader2 className="h-6 w-6 animate-spin text-primary-glow" />
      </div>
    );
  }

  if (!session) {
    const from = location.pathname + location.search;
    return <Navigate to={`/auth?redirect=${encodeURIComponent(from)}`} state={{ from }} replace />;
  }

  if (requireRole && !hasRole(roles, requireRole)) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
}
