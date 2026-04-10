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
            <div className="grid min-w-[1200px] grid-cols-10 gap-4 border-b border-gray-200 bg-gray-50 px-4 py-2 text-sm font-medium text-gray-600 leading-tight">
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
                    className="grid min-w-[1200px] grid-cols-10 gap-4 border-b border-gray-100 px-4 py-2 text-sm text-gray-800 leading-tight last:border-b-0"
                  >
                    <button
                      type="button"
                      onClick={() => navigate(`/dsp/${item.id}`)}
                      className="text-left text-sm font-medium text-purple-600 hover:underline leading-tight"
                    >
                      {item?.name || "-"}
                    </button>
                    <div className="text-sm text-gray-500 leading-tight">{item?.email || "-"}</div>
                    <div className="text-sm text-gray-500 leading-tight">{item?.phone || "-"}</div>
                    <div>{item?.organization || "-"}</div>
                    <div>{item?.admin || "-"}</div>
                    <div>{lp?.program?.name || "-"}</div>
                    <div>{lp?.progress_stage ?? "-"}</div>
                    <div>{lp?.status || "-"}</div>
                    <div>
                      {lpStatus === "completed" && lp?.score != null
                        ? `${lp.score}%`
                        : "—"}
                    </div>
                    <div>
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
