function displayStatusFromItem(item) {
  const state = String(item?.current_state ?? item?.status ?? "").toLowerCase();
  if (state === "completed") return "Completed";
  return "In Progress";
}

export default function RecentActivity({ loading, error, items }) {
  return (
    <article className="mt-6 rounded-lg border border-[#E5E7EB] bg-[#FFFFFF] p-4">
      <h2 className="mb-4 text-base font-medium text-[#1F2937]">Recent Activity</h2>

      <div className="overflow-hidden rounded-lg border border-[#E5E7EB]">
        <div className="grid grid-cols-5 gap-4 border-b border-[#E5E7EB] bg-[#F9FAFB] px-4 py-3 text-xs font-medium uppercase tracking-wide text-[#6B7280]">
          <div>DSP Name</div>
          <div>Program</div>
          <div>Current State</div>
          <div>Score</div>
          <div>Status</div>
        </div>

        <div className="max-h-[300px] overflow-y-auto">
          {loading ? (
            [...Array(4)].map((_, idx) => (
              <div
                key={`skeleton-row-${idx}`}
                className="grid grid-cols-5 gap-4 border-b border-[#E5E7EB] px-4 py-3"
              >
                <div className="h-4 w-24 animate-pulse rounded bg-gray-200" />
                <div className="h-4 w-20 animate-pulse rounded bg-gray-200" />
                <div className="h-4 w-24 animate-pulse rounded bg-gray-200" />
                <div className="h-4 w-10 animate-pulse rounded bg-gray-200" />
                <div className="h-4 w-16 animate-pulse rounded bg-gray-200" />
              </div>
            ))
          ) : error ? (
            <div className="px-4 py-4 text-sm text-gray-500">{error.message}</div>
          ) : !items?.length ? (
            <div className="px-4 py-4 text-sm text-gray-500">No activity yet.</div>
          ) : (
            items.map((row, idx) => (
              <div
                key={row?.id ?? `${row?.dsp?.name ?? "dsp"}-${idx}`}
                className="grid grid-cols-5 gap-4 border-b border-[#E5E7EB] px-4 py-3 text-sm text-[#1F2937] last:border-b-0"
              >
                <div className="truncate">{row?.dsp?.name ?? "-"}</div>
                <div className="truncate">{row?.program?.name ?? "-"}</div>
                <div className="truncate">
                  {String(row?.status ?? "").toLowerCase() === "completed"
                    ? "Completed"
                    : `Module ${row?.progress_stage || 1}`}
                </div>
                <div className="truncate">
                  {row?.score != null ? `${row.score}%` : "-"}
                </div>
                <div className="truncate">{displayStatusFromItem(row)}</div>
              </div>
            ))
          )}
        </div>
      </div>
    </article>
  );
}

