function filterLabelFromActive(activeFilter) {
  switch (activeFilter) {
    case "all":
      return "All DSPs";
    case "active":
      return "Active";
    case "completed":
      return "Completed";
    case "at_risk":
      return "At-Risk";
    case "not_started":
      return "Not started";
    default:
      return "All DSPs";
  }
}

function initialsFromName(name) {
  if (!name || typeof name !== "string") return "?";
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase() || "?";
  }
  return (name.slice(0, 2) || "?").toUpperCase();
}

function scorePillClasses(score) {
  if (score == null) return null;
  const n = Number(score);
  if (Number.isNaN(n)) return "bg-[#F3F4F6] text-[#4B5563]";
  if (n >= 80) return "bg-[#ECFDF5] text-[#065F46]";
  if (n >= 70) return "bg-[#EDE9FE] text-[#5A2DCC]";
  return "bg-[#FEF2F2] text-[#991B1B]";
}

function statusPillForRow(row) {
  const state = String(row?.current_state ?? row?.status ?? "").toLowerCase();
  if (state === "completed") {
    return {
      label: "Completed",
      className: "bg-[#ECFDF5] text-[#065F46]",
    };
  }
  if (
    state === "in_progress" &&
    row?.score != null &&
    Number(row.score) < 70
  ) {
    return {
      label: "At Risk",
      className: "bg-[#FEF2F2] text-[#991B1B]",
    };
  }
  return {
    label: "In Progress",
    className: "bg-[#EFF6FF] text-[#1D4ED8]",
  };
}

export default function RecentActivity({
  loading,
  error,
  items,
  activeFilter = "all",
}) {
  const emptyMessage =
    activeFilter !== "all"
      ? "No DSPs match this filter"
      : "No activity yet.";

  return (
    <article className="mt-8 rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-[0_1px_3px_rgba(0,0,0,0.06)]">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="vantageidd-section-title">Recent Activity</h2>
        <span className="rounded-full bg-[#EDE9FE] px-3 py-1 text-xs font-medium text-[#7B4DFF]">
          {filterLabelFromActive(activeFilter)}
        </span>
      </div>

      <div className="overflow-hidden rounded-xl border border-[#E5E7EB]">
        <div
          className="grid grid-cols-6 gap-4 border-b border-[#E5E7EB] bg-[#F9FAFB] px-4 py-3 text-xs font-medium uppercase tracking-wide text-[#6B7280]"
          style={{ gridTemplateColumns: "2fr 2fr 1.5fr 1.2fr 0.8fr 1fr" }}
        >
          <div className="flex items-center">DSP Name</div>
          <div className="flex items-center">Email</div>
          <div className="flex items-center">Program</div>
          <div className="flex items-center">Current State</div>
          <div className="flex items-center">Score</div>
          <div className="flex items-center">Status</div>
        </div>

        <div className="max-h-[300px] overflow-y-auto">
          {loading ? (
            [...Array(4)].map((_, idx) => (
              <div
                key={`skeleton-row-${idx}`}
                className="grid grid-cols-6 gap-4 border-b border-[#E5E7EB] px-4 py-3"
                style={{ gridTemplateColumns: "2fr 2fr 1.5fr 1.2fr 0.8fr 1fr" }}
              >
                <div className="h-4 w-24 animate-pulse rounded bg-gray-200" />
                <div className="h-4 w-28 animate-pulse rounded bg-gray-200" />
                <div className="h-4 w-20 animate-pulse rounded bg-gray-200" />
                <div className="h-4 w-24 animate-pulse rounded bg-gray-200" />
                <div className="h-4 w-10 animate-pulse rounded bg-gray-200" />
                <div className="h-4 w-16 animate-pulse rounded bg-gray-200" />
              </div>
            ))
          ) : error ? (
            <div className="px-4 py-4 text-sm text-gray-500">
              {error?.message || String(error)}
            </div>
          ) : !items?.length ? (
            <div className="flex flex-col items-center justify-center gap-3 px-4 py-12 text-center">
              <svg
                className="h-10 w-10 text-[#D1D5DB]"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={1.25}
                aria-hidden
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4"
                />
              </svg>
              <p className="text-sm text-[#9CA3AF]">{emptyMessage}</p>
            </div>
          ) : (
            items.map((row, idx) => {
              const name = row?.dsps?.name ?? "-";
              const initials = initialsFromName(row?.dsps?.name);
              const scoreCls = scorePillClasses(row?.score);
              const statusPill = statusPillForRow(row);
              const moduleLabel =
                String(row?.status ?? "").toLowerCase() === "completed"
                  ? "Completed"
                  : `Module ${row?.progress_stage || 1}`;

              return (
                <div
                  key={row?.id ?? `${row?.dsps?.name ?? "dsp"}-${idx}`}
                  className="grid grid-cols-6 gap-4 border-b border-[#E5E7EB] px-4 py-3 text-sm text-[#1F2937] transition-colors last:border-b-0 hover:bg-[#F9FAFB]"
                  style={{ gridTemplateColumns: "2fr 2fr 1.5fr 1.2fr 0.8fr 1fr" }}
                >
                  <div className="flex min-w-0 items-center gap-2 overflow-hidden">
                    <span className="flex h-8 w-8 flex-none items-center justify-center rounded-full bg-[#EDE9FE] text-[10px] font-semibold text-[#5A2DCC]">
                      {initials}
                    </span>
                    <span className="truncate text-sm font-medium text-[#1F2937]">
                      {name}
                    </span>
                  </div>
                  <div className="flex min-w-0 items-center overflow-hidden">
                    <span className="truncate text-xs text-[#6B7280]">
                      {row?.dsps?.email ?? "-"}
                    </span>
                  </div>
                  <div className="truncate text-[#4B5563]">
                    {row?.programs?.name ?? "-"}
                  </div>
                  <div className="flex items-center">
                    <span className="inline-flex rounded-full bg-[#F3F4F6] px-2 py-1 text-xs text-[#4B5563]">
                      {moduleLabel}
                    </span>
                  </div>
                  <div className="flex items-center">
                    {row?.score != null ? (
                      <span
                        className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${scoreCls}`}
                      >
                        {`${row.score}%`}
                      </span>
                    ) : (
                      <span className="text-[#9CA3AF]">—</span>
                    )}
                  </div>
                  <div className="flex items-center">
                    <span
                      className={`inline-flex rounded-full px-2 py-1 text-xs font-medium ${statusPill.className}`}
                    >
                      {statusPill.label}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </article>
  );
}
