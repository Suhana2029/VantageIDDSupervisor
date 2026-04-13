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
import { Outlet, useNavigate } from "react-router-dom";

export default function SupervisorLayout({
  pageTitle,
  userName,
  onLogout,
  activeNav,
  onNavChange,
}) {
  const navigate = useNavigate();
  function NavItem({ id, label, active, icon }) {
    return (
      <button
        type="button"
        onClick={() => onNavChange?.(id)}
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
        <span className="truncate">{label}</span>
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
            <div className="rounded-[16px] bg-white p-4 shadow-[0_10px_30px_rgba(123,92,240,0.12)]">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full border border-gray-200 bg-white text-[14px] font-medium text-gray-900">
                  SH
                </div>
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
                onClick={() => onNavChange?.("settings")}
                className="flex w-full cursor-pointer items-center gap-3 rounded-[12px] px-3 py-2.5 text-[14px] font-medium text-gray-900 transition-colors duration-200 ease-out hover:bg-white"
              >
                <span className="flex h-7 w-7 items-center justify-center text-gray-900">
                  <FileText size={20} strokeWidth={1.5} />
                </span>
                <span>Settings</span>
              </button>

              <button
                type="button"
                onClick={onLogout}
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
                  if (typeof window === "undefined") return;
                  const value = e.target.value.toLowerCase();
                  window.globalSearch = value;
                  window.dispatchEvent(new Event("searchUpdate"));
                }}
                className="w-full bg-transparent text-sm text-white placeholder:text-white/80 outline-none"
              />
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                className="rounded-xl !bg-gradient-to-r !from-[#7B5CF0] !to-[#9B6FF3] px-3 py-2 !text-white transition-all duration-200 hover:-translate-y-1"
                aria-label="Notifications"
              >
                🔔
              </button>
              <div className="flex items-center gap-3">
                <span className="text-sm font-medium text-white">
                  {userName || "Supervisor"}
                </span>
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-sm font-semibold text-gray-900">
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

          <div className="flex-1 p-6">
            <Outlet />
          </div>
        </div>
      </main>
    </div>
  );
}