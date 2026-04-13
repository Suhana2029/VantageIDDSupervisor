import { useNavigate } from "react-router-dom";
import { useOrgQuery } from "@/hooks/useOrgQuery";
import RecentActivity from "./components/RecentActivity";

function MetricCard({ label, value, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] p-4 text-left transition-colors hover:bg-white"
    >
      <p className="text-[11px] uppercase tracking-wide text-[#6B7280]">{label}</p>
      <p className="mt-2 text-[20px] font-medium text-[#1F2937]">{value}</p>
    </button>
  );
}

function MetricCardSkeleton() {
  return (
    <article className="rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] p-4">
      <div className="h-3 w-24 animate-pulse rounded bg-gray-200" />
      <div className="mt-3 h-6 w-16 animate-pulse rounded bg-gray-200" />
    </article>
  );
}

export default function SupervisorDashboard() {
  console.log("Supervisor Dashboard Loaded");
  const navigate = useNavigate();
  // Total DSPs
  const { data: totalDSPs, loading: totalLoading, error: totalError } = useOrgQuery(
    (from, orgId) =>
      from("dsps")
        .select("id", { count: "exact" })
        .eq("org_id", orgId)
  );

  // Active DSPs
  const { data: activeDSPs, loading: activeLoading, error: activeError } = useOrgQuery(
    (from, orgId) =>
      from("dsps")
        .select("id", { count: "exact" })
        .eq("org_id", orgId)
        .eq("status", "active")
  );

  // Completed DSPs
  const { data: completedDSPs, loading: completedLoading, error: completedError } =
    useOrgQuery((from, orgId) =>
      from("dsp_progress")
        .select("id", { count: "exact" })
        .eq("org_id", orgId)
        .eq("current_state", "completed")
    );

  // At-Risk DSPs
  const { data: atRiskDSPs, loading: atRiskLoading, error: atRiskError } = useOrgQuery(
    (from, orgId) =>
      from("dsp_progress")
        .select("id", { count: "exact" })
        .eq("org_id", orgId)
        .eq("current_state", "in_progress")
        .lt("score", 70)
  );

  // Avg Score + Avg Completion (single query)
  const { data: progressData, loading: progressLoading, error: progressError } =
    useOrgQuery((from, orgId) =>
      from("dsp_progress").select("current_state, score").eq("org_id", orgId)
    );

  const { data: recentActivity, loading: activityLoading, error: activityError } =
    useOrgQuery((from, orgId) =>
      from("dsp_progress")
        .select(
          `
          id,
          dsp_id,
          score,
          status,
          current_state,
          progress_stage,
          dsp:dsp_id (id,name,email),
          program:program_id (name)
        `
        )
        .eq("org_id", orgId)
        .order("updated_at", { ascending: false })
    );

  const avgScore = progressData
    ? (
        progressData.filter((r) => r.score !== null).reduce((sum, r) => sum + r.score, 0) /
        (progressData.filter((r) => r.score !== null).length || 1)
      ).toFixed(1)
    : "—";

  const avgCompletion = progressData
    ? (
        (progressData.filter((r) => r.current_state === "completed").length /
          (progressData.length || 1)) *
        100
      ).toFixed(0) + "%"
    : "—";

  const loading =
    totalLoading ||
    activeLoading ||
    completedLoading ||
    atRiskLoading ||
    progressLoading ||
    activityLoading;

  const error =
    totalError ||
    activeError ||
    completedError ||
    atRiskError ||
    progressError ||
    activityError;

  const metricCards = [
    {
      label: "Total DSPs",
      value: totalDSPs?.length ?? "—",
      onClick: () => navigate("/dsp-roster"),
    },
    {
      label: "Active DSPs",
      value: activeDSPs?.length ?? "—",
      onClick: () => navigate("/dsp-roster?filter=active"),
    },
    {
      label: "Completed DSPs",
      value: completedDSPs?.length ?? "—",
      onClick: () => navigate("/dsp-roster?filter=completed"),
    },
    {
      label: "At-Risk DSPs",
      value: atRiskDSPs?.length ?? "—",
      onClick: () => navigate("/dsp-roster?filter=at-risk"),
    },
    {
      label: "Avg Completion",
      value: avgCompletion,
      onClick: () => {},
    },
    {
      label: "Avg Score",
      value: avgScore,
      onClick: () => {},
    },
  ];

  return (
    <section
      className="min-h-screen bg-[#F5F3FF] text-[#1F2937]"
      style={{
        "--color-primary": "#7B4DFF",
        "--color-bg": "#F5F3FF",
        "--color-surface": "#FFFFFF",
        "--color-text-primary": "#1F2937",
        "--color-border": "#E5E7EB",
      }}
    >
      <div className="text-[#1F2937]">
        <div className="w-full rounded-[20px] border border-[#E5E7EB] bg-[#FFFFFF] px-6 py-6 shadow-[0_10px_30px_rgba(123,92,240,0.08)]">
          <h1 className="mb-6 text-3xl font-bold tracking-tight text-[#1F2937]">
            Dashboard
          </h1>

          {error ? (
            <div className="rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] p-4 text-sm text-gray-600">
              {error.message}
            </div>
          ) : null}

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {loading
              ? [...Array(6)].map((_, idx) => (
                  <MetricCardSkeleton key={`metric-skeleton-${idx}`} />
                ))
              : metricCards.map((card) => (
                  <MetricCard
                    key={card.label}
                    label={card.label}
                    value={card.value}
                    onClick={card.onClick}
                  />
                ))}
          </div>

          <RecentActivity loading={loading} error={error} items={recentActivity} />
        </div>
      </div>
    </section>
  );
}