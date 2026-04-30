import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { useAuth, hasRole } from "@/contexts/AuthContext";
import { Loader2 } from "lucide-react";

export default function DashboardRouter() {
  const { roles, loading } = useAuth();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!loading) setReady(true);
  }, [loading]);

  if (!ready) {
    return <div className="flex min-h-screen items-center justify-center"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>;
  }

  if (hasRole(roles, "admin")) return <Navigate to="/admin" replace />;
  if (hasRole(roles, "supplier")) return <Navigate to="/supplier" replace />;
  return <Navigate to="/buyer" replace />;
}
