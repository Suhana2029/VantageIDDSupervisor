import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { supabase } from "@/lib/supabaseClient";

export default function DSPDetail() {
  const navigate = useNavigate();
  const { id: dspId } = useParams();

  const [profile, setProfile] = useState(null);
  const [attempts, setAttempts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function fetchDetail() {
      setLoading(true);
      setError(null);

      const [{ data: dspRow, error: dspError }, { data: progressRows, error: progressError }] =
        await Promise.all([
          supabase
            .from("dsp")
            .select("id, name, email, phone, organization, admin")
            .eq("id", dspId)
            .single(),
          supabase
            .from("dsp_progress")
            .select("module, attempt, score, status, updated_at")
            .eq("dsp_id", dspId)
            .order("updated_at", { ascending: false }),
        ]);

      if (dspError || progressError) {
        setError(dspError || progressError);
        setProfile(null);
        setAttempts([]);
      } else {
        setProfile(dspRow || null);
        setAttempts(progressRows || []);
      }

      setLoading(false);
    }

    if (dspId) fetchDetail();
  }, [dspId]);

  const completedAttempts = attempts.filter(
    (a) => String(a?.status || "").toLowerCase() === "completed"
  );
  const averageScore =
    completedAttempts.length > 0
      ? Math.round(
          completedAttempts.reduce((sum, a) => sum + Number(a?.score || 0), 0) /
            completedAttempts.length
        )
      : 0;
  const sortedByLatest = [...attempts].sort(
    (a, b) => new Date(b?.updated_at || 0).getTime() - new Date(a?.updated_at || 0).getTime()
  );
  const sortedByOldest = [...attempts].sort(
    (a, b) => new Date(a?.updated_at || 0).getTime() - new Date(b?.updated_at || 0).getTime()
  );
  const latestRecord = sortedByLatest[0] || null;
  const currentModule = latestRecord?.module || "—";
  const completionPercent =
    attempts.length > 0 ? Math.round((completedAttempts.length / attempts.length) * 100) : 0;
  const totalAttempts = attempts.length;
  const totalEstimatedMinutes = totalAttempts * 15;
  const sessionsCount = totalAttempts;
  const averageSessionDuration = sessionsCount > 0 ? "15 min" : "—";
  const lastLogin = latestRecord?.updated_at
    ? new Date(latestRecord.updated_at).toLocaleString()
    : "—";

  const moduleMap = attempts.reduce((acc, row) => {
    const moduleKey = row?.module || "Unknown Module";
    if (!acc[moduleKey]) {
      acc[moduleKey] = [];
    }
    acc[moduleKey].push(row);
    return acc;
  }, {});
  const moduleGroups = Object.entries(moduleMap).map(([moduleName, rows]) => {
    const sortedRows = [...rows].sort(
      (a, b) => new Date(b?.updated_at || 0).getTime() - new Date(a?.updated_at || 0).getTime()
    );
    const scores = sortedRows
      .map((r) => (r?.score != null ? Number(r.score) : null))
      .filter((v) => v != null);
    const avg = scores.length > 0 ? Math.round(scores.reduce((s, v) => s + v, 0) / scores.length) : 0;
    const status =
      avg < 60
        ? "At Risk"
        : avg < 80
          ? "Watch"
          : "Good";
    return {
      moduleName,
      rows: sortedRows,
      attemptsCount: sortedRows.length,
      scores,
      status,
      timeSpent: `${sortedRows.length * 15} min`,
    };
  });

  const lowScoreRisk = attempts.some((r) => Number(r?.score || 0) < 60);
  const highAttemptsRisk = moduleGroups.some((g) => g.attemptsCount >= 4);
  const inactivityRisk = (() => {
    if (!latestRecord?.updated_at) return true;
    const daysSince = (Date.now() - new Date(latestRecord.updated_at).getTime()) / (1000 * 60 * 60 * 24);
    return daysSince > 7;
  })();

  const riskIndicators = [
    {
      label: "Low Scores",
      active: lowScoreRisk,
      helper: "Any attempt below 60%",
    },
    {
      label: "High Attempts",
      active: highAttemptsRisk,
      helper: "Module retried 4+ times",
    },
    {
      label: "Inactivity",
      active: inactivityRisk,
      helper: "No activity in last 7 days",
    },
  ];

  return (
    <section className="min-h-screen bg-[#F5F3FF] p-6 text-gray-900 md:p-8">
      <div className="mx-auto mt-6 w-full max-w-[1400px] rounded-2xl bg-white px-6 py-6">
        <div className="mb-6 flex items-center justify-between">
          <h1 className="text-xl font-semibold text-[#111827]">DSP Detail</h1>
          <button
            type="button"
            onClick={() => navigate("/dsp-roster")}
            className="rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium text-[#1F2937] hover:bg-gray-50"
          >
            Back to Roster
          </button>
        </div>

        {loading ? (
          <p className="text-sm text-gray-500">Loading DSP detail...</p>
        ) : error ? (
          <p className="text-sm text-red-500">{error?.message}</p>
        ) : !profile ? (
          <p className="text-sm text-gray-500">DSP not found.</p>
        ) : (
          <>
            <article className="rounded-2xl bg-gradient-to-r from-[#7B5CF0] to-[#9B6FF3] p-5 text-white">
              <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div>
                  <h2 className="text-2xl font-semibold">{profile?.name || "DSP"}</h2>
                  <p className="text-sm text-white/90">{profile?.email || "-"}</p>
                  <p className="text-sm text-white/90">{profile?.phone || "-"}</p>
                </div>
                <div className="text-sm text-white/95">
                  <p><strong>Organization:</strong> {profile?.organization || "-"}</p>
                  <p><strong>Admin:</strong> {profile?.admin || "-"}</p>
                  <p><strong>Status:</strong> {displayStatus(latestRecord?.status, latestRecord?.score)}</p>
                  <p><strong>Last Login:</strong> {lastLogin}</p>
                </div>
              </div>
            </article>

            <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-5">
              {[
                { label: "Current Module", value: currentModule },
                { label: "Completion %", value: `${completionPercent}%` },
                { label: "Avg Score", value: `${averageScore}%` },
                { label: "Total Attempts", value: totalAttempts },
                { label: "Time Spent", value: `${totalEstimatedMinutes} min` },
              ].map((card) => (
                <article key={card.label} className="rounded-xl border border-gray-200 bg-white p-4">
                  <p className="text-xs font-medium uppercase tracking-wide text-gray-500">{card.label}</p>
                  <p className="mt-2 text-xl font-semibold text-gray-900">{card.value}</p>
                </article>
              ))}
            </div>

            <article className="mt-6 rounded-xl border border-gray-200">
              <div className="grid grid-cols-5 gap-4 border-b border-gray-200 bg-gray-50 px-4 py-3 text-sm font-medium text-gray-900">
                <div>Module Name</div>
                <div>Attempts</div>
                <div>Scores</div>
                <div>Time Spent</div>
                <div>Status</div>
              </div>
              <div className="max-h-[320px] overflow-y-auto overflow-x-auto">
                {moduleGroups.length === 0 ? (
                  <div className="px-4 py-4 text-sm text-gray-500">No module progress records.</div>
                ) : (
                  moduleGroups.map((group) => (
                    <div key={group.moduleName} className="grid grid-cols-5 gap-4 border-b border-gray-100 px-4 py-3 text-sm text-gray-900 last:border-b-0">
                      <div>{group.moduleName}</div>
                      <div>{group.attemptsCount}</div>
                      <div>{group.scores.length > 0 ? group.scores.join(", ") : "—"}</div>
                      <div>{group.timeSpent}</div>
                      <div>{group.status}</div>
                    </div>
                  ))
                )}
              </div>
            </article>

            <article className="mt-6 rounded-xl border border-gray-200 bg-white p-4">
              <h3 className="mb-3 text-base font-semibold text-gray-900">Attempt Breakdown</h3>
              <div className="space-y-3">
                {moduleGroups.map((group) => (
                  <details key={`${group.moduleName}-details`} className="rounded-lg border border-gray-200 p-3">
                    <summary className="cursor-pointer text-sm font-medium text-gray-900">
                      {group.moduleName} ({group.attemptsCount} attempts)
                    </summary>
                    <div className="mt-3 space-y-2">
                      {group.rows.map((row, idx) => (
                        <div
                          key={`${group.moduleName}-${idx}`}
                          className="grid grid-cols-4 gap-2 rounded-md bg-gray-50 px-3 py-2 text-xs text-gray-700"
                        >
                          <div>Score: {row?.score != null ? `${row.score}%` : "—"}</div>
                          <div>Duration: 15 min</div>
                          <div>Status: {row?.status || "-"}</div>
                          <div>Date: {row?.updated_at ? new Date(row.updated_at).toLocaleString() : "-"}</div>
                        </div>
                      ))}
                    </div>
                  </details>
                ))}
              </div>
            </article>

            <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
              <article className="rounded-xl border border-gray-200 bg-white p-4">
                <h3 className="mb-3 text-base font-semibold text-gray-900">Engagement</h3>
                <p className="text-sm text-gray-700"><strong>Last Login:</strong> {lastLogin}</p>
                <p className="text-sm text-gray-700"><strong>Sessions Count:</strong> {sessionsCount}</p>
                <p className="text-sm text-gray-700"><strong>Avg Session Duration:</strong> {averageSessionDuration}</p>
              </article>

              <article className="rounded-xl border border-gray-200 bg-white p-4">
                <h3 className="mb-3 text-base font-semibold text-gray-900">Risk Indicators</h3>
                <div className="space-y-2">
                  {riskIndicators.map((risk) => (
                    <div
                      key={risk.label}
                      className={`rounded-md px-3 py-2 text-sm ${
                        risk.active
                          ? "bg-red-50 text-red-700"
                          : "bg-gray-50 text-gray-600"
                      }`}
                    >
                      <div className="font-medium">{risk.label}</div>
                      <div className="text-xs">{risk.helper}</div>
                    </div>
                  ))}
                </div>
              </article>

              <article className="rounded-xl border border-gray-200 bg-white p-4">
                <h3 className="mb-3 text-base font-semibold text-gray-900">Activity Timeline</h3>
                <div className="max-h-[240px] space-y-2 overflow-y-auto pr-1">
                  {sortedByOldest.length === 0 ? (
                    <p className="text-sm text-gray-500">No timeline events.</p>
                  ) : (
                    sortedByOldest.map((event, idx) => (
                      <div key={`${event?.module || "module"}-${idx}`} className="rounded-md bg-gray-50 px-3 py-2 text-xs text-gray-700">
                        <div className="font-medium">{event?.module || "Module"} - {event?.status || "-"}</div>
                        <div>Score: {event?.score != null ? `${event.score}%` : "—"}</div>
                        <div>{event?.updated_at ? new Date(event.updated_at).toLocaleString() : "-"}</div>
                      </div>
                    ))
                  )}
                </div>
              </article>
            </div>
          </>
        )}
      </div>
    </section>
  );
}

function displayStatus(status, score) {
  const normalized = String(status || "").toLowerCase();
  if (normalized !== "completed") return "In Progress";
  const s = Number(score || 0);
  if (s >= 80) return "Good";
  if (s >= 60) return "Watch";
  return "At Risk";
}
