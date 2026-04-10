import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/lib/supabaseClient";
import StatCard from "./StatCard";

const topRowMetricStyles = [
  {
    title: "Total DSPs",
    subtitle: "+12% this month",
    gradientClass: "bg-gradient-to-br from-[#7B4DFF] to-[#B06CFF]",
  },
  {
    title: "Active DSPs",
    subtitle: "+7% this week",
    gradientClass: "bg-gradient-to-br from-[#6D5DFF] to-[#7B4DFF]",
  },
  {
    title: "Completed DSPs",
    subtitle: "+15% this month",
    gradientClass: "bg-gradient-to-br from-[#7B4DFF] to-[#D57CFF]",
  },
  {
    title: "At-Risk DSPs",
    subtitle: "-3 this week",
    gradientClass: "bg-gradient-to-br from-[#8F6CFF] to-[#B06CFF]",
  },
];

const secondRowMetrics = [
  { title: "Avg Completion", subtitle: "Overall completion rate" },
  { title: "Avg Score", subtitle: "Average assessment score" },
];

function performanceLabelFromScore(score) {
  const s = Number(score ?? 0);
  if (s >= 80) return "Good";
  if (s >= 60) return "Watch";
  return "At Risk";
}

function statusBadgeClassesFromScore(score) {
  const label = performanceLabelFromScore(score);
  if (label === "Good") {
    return "bg-green-100 text-green-700";
  }
  if (label === "Watch") {
    return "bg-yellow-100 text-yellow-700";
  }
  return "bg-red-100 text-red-700";
}

function displayStatusFromItem(item) {
  const isCompleted = String(item?.status ?? "").toLowerCase() === "completed";
  if (!isCompleted) return "In Progress";
  const s = Number(item?.score ?? 0);
  if (s >= 80) return "Good";
  if (s >= 60) return "Watch";
  return "At Risk";
}

function statusBadgeClassesFromItem(item) {
  const displayStatus = displayStatusFromItem(item);
  if (displayStatus === "In Progress") return "bg-blue-100 text-blue-700";
  if (displayStatus === "Good") return "bg-green-100 text-green-700";
  if (displayStatus === "Watch") return "bg-yellow-100 text-yellow-700";
  return "bg-red-100 text-red-700";
}

