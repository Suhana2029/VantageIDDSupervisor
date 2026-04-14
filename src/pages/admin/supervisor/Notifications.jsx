import { useState, useEffect } from "react"
import { supabase } from "@/lib/supabaseClient"
import { useAuth } from "@/context/AuthContext"
import { useNavigate } from "react-router-dom"

const TYPE_CONFIG = {
  assessment_failed: {
    label: 'Assessment',
    icon: '📋',
    color: 'bg-[#FEE2E2] text-[#991B1B]',
    dot: '#EF4444',
  },
  no_login_7_days: {
    label: 'No Login 7d',
    icon: '🔴',
    color: 'bg-[#FEE2E2] text-[#991B1B]',
    dot: '#EF4444',
  },
  no_login_5_days: {
    label: 'No Login 5d',
    icon: '🟡',
    color: 'bg-[#FEF3C7] text-[#92400E]',
    dot: '#F59E0B',
  },
  mandatory_session_missing: {
    label: 'Session',
    icon: '⚠️',
    color: 'bg-[#FEF3C7] text-[#92400E]',
    dot: '#F59E0B',
  },
  score_declining: {
    label: 'Declining',
    icon: '📉',
    color: 'bg-[#FEF3C7] text-[#92400E]',
    dot: '#F59E0B',
  },
  module_completed: {
    label: 'Module Done',
    icon: '✅',
    color: 'bg-[#ECFDF5] text-[#065F46]',
    dot: '#10B981',
  },
  program_completed: {
    label: 'Program Done',
    icon: '🎓',
    color: 'bg-[#ECFDF5] text-[#065F46]',
    dot: '#10B981',
  },
}

const PRIORITY_CONFIG = {
  critical: { label: 'Critical', color: 'bg-[#FEE2E2] text-[#991B1B]' },
  high:     { label: 'High',     color: 'bg-[#FEE2E2] text-[#991B1B]' },
  medium:   { label: 'Medium',   color: 'bg-[#FEF3C7] text-[#92400E]' },
  low:      { label: 'Low',      color: 'bg-[#F3F4F6] text-[#6B7280]' },
}

