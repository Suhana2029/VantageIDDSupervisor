import { useMemo } from "react";
import { useSupabase } from "@/hooks/useSupabase";

function pickCurrentModuleTitle(dspRow) {
  const rows = dspRow?.dsp_module_progress ?? [];
  if (!rows.length) return "—";

  const inProgress = rows.filter(
    (r) => String(r?.status ?? "").toLowerCase() === "in_progress"
  );
  const pool = inProgress.length ? inProgress : rows;

  const sorted = [...pool].sort((a, b) => {
    const ta = new Date(a?.started_at ?? 0).getTime();
    const tb = new Date(b?.started_at ?? 0).getTime();
    if (tb !== ta) return tb - ta;
    return (b?.modules?.module_order ?? 0) - (a?.modules?.module_order ?? 0);
  });

  return sorted[0]?.modules?.title ?? "—";
}

function buildLastScoreByDspId(attemptRows) {
  const map = new Map();
  if (!attemptRows?.length) return map;
  const sorted = [...attemptRows].sort(
    (a, b) =>
      new Date(b?.attempted_at ?? 0).getTime() -
      new Date(a?.attempted_at ?? 0).getTime()
  );
  for (const row of sorted) {
    if (row?.dsp_id != null && !map.has(row.dsp_id)) {
      map.set(row.dsp_id, row.score);
    }
  }
  return map;
}

function buildLastLoginByDspId(sessionRows) {
  const map = new Map();
  if (!sessionRows?.length) return map;
  const sorted = [...sessionRows].sort(
    (a, b) =>
      new Date(b?.login_time ?? 0).getTime() -
      new Date(a?.login_time ?? 0).getTime()
  );
  for (const row of sorted) {
    if (row?.dsp_id != null && !map.has(row.dsp_id)) {
      map.set(row.dsp_id, row.login_time);
    }
  }
  return map;
}

export default function Dashboard() {
  const {
    dspsWithModuleProgress,
    attempts,
    sessions,
    anyLoading,
    tableErrors,
  } = useSupabase();

  const lastScoreByDspId = useMemo(
    () => buildLastScoreByDspId(attempts.data),
    [attempts.data]
  );

  const lastLoginByDspId = useMemo(
    () => buildLastLoginByDspId(sessions.data),
    [sessions.data]
  );

  const dashboardRows = dspsWithModuleProgress.data ?? [];
  const blockingError = dspsWithModuleProgress.error;
  const attemptsSessionsError = attempts.error || sessions.error;

  const showTableLoading =
    dspsWithModuleProgress.loading ||
    attempts.loading ||
    sessions.loading;

  return (
    <div className="min-h-screen bg-slate-50 p-6 text-slate-900 md:p-10">
      <div className="mx-auto max-w-7xl">
        <header className="mb-8">
          <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">
            DSP dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Overview from Supabase: DSPs, module progress, latest scores, and
            sessions.
          </p>
        </header>

        {tableErrors.length > 0 && (
          <div
            className="mb-6 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950"
            role="alert"
          >
            <p className="font-medium">Some data failed to load</p>
            <ul className="mt-2 list-inside list-disc space-y-1">
              {tableErrors.map(({ label, message }) => (
                <li key={label}>
                  <span className="font-medium">{label}:</span> {message}
                </li>
              ))}
            </ul>
          </div>
        )}

        {blockingError && !showTableLoading && (
          <div
            className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900"
            role="alert"
          >
            Could not load DSP list with module progress:{" "}
            {blockingError.message ?? String(blockingError)}
          </div>
        )}

        {attemptsSessionsError && !showTableLoading && !blockingError && (
          <div
            className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2 text-sm text-amber-950"
            role="status"
          >
            Scores or sessions partially unavailable:{" "}
            {attemptsSessionsError.message ?? String(attemptsSessionsError)}
          </div>
        )}

        {showTableLoading && (
          <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-slate-600 shadow-sm">
            Loading dashboard data…
          </div>
        )}

        {!showTableLoading && !blockingError && (
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600">
                  <tr>
                    <th className="px-4 py-3">Name</th>
                    <th className="px-4 py-3">Org</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Current module</th>
                    <th className="px-4 py-3">Last score</th>
                    <th className="px-4 py-3">Last login</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {dashboardRows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-4 py-8 text-center text-slate-500"
                      >
                        No DSPs found.
                      </td>
                    </tr>
                  ) : (
                    dashboardRows.map((row) => {
                      const id = row.id;
                      const lastScore = lastScoreByDspId.get(id);
                      const lastLogin = lastLoginByDspId.get(id);
                      return (
                        <tr key={id} className="hover:bg-slate-50/80">
                          <td className="px-4 py-3 font-medium text-slate-900">
                            {row.name ?? "—"}
                          </td>
                          <td className="px-4 py-3 text-slate-700">
                            {row.org ?? "—"}
                          </td>
                          <td className="px-4 py-3 text-slate-700">
                            {row.status ?? "—"}
                          </td>
                          <td className="px-4 py-3 text-slate-700">
                            {pickCurrentModuleTitle(row)}
                          </td>
                          <td className="px-4 py-3 text-slate-700">
                            {lastScore != null ? `${lastScore}` : "—"}
                          </td>
                          <td className="px-4 py-3 text-slate-700">
                            {lastLogin
                              ? new Date(lastLogin).toLocaleString()
                              : "—"}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {anyLoading && !showTableLoading && (
          <p className="mt-4 text-xs text-slate-500">
            Still loading secondary tables (e.g. activity logs)…
          </p>
        )}
      </div>
    </div>
  );
}
