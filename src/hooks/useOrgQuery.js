import { useEffect, useState, useCallback } from "react"
import { supabase } from "@/lib/supabaseClient"
import { useAuth } from "@/context/AuthContext"

export function useOrgQuery(queryFn, deps = []) {
  const { org_id } = useAuth()
  const [data, setData]       = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError]     = useState(null)

  const run = useCallback(async () => {
    if (!org_id) return
    setLoading(true)
    setError(null)
    try {
      const query = queryFn(
        (tableName) => supabase.from(tableName),
        org_id
      )
      const { data: result, error: qErr } = await query
      if (qErr) throw qErr
      setData(result ?? [])
    } catch (err) {
      setError(err instanceof Error ? err : new Error(String(err)))
      setData(null)
    } finally {
      setLoading(false)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [org_id, ...deps])

  useEffect(() => { run() }, [run])

  return { data, loading, error, refetch: run }
}