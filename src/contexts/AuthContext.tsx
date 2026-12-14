import { createContext, useContext, useEffect, useRef, useState, ReactNode } from "react";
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
  const rolesUserId = useRef<string | null>(null);

  const fetchRoles = async (userId: string, silent = false) => {
    if (!silent) setRolesLoading(true);
    try {
      const { data } = await supabase.from("user_roles").select("role").eq("user_id", userId);
      setRoles((data?.map((r) => r.role as AppRole)) ?? []);
      rolesUserId.current = userId;
    } finally {
      if (!silent) setRolesLoading(false);
    }
  };

  useEffect(() => {
    // Set up listener BEFORE getSession (per Lovable Cloud auth guidance)
    const { data: sub } = supabase.auth.onAuthStateChange((event, s) => {
      setSession(s);
      if (s?.user) {
        // Background token refresh / user update for the same account must
        // never flip rolesLoading: ProtectedRoute unmounts children while
        // loading, which would wipe in-progress forms hourly.
        if ((event === "TOKEN_REFRESHED" || event === "USER_UPDATED") && rolesUserId.current === s.user.id) {
          return;
        }
        // Mark roles as loading immediately so role-based redirects wait
        // instead of treating the account as a plain buyer.
        setRolesLoading(true);
        // Defer DB call to avoid deadlock
        setTimeout(() => fetchRoles(s.user.id), 0);
      } else {
        rolesUserId.current = null;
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
    rolesUserId.current = null;
    setSession(null);
    setRoles([]);
    setRolesLoading(false);
  };

  const refreshRoles = async () => {
    // Silent: explicit refresh must not unmount protected forms either.
    if (session?.user) await fetchRoles(session.user.id, true);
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