function timeAgo(dateStr) {
  const now = new Date()
  const date = new Date(dateStr)
  const diff = Math.floor((now - date) / 1000)
  if (diff < 60)     return 'just now'
  if (diff < 3600)   return `${Math.floor(diff / 60)}m ago`
  if (diff < 86400)  return `${Math.floor(diff / 3600)}h ago`
  if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`
  return date.toLocaleDateString()
}

export default function Notifications() {
  const { org_id } = useAuth()
  const navigate = useNavigate()

  const [notifications, setNotifications] = useState(null)
  const [loading, setLoading]             = useState(true)
  const [filterType,     setFilterType]     = useState("all")
  const [filterPriority, setFilterPriority] = useState("all")
  const [filterRead,     setFilterRead]     = useState("all")
  const [search,         setSearch]         = useState("")

  const fetchNotifications = async () => {
    setLoading(true)
    const { data } = await supabase
      .from("notifications")
      .select("*")
      .eq("org_id", org_id)
      .order("created_at", { ascending: false })
    setNotifications(data ?? [])
    setLoading(false)
  }

  useEffect(() => {
    if (org_id) fetchNotifications()
  }, [org_id])

  const markAsRead = async (id) => {
    await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("id", id)
    setNotifications(prev =>
      prev.map(n => n.id === id ? { ...n, is_read: true } : n)
    )
  }

  const markAllRead = async () => {
    await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("org_id", org_id)
      .eq("is_read", false)
    setNotifications(prev => prev.map(n => ({ ...n, is_read: true })))
  }

  const deleteNotification = async (id) => {
    await supabase
      .from("notifications")
      .delete()
      .eq("id", id)
    setNotifications(prev => prev.filter(n => n.id !== id))
  }

  const unreadCount  = notifications?.filter(n => !n.is_read).length ?? 0
  const filtered = notifications?.filter(n => {
    const matchesType     = filterType === "all"     || n.type === filterType
    const matchesPriority = filterPriority === "all" || n.priority === filterPriority
    const matchesRead     = filterRead === "all"     ||
      (filterRead === "unread" && !n.is_read)        ||
      (filterRead === "read"   && n.is_read)
    const matchesSearch   =
      n.title?.toLowerCase().includes(search.toLowerCase()) ||
      n.message?.toLowerCase().includes(search.toLowerCase())
    return matchesType && matchesPriority && matchesRead && matchesSearch
  }) ?? []

  return (
    <section className="min-h-screen bg-[#F5F3FF] p-6">
      <div className="flex flex-col gap-6">

        {/* HEADER */}
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-6
          shadow-[0_1px_3px_rgba(0,0,0,0.06)]">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-3">
                <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: '#1F2937', margin: 0 }}>
                  Notifications
                </h1>
                {unreadCount > 0 && (
                  <span className="rounded-full bg-[#EF4444] px-2.5 py-0.5
                    text-xs font-bold text-white">
                    {unreadCount}
                  </span>
                )}
              </div>
              <p style={{ fontSize: '0.875rem', color: '#6B7280', marginTop: 4 }}>
                Stay on top of DSP activity and alerts
              </p>
            </div>
            {unreadCount > 0 && (
              <button
                onClick={markAllRead}
                className="rounded-lg border border-[#E5E7EB] bg-white px-4 py-2
                text-sm font-medium text-[#7B4DFF] hover:bg-[#EDE9FE] transition-colors"
              >
                Mark all as read
              </button>
            )}
          </div>
        </div>

        {/* FILTERS */}
        <div className="rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-4">
          <div className="flex flex-wrap items-end gap-4">
            <input
              type="text"
              placeholder="Search notifications..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full max-w-xs rounded-lg border border-[#E5E7EB]
              px-4 py-2 text-sm text-[#1F2937] outline-none
              focus:border-[#7B4DFF] focus:ring-1 focus:ring-[#7B4DFF]"
            />

            <div className="flex flex-col gap-1">
              <span className="text-[11px] font-medium uppercase tracking-wide text-[#9CA3AF]">
                Status
              </span>
              <div className="flex gap-1.5">
                {[
                  { value: "all",    label: "All" },
                  { value: "unread", label: "Unread" },
                  { value: "read",   label: "Read" },
                ].map(opt => (
                  <button key={opt.value}
                    onClick={() => setFilterRead(opt.value)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
                      filterRead === opt.value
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
                Priority
              </span>
              <div className="flex gap-1.5">
                {[
                  { value: "all",      label: "All" },
                  { value: "critical", label: "Critical" },
                  { value: "high",     label: "High" },
                  { value: "medium",   label: "Medium" },
                  { value: "low",      label: "Low" },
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

            <div className="flex flex-col gap-1">
              <span className="text-[11px] font-medium uppercase tracking-wide text-[#9CA3AF]">
                Type
              </span>
              <select
                value={filterType}
                onChange={e => setFilterType(e.target.value)}
                className="rounded-lg border border-[#E5E7EB] px-3 py-2
                text-sm text-[#1F2937] outline-none focus:border-[#7B4DFF]"
              >
                <option value="all">All Types</option>
                {Object.entries(TYPE_CONFIG).map(([key, val]) => (
                  <option key={key} value={key}>{val.label}</option>
                ))}
              </select>
            </div>
          </div>
          <p className="mt-3 text-xs text-[#9CA3AF]">
            Showing {filtered.length} of {notifications?.length ?? 0} notifications
          </p>
        </div>

        {/* NOTIFICATIONS TABLE */}
        <div className="rounded-xl border border-[#E5E7EB] bg-white
          shadow-[0_1px_3px_rgba(0,0,0,0.06)] overflow-hidden">

          {/* Table header */}
          <div className="grid gap-4 border-b border-[#E5E7EB] bg-[#F9FAFB]
            px-4 py-3 text-xs font-medium uppercase tracking-wide text-[#6B7280]"
            style={{ gridTemplateColumns: '24px 2fr 3fr 140px 100px 1fr 100px' }}>
            <div></div>
            <div>Title</div>
            <div>Message</div>
            <div>Type</div>
            <div>Priority</div>
            <div>Time</div>
            <div>Actions</div>
          </div>

          {loading ? (
            [...Array(5)].map((_, i) => (
              <div key={i} className="grid gap-4 border-b border-[#E5E7EB] px-4 py-4"
                style={{ gridTemplateColumns: '24px 2fr 3fr 140px 100px 1fr 100px' }}>
                {[...Array(7)].map((_, j) => (
                  <div key={j} className="h-4 animate-pulse rounded bg-gray-100" />
                ))}
              </div>
            ))
          ) : !filtered.length ? (
            <div className="px-4 py-16 text-center">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center
                rounded-full bg-[#ECFDF5]">
                <svg width="24" height="24" fill="none" viewBox="0 0 24 24"
                  stroke="#10B981" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round"
                    d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <p style={{ fontSize: '0.875rem', fontWeight: 600, color: '#1F2937', margin: 0 }}>
                No notifications
              </p>
              <p style={{ fontSize: '0.75rem', color: '#9CA3AF', marginTop: 4 }}>
                You are all caught up
              </p>
            </div>
          ) : filtered.map((n, i) => {
            const typeConfig     = TYPE_CONFIG[n.type]     ?? TYPE_CONFIG.assessment_failed
            const priorityConfig = PRIORITY_CONFIG[n.priority] ?? PRIORITY_CONFIG.medium

            return (
              <div key={n.id ?? i}
                className={`grid gap-4 border-b border-[#E5E7EB] px-4 py-4
                last:border-b-0 transition-colors
                ${!n.is_read ? 'bg-[#FAFAFF]' : 'hover:bg-[#F9FAFB]'}`}
                style={{ gridTemplateColumns: '24px 2fr 3fr 140px 100px 1fr 100px' }}>

                {/* Unread dot */}
                <div className="flex items-center justify-center pt-1">
                  {!n.is_read ? (
                    <span style={{
                      width: 8, height: 8, borderRadius: '50%',
                      background: typeConfig.dot, flexShrink: 0,
                      display: 'block'
                    }} />
                  ) : (
                    <span style={{ width: 8, height: 8, display: 'block' }} />
                  )}
                </div>

                {/* Title */}
                <div>
                  <p style={{
                    fontSize: '0.85rem',
                    fontWeight: n.is_read ? 400 : 600,
                    color: '#1F2937',
                    margin: 0,
                  }}>
                    {n.title}
                  </p>
                  {n.dsp_id && (
                    <button
                      onClick={() => navigate(`/admin/supervisor/dsp/${n.dsp_id}`)}
                      style={{
                        fontSize: '0.7rem', color: '#7B4DFF',
                        background: 'none', border: 'none',
                        cursor: 'pointer', padding: 0,
                        textDecoration: 'underline',
                      }}
                    >
                      View DSP profile →
                    </button>
                  )}
                </div>

                {/* Message */}
                <div>
                  <p style={{
                    fontSize: '0.8rem',
                    color: n.is_read ? '#9CA3AF' : '#4B5563',
                    margin: 0,
                    lineHeight: 1.5,
                  }}>
                    {n.message}
                  </p>
                </div>

                {/* Type badge */}
                <div className="flex items-start">
                  <span className={`rounded-full px-2 py-1 text-[10px] font-medium 
  whitespace-nowrap ${typeConfig.color}`}>
                    {typeConfig.icon} {typeConfig.label}
                  </span>
                </div>

                {/* Priority badge */}
                <div className="flex items-start">
                  <span className={`rounded-full px-2 py-1 text-[10px] font-medium 
  whitespace-nowrap ${priorityConfig.color}`}>
                    {priorityConfig.label}
                  </span>
                </div>

                {/* Time */}
                <div style={{ fontSize: '0.75rem', color: '#9CA3AF', paddingTop: 2 }}>
                  {timeAgo(n.created_at)}
                </div>

                {/* Actions */}
                <div className="flex items-start gap-2">
                  {!n.is_read && (
                    <button
                      onClick={() => markAsRead(n.id)}
                      title="Mark as read"
                      style={{
                        background: '#EDE9FE', border: 'none',
                        borderRadius: 6, padding: '4px 8px',
                        fontSize: '0.7rem', fontWeight: 500,
                        color: '#5A2DCC', cursor: 'pointer',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      Mark read
                    </button>
                  )}
                  <button
                    onClick={() => deleteNotification(n.id)}
                    title="Dismiss"
                    style={{
                      background: '#FEE2E2', border: 'none',
                      borderRadius: 6, padding: '4px 8px',
                      fontSize: '0.7rem', fontWeight: 500,
                      color: '#991B1B', cursor: 'pointer',
                    }}
                  >
                    Dismiss
                  </button>
                </div>

              </div>
            )
          })}
        </div>

      </div>
    </section>
  )
}
