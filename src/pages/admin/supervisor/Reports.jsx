import { useState } from "react"
import { useOrgQuery } from "@/hooks/useOrgQuery"
import { supabase } from "@/lib/supabaseClient"
import { useEffect } from "react"
import * as XLSX from "xlsx"

const MODULES = [
  { id: 'aaaaaaaa-0001-0000-0000-000000000000', title: 'Foundations of IDD Support' },
  { id: 'aaaaaaaa-0002-0000-0000-000000000000', title: 'Communication and the HIM Platform' },
  { id: 'aaaaaaaa-0003-0000-0000-000000000000', title: 'Daily Support, Health, and Safety' },
  { id: 'aaaaaaaa-0004-0000-0000-000000000000', title: 'Crisis Prevention and Intervention' },
  { id: 'aaaaaaaa-0005-0000-0000-0000-000000000000', title: 'Documentation and Compliance' },
  { id: 'aaaaaaaa-0006-0000-0000-0000-000000000000', title: 'Professional Identity and Self-Care' },
]

const REPORTS = [
  {
    id: 'compliance',
    title: 'Compliance Report',
    description: 'DSP names, modules completed, completion dates and scores. Required for Medicaid audits.',
    icon: '🏛',
    priority: 'critical',
    badge: 'Audit Ready',
    badgeColor: 'bg-[#ECFDF5] text-[#065F46]',
  },
  {
    id: 'cohort',
    title: 'Cohort Progress Report',
    description: 'Full snapshot of where every DSP is right now across all modules.',
    icon: '👥',
    priority: 'high',
    badge: 'Weekly Use',
    badgeColor: 'bg-[#EDE9FE] text-[#5A2DCC]',
  },
  {
    id: 'at_risk',
    title: 'At-Risk DSP Report',
    description: 'All DSPs who need attention — low scores, no logins, or stalled progress.',
    icon: '⚠️',
    priority: 'high',
    badge: 'Action Required',
    badgeColor: 'bg-[#FEF3C7] text-[#92400E]',
  },
  {
    id: 'assessment',
    title: 'Assessment Report',
    description: 'All attempts, scores, pass/fail per DSP across all modules.',
    icon: '📋',
    priority: 'medium',
    badge: 'Performance',
    badgeColor: 'bg-[#EFF6FF] text-[#1D4ED8]',
  },
  {
    id: 'coach',
    title: 'Coach Activity Report',
    description: 'All coach touchpoints, outcomes and notes across your organization.',
    icon: '🤝',
    priority: 'medium',
    badge: 'Coach Review',
    badgeColor: 'bg-[#F3F4F6] text-[#4B5563]',
  },
]

