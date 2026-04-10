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
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <article className="rounded-xl border border-gray-200 p-4">
                <h2 className="mb-3 text-base font-semibold text-[#111827]">Profile</h2>
                <p className="text-sm text-[#1F2937]"><strong>Name:</strong> {profile?.name || "-"}</p>
                <p className="text-sm text-[#1F2937]"><strong>Email:</strong> {profile?.email || "-"}</p>
                <p className="text-sm text-[#1F2937]"><strong>Phone:</strong> {profile?.phone || "-"}</p>
                <p className="text-sm text-[#1F2937]"><strong>Organization:</strong> {profile?.organization || "-"}</p>
                <p className="text-sm text-[#1F2937]"><strong>Admin:</strong> {profile?.admin || "-"}</p>
              </article>

              <article className="rounded-xl border border-gray-200 p-4">
                <h2 className="mb-3 text-base font-semibold text-[#111827]">Activity Summary</h2>
                <p className="text-sm text-[#1F2937]"><strong>Total Attempts:</strong> {attempts.length}</p>
                <p className="text-sm text-[#1F2937]"><strong>Completed Attempts:</strong> {completedAttempts.length}</p>
                <p className="text-sm text-[#1F2937]"><strong>Average Score:</strong> {averageScore}%</p>
                <p className="text-sm text-[#1F2937]">
                  <strong>Last Activity:</strong>{" "}
                  {attempts[0]?.updated_at
                    ? new Date(attempts[0].updated_at).toLocaleString()
                    : "-"}
                </p>
              </article>
            </div>

            <article className="mt-6 rounded-xl border border-gray-200">
              <div className="grid grid-cols-5 gap-4 border-b border-gray-200 bg-gray-50 px-4 py-3 text-sm font-medium text-[#1F2937] sticky top-0">
                <div>Module</div>
                <div>Attempt</div>
                <div>Status</div>
                <div>Score</div>
                <div>Updated At</div>
              </div>
              <div className="max-h-[420px] overflow-y-auto overflow-x-auto">
                {attempts.length === 0 ? (
                  <div className="px-4 py-4 text-sm text-gray-500">No progress records.</div>
                ) : (
                  attempts.map((row, index) => (
                    <div
                      key={`${row?.module || "module"}-${row?.attempt || 0}-${index}`}
                      className="grid grid-cols-5 gap-4 border-b border-gray-100 px-4 py-3 text-sm text-[#1F2937] last:border-b-0"
                    >
                      <div>{row?.module || "-"}</div>
                      <div>{row?.attempt ?? "-"}</div>
                      <div>{row?.status || "-"}</div>
                      <div>{row?.score != null ? `${row.score}%` : "—"}</div>
                      <div>{row?.updated_at ? new Date(row.updated_at).toLocaleString() : "-"}</div>
                    </div>
                  ))
                )}
              </div>
            </article>
          </>
        )}
      </div>
    </section>
  );
}
