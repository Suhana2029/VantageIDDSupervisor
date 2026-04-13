import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useReducer,
} from "react";
import { supabase } from "@/lib/supabaseClient";

const AuthContext = createContext(null);

const initialState = {
  session: null,
  loading: true,
  devResolvedProfile: null,
};

function authReducer(state, action) {
  switch (action.type) {
    case "RESOLVED":
      return {
        ...state,
        session: null,
        devResolvedProfile: action.profile,
        loading: false,
      };
    case "INIT_SESSION":
      return {
        ...state,
        session: action.session,
        devResolvedProfile: null,
        loading: false,
      };
    case "AUTH_STATE_CHANGE":
      return {
        ...state,
        session: action.session,
        devResolvedProfile: action.session ? null : state.devResolvedProfile,
      };
    default:
      return state;
  }
}

export function AuthProvider({ children }) {
  const [{ session, loading, devResolvedProfile }, dispatch] = useReducer(
    authReducer,
    initialState
  );

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session: next } }) => {
      if (!next) {
        // TODO: REMOVE BEFORE PRODUCTION - dev auth bypass
        if (import.meta.env.DEV) {
          dispatch({
            type: "RESOLVED",
            profile: {
              id: "27a812d1-971f-4184-80c9-32bd99a92ad5",
              role: "supervisor",
              org_id: "a0000000-0000-0000-0000-000000000001",
              full_name: "Suhana J",
              email: "suhana.j@focusedusolutions.com",
            },
          });
          return;
        }
      }
      dispatch({ type: "INIT_SESSION", session: next ?? null });
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, next) => {
      dispatch({ type: "AUTH_STATE_CHANGE", session: next ?? null });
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
