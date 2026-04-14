import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { useOrgQuery } from "@/hooks/useOrgQuery"

const MODULES = [
  { id: 'aaaaaaaa-0001-0000-0000-000000000000', title: 'Foundations of IDD Support' },
  { id: 'aaaaaaaa-0002-0000-0000-000000000000', title: 'Communication and the HIM Platform' },
  { id: 'aaaaaaaa-0003-0000-0000-000000000000', title: 'Daily Support, Health, and Safety' },
  { id: 'aaaaaaaa-0004-0000-0000-000000000000', title: 'Crisis Prevention and Intervention' },
  { id: 'aaaaaaaa-0005-0000-0000-0000-000000000000', title: 'Documentation and Compliance' },
  { id: 'aaaaaaaa-0006-0000-0000-0000-000000000000', title: 'Professional Identity and Self-Care' },
]

export default function Assessments() {
  const navigate = useNavigate()
  const [filterModule, setFilterModule]   = useState("all")
  const [filterResult, setFilterResult]   = useState("all")
  const [search, setSearch]               = useState("")

  const { data: dsps } = useOrgQuery((from, orgId) =>
    from("dsps")
      .select("id, name, email, status")
      .eq("org", orgId)
  )

  const { data: attempts } = useOrgQuery((from, orgId) =>
    from("attempts")
      .select("id, dsp_id, module_id, attempt_number, score, time_spent_minutes, attempted_at")
      .order("attempted_at", { ascending: false })
  )

  // Computed metrics
  const totalAttempts   = attempts?.length ?? 0
  const passedAttempts  = attempts?.filter(a => a.score !== null && a.score >= 80).length ?? 0
  const failedAttempts  = attempts?.filter(a => a.score !== null && a.score < 80).length ?? 0
  const passRate        = totalAttempts > 0 ? Math.round((passedAttempts / totalAttempts) * 100) : 0
  const allScores       = attempts?.filter(a => a.score !== null).map(a => a.score) ?? []
  const avgScore        = allScores.length
    ? (allScores.reduce((s, a) => s + a, 0) / allScores.length).toFixed(1)
    : '—'

  // DSPs who failed and have not passed yet (need intervention)
  const failedDSPIds = new Set(
    attempts?.filter(a => a.score !== null && a.score < 80).map(a => a.dsp_id) ?? []
  )
  const passedDSPIds = new Set(
    attempts?.filter(a => a.score !== null && a.score >= 80).map(a => a.dsp_id) ?? []
  )
  const needsInterventionCount = [...failedDSPIds].filter(id => !passedDSPIds.has(id)).length

  // DSPs with multiple attempts on same module
  const retakeMap = {}
  attempts?.forEach(a => {
    const key = `${a.dsp_id}_${a.module_id}`
    retakeMap[key] = (retakeMap[key] ?? 0) + 1
  })
  const retakeCount = Object.values(retakeMap).filter(v => v > 1).length

  // Filter attempts
  const filtered = attempts?.filter(a => {
    const dsp = dsps?.find(d => d.id === a.dsp_id)
    const mod = MODULES.find(m => m.id === a.module_id)

    const matchesSearch =
      dsp?.name?.toLowerCase().includes(search.toLowerCase()) ||
      dsp?.email?.toLowerCase().includes(search.toLowerCase()) ||
      mod?.title?.toLowerCase().includes(search.toLowerCase())

    const matchesModule =
      filterModule === "all" || a.module_id === filterModule

    const matchesResult =
      filterResult === "all" ||
      (filterResult === "passed"  && a.score !== null && a.score >= 80) ||
      (filterResult === "failed"  && a.score !== null && a.score < 80) ||
      (filterResult === "retake"  && (retakeMap[`${a.dsp_id}_${a.module_id}`] ?? 0) > 1)

    return matchesSearch && matchesModule && matchesResult
  }) ?? []

  return (
    <section className="min-h-screen bg-[#F5F3FF] p-6">
      <div className="flex flex-col gap-6">

        {/* HEADER */}
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-6
          shadow-[0_1px_3px_rgba(0,0,0,0.06)]">
          <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: '#1F2937', margin: 0 }}>
            Assessments
          </h1>
          <p style={{ fontSize: '0.875rem', color: '#6B7280', marginTop: 4 }}>
            All assessment attempts across your organization
          </p>
        </div>

        {/* SUMMARY CARDS */}
        <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
          {[
            { label: 'Total Attempts',       value: totalAttempts,            color: 'text-[#7B4DFF]' },
            { label: 'Passed',               value: passedAttempts,           color: 'text-[#10B981]' },
            { label: 'Failed',               value: failedAttempts,           color: 'text-[#EF4444]' },
            { label: 'Pass Rate',            value: `${passRate}%`,           color: 'text-[#3B82F6]' },
            { label: 'Avg Score',            value: `${avgScore}%`,           color: 'text-[#7B4DFF]' },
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

        {/* ALERT CARDS */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="flex items-center gap-4 rounded-xl border border-[#FEE2E2] 
            bg-[#FEF2F2] p-4">
            <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center 
              rounded-full bg-[#FEE2E2]">
              <svg width="18" height="18" fill="none" viewBox="0 0 24 24" 
                stroke="#EF4444" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" 
                  d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
              </svg>
            </div>
            <div>
              <p style={{ fontSize: '0.875rem', fontWeight: 600, color: '#991B1B', margin: 0 }}>
                {needsInterventionCount} DSP{needsInterventionCount !== 1 ? 's' : ''} need coach intervention
              </p>
              <p style={{ fontSize: '0.75rem', color: '#B91C1C', margin: 0 }}>
                Failed at least one assessment and have not yet passed
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 rounded-xl border border-[#FEF3C7] 
            bg-[#FFFBEB] p-4">
            <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center 
              rounded-full bg-[#FEF3C7]">
              <svg width="18" height="18" fill="none" viewBox="0 0 24 24" 
                stroke="#D97706" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" 
                  d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
              </svg>
            </div>
            <div>
              <p style={{ fontSize: '0.875rem', fontWeight: 600, color: '#92400E', margin: 0 }}>
                {retakeCount} module{retakeCount !== 1 ? 's' : ''} have been retaken
              </p>
              <p style={{ fontSize: '0.75rem', color: '#B45309', margin: 0 }}>
                DSPs who attempted the same module more than once
              </p>
            </div>
          </div>
        </div>

        {/* FILTERS + TABLE */}
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-5
          shadow-[0_1px_3px_rgba(0,0,0,0.06)]">

          {/* Search and filters */}
          <div className="mb-4 flex flex-wrap items-end gap-4">
            <input
              type="text"
              placeholder="Search by DSP name or module..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full max-w-xs rounded-lg border border-[#E5E7EB] 
              px-4 py-2 text-sm text-[#1F2937] outline-none 
              focus:border-[#7B4DFF] focus:ring-1 focus:ring-[#7B4DFF]"
            />

            <div className="flex flex-col gap-1">
              <span className="text-[11px] font-medium uppercase tracking-wide text-[#9CA3AF]">
                Module
              </span>
              <select
                value={filterModule}
                onChange={e => setFilterModule(e.target.value)}
                className="rounded-lg border border-[#E5E7EB] px-3 py-2 
                text-sm text-[#1F2937] outline-none focus:border-[#7B4DFF]"
              >
                <option value="all">All Modules</option>
                {MODULES.map(m => (
                  <option key={m.id} value={m.id}>{m.title}</option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <span className="text-[11px] font-medium uppercase tracking-wide text-[#9CA3AF]">
                Result
              </span>
              <div className="flex gap-1.5">
                {[
                  { value: "all",    label: "All" },
                  { value: "passed", label: "Passed" },
                  { value: "failed", label: "Failed" },
                  { value: "retake", label: "Retakes" },
                ].map(opt => (
                  <button
                    key={opt.value}
                    onClick={() => setFilterResult(opt.value)}
                    className={`rounded-lg px-3 py-2 text-xs font-medium transition-all ${
                      filterResult === opt.value
                        ? "bg-[#7B4DFF] text-white shadow-sm"
                        : "border border-[#E5E7EB] bg-white text-[#6B7280] hover:border-[#7B4DFF] hover:text-[#7B4DFF]"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <p className="mb-3 text-xs text-[#9CA3AF]">
            Showing {filtered.length} of {totalAttempts} attempts
          </p>

          {/* Table */}
          <div className="overflow-hidden rounded-xl border border-[#E5E7EB]">
            <div className="grid gap-4 border-b border-[#E5E7EB] bg-[#F9FAFB] 
              px-4 py-3 text-xs font-medium uppercase tracking-wide text-[#6B7280]"
              style={{ gridTemplateColumns: '2fr 2fr 1fr 1fr 1fr 1.2fr' }}>
              <div>DSP Name</div>
              <div>Module</div>
              <div>Attempt #</div>
              <div>Score</div>
              <div>Result</div>
              <div>Date</div>
            </div>

            {!filtered.length ? (
              <div className="px-4 py-12 text-center text-sm text-[#9CA3AF]">
                No assessments match this filter
              </div>
            ) : filtered.map((a, i) => {
              const dsp = dsps?.find(d => d.id === a.dsp_id)
              const mod = MODULES.find(m => m.id === a.module_id)
              const passed = a.score !== null && a.score >= 80
              const isRetake = (retakeMap[`${a.dsp_id}_${a.module_id}`] ?? 0) > 1

              return (
                <div key={a.id ?? i}
                  className="grid gap-4 border-b border-[#E5E7EB] px-4 py-3 
                  text-sm last:border-b-0 hover:bg-[#F9FAFB] transition-colors"
                  style={{ gridTemplateColumns: '2fr 2fr 1fr 1fr 1fr 1.2fr' }}>

                  <button
                    onClick={() => navigate(`/admin/supervisor/dsp/${a.dsp_id}`)}
                    className="truncate text-left font-medium text-[#7B4DFF] hover:underline"
                  >
                    {dsp?.name ?? '—'}
                  </button>

                  <div className="truncate text-[#4B5563]">
                    {mod?.title ?? '—'}
                  </div>

                  <div className="flex items-center gap-1 text-[#6B7280]">
                    #{a.attempt_number}
                    {isRetake && (
                      <span className="rounded-full bg-[#FFFBEB] px-1.5 py-0.5 
                        text-[10px] font-medium text-[#D97706]">
                        retake
                      </span>
                    )}
                  </div>

                  <div>
                    {a.score !== null ? (
                      <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                        a.score >= 80 ? "bg-[#ECFDF5] text-[#065F46]"
                        : a.score >= 70 ? "bg-[#EDE9FE] text-[#5A2DCC]"
                        : "bg-[#FEF2F2] text-[#991B1B]"
                      }`}>
                        {a.score}%
                      </span>
                    ) : <span className="text-[#9CA3AF]">—</span>}
                  </div>

                  <div>
                    <span className={`rounded-full px-2 py-1 text-xs font-medium ${
                      passed
                        ? "bg-[#ECFDF5] text-[#065F46]"
                        : "bg-[#FEF2F2] text-[#991B1B]"
                    }`}>
                      {passed ? "Passed" : "Failed"}
                    </span>
                  </div>

                  <div className="text-xs text-[#6B7280]">
                    {a.attempted_at
                      ? new Date(a.attempted_at).toLocaleDateString()
                      : "—"}
                  </div>
                </div>
              )
            })}
          </div>
        </div>

      </div>
    </section>
  )
}
