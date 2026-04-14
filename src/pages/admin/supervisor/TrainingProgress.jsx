import { useOrgQuery } from "@/hooks/useOrgQuery"

const MODULES = [
  { id: 'aaaaaaaa-0001-0000-0000-000000000000', title: 'Foundations of IDD Support',          duration: '4 hours' },
  { id: 'aaaaaaaa-0002-0000-0000-000000000000', title: 'Communication and the HIM Platform',  duration: '4 hours' },
  { id: 'aaaaaaaa-0003-0000-0000-000000000000', title: 'Daily Support, Health, and Safety',   duration: '5 hours' },
  { id: 'aaaaaaaa-0004-0000-0000-000000000000', title: 'Crisis Prevention and Intervention',  duration: '4 hours' },
  { id: 'aaaaaaaa-0005-0000-0000-0000-000000000000', title: 'Documentation and Compliance',       duration: '4 hours' },
  { id: 'aaaaaaaa-0006-0000-0000-0000-000000000000', title: 'Professional Identity and Self-Care', duration: '3 hours' },
]

export default function TrainingProgress() {
  const { data: dsps } = useOrgQuery((from, orgId) =>
    from("dsps")
      .select("id")
      .eq("org", orgId)
  )

  const { data: moduleProgress } = useOrgQuery((from, orgId) =>
    from("dsp_module_progress")
      .select("dsp_id, module_id, status")
  )

  const totalDSPs = dsps?.length ?? 0

  const moduleStats = MODULES.map(mod => {
    const allForModule = moduleProgress?.filter(m => m.module_id === mod.id) ?? []
    const completed = allForModule.filter(m => m.status === 'completed').length
    const inProgress = allForModule.filter(m => m.status === 'in_progress').length
    const notStarted = totalDSPs - completed - inProgress
    const completionPct = totalDSPs > 0 ? Math.round((completed / totalDSPs) * 100) : 0
    const inProgressPct = totalDSPs > 0 ? Math.round((inProgress / totalDSPs) * 100) : 0

    return {
      ...mod,
      completed,
      inProgress,
      notStarted: Math.max(notStarted, 0),
      completionPct,
      inProgressPct,
    }
  })

  return (
    <section className="min-h-screen bg-[#F5F3FF] p-6">
      <div className="flex flex-col gap-6">

        {/* HEADER */}
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-6
          shadow-[0_1px_3px_rgba(0,0,0,0.06)]">
          <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: '#1F2937', margin: 0 }}>
            Training Progress
          </h1>
          <p style={{ fontSize: '0.875rem', color: '#6B7280', marginTop: 4 }}>
            Module completion across {totalDSPs} DSPs in your organization
          </p>
        </div>

        {/* SUMMARY CARDS */}
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {[
            { label: 'Total DSPs',      value: totalDSPs,                                          color: 'text-[#7B4DFF]' },
            { label: 'Fully Completed', value: moduleProgress?.filter(m => m.status === 'completed').length ?? 0,  color: 'text-[#10B981]' },
            { label: 'In Progress',     value: moduleProgress?.filter(m => m.status === 'in_progress').length ?? 0, color: 'text-[#3B82F6]' },
            { label: 'Not Started',     value: moduleProgress?.filter(m => m.status === 'not_started').length ?? 0, color: 'text-[#9CA3AF]' },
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

        {/* MODULE PROGRESS BARS */}
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-6
          shadow-[0_1px_3px_rgba(0,0,0,0.06)]">
          <div className="mb-6 flex items-center justify-between">
            <h2 style={{ fontSize: '1rem', fontWeight: 600, color: '#1F2937', margin: 0 }}>
              Module Breakdown
            </h2>
            <div className="flex items-center gap-4 text-xs text-[#6B7280]">
              <span className="flex items-center gap-1">
                <span className="h-2 w-3 rounded-sm bg-[#7B4DFF]" />
                Completed
              </span>
              <span className="flex items-center gap-1">
                <span className="h-2 w-3 rounded-sm bg-[#93C5FD]" />
                In Progress
              </span>
              <span className="flex items-center gap-1">
                <span className="h-2 w-3 rounded-sm bg-[#E5E7EB]" />
                Not Started
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-6">
            {moduleStats.map((mod, i) => (
              <div key={mod.id}>
                <div className="mb-2 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="flex h-6 w-6 items-center justify-center 
                      rounded-full bg-[#EDE9FE] text-xs font-bold text-[#5A2DCC]">
                      {i + 1}
                    </span>
                    <span style={{ fontSize: '0.9rem', fontWeight: 600, color: '#1F2937' }}>
                      {mod.title}
                    </span>
                    <span style={{ fontSize: '0.75rem', color: '#9CA3AF', marginLeft: 8 }}>
                      {mod.duration}
                    </span>
                  </div>
                  <div className="flex items-center gap-4 text-xs text-[#6B7280]">
                    <span>
                      <span style={{ fontWeight: 600, color: '#7B4DFF' }}>
                        {mod.completed}
                      </span>
                      /{totalDSPs} completed
                    </span>
                    <span>
                      <span style={{ fontWeight: 600, color: '#3B82F6' }}>
                        {mod.inProgress}
                      </span>
                      /{totalDSPs} in progress
                    </span>
                  </div>
                </div>

                {/* Stacked horizontal bar */}
                <div className="relative h-8 w-full overflow-hidden rounded-lg bg-[#F3F4F6]">
                  {/* Completed segment */}
                  <div
                    className="absolute left-0 top-0 h-full bg-[#7B4DFF] 
                    transition-all duration-500"
                    style={{ width: `${mod.completionPct}%` }}
                  />
                  {/* In progress segment */}
                  <div
                    className="absolute top-0 h-full bg-[#93C5FD] 
                    transition-all duration-500"
                    style={{ 
                      left: `${mod.completionPct}%`,
                      width: `${mod.inProgressPct}%` 
                    }}
                  />
                  {/* Labels inside bar */}
                  {mod.completionPct > 10 && (
                    <span className="absolute left-2 top-1/2 -translate-y-1/2 
                      text-xs font-medium text-white">
                      {mod.completionPct}%
                    </span>
                  )}
                </div>

                {/* Numbers below bar */}
                <div className="mt-1 flex justify-between text-xs text-[#9CA3AF]">
                  <span>{mod.completed} completed · {mod.inProgress} in progress · {mod.notStarted} not started</span>
                  <span>{mod.completionPct}% completion rate</span>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>
    </section>
  )
}
