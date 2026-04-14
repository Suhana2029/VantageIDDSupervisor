import { useEffect, useRef } from "react"
import { useOrgQuery } from "@/hooks/useOrgQuery"
import { supabase } from "@/lib/supabaseClient"
import { useState } from "react"
import * as XLSX from "xlsx"

const MODULES = [
  { id: 'aaaaaaaa-0001-0000-0000-000000000000', title: 'Foundations of IDD Support',          shortTitle: 'Module 1' },
  { id: 'aaaaaaaa-0002-0000-0000-000000000000', title: 'Communication and the HIM Platform',  shortTitle: 'Module 2' },
  { id: 'aaaaaaaa-0003-0000-0000-000000000000', title: 'Daily Support, Health, and Safety',   shortTitle: 'Module 3' },
  { id: 'aaaaaaaa-0004-0000-0000-000000000000', title: 'Crisis Prevention and Intervention',  shortTitle: 'Module 4' },
  { id: 'aaaaaaaa-0005-0000-0000-0000-000000000000', title: 'Documentation and Compliance',       shortTitle: 'Module 5' },
  { id: 'aaaaaaaa-0006-0000-0000-0000-000000000000', title: 'Professional Identity and Self-Care', shortTitle: 'Module 6' },
]

function HorizontalBar({ value, max, color, height = 24 }) {
  const pct = max > 0 ? Math.round((value / max) * 100) : 0
  return (
    <div style={{ position: 'relative', height, background: '#F3F4F6', borderRadius: 6, overflow: 'hidden', width: '100%' }}>
      <div style={{
        position: 'absolute', left: 0, top: 0, height: '100%',
        width: `${pct}%`, background: color,
        borderRadius: 6, transition: 'width 0.6s ease'
      }} />
      <span style={{
        position: 'absolute', right: 8, top: '50%',
        transform: 'translateY(-50%)',
        fontSize: 11, fontWeight: 600,
        color: pct > 60 ? '#fff' : '#6B7280'
      }}>
        {value}
      </span>
    </div>
  )
}

function DonutChart({ percentage, color, size = 120 }) {
  const radius = 45
  const circumference = 2 * Math.PI * radius
  const strokeDashoffset = circumference - (percentage / 100) * circumference

  return (
    <svg width={size} height={size} viewBox="0 0 100 100">
      <circle cx="50" cy="50" r={radius} fill="none" stroke="#F3F4F6" strokeWidth="10" />
      <circle
        cx="50" cy="50" r={radius} fill="none"
        stroke={color} strokeWidth="10"
        strokeDasharray={circumference}
        strokeDashoffset={strokeDashoffset}
        strokeLinecap="round"
        transform="rotate(-90 50 50)"
        style={{ transition: 'stroke-dashoffset 0.8s ease' }}
      />
      <text x="50" y="50" textAnchor="middle" dominantBaseline="middle"
        style={{ fontSize: 18, fontWeight: 700, fill: '#1F2937' }}>
        {percentage}%
      </text>
    </svg>
  )
}

function ScoreBar({ score }) {
  const color = score >= 80 ? '#10B981' : score >= 70 ? '#7B4DFF' : '#EF4444'
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <div style={{ flex: 1, height: 8, background: '#F3F4F6', borderRadius: 4, overflow: 'hidden' }}>
        <div style={{ width: `${score}%`, height: '100%', background: color, borderRadius: 4, transition: 'width 0.6s ease' }} />
      </div>
      <span style={{ fontSize: 12, fontWeight: 600, color, minWidth: 36 }}>{score}%</span>
    </div>
  )
}

