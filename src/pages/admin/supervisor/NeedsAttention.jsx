import { useState, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import { useOrgQuery } from "@/hooks/useOrgQuery"
import { supabase } from "@/lib/supabaseClient"

const MODULES = [
  { id: 'aaaaaaaa-0001-0000-0000-000000000000', title: 'Foundations of IDD Support' },
  { id: 'aaaaaaaa-0002-0000-0000-000000000000', title: 'Communication and the HIM Platform' },
  { id: 'aaaaaaaa-0003-0000-0000-000000000000', title: 'Daily Support, Health, and Safety' },
  { id: 'aaaaaaaa-0004-0000-0000-000000000000', title: 'Crisis Prevention and Intervention' },
  { id: 'aaaaaaaa-0005-0000-0000-0000-000000000000', title: 'Documentation and Compliance' },
  { id: 'aaaaaaaa-0006-0000-0000-0000-000000000000', title: 'Professional Identity and Self-Care' },
]

const RISK_CONFIG = {
  no_login_5_days: {
    label: 'No login 5+ days',
    color: 'bg-[#FEF3C7] text-[#92400E]',
    priority: 'medium',
  },
  no_login_7_days: {
    label: 'No login 7+ days',
    color: 'bg-[#FEE2E2] text-[#991B1B]',
    priority: 'high',
  },
  failed_multiple: {
    label: 'Failed 2+ times',
    color: 'bg-[#FEE2E2] text-[#991B1B]',
    priority: 'high',
  },
  low_score: {
    label: 'Follow-up Recommended',
    color: 'bg-[#FEF3C7] text-[#92400E]',
    priority: 'medium',
  },
  declining_score: {
    label: 'Score declining',
    color: 'bg-[#FEF3C7] text-[#92400E]',
    priority: 'medium',
  },
  not_started: {
    label: 'Not started 14+ days',
    color: 'bg-[#FEE2E2] text-[#991B1B]',
    priority: 'high',
  },
  stalled: {
    label: 'Stalled 10+ days',
    color: 'bg-[#FEF3C7] text-[#92400E]',
    priority: 'medium',
  },
  day7_overdue: {
    label: 'Day 7 check-in overdue',
    color: 'bg-[#FEF3C7] text-[#92400E]',
    priority: 'medium',
  },
}

const PRIORITY_ORDER = { high: 0, medium: 1, low: 2 }

export default function NeedsAttention() {
  const navigate = useNavigate()
  const [filterPriority, setFilterPriority] = useState("all")
  const [filterReason, setFilterReason]     = useState("all")

  const { data: dsps } = useOrgQuery((from, orgId) =>
    from("dsps")
      .select("id, name, email, status, enrolled_at")
      .eq("org", orgId)
  )

  const { data: attempts } = useOrgQuery((from, orgId) =>
    from("attempts")
      .select("id, dsp_id, module_id, attempt_number, score, attempted_at")
      .order("attempted_at", { ascending: false })
  )

  const { data: moduleProgress } = useOrgQuery((from, orgId) =>
    from("dsp_module_progress")
      .select("id, dsp_id, module_id, status, started_at")
  )

  const [sessions, setSessions] = useState(null)
  useEffect(() => {
    supabase
      .from("sessions")
      .select("id, dsp_id, login_time")
      .order("login_time", { ascending: false })
      .then(({ data }) => setSessions(data ?? []))
  }, [])

  const [coachData, setCoachData] = useState(null)
  useEffect(() => {
    supabase
      .from("coach_touchpoints")
      .select("id, dsp_id, touchpoint_type, outcome, scheduled_at, created_at")
      .then(({ data }) => setCoachData(data ?? []))
  }, [])

  const now = new Date()

  const dspRisks = dsps?.map(dsp => {
    const risks = []

    // Last login
    const dspSessions = sessions?.filter(s => s.dsp_id === dsp.id) ?? []
    const lastSession = dspSessions[0]
    const lastLoginDate = lastSession?.login_time ? new Date(lastSession.login_time) : null
    const daysSinceLogin = lastLoginDate
      ? Math.floor((now - lastLoginDate) / (1000 * 60 * 60 * 24))
      : null

    if (daysSinceLogin !== null && daysSinceLogin >= 7) {
      risks.push({ ...RISK_CONFIG.no_login_7_days, key: 'no_login_7_days', detail: `${daysSinceLogin} days ago` })
    } else if (daysSinceLogin !== null && daysSinceLogin >= 5) {
      risks.push({ ...RISK_CONFIG.no_login_5_days, key: 'no_login_5_days', detail: `${daysSinceLogin} days ago` })
    }

    // Attempts analysis
    const dspAttempts = attempts?.filter(a => a.dsp_id === dsp.id) ?? []

    // Failed multiple times on same module
    const attemptsByModule = {}
    dspAttempts.forEach(a => {
      if (!attemptsByModule[a.module_id]) attemptsByModule[a.module_id] = []
      attemptsByModule[a.module_id].push(a)
    })
    const hasMultipleFails = Object.values(attemptsByModule).some(
      modAttempts => modAttempts.filter(a => a.score !== null && a.score < 80).length >= 2
    )
    if (hasMultipleFails) {
      risks.push({ ...RISK_CONFIG.failed_multiple, key: 'failed_multiple', detail: 'Same module' })
    }

    // Low score on latest attempt
    const latestAttempt = dspAttempts[0]
    if (latestAttempt?.score !== null && latestAttempt?.score < 70) {
      risks.push({ ...RISK_CONFIG.low_score, key: 'low_score', detail: `Latest: ${latestAttempt.score}%` })
    }

    // Declining score trend
    if (dspAttempts.length >= 3) {
      const recent = dspAttempts.slice(0, 3).map(a => a.score ?? 0)
      if (recent[0] < recent[1] && recent[1] < recent[2]) {
        risks.push({ ...RISK_CONFIG.declining_score, key: 'declining_score', detail: `${recent[2]}% → ${recent[1]}% → ${recent[0]}%` })
      }
    }

    // Not started after 14+ days
    const enrolledAt = dsp.enrolled_at ? new Date(dsp.enrolled_at) : null
    const daysSinceEnrollment = enrolledAt
      ? Math.floor((now - enrolledAt) / (1000 * 60 * 60 * 24))
      : null
    const dspModuleProgress = moduleProgress?.filter(m => m.dsp_id === dsp.id) ?? []
    const hasStarted = dspModuleProgress.some(m => m.status !== 'not_started')
    if (daysSinceEnrollment !== null && daysSinceEnrollment >= 14 && !hasStarted) {
      risks.push({ ...RISK_CONFIG.not_started, key: 'not_started', detail: `Enrolled ${daysSinceEnrollment} days ago` })
    }

    // Stalled — in_progress module with no attempt in 10+ days
    const inProgressModules = dspModuleProgress.filter(m => m.status === 'in_progress')
    inProgressModules.forEach(mod => {
      const modAttempts = dspAttempts.filter(a => a.module_id === mod.module_id)
      const lastAttempt = modAttempts[0]
      const lastAttemptDate = lastAttempt?.attempted_at ? new Date(lastAttempt.attempted_at) : null
      const startedAt = mod.started_at ? new Date(mod.started_at) : null
      const referenceDate = lastAttemptDate ?? startedAt
      if (referenceDate) {
        const daysSince = Math.floor((now - referenceDate) / (1000 * 60 * 60 * 24))
        if (daysSince >= 10) {
          const modTitle = MODULES.find(m => m.id === mod.module_id)?.title ?? 'module'
          risks.push({ ...RISK_CONFIG.stalled, key: 'stalled', detail: `${daysSince} days on ${modTitle}` })
        }
      }
    })

    const dspCoach = coachData?.filter(c => c.dsp_id === dsp.id) ?? []
    // Day 7 check-in overdue
    const hasDay7 = dspCoach.some(c => c.touchpoint_type === 'day7_checkin')
    if (daysSinceEnrollment !== null && daysSinceEnrollment >= 8 && !hasDay7) {
      risks.push({ ...RISK_CONFIG.day7_overdue, key: 'day7_overdue', detail: `Day ${daysSinceEnrollment} since enrollment` })
    }

    // Calculate highest priority
    const highestPriority = risks.length
      ? risks.sort((a, b) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority])[0].priority
      : null

    // Last active
    const lastActive = lastLoginDate
      ? lastLoginDate.toLocaleDateString()
      : latestAttempt?.attempted_at
        ? new Date(latestAttempt.attempted_at).toLocaleDateString()
        : '—'

    // Latest score
    const latestScore = latestAttempt?.score ?? null

    return {
      ...dsp,
      risks,
      highestPriority,
      lastActive,
      latestScore,
      daysSinceLogin,
      daysEnrolled: daysSinceEnrollment,
    }
  }).filter(d => d.risks.length > 0)
    .sort((a, b) => 
      PRIORITY_ORDER[a.highestPriority] - PRIORITY_ORDER[b.highestPriority]
    ) ?? []

  // Filter
  const filtered = dspRisks.filter(d => {
    const matchesPriority =
      filterPriority === "all" || d.highestPriority === filterPriority
    const matchesReason =
      filterReason === "all" || d.risks.some(r => r.key === filterReason)
    return matchesPriority && matchesReason
  })

  const highCount   = dspRisks.filter(d => d.highestPriority === 'high').length
  const mediumCount = dspRisks.filter(d => d.highestPriority === 'medium').length

  return (
    <section className="min-h-screen bg-[#F5F3FF] p-6">
      <div className="flex flex-col gap-6">

        {/* HEADER */}
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-6
          shadow-[0_1px_3px_rgba(0,0,0,0.06)]">
          <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: '#1F2937', margin: 0 }}>
            Needs Attention
          </h1>
          <p style={{ fontSize: '0.875rem', color: '#6B7280', marginTop: 4 }}>
            DSPs who require immediate supervisor or coach action
          </p>
        </div>

        {/* SUMMARY CARDS */}
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {[
            { label: 'Total Flagged',  value: dspRisks.length, color: 'text-[#7B4DFF]' },
            { label: 'High Priority',  value: highCount,        color: 'text-[#EF4444]' },
            { label: 'Medium Priority', value: mediumCount,     color: 'text-[#D97706]' },
          ].map(card => (
            <div key={card.label}
              className="rounded-xl border border-dashed border-[#E5E7EB] 
              bg-white p-4 shadow-[0_1px_3px_rgba(0,0,0,0.06)]">
              <p className="text-[11px] uppercase tracking-wide text-[#6B7280]">
                {card.label}
              </p>
              <p className={`mt-2 text-2xl font-bold ${card.color}`}>
                {card.value}
              </p>
            </div>
          ))}
        </div>

        {/* FILTERS */}
        <div className="rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-4">
          <div className="flex flex-wrap items-center gap-6">

            <div className="flex flex-col gap-1.5">
              <span className="text-[11px] font-medium uppercase tracking-wide text-[#9CA3AF]">
                Priority
              </span>
              <div className="flex gap-1.5">
                {[
                  { value: "all",    label: "All" },
                  { value: "high",   label: "High" },
                  { value: "medium", label: "Medium" },
                ].map(opt => (
                  <button key={opt.value}
                    onClick={() => setFilterPriority(opt.value)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
                      filterPriority === opt.value
                        ? "bg-[#7B4DFF] text-white shadow-sm"
                        : "border border-[#E5E7EB] bg-white text-[#6B7280] hover:border-[#7B4DFF] hover:text-[#7B4DFF]"
                    }`}>
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="h-10 w-px bg-[#E5E7EB]" />

            <div className="flex flex-col gap-1.5">
              <span className="text-[11px] font-medium uppercase tracking-wide text-[#9CA3AF]">
                Reason
              </span>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { value: "all",                label: "All" },
                  { value: "no_login_7_days",    label: "No Login 7+ days" },
                  { value: "no_login_5_days",    label: "No Login 5+ days" },
                  { value: "failed_multiple",    label: "Failed 2+ times" },
                  { value: "low_score",          label: "Low Score" },
                  { value: "not_started",        label: "Not Started" },
                  { value: "day7_overdue",       label: "Day 7 Overdue" },
                ].map(opt => (
                  <button key={opt.value}
                    onClick={() => setFilterReason(opt.value)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
                      filterReason === opt.value
                        ? "bg-[#7B4DFF] text-white shadow-sm"
                        : "border border-[#E5E7EB] bg-white text-[#6B7280] hover:border-[#7B4DFF] hover:text-[#7B4DFF]"
                    }`}>
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {(filterPriority !== "all" || filterReason !== "all") && (
              <>
                <div className="h-10 w-px bg-[#E5E7EB]" />
                <button
                  onClick={() => { setFilterPriority("all"); setFilterReason("all") }}
                  className="rounded-lg border border-[#FEE2E2] bg-white px-3 py-1.5 
                  text-xs font-medium text-[#EF4444] hover:bg-[#FEF2F2] transition-all">
                  Clear filters
                </button>
              </>
            )}
          </div>
          <p className="mt-3 text-xs text-[#9CA3AF]">
            Showing {filtered.length} of {dspRisks.length} flagged DSPs
          </p>
        </div>

        {/* DSP CARDS */}
        {!filtered.length ? (
          <div className="rounded-xl border border-[#E5E7EB] bg-white p-12 
            text-center shadow-[0_1px_3px_rgba(0,0,0,0.06)]">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center 
              rounded-full bg-[#ECFDF5]">
              <svg width="24" height="24" fill="none" viewBox="0 0 24 24" 
                stroke="#10B981" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" 
                  d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <p style={{ fontSize: '0.875rem', fontWeight: 600, color: '#1F2937', margin: 0 }}>
              No DSPs need attention right now
            </p>
            <p style={{ fontSize: '0.75rem', color: '#9CA3AF', marginTop: 4 }}>
              All DSPs are on track
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {filtered.map(dsp => (
              <div key={dsp.id}
                className="rounded-xl border border-[#E5E7EB] bg-white p-5 
                shadow-[0_1px_3px_rgba(0,0,0,0.06)]">
                <div className="flex items-start justify-between gap-4">

                  {/* Left: DSP info */}
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 flex-shrink-0 items-center 
                      justify-center rounded-full bg-[#FEE2E2] text-sm 
                      font-bold text-[#991B1B]">
                      {dsp.name?.split(' ').map(n => n[0]).join('') ?? '?'}
                    </div>
                    <div>
                      <button
                        onClick={() => navigate(`/admin/supervisor/dsp/${dsp.id}`)}
                        style={{ fontSize: '0.9rem', fontWeight: 600, color: '#7B4DFF', 
                          textDecoration: 'none', background: 'none', border: 'none', 
                          cursor: 'pointer', padding: 0 }}
                        className="hover:underline"
                      >
                        {dsp.name}
                      </button>
                      <p style={{ fontSize: '0.75rem', color: '#6B7280', margin: 0 }}>
                        {dsp.email}
                      </p>
                    </div>
                  </div>

                  {/* Right: priority badge + stats */}
                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <p style={{ fontSize: '0.75rem', color: '#9CA3AF', margin: 0 }}>
                        Last active
                      </p>
                      <p style={{ fontSize: '0.8rem', fontWeight: 500, color: '#1F2937', margin: 0 }}>
                        {dsp.lastActive}
                      </p>
                    </div>
                    {dsp.latestScore !== null && (
                      <div className="text-right">
                        <p style={{ fontSize: '0.75rem', color: '#9CA3AF', margin: 0 }}>
                          Latest score
                        </p>
                        <p style={{ fontSize: '0.8rem', fontWeight: 500, margin: 0,
                          color: dsp.latestScore >= 80 ? '#10B981' 
                            : dsp.latestScore >= 70 ? '#7B4DFF' : '#EF4444' }}>
                          {dsp.latestScore}%
                        </p>
                      </div>
                    )}
                    <span className={`rounded-full px-3 py-1 text-xs font-medium ${
                      dsp.highestPriority === 'high'
                        ? 'bg-[#FEE2E2] text-[#991B1B]'
                        : 'bg-[#FEF3C7] text-[#92400E]'
                    }`}>
                      {dsp.highestPriority === 'high' ? 'High Priority' : 'Medium Priority'}
                    </span>
                  </div>
                </div>

                {/* Risk badges */}
                <div className="mt-4 flex flex-wrap gap-2">
                  {dsp.risks.map((risk, i) => (
                    <div key={i}
                      className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 
                      text-xs font-medium ${risk.color}`}>
                      <span>{risk.label}</span>
                      {risk.detail && (
                        <span className="opacity-70">· {risk.detail}</span>
                      )}
                    </div>
                  ))}
                </div>

                {/* Action button */}
                <div className="mt-4 flex justify-end">
                  <button
                    onClick={() => navigate(`/admin/supervisor/dsp/${dsp.id}`)}
                    className="rounded-lg border border-[#7B4DFF] px-4 py-2 
                    text-xs font-medium text-[#7B4DFF] hover:bg-[#EDE9FE] 
                    transition-colors"
                  >
                    View Full Profile →
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

      </div>
    </section>
  )
}
