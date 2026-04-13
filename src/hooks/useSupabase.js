import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabaseClient";

function emptyResource() {
  return { data: null, loading: true, error: null };
}

/**
 * Loads all six tables plus joined views:
 * - dsps with dsp_module_progress → modules (current module / status per DSP)
 * - attempts with dsps and modules (scores per DSP per module)
 */
export function useSupabase() {
  const [modules, setModules] = useState(emptyResource);
  const [dsps, setDsps] = useState(emptyResource);
  const [dspModuleProgress, setDspModuleProgress] = useState(emptyResource);
  const [attempts, setAttempts] = useState(emptyResource);
  const [sessions, setSessions] = useState(emptyResource);
  const [activityLogs, setActivityLogs] = useState(emptyResource);
  const [dspsWithModuleProgress, setDspsWithModuleProgress] =
    useState(emptyResource);

  useEffect(() => {
    let cancelled = false;

    async function runQuery(queryFn, setter) {
      try {
        const { data, error } = await queryFn();
        if (cancelled) return;
        if (error) {
          setter({ data: null, loading: false, error });
          return;
        }
        setter({ data, loading: false, error: null });
      } catch (e) {
        if (cancelled) return;
        setter({
          data: null,
          loading: false,
          error: e instanceof Error ? e : new Error(String(e)),
        });
      }
    }

    const tasks = [
      () =>
        runQuery(
          () =>
            supabase.from("modules").select("*").order("module_order", {
              ascending: true,
            }),
          setModules
        ),
      () =>
        runQuery(() => supabase.from("dsps").select("*"), setDsps),
      () =>
        runQuery(
          () =>
            supabase
              .from("dsp_module_progress")
              .select(
                `
                *,
                modules (*),
                dsps (*)
              `
              )
              .order("started_at", { ascending: false }),
          setDspModuleProgress
        ),
      () =>
        runQuery(
          () =>
            supabase
              .from("attempts")
              .select(
                `
                *,
                dsps (*),
                modules (*)
              `
              )
              .order("attempted_at", { ascending: false }),
          setAttempts
        ),
      () =>
        runQuery(
          () =>
            supabase
              .from("sessions")
              .select(
                `
                *,
                dsps (*)
              `
              )
              .order("login_time", { ascending: false }),
          setSessions
        ),
      () =>
        runQuery(
          () =>
            supabase
              .from("activity_logs")
              .select(
                `
                *,
                dsps (*)
              `
              )
              .order("created_at", { ascending: false }),
          setActivityLogs
        ),
      () =>
        runQuery(
          () =>
            supabase.from("dsps").select(
              `
              *,
              dsp_module_progress (
                id,
                status,
                started_at,
                completed_at,
                modules (
                  id,
                  title,
                  module_order
                )
              )
            `
            ),
          setDspsWithModuleProgress
        ),
    ];

    tasks.forEach((fn) => {
      void fn();
    });

    return () => {
      cancelled = true;
    };
  }, []);

  const anyLoading = useMemo(
    () =>
      modules.loading ||
      dsps.loading ||
      dspModuleProgress.loading ||
      attempts.loading ||
      sessions.loading ||
      activityLogs.loading ||
      dspsWithModuleProgress.loading,
    [
      modules.loading,
      dsps.loading,
      dspModuleProgress.loading,
      attempts.loading,
      sessions.loading,
      activityLogs.loading,
      dspsWithModuleProgress.loading,
    ]
  );

  const tableErrors = useMemo(() => {
    const list = [];
    const add = (label, err) => {
      if (err) list.push({ label, message: err.message ?? String(err) });
    };
    add("modules", modules.error);
    add("dsps", dsps.error);
    add("dsp_module_progress", dspModuleProgress.error);
    add("attempts", attempts.error);
    add("sessions", sessions.error);
    add("activity_logs", activityLogs.error);
    add("dsps + progress + modules", dspsWithModuleProgress.error);
    return list;
  }, [
    modules.error,
    dsps.error,
    dspModuleProgress.error,
    attempts.error,
    sessions.error,
    activityLogs.error,
    dspsWithModuleProgress.error,
  ]);

  return {
    modules,
    dsps,
    dspModuleProgress,
    attempts,
    sessions,
    activityLogs,
    dspsWithModuleProgress,
    /** Same rows as `attempts`, including nested `dsps` and `modules` from FK embeds */
    attemptsWithDetails: attempts,
    anyLoading,
    tableErrors,
  };
}
