import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useOrgQuery } from "@/hooks/useOrgQuery";
import * as XLSX from 'xlsx'

function scorePillClasses(score) {
  if (score == null) return null;
  const value = Number(score);
  if (Number.isNaN(value)) return "bg-[#F3F4F6] text-[#4B5563]";
  if (value >= 80) return "bg-[#ECFDF5] text-[#065F46]";
  if (value >= 70) return "bg-[#EDE9FE] text-[#5A2DCC]";
  return "bg-[#FEF2F2] text-[#991B1B]";
}

function statusPillClasses(status) {
  return String(status ?? "").toLowerCase() === "active"
    ? "bg-[#ECFDF5] text-[#065F46]"
    : "bg-[#F3F4F6] text-[#4B5563]";
}

function currentStatePill(state, score) {
  const normalized = String(state ?? "").toLowerCase();
  if (normalized === "completed") {
    return { label: "Completed", className: "bg-[#ECFDF5] text-[#065F46]" };
  }
  if (normalized === "in_progress" && score != null && Number(score) < 70) {
    return { label: "At Risk", className: "bg-[#FEF2F2] text-[#991B1B]" };
  }
  if (normalized === "not_started") {
    return { label: "Not Started", className: "bg-[#F3F4F6] text-[#4B5563]" };
  }
  return { label: "In Progress", className: "bg-[#EFF6FF] text-[#1D4ED8]" };
}

