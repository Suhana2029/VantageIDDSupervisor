import { useAuth } from "@/context/AuthContext";

/**
 * TEMPORARY: does not redirect to /login or block when unauthenticated,
 * so supervisor UI can be tested with a manual Supabase session.
 * `requiredRole` is accepted for future enforcement once login exists.
 */
export default function ProtectedRoute({ children, requiredRole: _requiredRole }) {
  useAuth();

  return <>{children}</>;
}
