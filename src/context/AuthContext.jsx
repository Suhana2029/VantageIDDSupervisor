import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabaseClient";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [devResolvedProfile, setDevResolvedProfile] = useState(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session: next } }) => {
      setSession(next ?? null);
      if (!next && import.meta.env.DEV) {
        // TODO: REMOVE BEFORE PRODUCTION - dev auth bypass
        setDevResolvedProfile({
          id: "27a812d1-971f-4184-80c9-32bd99a92ad5",
          role: "supervisor",
          org_id: "a0000000-0000-0000-0000-000000000001",
          full_name: "Suhana J",
          email: "suhana.j@focusedusolutions.com",
        });
      } else {
        setDevResolvedProfile(null);
      }
      setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next ?? null);
      if (next) {
        setDevResolvedProfile(null);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const value = useMemo(() => {
    const user = session?.user ?? null;
    const fromDev = !session && devResolvedProfile;

    const user_id = fromDev ? devResolvedProfile.id : user?.id ?? null;
    const org_id = fromDev
      ? devResolvedProfile.org_id
      : user?.user_metadata?.org_id ?? user?.app_metadata?.org_id ?? null;
    const role = fromDev
      ? devResolvedProfile.role
      : user?.user_metadata?.role ?? user?.app_metadata?.role ?? null;

    return {
      user,
      session,
      loading,
      user_id,
      org_id,
      role,
      ...(fromDev
        ? {
            full_name: devResolvedProfile.full_name,
            email: devResolvedProfile.email,
          }
        : {}),
    };
  }, [session, loading, devResolvedProfile]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return ctx;
}
