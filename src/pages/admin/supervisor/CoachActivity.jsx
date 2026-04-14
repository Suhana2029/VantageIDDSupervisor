import { useState, useEffect } from "react"
import { useOrgQuery } from "@/hooks/useOrgQuery"
import { supabase } from "@/lib/supabaseClient"

const TOUCHPOINT_CONFIG = {
  orientation:    { label: 'Day 1 Orientation',  color: 'bg-[#EDE9FE] text-[#5A2DCC]' },
  day7_checkin:   { label: 'Day 7 Check-in',     color: 'bg-[#EFF6FF] text-[#1D4ED8]' },
  day15_midpoint: { label: 'Day 15 Midpoint',    color: 'bg-[#EFF6FF] text-[#1D4ED8]' },
  remediation:    { label: 'Remediation',        color: 'bg-[#FEF3C7] text-[#92400E]' },
  completion:     { label: 'Completion Session', color: 'bg-[#ECFDF5] text-[#065F46]' },
  monthly:        { label: 'Monthly Check-in',   color: 'bg-[#F3F4F6] text-[#4B5563]' },
}

const OUTCOME_CONFIG = {
  completed:   { label: 'Completed',   color: 'bg-[#ECFDF5] text-[#065F46]' },
  no_show:     { label: 'No Show',     color: 'bg-[#FEE2E2] text-[#991B1B]' },
  rescheduled: { label: 'Rescheduled', color: 'bg-[#FEF3C7] text-[#92400E]' },
  pending:     { label: 'Pending',     color: 'bg-[#F3F4F6] text-[#6B7280]' },
}

