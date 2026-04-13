import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { supabase } from "@/lib/supabaseClient";

function titleFromFilter(filter) {
  if (filter === "active") return "Active DSPs";
  if (filter === "completed") return "Completed DSPs";
  if (filter === "at-risk") return "At Risk DSPs";
  return "All DSPs";
}

export default function DSPRoster() {
  const navigate = useNavigate();
  const location = useLocation();
  const queryParams = new URLSearchParams(location.search);
  const filter = queryParams.get("filter");

  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function fetchRoster() {
      setLoading(true);
      setError(null);

      const { data: rows, error: fetchError } = await supabase
        .from("dsp")
        .select(`
          id,
          name,
          email,
          phone,
          organization,
          admin,
          dsp_progress (
            id,
            score,
            status,
            progress_stage,
            updated_at,
            program:program_id (name)
          )
        `);

      if (fetchError) {
        setError(fetchError);
        setData([]);
      } else {
        const transformed = (rows || []).map((dsp) => {
          const latestProgress = (dsp?.dsp_progress || [])
            .slice()
            .sort(
              (a, b) =>
                new Date(b?.updated_at || 0).getTime() -
                new Date(a?.updated_at || 0).getTime()
            )[0];

          return {
            ...dsp,
            latestProgress: latestProgress || null,
          };
        });
        setData(transformed);
      }

      setLoading(false);
    }

    fetchRoster();
  }, []);

  const filteredDSPs = (data || []).filter((item) => {
    const status = String(item?.latestProgress?.status || "").toLowerCase();
    if (!filter) return true;
    if (filter === "active") return status === "in_progress";
    if (filter === "completed") return status === "completed";
    if (filter === "at-risk") return status === "at_risk";
    return true;
  });

  return (
    <section className="min-h-screen bg-[#F5F3FF] p-6 text-gray-900 md:p-8">
      <div className="mx-auto mt-6 w-full max-w-[1400px] rounded-2xl bg-white px-6 py-6">
        <h1 className="mb-6 text-xl font-semibold text-[#111827]">
          {titleFromFilter(filter)}
        </h1>

        {loading ? (
          <p className="text-sm text-gray-500">Loading DSP roster...</p>
        ) : error ? (
          <p className="text-sm text-red-500">{error?.message}</p>
        ) : filteredDSPs.length === 0 ? (
          <p className="text-sm text-gray-500">No DSPs found.</p>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-gray-200">
            <div className="grid min-w-[1200px] grid-cols-[1.2fr_1.8fr_1.2fr_1.2fr_1fr_1.2fr_0.8fr_1fr_0.8fr_1.4fr] items-center gap-3 border-b border-gray-200 bg-gray-50 px-4 py-2 text-sm font-medium text-gray-600 leading-tight">
              <div>NAME</div>
              <div>EMAIL</div>
              <div>PHONE</div>
              <div>ORG</div>
              <div>ADMIN</div>
              <div>PROGRAM</div>
              <div>STAGE</div>
              <div>STATUS</div>
              <div>SCORE</div>
              <div>LAST ACTIVITY</div>
            </div>
            <div className="max-h-[420px] overflow-y-auto">
              {filteredDSPs.map((item) => {
                const lp = item?.latestProgress;
                const lpStatus = String(lp?.status || "").toLowerCase();
                return (
                  <div
                    key={item.id}
                    className="grid min-w-[1200px] grid-cols-[1.2fr_1.8fr_1.2fr_1.2fr_1fr_1.2fr_0.8fr_1fr_0.8fr_1.4fr] items-center gap-3 border-b border-gray-100 px-4 py-2 text-sm text-gray-800 leading-tight last:border-b-0"
                  >
                    <button
                      type="button"
                      onClick={() => navigate(`/dsp/${item.id}`)}
                      className="min-w-0 whitespace-nowrap text-left text-sm font-medium text-purple-600 leading-tight hover:underline"
                    >
                      {item?.name || "-"}
                    </button>
                    <div className="min-w-0 flex flex-col gap-0.5 text-xs text-gray-500 leading-tight">
                      <span className="truncate" title={item?.email || "-"}>
                        {item?.email || "-"}
                      </span>
                      <span className="truncate" title={item?.phone || "-"}>
                        {item?.phone || "-"}
                      </span>
                    </div>
                    <div className="min-w-0 whitespace-nowrap text-xs text-gray-500 leading-tight">
                      {item?.phone || "-"}
                    </div>
                    <div className="min-w-0 truncate" title={item?.organization || "-"}>
                      {item?.organization || "-"}
                    </div>
                    <div className="min-w-0 truncate" title={item?.admin || "-"}>
                      {item?.admin || "-"}
                    </div>
                    <div className="min-w-0 truncate" title={lp?.program?.name || "-"}>
                      {lp?.program?.name || "-"}
                    </div>
                    <div className="whitespace-nowrap">{lp?.progress_stage ?? "-"}</div>
                    <div className="min-w-0 truncate" title={lp?.status || "-"}>
                      {lp?.status || "-"}
                    </div>
                    <div className="whitespace-nowrap">
                      {lpStatus === "completed" && lp?.score != null
                        ? `${lp.score}%`
                        : "—"}
                    </div>
                    <div className="min-w-0 truncate" title={lp?.updated_at ? new Date(lp.updated_at).toLocaleString() : "-"}>
                      {lp?.updated_at
                        ? new Date(lp.updated_at).toLocaleString()
                        : "-"}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
