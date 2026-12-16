import { Navigate } from "react-router-dom";
import { useAuth, hasRole } from "@/contexts/AuthContext";
import { Loader2 } from "lucide-react";

export default function DashboardRouter() {
  const { roles, loading, rolesLoading } = useAuth();

  // Wait for the role fetch: redirecting on an empty role list would send
  // admins and suppliers to /buyer right after sign-in.
  if (loading || rolesLoading) {
    return <div className="flex min-h-screen items-center justify-center"><Loader2 className="h-6 w-6 animate-spin text-primary-glow" /></div>;
  }

  if (hasRole(roles, "admin")) return <Navigate to="/admin" replace />;
  if (hasRole(roles, "supplier")) return <Navigate to="/supplier" replace />;
  return <Navigate to="/buyer" replace />;
}
