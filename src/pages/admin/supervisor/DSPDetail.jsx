import { useParams, useNavigate } from "react-router-dom"
import { useOrgQuery } from "@/hooks/useOrgQuery"
import { supabase } from "@/lib/supabaseClient"
import { useState, useEffect } from "react"
import * as XLSX from 'xlsx'

export default function DSPDetail() {
  const { id } = useParams()
  const navigate = useNavigate()

  const { data: dspData } = useOrgQuery((from, orgId) =>
    from("dsps")
      .select("id, name, email, status, org")
      .eq("org", orgId)
      .eq("id", id)
  )
  console.log("dsp id from params:", id)

  const { data: progressData } = useOrgQuery((from, orgId) =>
    from("dsp_progress")
      .select("id, current_state, score, status, program_id, started_at, completed_at")
      .eq("org_id", orgId)
      .eq("dsp_id", id)
  )

  const { data: attemptsData } = useOrgQuery((from, orgId) =>
    from("attempts")
      .select("id, module_id, attempt_number, score, time_spent_minutes, attempted_at")
      .eq("dsp_id", id)
      .order("attempted_at", { ascending: false })
  )

  const [sessionsData, setSessionsData] = useState(null)
  const [activeNote, setActiveNote] = useState(null)
  useEffect(() => {
    if (!id) return
    supabase
      .from("sessions")
      .select("id, dsp_id, login_time, logout_time, duration_minutes, ended_at")
      .eq("dsp_id", id)
      .order("login_time", { ascending: false })
      .then(({ data, error }) => {
        console.log("sessions data:", data)
        console.log("sessions error:", error)
        console.log("dsp id used:", id)
        console.log("sessions result:", data, "error:", error)
        setSessionsData(data ?? [])
      })
  }, [id])

  const [moduleProgressData, setModuleProgressData] = useState(null)
  useEffect(() => {
    if (!id) return
    supabase
      .from("dsp_module_progress")
      .select("id, dsp_id, module_id, status, started_at, completed_at")
      .eq("dsp_id", id)
      .order("started_at", { ascending: true })
      .then(({ data, error }) => {
        console.log("module progress:", data, error)
        console.log("module progress result:", data, "error:", error)
        setModuleProgressData(data ?? [])
      })
  }, [id])

  const [coachData, setCoachData] = useState(null)
  useEffect(() => {
    if (!id) return
    supabase
      .from("coach_touchpoints")
      .select("id, touchpoint_type, trigger_event, scheduled_at, completed_at, outcome, notes")
      .eq("dsp_id", id)
      .order("created_at", { ascending: false })
      .then(({ data }) => setCoachData(data ?? []))
  }, [id])

  const { data: programsList } = useOrgQuery((from, orgId) =>
    from("programs")
      .select("id, name")
      .eq("org_id", orgId)
  )

  const { data: modulesList } = useOrgQuery((from, orgId) =>
    from("modules")
      .select("id, title")
  )

  useEffect(() => {
    console.log("attemptsData:", attemptsData)
    console.log("progressData:", progressData)
    console.log("dspData:", dspData)
  }, [attemptsData, progressData, dspData])

  const dsp = dspData?.[0] ?? null

  const totalAttempts = attemptsData?.length ?? 0
  const failedAttempts = attemptsData?.filter(a => a.score !== null && a.score < 70).length ?? 0
  const bestScore = attemptsData?.length ? Math.max(...attemptsData.map(a => a.score ?? 0)) : null
  const lowestScore = attemptsData?.filter(a => a.score !== null).length
    ? Math.min(...attemptsData.filter(a => a.score !== null).map(a => a.score))
    : null
  const avgScore = attemptsData?.length
    ? (attemptsData.reduce((s, a) => s + (a.score ?? 0), 0) / attemptsData.length).toFixed(1)
    : null
  const totalMinutes = attemptsData?.reduce((s, a) => s + (a.time_spent_minutes ?? 0), 0) ?? 0
  const totalHours = (totalMinutes / 60).toFixed(1)
  const lastAttempt = attemptsData?.[0]
  const lastActive = lastAttempt?.attempted_at
    ? new Date(lastAttempt.attempted_at).toLocaleDateString()
    : "—"
  const totalSessions = sessionsData?.length ?? 0
  const completedPrograms = progressData?.filter(p => p.current_state === "completed").length ?? 0
  const totalPrograms = progressData?.length ?? 0
  const completionRate = totalPrograms ? Math.round((completedPrograms / totalPrograms) * 100) : 0

  const recentScores = attemptsData?.slice(0, 3).map(a => a.score ?? 0) ?? []
  const scoreTrend = recentScores.length >= 2
    ? recentScores[0] > recentScores[1] ? "improving"
      : recentScores[0] < recentScores[1] ? "declining"
      : "stable"
    : "stable"
  const trendConfig = {
    improving: { text: "Improving", color: "text-[#10B981]", bg: "bg-[#ECFDF5]" },
    declining: { text: "Declining", color: "text-[#EF4444]", bg: "bg-[#FEF2F2]" },
    stable:    { text: "Stable",    color: "text-[#6B7280]", bg: "bg-[#F3F4F6]" },
  }[scoreTrend]

  const statCards = [
    { label: "Avg Score",       value: avgScore ? `${avgScore}%` : "—" },
    { label: "Best Score",      value: bestScore !== null ? `${bestScore}%` : "—" },
    { label: "Lowest Score",    value: lowestScore !== null ? `${lowestScore}%` : "—" },
    { label: "Score Trend",     value: trendConfig.text, valueClass: trendConfig.color },
    { label: "Total Attempts",  value: totalAttempts },
    { label: "Failed Attempts", value: failedAttempts },
    { label: "Hours Spent",     value: `${totalHours}h` },
    { label: "Total Sessions",  value: totalSessions },
    { label: "Completion Rate", value: `${completionRate}%` },
    { label: "Last Active",     value: lastActive },
  ]

  const handleExportExcel = () => {
    const wb = XLSX.utils.book_new()

    // Sheet 1: DSP Profile
    const profileData = [{
      Name:             dsp?.name ?? '—',
      Email:            dsp?.email ?? '—',
      Status:           dsp?.status ?? '—',
      Organisation:     dsp?.org ?? '—',
      'Avg Score':      avgScore ?? '—',
      'Best Score':     bestScore ?? '—',
      'Lowest Score':   lowestScore ?? '—',
      'Score Trend':    trendConfig.text,
      'Total Attempts': totalAttempts,
      'Failed Attempts': failedAttempts,
      'Hours Spent':    `${totalHours}h`,
      'Total Sessions': totalSessions,
      'Completion Rate': `${completionRate}%`,
      'Last Active':    lastActive,
    }]
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(profileData), 'Profile')

    // Sheet 2: Program Progress
    const programRows = progressData?.map(p => ({
      Program:        programsList?.find(pr => pr.id === p.program_id)?.name ?? '—',
      State:          p.current_state ?? '—',
      Score:          p.score ?? '—',
      'Started At':   p.started_at ? new Date(p.started_at).toLocaleDateString() : '—',
      'Completed At': p.completed_at ? new Date(p.completed_at).toLocaleDateString() : '—',
    })) ?? []
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(programRows), 'Program Progress')

    // Sheet 3: Module Progress
    const moduleRows = moduleProgressData?.map((m, i) => ({
      Module:         modulesList?.find(ml => ml.id === m.module_id)?.title ?? `Module ${i + 1}`,
      Status:         m.status ?? '—',
      'Started At':   m.started_at ? new Date(m.started_at).toLocaleDateString() : '—',
      'Completed At': m.completed_at ? new Date(m.completed_at).toLocaleDateString() : '—',
    })) ?? []
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(moduleRows), 'Module Progress')

    // Sheet 4: Attempt History
    const attemptRows = attemptsData?.map(a => ({
      Module:           modulesList?.find(m => m.id === a.module_id)?.title ?? '—',
      'Attempt #':      a.attempt_number ?? '—',
      Score:            a.score ?? '—',
      'Time Spent (min)': a.time_spent_minutes ?? '—',
      Date:             a.attempted_at ? new Date(a.attempted_at).toLocaleDateString() : '—',
    })) ?? []
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(attemptRows), 'Attempts')

    // Sheet 5: Session History
    const sessionRows = sessionsData?.map((s, i) => ({
      Session:          `Session ${totalSessions - i}`,
      'Login Time':     s.login_time ? new Date(s.login_time).toLocaleString() : '—',
      'Logout Time':    s.logout_time ? new Date(s.logout_time).toLocaleString() : '—',
      'Duration (min)': s.duration_minutes ?? '—',
    })) ?? []
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(sessionRows), 'Sessions')

    // Sheet 6: Coach Interventions
    const coachRows = coachData?.map(c => ({
      Type:        c.touchpoint_type?.replace('_', ' ') ?? '—',
      Trigger:     c.trigger_event ?? '—',
      Scheduled:   c.scheduled_at ? new Date(c.scheduled_at).toLocaleDateString() : '—',
      Completed:   c.completed_at ? new Date(c.completed_at).toLocaleDateString() : '—',
      Outcome:     c.outcome ?? 'pending',
      Notes:       c.notes ?? '—',
    })) ?? []
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(coachRows), 'Coach Interventions')

    // Download the file
    XLSX.writeFile(wb, `${dsp?.name ?? 'DSP'}_Report_${new Date().toLocaleDateString()}.xlsx`)
  }

  return (
    <section className="min-h-screen bg-[#F5F3FF] p-6"
      style={{ position: 'relative' }}>
      <div className="flex flex-col gap-6">

        {/* HEADER */}
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-6 shadow-[0_1px_3px_rgba(0,0,0,0.06)]">
          <button
            onClick={() => navigate("/admin/supervisor/dsp-roster")}
            className="mb-4 flex items-center gap-1 text-sm text-[#7B4DFF] hover:underline"
          >
            ← Back to Roster
          </button>
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#EDE9FE] text-lg font-bold text-[#5A2DCC]">
                {dsp?.name?.split(" ").map(n => n[0]).join("") ?? "?"}
              </div>
              <div>
                <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: '#1F2937', margin: 0 }}>{dsp?.name ?? "—"}</h1>
                <p style={{ fontSize: '0.875rem', color: '#6B7280', margin: 0 }}>{dsp?.email ?? "—"}</p>
                <p className="mt-1 text-xs text-[#9CA3AF]">Org: {dsp?.org ?? "—"}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className={`rounded-full px-3 py-1 text-xs font-medium ${
                dsp?.status === "active"
                  ? "bg-[#ECFDF5] text-[#065F46]"
                  : "bg-[#F3F4F6] text-[#6B7280]"
              }`}>
                {dsp?.status ?? "—"}
              </span>
              <button
                onClick={handleExportExcel}
                className="flex items-center gap-2 rounded-lg border border-[#E5E7EB] bg-white px-4 py-2 text-xs font-medium text-[#1F2937] shadow-[0_1px_3px_rgba(0,0,0,0.06)] hover:bg-[#F9FAFB] transition-colors"
              >
                <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                </svg>
                Download Excel
              </button>
            </div>
          </div>
        </div>

        {/* STAT CARDS */}
        <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
          {statCards.map(card => (
            <div key={card.label}
              className="rounded-xl border border-dashed border-[#E5E7EB] bg-white p-4 shadow-[0_1px_3px_rgba(0,0,0,0.06)]">
              <p className="text-[11px] uppercase tracking-wide text-[#6B7280]">{card.label}</p>
              <p className={`mt-2 text-xl font-bold ${card.valueClass ?? "text-[#7B4DFF]"}`}>
                {card.value}
              </p>
            </div>
          ))}
        </div>

        {/* PROGRAM PROGRESS */}
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-[0_1px_3px_rgba(0,0,0,0.06)]">
          <div className="mb-4 flex items-center justify-between">
            <h2 style={{ fontSize: '1rem', fontWeight: 600, color: '#1F2937', margin: 0 }}>Program Progress</h2>
            <span className="rounded-full bg-[#EDE9FE] px-3 py-1 text-xs font-medium text-[#7B4DFF]">
              {totalPrograms} programs
            </span>
          </div>
          <div className="overflow-hidden rounded-xl border border-[#E5E7EB]">
            <div className="grid grid-cols-4 gap-4 border-b border-[#E5E7EB] bg-[#F9FAFB] px-4 py-3 text-xs font-medium uppercase tracking-wide text-[#6B7280]">
              <div>Program</div>
              <div>State</div>
              <div>Score</div>
              <div>Started</div>
            </div>
            {!progressData?.length ? (
              <div className="px-4 py-8 text-center text-sm text-[#9CA3AF]">No programs found</div>
            ) : progressData.map((p, i) => {
              const program = programsList?.find(pr => pr.id === p.program_id)
              return (
                <div key={p.id ?? i}
                  className="grid grid-cols-4 gap-4 border-b border-[#E5E7EB] px-4 py-3 text-sm last:border-b-0 hover:bg-[#F9FAFB]">
                  <div className="font-medium text-[#1F2937]">{program?.name ?? "—"}</div>
                  <div>
                    <span className={`rounded-full px-2 py-1 text-xs font-medium ${
                      p.current_state === "completed" ? "bg-[#ECFDF5] text-[#065F46]"
                      : p.current_state === "in_progress" ? "bg-[#EFF6FF] text-[#1D4ED8]"
                      : "bg-[#F3F4F6] text-[#6B7280]"
                    }`}>
                      {p.current_state?.replace("_", " ") ?? "—"}
                    </span>
                  </div>
                  <div>
                    {p.score !== null ? (
                      <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                        p.score >= 80 ? "bg-[#ECFDF5] text-[#065F46]"
                        : p.score >= 70 ? "bg-[#EDE9FE] text-[#5A2DCC]"
                        : "bg-[#FEF2F2] text-[#991B1B]"
                      }`}>{p.score}%</span>
                    ) : <span className="text-[#9CA3AF]">—</span>}
                  </div>
                  <div className="text-xs text-[#6B7280]">
                    {p.started_at ? new Date(p.started_at).toLocaleDateString() : "—"}
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        <div className="rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-[0_1px_3px_rgba(0,0,0,0.06)]">
          <div className="mb-4 flex items-center justify-between">
            <h2 style={{ fontSize: '1rem', fontWeight: 600, color: '#1F2937', margin: 0 }}>Module Progress</h2>
            <span className="rounded-full bg-[#EDE9FE] px-3 py-1 text-xs font-medium text-[#7B4DFF]">
              {moduleProgressData?.length ?? 0} modules
            </span>
          </div>
          <div className="overflow-hidden rounded-xl border border-[#E5E7EB]">
            <div className="grid grid-cols-4 gap-4 border-b border-[#E5E7EB] bg-[#F9FAFB] px-4 py-3 text-xs font-medium uppercase tracking-wide text-[#6B7280]">
              <div>Module</div>
              <div>Status</div>
              <div>Started</div>
              <div>Completed</div>
            </div>
            {!moduleProgressData?.length ? (
              <div className="px-4 py-8 text-center text-sm text-[#9CA3AF]">
                No module progress recorded yet
              </div>
            ) : moduleProgressData.map((m, i) => {
              const mod = modulesList?.find(ml => ml.id === m.module_id)
              const isCurrent = m.status === "in_progress"
              return (
                <div key={m.id ?? i}
                  className={`grid grid-cols-4 gap-4 border-b border-[#E5E7EB] px-4 py-3 text-sm last:border-b-0 hover:bg-[#F9FAFB] ${isCurrent ? "bg-[#F5F3FF]" : ""}`}>
                  <div className="flex items-center gap-2">
                    {isCurrent && (
                      <span className="h-2 w-2 rounded-full bg-[#7B4DFF] animate-pulse flex-shrink-0" />
                    )}
                    <span className="font-medium text-[#1F2937]">
                      {mod?.title ?? `Module ${i + 1}`}
                    </span>
                  </div>
                  <div>
                    <span className={`rounded-full px-2 py-1 text-xs font-medium ${
                      m.status === "completed"  ? "bg-[#ECFDF5] text-[#065F46]"
                      : m.status === "in_progress" ? "bg-[#EDE9FE] text-[#5A2DCC]"
                      : "bg-[#F3F4F6] text-[#6B7280]"
                    }`}>
                      {isCurrent ? "Current ← Here" : m.status?.replace("_", " ") ?? "—"}
                    </span>
                  </div>
                  <div className="text-xs text-[#6B7280]">
                    {m.started_at
                      ? new Date(m.started_at).toLocaleDateString()
                      : "—"}
                  </div>
                  <div className="text-xs text-[#6B7280]">
                    {m.completed_at
                      ? new Date(m.completed_at).toLocaleDateString()
                      : isCurrent
                        ? <span className="text-[#7B4DFF]">In progress</span>
                        : "—"}
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* ATTEMPTS TABLE */}
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-[0_1px_3px_rgba(0,0,0,0.06)]">
          <div className="mb-4 flex items-center justify-between">
            <h2 style={{ fontSize: '1rem', fontWeight: 600, color: '#1F2937', margin: 0 }}>Attempt History</h2>
            <span className="rounded-full bg-[#EDE9FE] px-3 py-1 text-xs font-medium text-[#7B4DFF]">
              {totalAttempts} attempts
            </span>
          </div>
          <div className="overflow-hidden rounded-xl border border-[#E5E7EB]">
            <div className="grid grid-cols-5 gap-4 border-b border-[#E5E7EB] bg-[#F9FAFB] px-4 py-3 text-xs font-medium uppercase tracking-wide text-[#6B7280]">
              <div>Module</div>
              <div>Attempt #</div>
              <div>Score</div>
              <div>Time Spent</div>
              <div>Date</div>
            </div>
            {!attemptsData?.length ? (
              <div className="px-4 py-8 text-center text-sm text-[#9CA3AF]">No attempts recorded yet</div>
            ) : attemptsData.map((a, i) => {
              const mod = modulesList?.find(m => m.id === a.module_id)
              return (
                <div key={a.id ?? i}
                  className="grid grid-cols-5 gap-4 border-b border-[#E5E7EB] px-4 py-3 text-sm last:border-b-0 hover:bg-[#F9FAFB]">
                  <div className="font-medium text-[#1F2937]">{mod?.title ?? "—"}</div>
                  <div className="text-[#6B7280]">#{a.attempt_number}</div>
                  <div>
                    {a.score !== null ? (
                      <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                        a.score >= 80 ? "bg-[#ECFDF5] text-[#065F46]"
                        : a.score >= 70 ? "bg-[#EDE9FE] text-[#5A2DCC]"
                        : "bg-[#FEF2F2] text-[#991B1B]"
                      }`}>{a.score}%</span>
                    ) : <span className="text-[#9CA3AF]">—</span>}
                  </div>
                  <div className="text-[#6B7280]">{a.time_spent_minutes ? `${a.time_spent_minutes}m` : "—"}</div>
                  <div className="text-xs text-[#6B7280]">
                    {a.attempted_at ? new Date(a.attempted_at).toLocaleDateString() : "—"}
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        <div className="rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-[0_1px_3px_rgba(0,0,0,0.06)]">
          <div className="mb-4 flex items-center justify-between">
            <h2 style={{ fontSize: '1rem', fontWeight: 600, color: '#1F2937', margin: 0 }}>Session History</h2>
            <span className="rounded-full bg-[#EDE9FE] px-3 py-1 text-xs font-medium text-[#7B4DFF]">
              {totalSessions} sessions
            </span>
          </div>
          <div className="overflow-hidden rounded-xl border border-[#E5E7EB]">
            <div className="grid grid-cols-4 gap-4 border-b border-[#E5E7EB] bg-[#F9FAFB] px-4 py-3 text-xs font-medium uppercase tracking-wide text-[#6B7280]">
              <div>Session</div>
              <div>Login Time</div>
              <div>Logout Time</div>
              <div>Duration</div>
            </div>
            {!sessionsData?.length ? (
              <div className="px-4 py-8 text-center text-sm text-[#9CA3AF]">
                No sessions recorded yet
              </div>
            ) : sessionsData.map((s, i) => (
              <div key={s.id ?? i}
                className="grid grid-cols-4 gap-4 border-b border-[#E5E7EB] px-4 py-3 text-sm last:border-b-0 hover:bg-[#F9FAFB]">
                <div className="font-medium text-[#1F2937]">
                  Session {totalSessions - i}
                </div>
                <div className="text-xs text-[#6B7280]">
                  {s.login_time
                    ? new Date(s.login_time).toLocaleString()
                    : "—"}
                </div>
                <div className="text-xs text-[#6B7280]">
                  {s.logout_time
                    ? new Date(s.logout_time).toLocaleString()
                    : s.ended_at
                      ? new Date(s.ended_at).toLocaleString()
                      : "—"}
                </div>
                <div className="text-xs text-[#6B7280]">
                  {s.duration_minutes ? `${s.duration_minutes}m` : "—"}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-[0_1px_3px_rgba(0,0,0,0.06)]">
          <div className="mb-4 flex items-center justify-between">
            <h2 style={{ fontSize: '1rem', fontWeight: 600, color: '#1F2937', margin: 0 }}>Coach Interventions</h2>
            <span className="rounded-full bg-[#EDE9FE] px-3 py-1 text-xs font-medium text-[#7B4DFF]">
              {coachData?.length ?? 0} touchpoints
            </span>
          </div>
          <div className="overflow-hidden rounded-xl border border-[#E5E7EB]">
            <div className="grid grid-cols-5 gap-4 border-b border-[#E5E7EB] bg-[#F9FAFB] px-4 py-3 text-xs font-medium uppercase tracking-wide text-[#6B7280]">
              <div>Type</div>
              <div>Trigger</div>
              <div>Scheduled</div>
              <div>Outcome</div>
              <div>Notes</div>
            </div>
            {!coachData?.length ? (
              <div className="px-4 py-8 text-center text-sm text-[#9CA3AF]">
                No coach interventions yet
              </div>
            ) : coachData.map((c, i) => (
              <div key={c.id ?? i}
                className="grid grid-cols-5 gap-4 border-b border-[#E5E7EB] px-4 py-3 text-sm last:border-b-0 hover:bg-[#F9FAFB]">
                <div>
                  <span className={`rounded-full px-2 py-1 text-xs font-medium ${
                    c.touchpoint_type === "orientation"   ? "bg-[#EDE9FE] text-[#5A2DCC]"
                    : c.touchpoint_type === "remediation" ? "bg-[#FEF2F2] text-[#991B1B]"
                    : c.touchpoint_type === "completion"  ? "bg-[#ECFDF5] text-[#065F46]"
                    : "bg-[#EFF6FF] text-[#1D4ED8]"
                  }`}>
                    {c.touchpoint_type?.replace("_", " ") ?? "—"}
                  </span>
                </div>
                <div className="text-xs text-[#6B7280]">
                  {c.trigger_event ?? "—"}
                </div>
                <div className="text-xs text-[#6B7280]">
                  {c.scheduled_at
                    ? new Date(c.scheduled_at).toLocaleDateString()
                    : "—"}
                </div>
                <div>
                  {c.outcome ? (
                    <span className={`rounded-full px-2 py-1 text-xs font-medium ${
                      c.outcome === "completed"   ? "bg-[#ECFDF5] text-[#065F46]"
                      : c.outcome === "no_show"  ? "bg-[#FEF2F2] text-[#991B1B]"
                      : c.outcome === "pending"  ? "bg-[#FFFBEB] text-[#92400E]"
                      : "bg-[#EFF6FF] text-[#1D4ED8]"
                    }`}>
                      {c.outcome}
                    </span>
                  ) : (
                    <span className="rounded-full bg-[#FFFBEB] px-2 py-1 text-xs font-medium text-[#92400E]">
                      pending
                    </span>
                  )}
                </div>
                <div>
                  {c.notes ? (
                    <div>
                      <p style={{
                        fontSize: '0.75rem',
                        color: '#4B5563',
                        lineHeight: 1.5,
                        margin: 0,
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                      }}>
                        {c.notes}
                      </p>
                      {c.notes.length > 80 && (
                        <button
                          onClick={() => {
                            setActiveNote({
                              notes: c.notes,
                              type: c.touchpoint_type?.replace('_', ' ') ?? '—',
                              date: c.completed_at
                                ? new Date(c.completed_at).toLocaleDateString()
                                : c.scheduled_at
                                  ? new Date(c.scheduled_at).toLocaleDateString()
                                  : '—',
                            })
                            window.scrollTo({ top: 0, behavior: 'smooth' })
                          }}
                          style={{
                            fontSize: '0.7rem',
                            color: '#7B4DFF',
                            background: 'none',
                            border: 'none',
                            cursor: 'pointer',
                            padding: '2px 0',
                            fontWeight: 500,
                            textDecoration: 'underline',
                          }}
                        >
                          Read more
                        </button>
                      )}
                    </div>
                  ) : (
                    <span style={{ fontSize: '0.75rem', color: '#9CA3AF' }}>—</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>
      {activeNote && (
        <div
          onClick={() => setActiveNote(null)}
          style={{
            position: 'absolute',
            top: 0, left: 0, right: 0,
            minHeight: '100%',
            background: 'rgba(0,0,0,0.45)',
            display: 'flex', alignItems: 'flex-start',
            justifyContent: 'center', zIndex: 50,
            padding: '80px 24px 24px',
          }}
        >
          <div
            onClick={e => e.stopPropagation()}
            style={{
              background: '#fff',
              borderRadius: 16,
              padding: 28,
              maxWidth: 520,
              width: '100%',
              boxShadow: '0 20px 60px rgba(0,0,0,0.15)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
              <div>
                <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#1F2937', margin: 0 }}>
                  Session Notes
                </h3>
                <p style={{ fontSize: '0.75rem', color: '#9CA3AF', margin: '4px 0 0' }}>
                  {activeNote.type} · {activeNote.date}
                </p>
              </div>
              <button
                onClick={() => setActiveNote(null)}
                style={{
                  background: '#F3F4F6', border: 'none', borderRadius: 8,
                  width: 32, height: 32, cursor: 'pointer',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 16, color: '#6B7280', flexShrink: 0,
                }}
              >
                ✕
              </button>
            </div>
            <div style={{
              background: '#F9FAFB',
              borderRadius: 10,
              padding: 16,
              border: '1px solid #E5E7EB',
            }}>
              <p style={{
                fontSize: '0.875rem',
                color: '#1F2937',
                lineHeight: 1.7,
                margin: 0,
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
              }}>
                {activeNote.notes}
              </p>
            </div>
            <div style={{ marginTop: 16, display: 'flex', justifyContent: 'flex-end' }}>
              <button
                onClick={() => setActiveNote(null)}
                style={{
                  background: '#7B4DFF', color: '#fff',
                  border: 'none', borderRadius: 8,
                  padding: '8px 20px', fontSize: '0.875rem',
                  fontWeight: 500, cursor: 'pointer',
                }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
