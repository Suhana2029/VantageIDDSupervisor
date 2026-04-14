import {
  Users,
  BarChart3,
  ClipboardCheck,
  AlertTriangle,
  LineChart,
  FileText,
  MessageSquare,
  Bell,
} from "lucide-react";
import { useEffect, useState } from "react"
import { supabase } from "@/lib/supabaseClient"
import { useAuth } from "@/context/AuthContext"
import { Outlet, useLocation, useNavigate } from "react-router-dom";

export default function SupervisorLayout({
  pageTitle,
  userName,
  onLogout,
  activeNav,
  onNavChange,
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const { org_id } = useAuth()
  const [unreadCount, setUnreadCount] = useState(0)
  const [showLogoutModal, setShowLogoutModal] = useState(false)
  const [profilePhoto, setProfilePhoto] = useState(
    localStorage.getItem('vantage_idd_avatar') ?? null
  )

  useEffect(() => {
    if (!org_id) return
    supabase
      .from("notifications")
      .select("id", { count: "exact" })
      .eq("org_id", org_id)
      .eq("is_read", false)
      .then(({ count }) => setUnreadCount(count ?? 0))
  }, [org_id])
  useEffect(() => {
    const handler = () => {
      setProfilePhoto(localStorage.getItem('vantage_idd_avatar') ?? null)
    }
    window.addEventListener('vantage_idd_avatar_updated', handler)
    return () => window.removeEventListener('vantage_idd_avatar_updated', handler)
  }, [])
  const isDspRosterRoute =
    location.pathname === "/admin/supervisor/dsp-roster" ||
    location.pathname.startsWith("/admin/supervisor/dsp/");
  const isTrainingProgress = location.pathname.includes("training-progress")
  const isAssessments = location.pathname.includes("assessments")
  const isNeedsAttention = location.pathname.includes("at-risk")

  const resolvedActiveNav = isDspRosterRoute
    ? "dsp-roster"
    : isTrainingProgress
      ? "training-progress"
      : isAssessments
        ? "assessments"
      : isNeedsAttention
        ? "at-risk-dsp"
      : location.pathname.includes("analytics")
        ? "analytics"
      : location.pathname.includes("reports")
        ? "reports"
      : location.pathname.includes("coach-activity")
        ? "coach-activity"
      : location.pathname.includes("notifications")
        ? "notifications"
      : location.pathname.includes("settings")
        ? "settings"
    : activeNav;

  const handleNavClick = (id) => {
    if (id === "dsp-roster") {
      navigate("/admin/supervisor/dsp-roster");
      return;
    }
    if (id === "training-progress") {
      navigate("/admin/supervisor/training-progress");
      return;
    }
    if (id === "assessments") {
      navigate("/admin/supervisor/assessments");
      return;
    }
    if (id === "at-risk-dsp") {
      navigate("/admin/supervisor/at-risk");
      return;
    }
    if (id === "analytics") {
      navigate("/admin/supervisor/analytics");
      return;
    }
    if (id === "reports") {
      navigate("/admin/supervisor/reports");
      return;
    }
    if (id === "coach-activity") {
      navigate("/admin/supervisor/coach-activity");
      return;
    }
    if (id === "notifications") {
      navigate("/admin/supervisor/notifications");
      return;
    }
    if (id === "settings") {
      navigate("/admin/supervisor/settings");
      return;
    }
    onNavChange?.(id);
  };

  function NavItem({ id, label, active, icon, badge }) {
    return (
      <button
        type="button"
        onClick={() => handleNavClick(id)}
        className={`flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] font-medium transition-colors duration-200 ease-out ${
          active
            ? "bg-white text-gray-900"
            : "text-gray-900 hover:bg-white"
        }`}
        aria-current={active ? "page" : undefined}
      >
        <span
          className={`flex h-7 w-7 items-center justify-center rounded-[12px] transition-colors duration-200 ${
            active ? "text-gray-900" : "text-gray-500"
          }`}
        >
          {icon}
        </span>
        <span className="truncate flex-1 text-left">{label}</span>
        {badge && (
          <span style={{
            background: '#EF4444', color: '#fff',
            borderRadius: 20, padding: '1px 7px',
            fontSize: 11, fontWeight: 700,
            flexShrink: 0,
          }}>
            {badge}
          </span>
        )}
      </button>
    )
  }

  function SectionLabel({ children }) {
    return (
      <div className="mt-4 mb-2 text-[12px] font-medium uppercase text-gray-500">
        {children}
      </div>
    )
  }

  return (
    <div className="flex min-h-screen !bg-[#F3F4F6] !text-gray-900">
      <aside
        className="m-4 flex w-[250px] flex-shrink-0 flex-col justify-between rounded-2xl border !border-gray-200 !bg-[#F5F5F5] p-4"
      >
        <div className="flex-1 overflow-y-auto pr-1 [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-gray-300 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb:hover]:bg-gray-400">
          <div className="mb-3">
            <div className="text-[12px] font-medium text-gray-500">Welcome to</div>
            <div className="mt-2 flex items-center gap-[10px]">
              <div className="h-8 w-8 rounded-md !bg-[#F3F4F6]" />
              <div
                onClick={() => navigate("/")}
                style={{
                  cursor: "pointer",
                  transition: "opacity 0.2s",
                }}
                onMouseEnter={(e) => (e.currentTarget.style.opacity = "0.7")}
                onMouseLeave={(e) => (e.currentTarget.style.opacity = "1")}
                className="text-[14px] font-medium text-gray-900"
              >
                VantageIDD
              </div>
            </div>
          </div>

          <nav className="grid gap-2">
            <SectionLabel>DSP MANAGEMENT</SectionLabel>
            <NavItem
              id="dsp-roster"
              label="DSP Roster"
              active={resolvedActiveNav === "dsp-roster"}
              icon={<Users size={20} strokeWidth={1.5} />}
            />
            <NavItem
              id="training-progress"
              label="Training Progress"
              active={resolvedActiveNav === "training-progress"}
              icon={<BarChart3 size={20} strokeWidth={1.5} />}
            />
            <NavItem
              id="assessments"
              label="Assessments"
              active={resolvedActiveNav === "assessments"}
              icon={<ClipboardCheck size={20} strokeWidth={1.5} />}
            />
            <NavItem
              id="at-risk-dsp"
              label="Needs Attention"
              active={resolvedActiveNav === "at-risk-dsp"}
              icon={<AlertTriangle size={20} strokeWidth={1.5} />}
            />

            <SectionLabel>INSIGHTS</SectionLabel>
            <NavItem
              id="analytics"
              label="Analytics"
              active={resolvedActiveNav === "analytics"}
              icon={<LineChart size={20} strokeWidth={1.5} />}
            />
            <NavItem
              id="reports"
              label="Reports"
              active={resolvedActiveNav === "reports"}
              icon={<FileText size={20} strokeWidth={1.5} />}
            />

            <SectionLabel>COACHING</SectionLabel>
            <NavItem
              id="coach-activity"
              label="Coach Activity"
              active={resolvedActiveNav === "coach-activity"}
              icon={<MessageSquare size={20} strokeWidth={1.5} />}
            />

            <SectionLabel>MANAGEMENT</SectionLabel>
            <NavItem
              id="notifications"
              label="Notifications"
              active={resolvedActiveNav === "notifications"}
              icon={<Bell size={20} strokeWidth={1.5} />}
              badge={unreadCount > 0 ? unreadCount : null}
            />
          </nav>
        </div>

        <div className="pt-6">
            <div className="rounded-[16px] bg-white p-4 shadow-[0_10px_30px_rgba(123,92,240,0.12)]">
              <div className="flex items-center gap-3">
                {profilePhoto ? (
                  <img
                    src={profilePhoto}
                    alt="Profile"
                    style={{
                      width: 40, height: 40, borderRadius: '50%',
                      objectFit: 'cover', border: '1px solid #E5E7EB',
                    }}
                  />
                ) : (
                  <div className="flex h-10 w-10 items-center justify-center rounded-full 
    border border-gray-200 bg-white text-[14px] font-medium text-gray-900">
                    {(userName || "SU")
                      .split(" ")
                      .map((part) => part[0])
                      .join("")
                      .slice(0, 2)
                      .toUpperCase()}
                  </div>
                )}
                <div className="min-w-0">
                  <div className="truncate text-[14px] font-medium text-gray-900">
                    Suhana
                  </div>
                  <div className="truncate text-[12px] font-medium text-gray-500">
                    Supervisor
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-4 grid gap-2">
              <button
                type="button"
                onClick={() => handleNavClick("settings")}
                className="flex w-full cursor-pointer items-center gap-3 rounded-[12px] px-3 py-2.5 text-[14px] font-medium text-gray-900 transition-colors duration-200 ease-out hover:bg-white"
              >
                <span className="flex h-7 w-7 items-center justify-center text-gray-900">
                  <FileText size={20} strokeWidth={1.5} />
                </span>
                <span>Settings</span>
              </button>

              <button
                type="button"
                onClick={() => setShowLogoutModal(true)}
                className="flex w-full cursor-pointer items-center gap-3 rounded-[12px] px-3 py-2.5 text-[14px] font-medium text-gray-900 transition-colors duration-200 ease-out hover:bg-white"
              >
                <span className="flex h-7 w-7 items-center justify-center text-gray-900">
                  <MessageSquare size={20} strokeWidth={1.5} />
                </span>
                <span>Logout</span>
              </button>
            </div>
        </div>
      </aside>

      <main className="flex-1 p-6">
        <div className="mx-auto w-full max-w-6xl">
          <header className="mt-2 rounded-2xl !bg-gradient-to-r !from-[#7B5CF0] !to-[#9B6FF3] shadow-[0_10px_30px_rgba(123,92,240,0.22)]">
          <div className="flex w-full items-center justify-between gap-6 px-6 py-3">
            <div className="flex max-w-md flex-1 items-center rounded-full bg-white/25 px-4 py-2 text-sm text-white/95 backdrop-blur-sm">
              <span className="mr-2">⌕</span>
              <input
                type="text"
                placeholder="Search Dashboard..."
                onChange={(e) => {
                  const value = e.target.value
                  if (typeof window === "undefined") return

                  // Remove previous highlights
                  document.querySelectorAll('mark.search-highlight').forEach(el => {
                    const parent = el.parentNode
                    parent.replaceChild(document.createTextNode(el.textContent), el)
                    parent.normalize()
                  })

                  if (!value.trim()) return

                  // Walk all text nodes in main content and highlight matches
                  const main = document.querySelector('main')
                  if (!main) return

                  const walker = document.createTreeWalker(
                    main,
                    NodeFilter.SHOW_TEXT,
                    {
                      acceptNode: (node) => {
                        const parent = node.parentElement
                        if (!parent) return NodeFilter.FILTER_REJECT
                        const tag = parent.tagName.toLowerCase()
                        if (['script', 'style', 'input', 'textarea'].includes(tag))
                          return NodeFilter.FILTER_REJECT
                        if (parent.closest('mark'))
                          return NodeFilter.FILTER_REJECT
                        return node.textContent.toLowerCase().includes(value.toLowerCase())
                          ? NodeFilter.FILTER_ACCEPT
                          : NodeFilter.FILTER_REJECT
                      }
                    }
                  )

                  const nodes = []
                  while (walker.nextNode()) nodes.push(walker.currentNode)

                  nodes.forEach(node => {
                    const text = node.textContent
                    const regex = new RegExp(`(${value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi')
                    const parts = text.split(regex)
                    if (parts.length <= 1) return

                    const frag = document.createDocumentFragment()
                    parts.forEach(part => {
                      if (part.toLowerCase() === value.toLowerCase()) {
                        const mark = document.createElement('mark')
                        mark.className = 'search-highlight'
                        mark.style.cssText = 'background:#FDE68A;color:#1F2937;border-radius:2px;padding:0 1px;'
                        mark.textContent = part
                        frag.appendChild(mark)
                      } else {
                        frag.appendChild(document.createTextNode(part))
                      }
                    })
                    node.parentNode.replaceChild(frag, node)
                  })
                }}
                className="w-full bg-transparent text-sm text-white placeholder:text-white/80 outline-none"
              />
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => handleNavClick("notifications")}
                className="relative rounded-xl !bg-gradient-to-r !from-[#7B5CF0] !to-[#9B6FF3] 
  px-3 py-2 !text-white transition-all duration-200 hover:-translate-y-1"
                aria-label="Notifications"
              >
                🔔
                {unreadCount > 0 && (
                  <span style={{
                    position: 'absolute',
                    top: -4, right: -4,
                    background: '#EF4444',
                    color: '#fff',
                    borderRadius: 20,
                    padding: '1px 5px',
                    fontSize: 10,
                    fontWeight: 700,
                    lineHeight: 1.4,
                  }}>
                    {unreadCount}
                  </span>
                )}
              </button>
              <div className="flex items-center gap-3">
                <span className="text-sm font-medium text-white">
                  {userName || "Supervisor"}
                </span>
                {profilePhoto ? (
                  <img
                    src={profilePhoto}
                    alt="Profile"
                    style={{
                      width: 36, height: 36, borderRadius: '50%',
                      objectFit: 'cover', border: '2px solid #fff',
                    }}
                  />
                ) : (
                  <span className="flex h-9 w-9 items-center justify-center rounded-full 
    bg-white text-sm font-semibold text-gray-900">
                    {(userName || "SU")
                      .split(" ")
                      .map((part) => part[0])
                      .join("")
                      .slice(0, 2)
                      .toUpperCase()}
                  </span>
                )}
              </div>
            </div>
          </div>
        </header>

          <div className="flex-1 p-6">
            <Outlet />
          </div>
        </div>
      </main>
      {showLogoutModal && (
        <div
          style={{
            position: 'fixed', inset: 0,
            background: 'rgba(0,0,0,0.45)',
            display: 'flex', alignItems: 'center',
            justifyContent: 'center', zIndex: 9999,
            padding: 24,
          }}
        >
          <div style={{
            background: '#fff', borderRadius: 16,
            padding: 28, maxWidth: 380, width: '100%',
            boxShadow: '0 20px 60px rgba(0,0,0,0.15)',
            textAlign: 'center',
          }}>
            <div style={{
              width: 48, height: 48, borderRadius: '50%',
              background: '#FEE2E2', margin: '0 auto 16px',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 20,
            }}>
              🚪
            </div>
            <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#1F2937', margin: '0 0 8px' }}>
              Log out of Vantage IDD?
            </h3>
            <p style={{ fontSize: '0.875rem', color: '#6B7280', margin: '0 0 24px' }}>
              You will need to sign in again to access your dashboard.
            </p>
            <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
              <button
                onClick={() => setShowLogoutModal(false)}
                style={{
                  flex: 1, padding: '10px 20px',
                  background: '#F9FAFB', border: '1px solid #E5E7EB',
                  borderRadius: 8, fontSize: '0.875rem',
                  fontWeight: 500, color: '#374151', cursor: 'pointer',
                }}
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  setShowLogoutModal(false)
                  onLogout?.()
                }}
                style={{
                  flex: 1, padding: '10px 20px',
                  background: '#EF4444', border: 'none',
                  borderRadius: 8, fontSize: '0.875rem',
                  fontWeight: 600, color: '#fff', cursor: 'pointer',
                }}
              >
                Yes, log out
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}