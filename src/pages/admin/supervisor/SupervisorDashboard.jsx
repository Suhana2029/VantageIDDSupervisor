import { useState, useRef } from "react";
import { useOrgQuery } from "@/hooks/useOrgQuery";
import RecentActivity from "./components/RecentActivity";

const filterThemes = {
  total: {
    circle: "bg-[#EFF6FF]",
    iconClass: "text-[#3B82F6]",
    value: "text-[#3B82F6]",
    badge: "bg-[#EFF6FF] text-[#3B82F6]",
    active:
      "border-2 border-[#3B82F6] bg-[#EFF6FF] shadow-[0_4px_12px_rgba(59,130,246,0.15)]",
  },
  active: {
    circle: "bg-[#ECFDF5]",
    iconClass: "text-[#10B981]",
    value: "text-[#10B981]",
    badge: "bg-[#ECFDF5] text-[#10B981]",
    active:
      "border-2 border-[#10B981] bg-[#ECFDF5] shadow-[0_4px_12px_rgba(16,185,129,0.15)]",
  },
  completed: {
    circle: "bg-[#EDE9FE]",
    iconClass: "text-[#7B4DFF]",
    value: "text-[#7B4DFF]",
    badge: "bg-[#EDE9FE] text-[#7B4DFF]",
    active:
      "border-2 border-[#7B4DFF] bg-[#EDE9FE] shadow-[0_4px_12px_rgba(123,77,255,0.15)]",
  },
  at_risk: {
    circle: "bg-[#FEF2F2]",
    iconClass: "text-[#EF4444]",
    value: "text-[#EF4444]",
    badge: "bg-[#FEF2F2] text-[#EF4444]",
    active:
      "border-2 border-[#EF4444] bg-[#FEF2F2] shadow-[0_4px_12px_rgba(239,68,68,0.15)]",
  },
};

function FilterIcon({ variant }) {
  const cls = "h-4 w-4";
  switch (variant) {
    case "total":
      return (
        <svg className={cls} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z"
          />
        </svg>
      );
    case "active":
      return (
        <svg className={cls} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
          />
        </svg>
      );
    case "completed":
      return (
        <svg className={cls} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.563.563 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z"
          />
        </svg>
      );
    case "at_risk":
      return (
        <svg className={cls} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z"
          />
        </svg>
      );
    default:
      return null;
  }
}