export default function DSPRoster() {
  const navigate = useNavigate();
  const [search, setSearch] = useState("")
  const [filterStatus, setFilterStatus]         = useState("all")
  const [filterTrainingState, setFilterTrainingState] = useState("all")
  const [filterScore, setFilterScore]           = useState("all")

  const { data: dsps, loading: dspsLoading, error: dspsError } = useOrgQuery(
    (from, orgId) =>
      from("dsps")
        .select("id, name, email, status, org")
        .eq("org", orgId)
  );

  const { data: progress, loading: progressLoading, error: progressError } = useOrgQuery(
    (from, orgId) =>
      from("dsp_progress")
        .select("dsp_id, current_state, score, program_id")
        .eq("org_id", orgId)
  );

  const { data: programs } = useOrgQuery((from, orgId) =>
    from("programs")
      .select("id, name")
      .eq("org_id", orgId)
  );

  const { data: allProgress } = useOrgQuery((from, orgId) =>
    from("dsp_progress")
      .select("id, dsp_id, current_state, score, status, program_id, started_at, completed_at")
      .eq("org_id", orgId)
  )

  const { data: allAttempts } = useOrgQuery((from, orgId) =>
    from("attempts")
      .select("id, dsp_id, module_id, attempt_number, score, time_spent_minutes, attempted_at")
  )

  const { data: allSessions } = useOrgQuery((from, orgId) =>
    from("sessions")
      .select("id, dsp_id, login_time, logout_time, duration_minutes, ended_at")
  )

  const { data: allCoachData } = useOrgQuery((from, orgId) =>
    from("coach_touchpoints")
      .select("id, dsp_id, touchpoint_type, trigger_event, scheduled_at, completed_at, outcome, notes")
      .eq("org_id", orgId)
  )

  const { data: allModuleProgress } = useOrgQuery((from, orgId) =>
    from("dsp_module_progress")
      .select("id, dsp_id, module_id, status, started_at, completed_at")
  )

  const { data: programsList } = useOrgQuery((from, orgId) =>
    from("programs")
      .select("id, name")
      .eq("org_id", orgId)
  )

  const { data: modulesList } = useOrgQuery((from, orgId) =>
    from("modules")
      .select("id, title")
  )

  const roster =
    dsps?.map((dsp) => ({
      ...dsp,
      progress: progress?.filter((p) => p.dsp_id === dsp.id) ?? [],
    })) ?? [];

  const programById = useMemo(
    () => new Map((programs ?? []).map((program) => [program.id, program.name])),
    [programs]
  );

  const rows = useMemo(
    () =>
      roster.map((dsp) => {
        const latest = dsp.progress?.[0] ?? null;
        return {
          ...dsp,
          latestProgress: latest,
          programName: latest?.program_id ? programById.get(latest.program_id) : null,
        };
      }),
    [programById, roster]
  );

  const loading = dspsLoading || progressLoading;
  const error = dspsError || progressError;

  const filtered = roster.filter(d => {
    // Search filter
    const matchesSearch =
      d.name?.toLowerCase().includes(search.toLowerCase()) ||
      d.email?.toLowerCase().includes(search.toLowerCase())

    // Status filter (active / inactive)
    const matchesStatus =
      filterStatus === "all" || d.status === filterStatus

    // Training state filter
    const dspProgress = allProgress?.filter(p => p.dsp_id === d.id) ?? []
    const latestProgress = dspProgress[0]
    const matchesTrainingState =
      filterTrainingState === "all" ||
      (filterTrainingState === "at_risk"
        ? dspProgress.some(p => 
            p.current_state === "in_progress" && 
            p.score !== null && 
            p.score < 70)
        : dspProgress.some(p => p.current_state === filterTrainingState))

    // Score filter
    const dspAttempts = allAttempts?.filter(a => a.dsp_id === d.id) ?? []
    const scores = dspAttempts.filter(a => a.score !== null).map(a => a.score)
    const avgScore = scores.length
      ? scores.reduce((s, a) => s + a, 0) / scores.length
      : null

    const matchesScore =
      filterScore === "all" ||
      (filterScore === "high"   && avgScore !== null && avgScore >= 80) ||
      (filterScore === "mid"    && avgScore !== null && avgScore >= 70 && avgScore < 80) ||
      (filterScore === "at_risk" && avgScore !== null && avgScore < 70) ||
      (filterScore === "no_score" && avgScore === null)

    return matchesSearch && matchesStatus && matchesTrainingState && matchesScore
  })

  const filteredIds = useMemo(
    () => new Set(filtered.map((d) => d.id)),
    [filtered]
  )
  const filteredRows = useMemo(
    () => rows.filter((row) => filteredIds.has(row.id)),
    [rows, filteredIds]
  )

  const handleExportAllExcel = () => {
    const wb = XLSX.utils.book_new()

    // Sheet 1: DSP Roster Overview
    const rosterRows = dsps?.map(dsp => {
      const progress = allProgress?.filter(p => p.dsp_id === dsp.id) ?? []
      const attempts = allAttempts?.filter(a => a.dsp_id === dsp.id) ?? []
      const sessions = allSessions?.filter(s => s.dsp_id === dsp.id) ?? []
      const scores = attempts.filter(a => a.score !== null).map(a => a.score)
      const avgScore = scores.length
        ? (scores.reduce((s, a) => s + a, 0) / scores.length).toFixed(1)
        : '—'
      const totalMinutes = attempts.reduce((s, a) => s + (a.time_spent_minutes ?? 0), 0)
      const completedPrograms = progress.filter(p => p.current_state === 'completed').length
      const lastAttempt = attempts.sort((a, b) =>
        new Date(b.attempted_at) - new Date(a.attempted_at))[0]

      return {
        Name:               dsp.name ?? '—',
        Email:              dsp.email ?? '—',
        Status:             dsp.status ?? '—',
        'Avg Score':        avgScore,
        'Total Attempts':   attempts.length,
        'Failed Attempts':  attempts.filter(a => a.score !== null && a.score < 70).length,
        'Hours Spent':      (totalMinutes / 60).toFixed(1) + 'h',
        'Total Sessions':   sessions.length,
        'Programs Completed': completedPrograms,
        'Last Active':      lastAttempt?.attempted_at
          ? new Date(lastAttempt.attempted_at).toLocaleDateString()
          : '—',
      }
    }) ?? []
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rosterRows), 'DSP Roster')

    // Sheet 2: All Program Progress
    const programRows = allProgress?.map(p => {
      const dsp = dsps?.find(d => d.id === p.dsp_id)
      const program = programsList?.find(pr => pr.id === p.program_id)
      return {
        'DSP Name':     dsp?.name ?? '—',
        'DSP Email':    dsp?.email ?? '—',
        Program:        program?.name ?? '—',
        State:          p.current_state ?? '—',
        Score:          p.score ?? '—',
        'Started At':   p.started_at ? new Date(p.started_at).toLocaleDateString() : '—',
        'Completed At': p.completed_at ? new Date(p.completed_at).toLocaleDateString() : '—',
      }
    }) ?? []
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(programRows), 'Program Progress')

    // Sheet 3: All Module Progress
    const moduleRows = allModuleProgress?.map((m, i) => {
      const dsp = dsps?.find(d => d.id === m.dsp_id)
      const mod = modulesList?.find(ml => ml.id === m.module_id)
      return {
        'DSP Name':     dsp?.name ?? '—',
        'DSP Email':    dsp?.email ?? '—',
        Module:         mod?.title ?? '—',
        Status:         m.status ?? '—',
        'Started At':   m.started_at ? new Date(m.started_at).toLocaleDateString() : '—',
        'Completed At': m.completed_at ? new Date(m.completed_at).toLocaleDateString() : '—',
      }
    }) ?? []
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(moduleRows), 'Module Progress')

    // Sheet 4: All Attempts
    const attemptRows = allAttempts?.map(a => {
      const dsp = dsps?.find(d => d.id === a.dsp_id)
      const mod = modulesList?.find(m => m.id === a.module_id)
      return {
        'DSP Name':         dsp?.name ?? '—',
        'DSP Email':        dsp?.email ?? '—',
        Module:             mod?.title ?? '—',
        'Attempt #':        a.attempt_number ?? '—',
        Score:              a.score ?? '—',
        'Time Spent (min)': a.time_spent_minutes ?? '—',
        Date:               a.attempted_at
          ? new Date(a.attempted_at).toLocaleDateString()
          : '—',
      }
    }) ?? []
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(attemptRows), 'Attempts')

    // Sheet 5: All Sessions
    const sessionRows = allSessions?.map(s => {
      const dsp = dsps?.find(d => d.id === s.dsp_id)
      return {
        'DSP Name':       dsp?.name ?? '—',
        'DSP Email':      dsp?.email ?? '—',
        'Login Time':     s.login_time ? new Date(s.login_time).toLocaleString() : '—',
        'Logout Time':    s.logout_time ? new Date(s.logout_time).toLocaleString() : '—',
        'Duration (min)': s.duration_minutes ?? '—',
      }
    }) ?? []
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(sessionRows), 'Sessions')

    // Sheet 6: All Coach Interventions
    const coachRows = allCoachData?.map(c => {
      const dsp = dsps?.find(d => d.id === c.dsp_id)
      return {
        'DSP Name':  dsp?.name ?? '—',
        'DSP Email': dsp?.email ?? '—',
        Type:        c.touchpoint_type?.replace('_', ' ') ?? '—',
        Trigger:     c.trigger_event ?? '—',
        Scheduled:   c.scheduled_at ? new Date(c.scheduled_at).toLocaleDateString() : '—',
        Completed:   c.completed_at ? new Date(c.completed_at).toLocaleDateString() : '—',
        Outcome:     c.outcome ?? 'pending',
        Notes:       c.notes ?? '—',
      }
    }) ?? []
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(coachRows), 'Coach Interventions')

    // Download
    XLSX.writeFile(wb, `Cornerstone_All_DSPs_${new Date().toLocaleDateString()}.xlsx`)
  }

  return (
    <section className="min-h-screen bg-[#F5F3FF]">
      <article className="rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-[0_1px_3px_rgba(0,0,0,0.06)]">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: '#1F2937', margin: 0 }}>
              DSP Roster
            </h1>
            <p style={{ fontSize: '0.875rem', color: '#6B7280', marginTop: 4 }}>
              {dsps?.length ?? 0} DSPs in your organization
            </p>
          </div>
          <button
            onClick={handleExportAllExcel}
            className="flex items-center gap-2 rounded-lg border border-[#E5E7EB] bg-white px-4 py-2 text-sm font-medium text-[#1F2937] shadow-[0_1px_3px_rgba(0,0,0,0.06)] hover:bg-[#F9FAFB] transition-colors"
          >
            <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            Download Full Report
          </button>
        </div>

        <div className="mt-4">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or email"
            className="w-full rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-sm text-[#1F2937] outline-none placeholder:text-[#9CA3AF] focus:border-[#7B4DFF]"
          />
        </div>

        <div className="mt-4 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-4">
          <div className="flex flex-wrap items-center gap-6">

            {/* Status Filter */}
            <div className="flex flex-col gap-1.5">
              <span className="text-[11px] font-medium uppercase tracking-wide text-[#9CA3AF]">
                Status
              </span>
              <div className="flex gap-1.5">
                {[
                  { value: "all",      label: "All" },
                  { value: "active",   label: "Active" },
                  { value: "inactive", label: "Inactive" },
                ].map(opt => (
                  <button
                    key={opt.value}
                    onClick={() => setFilterStatus(opt.value)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
                      filterStatus === opt.value
                        ? "bg-[#7B4DFF] text-white shadow-sm"
                        : "bg-white border border-[#E5E7EB] text-[#6B7280] hover:border-[#7B4DFF] hover:text-[#7B4DFF]"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Divider */}
            <div className="h-10 w-px bg-[#E5E7EB]" />

            {/* Current State Filter */}
            <div className="flex flex-col gap-1.5">
              <span className="text-[11px] font-medium uppercase tracking-wide text-[#9CA3AF]">
                Current State
              </span>
              <div className="flex gap-1.5">
                {[
                  { value: "all",         label: "All" },
                  { value: "not_started", label: "Not Started" },
                  { value: "in_progress", label: "In Progress" },
                  { value: "completed",   label: "Completed" },
                  { value: "at_risk",     label: "At Risk" },
                ].map(opt => (
                  <button
                    key={opt.value}
                    onClick={() => setFilterTrainingState(opt.value)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
                      filterTrainingState === opt.value
                        ? "bg-[#7B4DFF] text-white shadow-sm"
                        : "bg-white border border-[#E5E7EB] text-[#6B7280] hover:border-[#7B4DFF] hover:text-[#7B4DFF]"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Divider */}
            <div className="h-10 w-px bg-[#E5E7EB]" />

            {/* Score Filter */}
            <div className="flex flex-col gap-1.5">
              <span className="text-[11px] font-medium uppercase tracking-wide text-[#9CA3AF]">
                Score
              </span>
              <div className="flex gap-1.5">
                {[
                  { value: "all",       label: "All" },
                  { value: "high",      label: "80%+" },
                  { value: "mid",       label: "70–79%" },
                  { value: "at_risk",   label: "Below 70%" },
                  { value: "no_score",  label: "No Score" },
                ].map(opt => (
                  <button
                    key={opt.value}
                    onClick={() => setFilterScore(opt.value)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
                      filterScore === opt.value
                        ? "bg-[#7B4DFF] text-white shadow-sm"
                        : "bg-white border border-[#E5E7EB] text-[#6B7280] hover:border-[#7B4DFF] hover:text-[#7B4DFF]"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Clear button — only shows when a filter is active */}
            {(filterStatus !== "all" || filterTrainingState !== "all" || filterScore !== "all") && (
              <>
                <div className="h-10 w-px bg-[#E5E7EB]" />
                <button
                  onClick={() => {
                    setFilterStatus("all")
                    setFilterTrainingState("all")
                    setFilterScore("all")
                  }}
                  className="flex items-center gap-1.5 rounded-lg border border-[#FEE2E2] bg-white px-3 py-1.5 text-xs font-medium text-[#EF4444] hover:bg-[#FEF2F2] transition-all"
                >
                  <svg width="12" height="12" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                  Clear filters
                </button>
              </>
            )}

          </div>

        </div>

        <div className="overflow-hidden rounded-xl border border-[#E5E7EB]">
          <div
            className="grid grid-cols-7 gap-4 border-b border-[#E5E7EB] bg-[#F9FAFB] px-4 py-3 text-xs font-medium uppercase tracking-wide text-[#6B7280]"
            style={{ gridTemplateColumns: "1.5fr 1.8fr 1fr 1.4fr 1.2fr 0.8fr 1fr" }}
          >
            <div className="flex items-center">Name</div>
            <div className="flex items-center">Email</div>
            <div className="flex items-center">Status</div>
            <div className="flex items-center">Program</div>
            <div className="flex items-center">Current State</div>
            <div className="flex items-center">Score</div>
            <div className="flex items-center">Action</div>
          </div>

          <div className="max-h-[420px] overflow-y-auto">
            {loading ? (
              [...Array(6)].map((_, idx) => (
                <div
                  key={`roster-skeleton-${idx}`}
                  className="grid grid-cols-7 gap-4 border-b border-[#E5E7EB] px-4 py-3"
                  style={{ gridTemplateColumns: "1.5fr 1.8fr 1fr 1.4fr 1.2fr 0.8fr 1fr" }}
                >
                  <div className="h-4 w-24 animate-pulse rounded bg-gray-200" />
                  <div className="h-4 w-28 animate-pulse rounded bg-gray-200" />
                  <div className="h-4 w-20 animate-pulse rounded bg-gray-200" />
                  <div className="h-4 w-24 animate-pulse rounded bg-gray-200" />
                  <div className="h-4 w-20 animate-pulse rounded bg-gray-200" />
                  <div className="h-4 w-10 animate-pulse rounded bg-gray-200" />
                  <div className="h-4 w-16 animate-pulse rounded bg-gray-200" />
                </div>
              ))
            ) : error ? (
              <div className="px-4 py-4 text-sm text-gray-500">
                {error?.message || String(error)}
              </div>
            ) : !filteredRows.length ? (
              <div className="px-4 py-8 text-center text-sm text-[#9CA3AF]">
                No DSPs found for this organization.
              </div>
            ) : (
              filteredRows.map((dsp) => {
                const statePill = currentStatePill(
                  dsp.latestProgress?.current_state,
                  dsp.latestProgress?.score
                );
                const scoreClass = scorePillClasses(dsp.latestProgress?.score);
                return (
                  <div
                    key={dsp.id}
                    className="grid grid-cols-7 gap-4 border-b border-[#E5E7EB] px-4 py-3 text-sm text-[#1F2937] transition-colors last:border-b-0 hover:bg-[#F9FAFB]"
                    style={{
                      gridTemplateColumns: "1.5fr 1.8fr 1fr 1.4fr 1.2fr 0.8fr 1fr",
                    }}
                  >
                    <div className="flex min-w-0 items-center">
                      <button
                        type="button"
                        onClick={() => navigate(`/admin/supervisor/dsp/${dsp.id}`)}
                        className="truncate font-medium text-[#7B4DFF] underline-offset-2 hover:underline cursor-pointer"
                      >
                        {dsp.name ?? "-"}
                      </button>
                    </div>
                    <div className="flex min-w-0 items-center overflow-hidden">
                      <span className="truncate text-xs text-[#6B7280]">
                        {dsp.email ?? "-"}
                      </span>
                    </div>
                    <div className="flex items-center">
                      <span
                        className={`inline-flex rounded-full px-2 py-1 text-xs font-medium ${statusPillClasses(
                          dsp.status
                        )}`}
                      >
                        {String(dsp.status ?? "inactive").toLowerCase() === "active"
                          ? "Active"
                          : "Inactive"}
                      </span>
                    </div>
                    <div className="truncate text-[#4B5563]">
                      {dsp.programName ?? "-"}
                    </div>
                    <div className="flex items-center">
                      <span
                        className={`inline-flex rounded-full px-2 py-1 text-xs font-medium ${statePill.className}`}
                      >
                        {statePill.label}
                      </span>
                    </div>
                    <div className="flex items-center">
                      {dsp.latestProgress?.score != null ? (
                        <span
                          className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${scoreClass}`}
                        >
                          {`${dsp.latestProgress.score}%`}
                        </span>
                      ) : (
                        <span className="text-[#9CA3AF]">—</span>
                      )}
                    </div>
                    <div className="flex items-center">
                      <button
                        type="button"
                        onClick={() => navigate(`/admin/supervisor/dsp/${dsp.id}`)}
                        className="rounded-md border border-[#E5E7EB] px-2 py-1 text-xs font-medium text-[#1F2937] transition-colors hover:bg-[#F9FAFB]"
                      >
                        View Profile
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
        <p className="mt-3 text-xs text-[#9CA3AF]">
          Showing {filtered.length} of {roster.length} DSPs
        </p>
      </article>
    </section>
  );
}