export default function SupervisorDashboard() {
  const navigate = useNavigate();
  const [progressData, setProgressData] = useState([]);
  const [recentActivity, setRecentActivity] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loadingActivity, setLoadingActivity] = useState(true);
  const [activityError, setActivityError] = useState(null);
  const [editingRow, setEditingRow] = useState(null);
  const [updatedScore, setUpdatedScore] = useState("");
  const [updatedStatus, setUpdatedStatus] = useState("good");
  const [savingEdit, setSavingEdit] = useState(false);
  const [editError, setEditError] = useState(null);

  async function fetchData() {
    setLoadingActivity(true);
    setActivityError(null);

    try {
      const { data, error } = await supabase
        .from("dsp_progress")
        .select(`
          id,
          dsp_id,
          score,
          status,
          progress_stage,
          dsp:dsp_id (id,name,email),
          program:program_id (name)
        `);

      console.log("Supabase progress data:", data);
      console.log("Supabase progress error:", error);

      if (error) throw error;

      const latestByDSP = {};
      (data ?? []).forEach((p) => {
        if (p?.dsp_id && !latestByDSP[p.dsp_id]) {
          latestByDSP[p.dsp_id] = p;
        }
      });
      const finalData = Object.values(latestByDSP);

      setProgressData(data ?? []);
      setRecentActivity(finalData);
    } catch (err) {
      setActivityError(err);
      setProgressData([]);
      setRecentActivity([]);
    } finally {
      setLoadingActivity(false);
    }
  }

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const handler = () => {
      setSearchTerm(window.globalSearch || "");
    };

    window.addEventListener("searchUpdate", handler);

    return () => {
      window.removeEventListener("searchUpdate", handler);
    };
  }, []);

  function openEditModal(row) {
    setEditingRow(row);
    setUpdatedScore(row?.score ?? "");
    setUpdatedStatus(row?.status ?? "good");
    setEditError(null);
  }

  const uniqueDSPMap = {};
  (progressData ?? []).forEach((item) => {
    const email = item?.dsp?.email;
    if (!email) return;

    // Keep the highest-score row per email when duplicates exist.
    if (!uniqueDSPMap[email]) {
      uniqueDSPMap[email] = item;
      return;
    }
    if (Number(item?.score ?? 0) > Number(uniqueDSPMap[email]?.score ?? 0)) {
      uniqueDSPMap[email] = item;
    }
  });
  const uniqueDSPs = Object.values(uniqueDSPMap);

  const totalDSPs = uniqueDSPs.length;
  const completedDSPs = uniqueDSPs.filter((d) => d.status === "completed").length;
  const activeDSPs = totalDSPs - completedDSPs;
  const atRiskDSPs = uniqueDSPs.filter(
    (d) => d.status === "completed" && Number(d.score ?? 0) < 60
  ).length;

  const completedList = uniqueDSPs.filter((d) => d.status === "completed");
  const avgScore =
    completedList.length > 0
      ? Math.round(
          completedList.reduce((sum, d) => sum + Number(d.score ?? 0), 0) /
            completedList.length
        )
      : 0;
  const avgCompletion =
    totalDSPs > 0 ? Math.round((completedDSPs / totalDSPs) * 100) : 0;

  const data = recentActivity;
  const filteredData = (data || []).filter((item) => {
    const term = searchTerm;
    const name = item?.dsp?.name || "";
    const program = item?.program?.name || "";
    const status = item?.status || "";

    return (
      name.toLowerCase().includes(term) ||
      program.toLowerCase().includes(term) ||
      status.toLowerCase().includes(term)
    );
  });

  console.log("SEARCH TERM:", searchTerm);
  console.log("FILTERED DATA:", filteredData);

  async function handleUpdateProgress(event) {
    event.preventDefault();
    if (!editingRow?.id) return;

    setSavingEdit(true);
    setEditError(null);

    try {
      const { error } = await supabase
        .from("dsp_progress")
        .update({
          score: Number(updatedScore),
          status: updatedStatus,
        })
        .eq("id", editingRow.id);

      if (error) throw error;

      await fetchData();
      setEditingRow(null);
    } catch (err) {
      setEditError(err?.message ?? "Failed to update record.");
    } finally {
      setSavingEdit(false);
    }
  }

  return (
    <section className="min-h-screen bg-[#F5F3FF] p-6 text-gray-900 md:p-8">
      <div className="text-gray-900">
        <div className="mx-auto mt-6 w-full max-w-[1400px] rounded-2xl bg-white px-6 py-6">
          <h1 className="mb-6 !text-[#111827] text-xl font-semibold">Dashboard</h1>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title={topRowMetricStyles[0].title}
            value={totalDSPs}
            subtitle={topRowMetricStyles[0].subtitle}
            gradientClass={topRowMetricStyles[0].gradientClass}
            onClick={() => navigate("/dsp-roster")}
          />
          <StatCard
            title={topRowMetricStyles[1].title}
            value={activeDSPs}
            subtitle={topRowMetricStyles[1].subtitle}
            gradientClass={topRowMetricStyles[1].gradientClass}
            onClick={() => navigate("/dsp-roster?filter=active")}
          />
          <StatCard
            title={topRowMetricStyles[2].title}
            value={completedDSPs}
            subtitle={topRowMetricStyles[2].subtitle}
            gradientClass={topRowMetricStyles[2].gradientClass}
            onClick={() => navigate("/dsp-roster?filter=completed")}
          />
          <StatCard
            title={topRowMetricStyles[3].title}
            value={atRiskDSPs}
            subtitle={topRowMetricStyles[3].subtitle}
            gradientClass={topRowMetricStyles[3].gradientClass}
            onClick={() => navigate("/dsp-roster?filter=at-risk")}
          />
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
          {secondRowMetrics.map((metric) => (
            <article
              key={metric.title}
              className="rounded-2xl border border-gray-200 bg-white p-6 text-gray-900 shadow-md transition-all duration-200 hover:-translate-y-1 hover:shadow-lg"
            >
              <h3 className="text-sm font-medium text-[#1F2937] opacity-100 !text-[#1F2937] !opacity-100">
                {metric.title}
              </h3>
              <p className="mt-2 text-3xl font-semibold text-[#1F2937] opacity-100 !text-[#1F2937] !opacity-100">
                {metric.title === "Avg Completion" ? `${avgCompletion}%` : `${avgScore}%`}
              </p>
              <p className="mt-2 text-sm text-gray-500">{metric.subtitle}</p>
            </article>
          ))}
        </div>

          <article className="mt-6 rounded-2xl bg-white p-6 shadow-md">
            <h2 className="mb-4 !text-[#111827] text-xl font-semibold">
              Recent Activity
            </h2>
            <div className="overflow-hidden">
              <div className="w-full">
              <div className="grid w-full grid-cols-5 items-center gap-4 border-b border-gray-200 py-4 text-sm font-medium text-[#1F2937] opacity-100 !text-[#1F2937] !opacity-100 sticky top-0 bg-white z-10">
                  <div className="whitespace-nowrap">DSP Name</div>
                  <div className="whitespace-nowrap">Program</div>
                  <div className="whitespace-nowrap">Current State</div>
                  <div className="whitespace-nowrap">Score</div>
                  <div className="whitespace-nowrap">Status</div>
                </div>
                <div className="max-h-[300px] overflow-y-auto">
                  {loadingActivity ? (
                    <div className="grid w-full grid-cols-5 items-center gap-4 border-b border-gray-200 py-4 text-sm text-gray-500">
                      <div className="col-span-5">Loading recent activity...</div>
                    </div>
                  ) : activityError ? (
                    <div className="grid w-full grid-cols-5 items-center gap-4 border-b border-gray-200 py-4">
                      <div className="col-span-5">
                        <p className="text-red-500">{activityError?.message}</p>
                      </div>
                    </div>
                  ) : !(data || []).length ? (
                    <div className="grid w-full grid-cols-5 items-center gap-4 border-b border-gray-200 py-4 text-sm text-gray-500">
                      <div className="col-span-5">No activity yet.</div>
                    </div>
                  ) : searchTerm && filteredData.length === 0 ? (
                    <div className="grid w-full grid-cols-5 items-center gap-4 border-b border-gray-200 py-4 text-sm text-gray-500">
                      <div className="col-span-5">No matching activity found.</div>
                    </div>
                  ) : (
                    filteredData.map((row, idx) => (
                      <button
                        type="button"
                        key={row?.id ?? `${row?.dsp?.name ?? "dsp"}-${row?.program?.name ?? "program"}-${idx}`}
                        onClick={() => openEditModal(row)}
                        className="grid w-full grid-cols-5 items-center gap-4 border-b border-gray-200 py-4 text-left text-sm text-gray-700 transition-colors duration-200 hover:bg-gray-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#7B4DFF] focus-visible:ring-offset-2 focus-visible:ring-offset-white"
                      >
                        <div className="flex items-center gap-3 whitespace-nowrap">
                          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F1EBFF] text-sm font-semibold text-[#7B4DFF]">
                            {(row?.dsp?.name ?? "")
                              .split(" ")
                              .map((part) => part[0])
                              .join("")
                              .slice(0, 2) || "?"}
                          </span>
                          <span className="font-medium text-[#1F2937]">
                            {row?.dsp?.name ?? "-"}
                          </span>
                        </div>
                        <div className="whitespace-nowrap text-[#1F2937]">
                          {row?.program?.name ?? "-"}
                        </div>
                        <div className="whitespace-nowrap font-medium text-[#1F2937]">
                          {String(row?.status ?? "").toLowerCase() === "completed"
                            ? "Completed"
                            : `Module ${row?.progress_stage || 1}`}
                        </div>
                        <div className="whitespace-nowrap font-medium text-[#1F2937]">
                          {String(row?.status ?? "").toLowerCase() === "completed" &&
                          row?.score != null
                            ? `${row.score}%`
                            : "—"}
                        </div>
                        <div>
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`inline-flex rounded-full px-3 py-1 text-sm font-medium ${statusBadgeClassesFromItem(
                              row
                            )}`}
                          >
                            {displayStatusFromItem(row)}
                          </span>
                          <button
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation();
                              openEditModal(row);
                            }}
                            className="rounded-md border border-gray-200 px-2 py-1 text-xs font-medium text-[#1F2937] hover:bg-gray-50"
                          >
                            Edit
                          </button>
                        </div>
                        </div>
                      </button>
                    ))
                  )}
                </div>
              </div>
            </div>
          </article>

          {editingRow && (
            <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/40 px-4">
              <form
                onSubmit={handleUpdateProgress}
                className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl"
              >
                <div className="mb-4 flex items-center justify-between">
                  <h3 className="text-base font-semibold text-[#111827]">
                    Edit DSP Progress
                  </h3>
                  <button
                    type="button"
                    onClick={() => setEditingRow(null)}
                    className="text-sm text-gray-500 hover:text-gray-700"
                  >
                    ✕
                  </button>
                </div>

                <div className="mb-3">
                  <label className="mb-1 block text-sm font-medium text-gray-700">
                    Score
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={updatedScore}
                    onChange={(event) => setUpdatedScore(event.target.value)}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-[#7B4DFF]"
                    required
                  />
                </div>

                <div className="mb-4">
                  <label className="mb-1 block text-sm font-medium text-gray-700">
                    Status
                  </label>
                  <select
                    value={updatedStatus}
                    onChange={(event) => setUpdatedStatus(event.target.value)}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-[#7B4DFF]"
                  >
                    <option value="good">good</option>
                    <option value="watch">watch</option>
                    <option value="at_risk">at_risk</option>
                  </select>
                </div>

                {editError ? (
                  <p className="mb-3 text-sm text-red-500">{editError}</p>
                ) : null}

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingRow(null)}
                    className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingEdit}
                    className="rounded-lg bg-[#7B4DFF] px-4 py-2 text-sm font-medium text-white hover:bg-[#6A3FE0] disabled:opacity-60"
                  >
                    {savingEdit ? "Saving..." : "Save"}
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}