export default function CoachActivity() {
  const [filterCoach,   setFilterCoach]   = useState("all")
  const [filterType,    setFilterType]    = useState("all")
  const [filterOutcome, setFilterOutcome] = useState("all")
  const [search,        setSearch]        = useState("")
  const [activeNote, setActiveNote] = useState(null)
  const [expandedNotes, setExpandedNotes] = useState({})

  const toggleNote = (id) => {
    setExpandedNotes(prev => ({ ...prev, [id]: !prev[id] }))
  }

  const { data: dsps } = useOrgQuery((from, orgId) =>
    from("dsps")
      .select("id, name, email")
      .eq("org", orgId)
  )

  const [coaches, setCoaches] = useState(null)
  useEffect(() => {
    supabase
      .from("coaches")
      .select("id, name, email, status")
      .then(({ data }) => setCoaches(data ?? []))
  }, [])

  const [touchpoints, setTouchpoints] = useState(null)
  useEffect(() => {
    supabase
      .from("coach_touchpoints")
      .select("id, dsp_id, coach_id, touchpoint_type, trigger_event, scheduled_at, completed_at, outcome, notes, created_at")
      .order("created_at", { ascending: false })
      .then(({ data }) => setTouchpoints(data ?? []))
  }, [])

  // Merge dsp and coach names into touchpoints
  const enriched = touchpoints?.map(t => ({
    ...t,
    dsp:   dsps?.find(d => d.id === t.dsp_id)   ?? null,
    coach: coaches?.find(c => c.id === t.coach_id) ?? null,
  })) ?? []

  // Summary metrics
  const totalSessions   = enriched.length
  const completed       = enriched.filter(t => t.outcome === 'completed').length
  const pending         = enriched.filter(t => !t.outcome || t.outcome === 'pending').length
  const noShow          = enriched.filter(t => t.outcome === 'no_show').length
  const completionRate  = totalSessions > 0 ? Math.round((completed / totalSessions) * 100) : 0

  // Per coach summary
  const coachSummary = coaches?.map(coach => {
    const coachTouchpoints = enriched.filter(t => t.coach_id === coach.id)
    const coachCompleted   = coachTouchpoints.filter(t => t.outcome === 'completed').length
    const coachPending     = coachTouchpoints.filter(t => !t.outcome || t.outcome === 'pending').length
    const coachDSPs        = new Set(coachTouchpoints.map(t => t.dsp_id)).size
    return {
      ...coach,
      total:     coachTouchpoints.length,
      completed: coachCompleted,
      pending:   coachPending,
      dsps:      coachDSPs,
    }
  }).filter(c => c.total > 0) ?? []

  // Mandatory touchpoints check
  // orientation and day7_checkin are mandatory for every DSP
  const mandatoryTypes = ['orientation', 'day7_checkin']
  const mandatoryStatus = dsps?.map(dsp => {
    const dspTouchpoints = enriched.filter(t => t.dsp_id === dsp.id)
    const missing = mandatoryTypes.filter(type =>
      !dspTouchpoints.some(t => t.touchpoint_type === type && t.outcome === 'completed')
    )
    return { dsp, missing }
  }).filter(d => d.missing.length > 0) ?? []

  // Filters
  const filtered = enriched.filter(t => {
    const matchesCoach   = filterCoach === "all"   || t.coach_id === filterCoach
    const matchesType    = filterType === "all"    || t.touchpoint_type === filterType
    const matchesOutcome = filterOutcome === "all" || (t.outcome ?? 'pending') === filterOutcome
    const matchesSearch  =
      t.dsp?.name?.toLowerCase().includes(search.toLowerCase()) ||
      t.coach?.name?.toLowerCase().includes(search.toLowerCase())
    return matchesCoach && matchesType && matchesOutcome && matchesSearch
  })

  return (
    <section className="min-h-screen bg-[#F5F3FF] p-6"
      style={{ position: 'relative' }}>
      <div className="flex flex-col gap-6">

        {/* HEADER */}
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-6
          shadow-[0_1px_3px_rgba(0,0,0,0.06)]">
          <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: '#1F2937', margin: 0 }}>
            Coach Activity
          </h1>
          <p style={{ fontSize: '0.875rem', color: '#6B7280', marginTop: 4 }}>
            Track mandatory and optional check-ins across all DSPs
          </p>
        </div>

        {/* SUMMARY CARDS */}
        <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
          {[
            { label: 'Total Sessions',    value: totalSessions,    color: 'text-[#7B4DFF]' },
            { label: 'Completed',         value: completed,        color: 'text-[#10B981]' },
            { label: 'Pending',           value: pending,          color: 'text-[#D97706]' },
            { label: 'No Shows',          value: noShow,           color: 'text-[#EF4444]' },
            { label: 'Completion Rate',   value: `${completionRate}%`, color: 'text-[#3B82F6]' },
          ].map(card => (
            <div key={card.label}
              className="rounded-xl border border-dashed border-[#E5E7EB] 
              bg-white p-4 shadow-[0_1px_3px_rgba(0,0,0,0.06)]">
              <p className="text-[11px] uppercase tracking-wide text-[#6B7280]">
                {card.label}
              </p>
              <p style={{ fontSize: '1.5rem', fontWeight: 700, marginTop: 8 }}
                className={card.color}>
                {card.value}
              </p>
            </div>
          ))}
        </div>

        {/* MANDATORY SESSIONS ALERT */}
        {mandatoryStatus.length > 0 && (
          <div className="rounded-xl border border-[#FEE2E2] bg-[#FEF2F2] p-5
            shadow-[0_1px_3px_rgba(0,0,0,0.06)]">
            <div className="mb-3 flex items-center gap-2">
              <svg width="18" height="18" fill="none" viewBox="0 0 24 24"
                stroke="#EF4444" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round"
                  d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
              </svg>
              <h3 style={{ fontSize: '0.9rem', fontWeight: 600, color: '#991B1B', margin: 0 }}>
                {mandatoryStatus.length} DSP{mandatoryStatus.length !== 1 ? 's' : ''} missing mandatory sessions
              </h3>
            </div>
            <div className="flex flex-wrap gap-2">
              {mandatoryStatus.map(({ dsp, missing }) => (
                <div key={dsp.id}
                  className="rounded-lg border border-[#FEE2E2] bg-white px-3 py-2">
                  <p style={{ fontSize: '0.8rem', fontWeight: 600, color: '#1F2937', margin: 0 }}>
                    {dsp.name}
                  </p>
                  <p style={{ fontSize: '0.7rem', color: '#EF4444', margin: 0 }}>
                    Missing: {missing.map(m => TOUCHPOINT_CONFIG[m]?.label ?? m).join(', ')}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* COACH SUMMARY CARDS */}
        <div>
          <h2 style={{ fontSize: '1rem', fontWeight: 600, color: '#1F2937', margin: '0 0 12px' }}>
            Per coach summary
          </h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {coachSummary.map(coach => (
              <div key={coach.id}
                className="rounded-xl border border-[#E5E7EB] bg-white p-4
                shadow-[0_1px_3px_rgba(0,0,0,0.06)]">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center 
                      rounded-full bg-[#EDE9FE] text-sm font-bold text-[#5A2DCC]">
                      {coach.name?.split(' ').map(n => n[0]).join('') ?? '?'}
                    </div>
                    <div>
                      <p style={{ fontSize: '0.9rem', fontWeight: 600, color: '#1F2937', margin: 0 }}>
                        {coach.name}
                      </p>
                      <p style={{ fontSize: '0.75rem', color: '#6B7280', margin: 0 }}>
                        {coach.email ?? '—'}
                      </p>
                    </div>
                  </div>
                  <span className={`rounded-full px-2 py-1 text-xs font-medium ${
                    coach.status === 'active'
                      ? 'bg-[#ECFDF5] text-[#065F46]'
                      : 'bg-[#F3F4F6] text-[#6B7280]'
                  }`}>
                    {coach.status}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { label: 'DSPs',      value: coach.dsps,      color: '#7B4DFF' },
                    { label: 'Sessions',  value: coach.total,     color: '#3B82F6' },
                    { label: 'Completed', value: coach.completed, color: '#10B981' },
                  ].map(stat => (
                    <div key={stat.label}
                      className="rounded-lg bg-[#F9FAFB] p-2 text-center">
                      <p style={{ fontSize: '1.1rem', fontWeight: 700, color: stat.color, margin: 0 }}>
                        {stat.value}
                      </p>
                      <p style={{ fontSize: '0.7rem', color: '#9CA3AF', margin: 0 }}>
                        {stat.label}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* FILTERS */}
        <div className="rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-4">
          <div className="flex flex-wrap items-end gap-4">
            <input
              type="text"
              placeholder="Search by DSP or coach name..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full max-w-xs rounded-lg border border-[#E5E7EB] 
              px-4 py-2 text-sm text-[#1F2937] outline-none 
              focus:border-[#7B4DFF] focus:ring-1 focus:ring-[#7B4DFF]"
            />

            <div className="flex flex-col gap-1">
              <span className="text-[11px] font-medium uppercase tracking-wide text-[#9CA3AF]">
                Coach
              </span>
              <select
                value={filterCoach}
                onChange={e => setFilterCoach(e.target.value)}
                className="rounded-lg border border-[#E5E7EB] px-3 py-2 
                text-sm text-[#1F2937] outline-none focus:border-[#7B4DFF]"
              >
                <option value="all">All Coaches</option>
                {coaches?.map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <span className="text-[11px] font-medium uppercase tracking-wide text-[#9CA3AF]">
                Session Type
              </span>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { value: "all",           label: "All" },
                  { value: "orientation",   label: "Orientation" },
                  { value: "day7_checkin",  label: "Day 7" },
                  { value: "day15_midpoint", label: "Day 15" },
                  { value: "remediation",   label: "Remediation" },
                  { value: "completion",    label: "Completion" },
                  { value: "monthly",       label: "Monthly" },
                ].map(opt => (
                  <button key={opt.value}
                    onClick={() => setFilterType(opt.value)}
                    className={`rounded-lg px-3 py-2 text-xs font-medium transition-all ${
                      filterType === opt.value
                        ? "bg-[#7B4DFF] text-white shadow-sm"
                        : "border border-[#E5E7EB] bg-white text-[#6B7280] hover:border-[#7B4DFF] hover:text-[#7B4DFF]"
                    }`}>
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <span className="text-[11px] font-medium uppercase tracking-wide text-[#9CA3AF]">
                Outcome
              </span>
              <div className="flex gap-1.5">
                {[
                  { value: "all",        label: "All" },
                  { value: "completed",  label: "Completed" },
                  { value: "pending",    label: "Pending" },
                  { value: "no_show",    label: "No Show" },
                  { value: "rescheduled", label: "Rescheduled" },
                ].map(opt => (
                  <button key={opt.value}
                    onClick={() => setFilterOutcome(opt.value)}
                    className={`rounded-lg px-3 py-2 text-xs font-medium transition-all ${
                      filterOutcome === opt.value
                        ? "bg-[#7B4DFF] text-white shadow-sm"
                        : "border border-[#E5E7EB] bg-white text-[#6B7280] hover:border-[#7B4DFF] hover:text-[#7B4DFF]"
                    }`}>
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <p className="mt-3 text-xs text-[#9CA3AF]">
            Showing {filtered.length} of {totalSessions} sessions
          </p>
        </div>

        {/* ACTIVITY TABLE */}
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-5
          shadow-[0_1px_3px_rgba(0,0,0,0.06)]">
          <div className="overflow-hidden rounded-xl border border-[#E5E7EB]">
            <div className="grid gap-4 border-b border-[#E5E7EB] bg-[#F9FAFB] 
              px-4 py-3 text-xs font-medium uppercase tracking-wide text-[#6B7280]"
              style={{ gridTemplateColumns: '1.5fr 1.2fr 1.5fr 1fr 1.2fr 2fr' }}>
              <div>DSP</div>
              <div>Coach</div>
              <div>Session Type</div>
              <div>Date</div>
              <div>Outcome</div>
              <div>Notes</div>
            </div>

            {!filtered.length ? (
              <div className="px-4 py-12 text-center text-sm text-[#9CA3AF]">
                No sessions match this filter
              </div>
            ) : filtered.map((t, i) => {
              const typeConfig    = TOUCHPOINT_CONFIG[t.touchpoint_type] ?? { label: t.touchpoint_type, color: 'bg-[#F3F4F6] text-[#4B5563]' }
              const outcomeConfig = OUTCOME_CONFIG[t.outcome ?? 'pending'] ?? OUTCOME_CONFIG.pending

              return (
                <div key={t.id ?? i}
                  className="grid gap-4 border-b border-[#E5E7EB] px-4 py-3 
                  text-sm last:border-b-0 hover:bg-[#F9FAFB] transition-colors"
                  style={{ gridTemplateColumns: '1.5fr 1.2fr 1.5fr 1fr 1.2fr 2fr' }}>

                  <div>
                    <p style={{ fontSize: '0.85rem', fontWeight: 600, color: '#1F2937', margin: 0 }}>
                      {t.dsp?.name ?? '—'}
                    </p>
                    <p style={{ fontSize: '0.7rem', color: '#9CA3AF', margin: 0 }}>
                      {t.dsp?.email ?? '—'}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="flex h-7 w-7 flex-shrink-0 items-center justify-center 
                      rounded-full bg-[#EDE9FE] text-[10px] font-bold text-[#5A2DCC]">
                      {t.coach?.name?.split(' ').map(n => n[0]).join('') ?? '?'}
                    </div>
                    <span style={{ fontSize: '0.8rem', color: '#1F2937' }}>
                      {t.coach?.name ?? '—'}
                    </span>
                  </div>

                  <div>
                    <span className={`rounded-full px-2 py-1 text-xs font-medium ${typeConfig.color}`}>
                      {typeConfig.label}
                    </span>
                  </div>

                  <div className="text-xs text-[#6B7280]">
                    {t.completed_at
                      ? new Date(t.completed_at).toLocaleDateString()
                      : t.scheduled_at
                        ? new Date(t.scheduled_at).toLocaleDateString()
                        : '—'}
                  </div>

                  <div>
                    <span className={`rounded-full px-2 py-1 text-xs font-medium ${outcomeConfig.color}`}>
                      {outcomeConfig.label}
                    </span>
                  </div>

                  <div>
                    {t.notes ? (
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
                          {t.notes}
                        </p>
                        {t.notes.length > 80 && (
                          <button
                            onClick={() => {
                              setActiveNote({ 
                                notes: t.notes, 
                                dsp: t.dsp?.name, 
                                type: TOUCHPOINT_CONFIG[t.touchpoint_type]?.label ?? t.touchpoint_type,
                                date: t.completed_at 
                                  ? new Date(t.completed_at).toLocaleDateString() 
                                  : t.scheduled_at 
                                    ? new Date(t.scheduled_at).toLocaleDateString() 
                                    : '—',
                                coach: t.coach?.name,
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
              )
            })}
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
                  {activeNote.dsp} · {activeNote.type} · {activeNote.date}
                  {activeNote.coach ? ` · ${activeNote.coach}` : ''}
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