// Clickable card — filters Recent Activity on click
function FilterCard({ label, value, onClick, isActive, variant }) {
  const t = filterThemes[variant] ?? filterThemes.total;
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-xl border border-[#E5E7EB] bg-white p-5 text-left shadow-[0_1px_3px_rgba(0,0,0,0.06)] transition-all cursor-pointer ${
        isActive ? t.active : "hover:border-[#D1D5DB]"
      }`}
    >
      <div
        className={`flex h-10 w-10 items-center justify-center rounded-full ${t.circle} ${t.iconClass}`}
      >
        <FilterIcon variant={variant} />
      </div>
      <p className="mt-3 text-xs font-medium uppercase tracking-wide text-[#6B7280]">
        {label}
      </p>
      <p className={`mt-1 text-3xl font-bold ${t.value}`}>{value}</p>
      <span
        className={`mt-2 inline-block rounded-full px-2 py-0.5 text-[10px] font-medium ${t.badge}`}
      >
        Filter view
      </span>
    </button>
  );
}

// Stat card — read only, no click, visually distinct
function StatCard({ label, value }) {
  return (
    <div className="relative cursor-default rounded-xl border border-dashed border-[#E5E7EB] bg-white p-5 shadow-[0_1px_3px_rgba(0,0,0,0.06)]">
      <span className="absolute right-5 top-5 rounded-full bg-[#F3F4F6] px-2 py-0.5 text-[10px] text-[#9CA3AF]">
        Overview
      </span>
      <p className="pr-16 text-xs font-medium uppercase tracking-wide text-[#6B7280]">
        {label}
      </p>
      <p className="mt-2 text-2xl font-bold text-[#7B4DFF]">{value}</p>
    </div>
  );
}

function MetricCardSkeleton() {
  return (
    <article className="rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-[0_1px_3px_rgba(0,0,0,0.06)]">
      <div className="h-10 w-10 animate-pulse rounded-full bg-gray-200" />
      <div className="mt-3 h-3 w-24 animate-pulse rounded bg-gray-200" />
      <div className="mt-3 h-8 w-16 animate-pulse rounded bg-gray-200" />
      <div className="mt-2 h-5 w-20 animate-pulse rounded-full bg-gray-200" />
    </article>
  );
}

export default function SupervisorDashboard() {
  const [activeFilter, setActiveFilter] = useState("all");
  const recentActivityRef = useRef(null);

  const handleFilterClick = (filter) => {
    setActiveFilter(filter);
    setTimeout(() => {
      recentActivityRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }, 100);
  };

  // Total DSPs
  const { data: totalDSPs, loading: totalLoading, error: totalError } = useOrgQuery(
    (from, orgId) =>
      from("dsps")
        .select("id")
        .eq("org", orgId)
  );

  // Active DSPs
  const { data: activeDSPs, loading: activeLoading, error: activeError } = useOrgQuery(
    (from, orgId) =>
      from("dsps")
        .select("id")
        .eq("org", orgId)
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
        .select("id, dsp_id, score, status, current_state, org_id, program_id")
        .eq("org_id", orgId)
        .order("updated_at", { ascending: false })
    );

  const { data: dspsList } = useOrgQuery((from, orgId) =>
    from("dsps")
      .select("id, name, email")
      .eq("org", orgId)
  );

  const { data: programsList } = useOrgQuery((from, orgId) =>
    from("programs")
      .select("id, name")
      .eq("org_id", orgId)
  );

  const totalCount = totalDSPs?.length ?? 0;
  const activeCount = activeDSPs?.length ?? 0;
  const completedCount = completedDSPs?.length ?? 0;
  const atRiskCount = atRiskDSPs?.length ?? 0;

  const scores =
    progressData?.filter((r) => r.score !== null).map((r) => r.score) ?? [];
  const avgScore = scores.length
    ? (scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1)
    : "0.0";

  const avgCompletion = progressData?.length
    ? Math.round(
        (progressData.filter((r) => r.current_state === "completed").length /
          progressData.length) *
          100
      )
    : 0;

  const loading =
    totalLoading ||
    activeLoading ||
    completedLoading ||
    atRiskLoading ||
    progressLoading ||
    activityLoading;

  const mergedActivity =
    recentActivity?.map((row) => ({
      ...row,
      dsps: dspsList?.find((d) => d.id === row.dsp_id) ?? null,
      programs: programsList?.find((p) => p.id === row.program_id) ?? null,
    })) ?? [];

  const filteredActivity = mergedActivity.filter((row) => {
    if (activeFilter === "all") return true;
    if (activeFilter === "active")
      return (
        row.current_state === "in_progress" &&
        (row.score === null || row.score >= 70)
      );
    if (activeFilter === "completed") return row.current_state === "completed";
    if (activeFilter === "at_risk")
      return (
        row.current_state === "in_progress" &&
        row.score !== null &&
        row.score < 70
      );
    if (activeFilter === "not_started") return row.current_state === "not_started";
    return true;
  });

  return (
    <section className="min-h-screen bg-[#F5F3FF] p-6">
      <div>
        <div className="w-full rounded-xl border border-[#E5E7EB] bg-white px-6 py-8 shadow-[0_1px_3px_rgba(0,0,0,0.06)]">
          <header>
            <h1 className="vantageidd-title">Dashboard</h1>
            <p className="vantageidd-subtitle">
              Welcome back, Suhana. Here&apos;s your team overview.
            </p>
          </header>

          <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {loading
              ? [...Array(6)].map((_, idx) => (
                  <MetricCardSkeleton key={`metric-skeleton-${idx}`} />
                ))
              : (
                <>
                  <FilterCard
                    label="Total DSPs"
                    value={totalCount}
                    onClick={() => handleFilterClick("all")}
                    isActive={activeFilter === "all"}
                    variant="total"
                  />
                  <FilterCard
                    label="Active DSPs"
                    value={activeCount}
                    onClick={() => handleFilterClick("active")}
                    isActive={activeFilter === "active"}
                    variant="active"
                  />
                  <FilterCard
                    label="Completed DSPs"
                    value={completedCount}
                    onClick={() => handleFilterClick("completed")}
                    isActive={activeFilter === "completed"}
                    variant="completed"
                  />
                  <FilterCard
                    label="At-Risk DSPs"
                    value={atRiskCount}
                    onClick={() => handleFilterClick("at_risk")}
                    isActive={activeFilter === "at_risk"}
                    variant="at_risk"
                  />
                  <StatCard
                    label="Avg Completion"
                    value={`${avgCompletion}%`}
                  />
                  <StatCard label="Avg Score" value={avgScore} />
                </>
              )}
          </div>

          <div ref={recentActivityRef}>
            <RecentActivity
              loading={loading}
              error={activityError}
              items={filteredActivity}
              activeFilter={activeFilter}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
