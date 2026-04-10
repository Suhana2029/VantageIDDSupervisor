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
import { useNavigate } from "react-router-dom";

export default function SupervisorLayout({
  pageTitle,
  userName,
  onLogout,
  activeNav,
  onNavChange,
  children,
}) {
  const navigate = useNavigate();
  function NavItem({ id, label, active, icon }) {
    return (
      <button
        type="button"
        onClick={() => onNavChange?.(id)}
        className={`flex w-full cursor-pointer items-center gap-3 rounded-[12px] px-3 py-2.5 text-[14px] font-medium transition-colors duration-200 ease-out ${
          active
            ? "bg-[rgba(123,77,255,0.1)] text-[#7B4DFF]"
            : "text-[#1F2937] hover:bg-[rgba(123,77,255,0.05)]"
        }`}
        aria-current={active ? "page" : undefined}
      >
        <span
          className={`flex h-7 w-7 items-center justify-center rounded-[12px] transition-colors duration-200 ${
            active ? "text-[#7B4DFF]" : "text-[#1F2937]"
          }`}
        >
          {icon}
        </span>
        <span className="truncate">{label}</span>
      </button>
    )
  }

  function SectionLabel({ children }) {
    return (
      <div className="mt-4 mb-2 text-[12px] font-medium uppercase text-[#9CA3AF]">
        {children}
      </div>
    )
  }

  return (
    <div className="flex min-h-screen gap-6 bg-[#F5F3FF] p-4 text-[#1F2937]">
      <aside
        className="flex w-[260px] flex-shrink-0 flex-col justify-between border-r border-[#E5E7EB] bg-[#FFFFFF] p-4"
      >
        <div className="flex-1 overflow-y-auto pr-1 [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-[#E5E7EB] [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb:hover]:bg-[#D1D5DB]">
          <div className="mb-3">
            <div className="text-[12px] font-medium text-[#9CA3AF]">Welcome to</div>
            <div className="mt-2 flex items-center gap-[10px]">
              <div
                style={{
                  width: "32px",
                  height: "32px",
                  backgroundColor: "#eee",
                  borderRadius: "6px",
                }}
              />
              <div
                onClick={() => navigate("/")}
                style={{
                  cursor: "pointer",
                  transition: "opacity 0.2s",
                }}
                onMouseEnter={(e) => (e.currentTarget.style.opacity = "0.7")}
                onMouseLeave={(e) => (e.currentTarget.style.opacity = "1")}
                className="text-[14px] font-medium text-[#1F2937]"
              >
                Cornerstone
              </div>
            </div>
          </div>

          <nav className="grid gap-2">
            <SectionLabel>DSP MANAGEMENT</SectionLabel>
            <NavItem
              id="dsp-roster"
              label="DSP Roster"
              active={activeNav === "dsp-roster"}
              icon={<Users size={20} strokeWidth={1.5} />}
            />
            <NavItem
              id="training-progress"
              label="Training Progress"
              active={activeNav === "training-progress"}
              icon={<BarChart3 size={20} strokeWidth={1.5} />}
            />
            <NavItem
              id="assessments"
              label="Assessments"
              active={activeNav === "assessments"}
              icon={<ClipboardCheck size={20} strokeWidth={1.5} />}
            />
            <NavItem
              id="at-risk-dsp"
              label="At-Risk DSPs"
              active={activeNav === "at-risk-dsp"}
              icon={<AlertTriangle size={20} strokeWidth={1.5} />}
            />

            <SectionLabel>INSIGHTS</SectionLabel>
            <NavItem
              id="analytics"
              label="Analytics"
              active={activeNav === "analytics"}
              icon={<LineChart size={20} strokeWidth={1.5} />}
            />
            <NavItem
              id="reports"
              label="Reports"
              active={activeNav === "reports"}
              icon={<FileText size={20} strokeWidth={1.5} />}
            />

            <SectionLabel>COACHING</SectionLabel>
            <NavItem
              id="coach-activity"
              label="Coach Activity"
              active={activeNav === "coach-activity"}
              icon={<MessageSquare size={20} strokeWidth={1.5} />}
            />

            <SectionLabel>MANAGEMENT</SectionLabel>
            <NavItem
              id="notifications"
              label="Notifications"
              active={activeNav === "notifications"}
              icon={<Bell size={20} strokeWidth={1.5} />}
            />
          </nav>
        </div>

        <div className="pt-6">
            <div className="rounded-[16px] bg-[#F5F3FF] p-4 shadow-[0_10px_30px_rgba(123,77,255,0.08)]">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white border border-[#E5E7EB] text-[14px] font-medium text-[#7B4DFF]">
                  SH
                </div>
                <div className="min-w-0">
                  <div className="truncate text-[14px] font-medium text-[#1F2937]">
                    Suhana
                  </div>
                  <div className="truncate text-[12px] font-medium text-[#9CA3AF]">
                    Supervisor
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-4 grid gap-2">
              <button
                type="button"
                onClick={() => onNavChange?.("settings")}
                className="flex w-full cursor-pointer items-center gap-3 rounded-[12px] px-3 py-2.5 text-[14px] font-medium text-[#1F2937] transition-colors duration-200 ease-out hover:bg-[rgba(123,77,255,0.05)]"
              >
                <span className="flex h-7 w-7 items-center justify-center text-[#1F2937]">
                  <FileText size={20} strokeWidth={1.5} />
                </span>
                <span>Settings</span>
              </button>

              <button
                type="button"
                onClick={onLogout}
                className="flex w-full cursor-pointer items-center gap-3 rounded-[12px] px-3 py-2.5 text-[14px] font-medium text-[#1F2937] transition-colors duration-200 ease-out hover:bg-[rgba(123,77,255,0.05)]"
              >
                <span className="flex h-7 w-7 items-center justify-center text-[#1F2937]">
                  <MessageSquare size={20} strokeWidth={1.5} />
                </span>
                <span>Logout</span>
              </button>
            </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="mx-4 mt-4 rounded-2xl bg-gradient-to-r from-[#7B4DFF] to-[#B06CFF] shadow-[0_10px_30px_rgba(123,77,255,0.2)]">
          <div className="mx-auto flex w-full max-w-[1400px] items-center justify-between gap-6 px-4 py-3">
            <div className="flex max-w-md flex-1 items-center rounded-full bg-white/20 px-4 py-2 text-sm text-white/95 backdrop-blur-sm">
              <span className="mr-2">⌕</span>
              <input
                type="text"
                placeholder="Search Dashboard..."
                onChange={(e) => {
                  if (typeof window === "undefined") return;
                  const value = e.target.value.toLowerCase();
                  window.globalSearch = value;
                  window.dispatchEvent(new Event("searchUpdate"));
                }}
                className="w-full bg-transparent text-sm text-white placeholder:text-white/80 outline-none"
              />
            </div>
            <div className="flex items-center gap-4">
              <button
                type="button"
                className="rounded-xl bg-white/20 px-3 py-2 text-white transition-all duration-200 hover:-translate-y-1"
                aria-label="Notifications"
              >
                🔔
              </button>
              <div className="flex items-center gap-3">
                <span className="text-sm font-medium text-white">
                  {userName || "Supervisor"}
                </span>
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-sm font-semibold text-[#7B4DFF]">
                  {(userName || "SU")
                    .split(" ")
                    .map((part) => part[0])
                    .join("")
                    .slice(0, 2)
                    .toUpperCase()}
                </span>
              </div>
            </div>
          </div>
        </header>

        <main className="min-h-0 flex-1 text-gray-900 bg-[#F5F3FF] p-6">
          {children}
        </main>
      </div>
    </div>
  );
}