import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";

function resolveOrgId() {
  if (typeof window === "undefined") return null;
  return (
    window.localStorage.getItem("org_id") ||
    window.localStorage.getItem("orgId") ||
    window.localStorage.getItem("currentOrgId") ||
    null
  );
}

export function useOrgQuery(queryBuilder) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [data, setData] = useState(null);

  useEffect(() => {
    let cancelled = false;

    async function loadData() {
      setLoading(true);
      setError(null);

      try {
        const orgId = resolveOrgId();
        const from = (tableName) => supabase.from(tableName);
        const query = queryBuilder(from, orgId);
        const { data: result, error: queryError } = await query;
        if (queryError) throw queryError;

        if (cancelled) return;
        setData(result ?? []);
      } catch (e) {
        if (cancelled) return;
        setError(e instanceof Error ? e : new Error(String(e)));
        setData(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadData();

    return () => {
      cancelled = true;
    };
  }, [queryBuilder]);

  return {
    data,
    loading,
    error,
  };
}
