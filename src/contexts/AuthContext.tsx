import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

export type AppRole = "admin" | "supplier" | "buyer";

interface AuthCtx {
  session: Session | null;
  user: User | null;
  roles: AppRole[];
  loading: boolean;
  /** True while roles for the current session are still being fetched. */
  rolesLoading: boolean;
  signOut: () => Promise<void>;
  refreshRoles: () => Promise<void>;
}

const Ctx = createContext<AuthCtx | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [roles, setRoles] = useState<AppRole[]>([]);
  const [loading, setLoading] = useState(true);
  const [rolesLoading, setRolesLoading] = useState(true);

  const fetchRoles = async (userId: string) => {
    setRolesLoading(true);
    try {
      const { data } = await supabase.from("user_roles").select("role").eq("user_id", userId);
      setRoles((data?.map((r) => r.role as AppRole)) ?? []);
    } finally {
      setRolesLoading(false);
    }
  };

  useEffect(() => {
    // Set up listener BEFORE getSession (per Lovable Cloud auth guidance)
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s);
      if (s?.user) {
        // Mark roles as loading immediately so role-based redirects wait
        // instead of treating the account as a plain buyer.
        setRolesLoading(true);
        // Defer DB call to avoid deadlock
        setTimeout(() => fetchRoles(s.user.id), 0);
      } else {
        setRoles([]);
        setRolesLoading(false);
      }
    });

    supabase.auth.getSession().then(({ data: { session: s } }) => {
      setSession(s);
      if (s?.user) fetchRoles(s.user.id).finally(() => setLoading(false));
      else { setRolesLoading(false); setLoading(false); }
    });

    return () => sub.subscription.unsubscribe();
  }, []);

  const signOut = async () => {
    await supabase.auth.signOut();
    setSession(null);
    setRoles([]);
    setRolesLoading(false);
  };

  const refreshRoles = async () => {
    if (session?.user) await fetchRoles(session.user.id);
  };

  return (
    <Ctx.Provider value={{ session, user: session?.user ?? null, roles, loading, rolesLoading, signOut, refreshRoles }}>
      {children}
    </Ctx.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}

export function hasRole(roles: AppRole[], required: AppRole | AppRole[]) {
  const list = Array.isArray(required) ? required : [required];
  return list.some((r) => roles.includes(r));
}