export default function Reports() {
  const [generating, setGenerating] = useState(null)
  const [lastGenerated, setLastGenerated] = useState({})

  const { data: dsps } = useOrgQuery((from, orgId) =>
    from("dsps")
      .select("id, name, email, status, enrolled_at, org")
      .eq("org", orgId)
  )
  const { data: moduleProgress } = useOrgQuery((from, orgId) =>
    from("dsp_module_progress")
      .select("dsp_id, module_id, status, started_at, completed_at")
  )
  const { data: attempts } = useOrgQuery((from, orgId) =>
    from("attempts")
      .select("id, dsp_id, module_id, attempt_number, score, time_spent_minutes, attempted_at")
      .order("attempted_at", { ascending: false })
  )
  const { data: progressData } = useOrgQuery((from, orgId) =>
    from("dsp_progress")
      .select("dsp_id, current_state, score, program_id, started_at, completed_at")
      .eq("org_id", orgId)
  )
  const [sessions, setSessions] = useState(null)
  useEffect(() => {
    supabase.from("sessions")
      .select("id, dsp_id, login_time, duration_minutes")
      .then(({ data }) => setSessions(data ?? []))
  }, [])
  const [coachData, setCoachData] = useState(null)
  useEffect(() => {
    supabase.from("coach_touchpoints")
      .select("id, dsp_id, touchpoint_type, outcome, notes, scheduled_at, completed_at")
      .then(({ data }) => setCoachData(data ?? []))
  }, [])

  const generateReport = (reportId) => {
    setGenerating(reportId)
    const wb = XLSX.utils.book_new()
    const now = new Date()
    const dateStr = now.toLocaleDateString()
    const timeStr = now.toLocaleTimeString()

    if (reportId === 'compliance') {
      // Cover sheet
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet([
        { '': 'CORNERSTONE COMPLIANCE REPORT' },
        { '': `Generated: ${dateStr} ${timeStr}` },
        { '': `Organization: Acme Care Group` },
        { '': `Total DSPs: ${dsps?.length ?? 0}` },
        { '': `Report Purpose: Medicaid Training Compliance Audit` },
      ]), 'Cover')

      // Main compliance data
      const rows = dsps?.map(dsp => {
        const dspModules = moduleProgress?.filter(m => m.dsp_id === dsp.id) ?? []
        const dspAttempts = attempts?.filter(a => a.dsp_id === dsp.id) ?? []
        const completedModules = dspModules.filter(m => m.status === 'completed')
        const bestScores = {}
        dspAttempts.forEach(a => {
          if (!bestScores[a.module_id] || a.score > bestScores[a.module_id]) {
            bestScores[a.module_id] = a.score
          }
        })
        const totalMinutes = dspAttempts.reduce((s, a) => s + (a.time_spent_minutes ?? 0), 0)
        const lastSession = sessions?.filter(s => s.dsp_id === dsp.id)
          .sort((a, b) => new Date(b.login_time) - new Date(a.login_time))[0]

        const row = {
          'DSP Name':            dsp.name ?? '—',
          'Email':               dsp.email ?? '—',
          'Status':              dsp.status ?? '—',
          'Enrolled Date':       dsp.enrolled_at ? new Date(dsp.enrolled_at).toLocaleDateString() : '—',
          'Modules Completed':   completedModules.length,
          'Total Modules':       MODULES.length,
          'Completion %':        `${Math.round((completedModules.length / MODULES.length) * 100)}%`,
          'Total Training Hours': `${(totalMinutes / 60).toFixed(1)}h`,
          'Last Login':          lastSession?.login_time ? new Date(lastSession.login_time).toLocaleDateString() : '—',
        }
        MODULES.forEach(mod => {
          const modProgress = dspModules.find(m => m.module_id === mod.id)
          row[`${mod.title} - Status`]    = modProgress?.status?.replace('_', ' ') ?? 'not started'
          row[`${mod.title} - Score`]     = bestScores[mod.id] != null ? `${bestScores[mod.id]}%` : '—'
          row[`${mod.title} - Completed`] = modProgress?.completed_at
            ? new Date(modProgress.completed_at).toLocaleDateString() : '—'
        })
        return row
      }) ?? []
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), 'Compliance Data')
    }

    if (reportId === 'cohort') {
      const rows = dsps?.map(dsp => {
        const dspProgress = progressData?.filter(p => p.dsp_id === dsp.id) ?? []
        const dspAttempts = attempts?.filter(a => a.dsp_id === dsp.id) ?? []
        const scores = dspAttempts.filter(a => a.score !== null).map(a => a.score)
        const avgScore = scores.length
          ? Math.round(scores.reduce((s, a) => s + a, 0) / scores.length) : null
        const lastAttempt = dspAttempts[0]
        return {
          'DSP Name':          dsp.name ?? '—',
          'Email':             dsp.email ?? '—',
          'Status':            dsp.status ?? '—',
          'Current State':     dspProgress[0]?.current_state?.replace('_', ' ') ?? 'not started',
          'Avg Score':         avgScore != null ? `${avgScore}%` : '—',
          'Total Attempts':    dspAttempts.length,
          'Last Active':       lastAttempt?.attempted_at
            ? new Date(lastAttempt.attempted_at).toLocaleDateString() : '—',
          'Enrolled':          dsp.enrolled_at
            ? new Date(dsp.enrolled_at).toLocaleDateString() : '—',
        }
      }) ?? []
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), 'Cohort Progress')
    }

    if (reportId === 'at_risk') {
      const now = new Date()
      const rows = dsps?.map(dsp => {
        const risks = []
        const dspSessions = sessions?.filter(s => s.dsp_id === dsp.id)
          .sort((a, b) => new Date(b.login_time) - new Date(a.login_time)) ?? []
        const lastLogin = dspSessions[0]?.login_time ? new Date(dspSessions[0].login_time) : null
        const daysSinceLogin = lastLogin
          ? Math.floor((now - lastLogin) / (1000 * 60 * 60 * 24)) : null
        if (daysSinceLogin !== null && daysSinceLogin >= 7) risks.push('No login 7+ days')
        else if (daysSinceLogin !== null && daysSinceLogin >= 5) risks.push('No login 5+ days')

        const dspAttempts = attempts?.filter(a => a.dsp_id === dsp.id) ?? []
        const latestAttempt = dspAttempts[0]
        if (latestAttempt?.score !== null && latestAttempt?.score < 70) risks.push('Score below 70')

        const attemptsByModule = {}
        dspAttempts.forEach(a => {
          if (!attemptsByModule[a.module_id]) attemptsByModule[a.module_id] = []
          attemptsByModule[a.module_id].push(a)
        })
        const hasMultipleFails = Object.values(attemptsByModule).some(
          arr => arr.filter(a => a.score !== null && a.score < 80).length >= 2
        )
        if (hasMultipleFails) risks.push('Failed same module 2+ times')

        if (risks.length === 0) return null
        return {
          'DSP Name':       dsp.name ?? '—',
          'Email':          dsp.email ?? '—',
          'Risk Reasons':   risks.join(', '),
          'Latest Score':   latestAttempt?.score != null ? `${latestAttempt.score}%` : '—',
          'Last Login':     lastLogin ? lastLogin.toLocaleDateString() : '—',
          'Days Since Login': daysSinceLogin ?? '—',
        }
      }).filter(Boolean) ?? []
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(
        rows.length ? rows : [{ 'Message': 'No at-risk DSPs found' }]
      ), 'At-Risk DSPs')
    }

    if (reportId === 'assessment') {
      const rows = attempts?.map(a => {
        const dsp = dsps?.find(d => d.id === a.dsp_id)
        const mod = MODULES.find(m => m.id === a.module_id)
        return {
          'DSP Name':         dsp?.name ?? '—',
          'Email':            dsp?.email ?? '—',
          'Module':           mod?.title ?? '—',
          'Attempt #':        a.attempt_number ?? '—',
          'Score':            a.score != null ? `${a.score}%` : '—',
          'Result':           a.score != null ? (a.score >= 80 ? 'Passed' : 'Failed') : '—',
          'Time Spent (min)': a.time_spent_minutes ?? '—',
          'Date':             a.attempted_at
            ? new Date(a.attempted_at).toLocaleDateString() : '—',
        }
      }) ?? []
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), 'Assessment Results')
    }

    if (reportId === 'coach') {
      const rows = coachData?.map(c => {
        const dsp = dsps?.find(d => d.id === c.dsp_id)
        return {
          'DSP Name':    dsp?.name ?? '—',
          'Email':       dsp?.email ?? '—',
          'Type':        c.touchpoint_type?.replace('_', ' ') ?? '—',
          'Scheduled':   c.scheduled_at
            ? new Date(c.scheduled_at).toLocaleDateString() : '—',
          'Completed':   c.completed_at
            ? new Date(c.completed_at).toLocaleDateString() : '—',
          'Outcome':     c.outcome ?? 'pending',
          'Notes':       c.notes ?? '—',
        }
      }) ?? []
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(
        rows.length ? rows : [{ 'Message': 'No coach activity recorded' }]
      ), 'Coach Activity')
    }

    const report = REPORTS.find(r => r.id === reportId)
    XLSX.writeFile(wb, `VantageIDD_${report.title.replace(/ /g, '_')}_${dateStr.replace(/\//g, '-')}.xlsx`)

    setLastGenerated(prev => ({ ...prev, [reportId]: new Date().toLocaleString() }))
    setGenerating(null)
  }

  return (
    <section className="min-h-screen bg-[#F5F3FF] p-6">
      <div className="flex flex-col gap-6">

        {/* HEADER */}
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-6
          shadow-[0_1px_3px_rgba(0,0,0,0.06)]">
          <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: '#1F2937', margin: 0 }}>
            Reports
          </h1>
          <p style={{ fontSize: '0.875rem', color: '#6B7280', marginTop: 4 }}>
            Generate and download reports for compliance, performance and DSP progress
          </p>
        </div>

        {/* COMPLIANCE REPORT — featured */}
        <div className="rounded-xl border-2 border-[#7B4DFF] bg-white p-6
          shadow-[0_4px_12px_rgba(123,77,255,0.15)]">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center 
                rounded-xl bg-[#EDE9FE] text-2xl">
                🏛
              </div>
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <h2 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#1F2937', margin: 0 }}>
                    Compliance Report
                  </h2>
                  <span className="rounded-full bg-[#ECFDF5] px-2 py-0.5 
                    text-xs font-medium text-[#065F46]">
                    Audit Ready
                  </span>
                  <span className="rounded-full bg-[#EDE9FE] px-2 py-0.5 
                    text-xs font-medium text-[#5A2DCC]">
                    Most Important
                  </span>
                </div>
                <p style={{ fontSize: '0.875rem', color: '#6B7280', margin: 0 }}>
                  DSP names, modules completed, completion dates and scores.
                  Required for Medicaid audits. Includes full per-module breakdown.
                </p>
                {lastGenerated['compliance'] && (
                  <p style={{ fontSize: '0.75rem', color: '#9CA3AF', marginTop: 6 }}>
                    Last generated: {lastGenerated['compliance']}
                  </p>
                )}
              </div>
            </div>
            <button
              onClick={() => generateReport('compliance')}
              disabled={generating === 'compliance'}
              className="flex flex-shrink-0 items-center gap-2 rounded-lg 
              bg-[#7B4DFF] px-5 py-2.5 text-sm font-medium text-white 
              hover:bg-[#5A2DCC] transition-colors disabled:opacity-50"
            >
              {generating === 'compliance' ? (
                <>
                  <svg className="animate-spin" width="14" height="14" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="white" strokeWidth="4"/>
                    <path className="opacity-75" fill="white" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
                  </svg>
                  Generating...
                </>
              ) : (
                <>
                  <svg width="14" height="14" fill="none" viewBox="0 0 24 24" 
                    stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" 
                      d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                  </svg>
                  Download Excel
                </>
              )}
            </button>
          </div>

          {/* What's included */}
          <div className="mt-4 grid grid-cols-2 gap-2 md:grid-cols-4">
            {[
              'DSP names and emails',
              'Enrollment dates',
              'Module completion status',
              'Best score per module',
              'Completion dates',
              'Total training hours',
              'Last login date',
              'Overall completion %',
            ].map(item => (
              <div key={item} className="flex items-center gap-2 text-xs text-[#6B7280]">
                <svg width="12" height="12" fill="none" viewBox="0 0 24 24" 
                  stroke="#10B981" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
                {item}
              </div>
            ))}
          </div>
        </div>

        {/* OTHER REPORTS */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {REPORTS.filter(r => r.id !== 'compliance').map(report => (
            <div key={report.id}
              className="rounded-xl border border-[#E5E7EB] bg-white p-5
              shadow-[0_1px_3px_rgba(0,0,0,0.06)]">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center 
                    rounded-xl bg-[#F9FAFB] text-xl border border-[#E5E7EB]">
                    {report.icon}
                  </div>
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <h3 style={{ fontSize: '0.9rem', fontWeight: 600, color: '#1F2937', margin: 0 }}>
                        {report.title}
                      </h3>
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${report.badgeColor}`}>
                        {report.badge}
                      </span>
                    </div>
                    <p style={{ fontSize: '0.8rem', color: '#6B7280', margin: 0 }}>
                      {report.description}
                    </p>
                    {lastGenerated[report.id] && (
                      <p style={{ fontSize: '0.7rem', color: '#9CA3AF', marginTop: 4 }}>
                        Last generated: {lastGenerated[report.id]}
                      </p>
                    )}
                  </div>
                </div>
              </div>
              <div className="mt-4 flex justify-end">
                <button
                  onClick={() => generateReport(report.id)}
                  disabled={generating === report.id}
                  className="flex items-center gap-2 rounded-lg border border-[#E5E7EB]
                  bg-white px-4 py-2 text-xs font-medium text-[#1F2937]
                  hover:bg-[#F9FAFB] hover:border-[#7B4DFF] hover:text-[#7B4DFF]
                  transition-colors disabled:opacity-50"
                >
                  {generating === report.id ? (
                    <>
                      <svg className="animate-spin" width="12" height="12" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
                      </svg>
                      Generating...
                    </>
                  ) : (
                    <>
                      <svg width="12" height="12" fill="none" viewBox="0 0 24 24" 
                        stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" 
                          d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                      </svg>
                      Download Excel
                    </>
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>

      </div>
    </section>
  )
}