export default function Analytics() {
  const { data: dsps } = useOrgQuery((from, orgId) =>
    from("dsps").select("id, name, email, status, enrolled_at").eq("org", orgId)
  )
  const { data: attempts } = useOrgQuery((from, orgId) =>
    from("attempts").select("id, dsp_id, module_id, attempt_number, score, time_spent_minutes, attempted_at").order("attempted_at", { ascending: true })
  )
  const { data: moduleProgress } = useOrgQuery((from, orgId) =>
    from("dsp_module_progress").select("dsp_id, module_id, status, started_at, completed_at")
  )
  const { data: progressData } = useOrgQuery((from, orgId) =>
    from("dsp_progress").select("dsp_id, current_state, score, program_id").eq("org_id", orgId)
  )
  const [sessions, setSessions] = useState(null)
  useEffect(() => {
    supabase.from("sessions").select("id, dsp_id, login_time, duration_minutes")
      .then(({ data }) => setSessions(data ?? []))
  }, [])
  const [coachData, setCoachData] = useState(null)
  useEffect(() => {
    supabase.from("coach_touchpoints").select("id, dsp_id, touchpoint_type, outcome, completed_at")
      .then(({ data }) => setCoachData(data ?? []))
  }, [])

  const totalDSPs     = dsps?.length ?? 0
  const activeDSPs    = dsps?.filter(d => d.status === 'active').length ?? 0
  const allScores     = attempts?.filter(a => a.score !== null).map(a => a.score) ?? []
  const avgScore      = allScores.length ? Math.round(allScores.reduce((s, a) => s + a, 0) / allScores.length) : 0
  const passRate      = allScores.length ? Math.round((allScores.filter(s => s >= 80).length / allScores.length) * 100) : 0
  const completedAll  = progressData?.filter(p => p.current_state === 'completed').length ?? 0
  const completionRate = totalDSPs > 0 ? Math.round((completedAll / totalDSPs) * 100) : 0
  const totalSessions = sessions?.length ?? 0
  const avgSessionMin = sessions?.length
    ? Math.round(sessions.reduce((s, a) => s + (a.duration_minutes ?? 0), 0) / sessions.length)
    : 0
  const totalHours    = Math.round((attempts?.reduce((s, a) => s + (a.time_spent_minutes ?? 0), 0) ?? 0) / 60)
  const totalCoach    = coachData?.filter(c => c.outcome === 'completed').length ?? 0

  // Module stats
  const moduleStats = MODULES.map(mod => {
    const modProgress = moduleProgress?.filter(m => m.module_id === mod.id) ?? []
    const completed   = modProgress.filter(m => m.status === 'completed').length
    const inProgress  = modProgress.filter(m => m.status === 'in_progress').length
    const modAttempts = attempts?.filter(a => a.module_id === mod.id) ?? []
    const modScores   = modAttempts.filter(a => a.score !== null).map(a => a.score)
    const modAvgScore = modScores.length ? Math.round(modScores.reduce((s, a) => s + a, 0) / modScores.length) : 0
    const modPassRate = modScores.length ? Math.round((modScores.filter(s => s >= 80).length / modScores.length) * 100) : 0
    return { ...mod, completed, inProgress, modAvgScore, modPassRate, attemptCount: modAttempts.length }
  })

  // Score distribution
  const scoreBuckets = [
    { label: '90-100%', count: allScores.filter(s => s >= 90).length,           color: '#10B981' },
    { label: '80-89%',  count: allScores.filter(s => s >= 80 && s < 90).length, color: '#7B4DFF' },
    { label: '70-79%',  count: allScores.filter(s => s >= 70 && s < 80).length, color: '#3B82F6' },
    { label: '60-69%',  count: allScores.filter(s => s >= 60 && s < 70).length, color: '#F59E0B' },
    { label: 'Below 60', count: allScores.filter(s => s < 60).length,           color: '#EF4444' },
  ]
  const maxBucket = Math.max(...scoreBuckets.map(b => b.count), 1)

  // Top performers
  const dspScores = dsps?.map(dsp => {
    const dspAttempts = attempts?.filter(a => a.dsp_id === dsp.id && a.score !== null) ?? []
    const avg = dspAttempts.length
      ? Math.round(dspAttempts.reduce((s, a) => s + a.score, 0) / dspAttempts.length)
      : null
    return { ...dsp, avgScore: avg, attemptCount: dspAttempts.length }
  }).filter(d => d.avgScore !== null)
    .sort((a, b) => b.avgScore - a.avgScore) ?? []

  const handleExport = () => {
    const wb = XLSX.utils.book_new()

    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet([
      { 'Total DSPs': totalDSPs, 'Active DSPs': activeDSPs, 'Avg Score': `${avgScore}%`,
        'Pass Rate': `${passRate}%`, 'Completion Rate': `${completionRate}%`,
        'Total Sessions': totalSessions, 'Avg Session Duration': `${avgSessionMin}m`,
        'Total Training Hours': `${totalHours}h`, 'Coach Sessions Completed': totalCoach }
    ]), 'Overview')

    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(
      moduleStats.map(m => ({
        Module: m.title, Completed: m.completed, 'In Progress': m.inProgress,
        'Avg Score': `${m.modAvgScore}%`, 'Pass Rate': `${m.modPassRate}%`,
        'Total Attempts': m.attemptCount
      }))
    ), 'Module Stats')

    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(
      dspScores.map(d => ({
        Name: d.name, Email: d.email, 'Avg Score': `${d.avgScore}%`,
        'Total Attempts': d.attemptCount
      }))
    ), 'DSP Performance')

    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(
      scoreBuckets.map(b => ({ 'Score Range': b.label, Count: b.count }))
    ), 'Score Distribution')

    XLSX.writeFile(wb, `VantageIDD_Analytics_${new Date().toLocaleDateString()}.xlsx`)
  }

  const card = (label, value, color = '#7B4DFF') => (
    <div key={label} className="rounded-xl border border-dashed border-[#E5E7EB] bg-white p-4 shadow-[0_1px_3px_rgba(0,0,0,0.06)]">
      <p className="text-[11px] uppercase tracking-wide text-[#6B7280]">{label}</p>
      <p style={{ fontSize: '1.5rem', fontWeight: 700, color, margin: '8px 0 0' }}>{value}</p>
    </div>
  )

  return (
    <section className="min-h-screen bg-[#F5F3FF] p-6">
      <div className="flex flex-col gap-6">

        {/* HEADER */}
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-6 shadow-[0_1px_3px_rgba(0,0,0,0.06)]">
          <div className="flex items-center justify-between">
            <div>
              <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: '#1F2937', margin: 0 }}>
                Analytics
              </h1>
              <p style={{ fontSize: '0.875rem', color: '#6B7280', marginTop: 4 }}>
                Performance overview for your organization
              </p>
            </div>
            <button
              onClick={handleExport}
              className="flex items-center gap-2 rounded-lg border border-[#E5E7EB] 
              bg-white px-4 py-2 text-sm font-medium text-[#1F2937] 
              shadow-[0_1px_3px_rgba(0,0,0,0.06)] hover:bg-[#F9FAFB] transition-colors"
            >
              <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
              Download Report
            </button>
          </div>
        </div>

        {/* KPI CARDS */}
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {card('Total DSPs', totalDSPs)}
          {card('Avg Score', `${avgScore}%`, avgScore >= 80 ? '#10B981' : avgScore >= 70 ? '#7B4DFF' : '#EF4444')}
          {card('Pass Rate', `${passRate}%`, passRate >= 80 ? '#10B981' : passRate >= 70 ? '#7B4DFF' : '#EF4444')}
          {card('Completion Rate', `${completionRate}%`, '#3B82F6')}
          {card('Total Sessions', totalSessions)}
          {card('Avg Session', `${avgSessionMin}m`)}
          {card('Training Hours', `${totalHours}h`)}
          {card('Coach Sessions', totalCoach, '#10B981')}
        </div>

        {/* ROW 1: Completion donut + Score distribution */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">

          {/* Completion overview */}
          <div className="rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-[0_1px_3px_rgba(0,0,0,0.06)]">
            <h2 style={{ fontSize: '1rem', fontWeight: 600, color: '#1F2937', margin: '0 0 16px' }}>
              Overall completion
            </h2>
            <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
              <DonutChart percentage={completionRate} color="#7B4DFF" size={120} />
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 12 }}>
                {[
                  { label: 'Completed',   value: progressData?.filter(p => p.current_state === 'completed').length ?? 0,   color: '#10B981' },
                  { label: 'In Progress', value: progressData?.filter(p => p.current_state === 'in_progress').length ?? 0, color: '#7B4DFF' },
                  { label: 'Not Started', value: progressData?.filter(p => p.current_state === 'not_started').length ?? 0, color: '#9CA3AF' },
                ].map(item => (
                  <div key={item.label} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ width: 10, height: 10, borderRadius: '50%', background: item.color, flexShrink: 0 }} />
                    <span style={{ fontSize: 13, color: '#6B7280', flex: 1 }}>{item.label}</span>
                    <span style={{ fontSize: 13, fontWeight: 600, color: '#1F2937' }}>{item.value}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Score distribution */}
          <div className="rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-[0_1px_3px_rgba(0,0,0,0.06)]">
            <h2 style={{ fontSize: '1rem', fontWeight: 600, color: '#1F2937', margin: '0 0 16px' }}>
              Score distribution
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {scoreBuckets.map(bucket => (
                <div key={bucket.label} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <span style={{ fontSize: 12, color: '#6B7280', width: 64, flexShrink: 0 }}>
                    {bucket.label}
                  </span>
                  <div style={{ flex: 1 }}>
                    <HorizontalBar value={bucket.count} max={maxBucket} color={bucket.color} height={28} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ROW 2: Module breakdown */}
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-[0_1px_3px_rgba(0,0,0,0.06)]">
          <h2 style={{ fontSize: '1rem', fontWeight: 600, color: '#1F2937', margin: '0 0 16px' }}>
            Module performance
          </h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16 }}>
            {moduleStats.map((mod, i) => (
              <div key={mod.id} style={{
                background: '#F9FAFB', borderRadius: 12,
                border: '1px solid #E5E7EB', padding: 16
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                  <span style={{
                    width: 24, height: 24, borderRadius: '50%',
                    background: '#EDE9FE', color: '#5A2DCC',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 11, fontWeight: 700, flexShrink: 0
                  }}>{i + 1}</span>
                  <span style={{ fontSize: 13, fontWeight: 600, color: '#1F2937' }}>
                    {mod.title}
                  </span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: '#6B7280' }}>
                    <span>Avg score</span>
                    <span style={{ fontWeight: 600, color: mod.modAvgScore >= 80 ? '#10B981' : mod.modAvgScore >= 70 ? '#7B4DFF' : '#EF4444' }}>
                      {mod.modAvgScore}%
                    </span>
                  </div>
                  <ScoreBar score={mod.modAvgScore} />
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                    <span style={{ color: '#6B7280' }}>Pass rate</span>
                    <span style={{ fontWeight: 600, color: '#1F2937' }}>{mod.modPassRate}%</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                    <span style={{ color: '#6B7280' }}>Completed</span>
                    <span style={{ fontWeight: 600, color: '#10B981' }}>{mod.completed}/{totalDSPs}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                    <span style={{ color: '#6B7280' }}>Attempts</span>
                    <span style={{ fontWeight: 600, color: '#1F2937' }}>{mod.attemptCount}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ROW 4: Top performers */}
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-[0_1px_3px_rgba(0,0,0,0.06)]">
          <h2 style={{ fontSize: '1rem', fontWeight: 600, color: '#1F2937', margin: '0 0 16px' }}>
            DSP performance ranking
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
            {dspScores.map((dsp, i) => (
              <div key={dsp.id} style={{
                display: 'grid',
                gridTemplateColumns: '32px 2fr 3fr 80px 80px',
                alignItems: 'center',
                gap: 16,
                padding: '12px 0',
                borderBottom: i < dspScores.length - 1 ? '1px solid #F3F4F6' : 'none'
              }}>
                <span style={{
                  width: 28, height: 28, borderRadius: '50%',
                  background: i === 0 ? '#FEF3C7' : i === 1 ? '#F3F4F6' : i === 2 ? '#FEF3C7' : '#F9FAFB',
                  color: i === 0 ? '#D97706' : '#6B7280',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 12, fontWeight: 700
                }}>
                  {i + 1}
                </span>
                <div>
                  <p style={{ fontSize: 13, fontWeight: 600, color: '#1F2937', margin: 0 }}>{dsp.name}</p>
                  <p style={{ fontSize: 11, color: '#9CA3AF', margin: 0 }}>{dsp.email}</p>
                </div>
                <ScoreBar score={dsp.avgScore} />
                <span style={{ fontSize: 12, fontWeight: 600, textAlign: 'right',
                  color: dsp.avgScore >= 80 ? '#10B981' : dsp.avgScore >= 70 ? '#7B4DFF' : '#EF4444' }}>
                  {dsp.avgScore}%
                </span>
                <span style={{ fontSize: 12, color: '#9CA3AF', textAlign: 'right' }}>
                  {dsp.attemptCount} attempts
                </span>
              </div>
            ))}
          </div>
        </div>

      </div>
    </section>
  )
}
