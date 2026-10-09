import { useState, useEffect } from "react";
import { Link, useLocation } from "wouter";
import { LayoutGrid, Video, CheckSquare, Bell, Trophy, Award, Bot, BarChart3, LogOut, ShieldCheck, Gamepad2, FileDown, Compass } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import useAuth from "@/hooks/use-auth";

function apiGet(path: string, token: string) {
  return fetch(`/api${path}`, { headers: { Authorization: `Bearer ${token}` } }).then((r) => (r.ok ? r.json() : null));
}

function NavItem({
  href,
  icon: Icon,
  label,
  badge,
  badgeType,
}: {
  href: string;
  icon: any;
  label: string;
  badge?: string;
  badgeType?: "red" | "green" | "neutral";
}) {
  const [location] = useLocation();
  const isActive = location === href || location.startsWith(`${href}/`);

  return (
    <Link href={href} className="w-full" data-testid={`nav-${label.toLowerCase().replace(/\s+/g, "-")}`}>
      <div
        className={`flex items-center justify-between px-3 py-2 text-sm rounded-lg transition-colors cursor-pointer border-l-4 ${
          isActive
            ? "bg-accent text-accent-foreground font-semibold border-primary"
            : "text-muted-foreground hover:bg-muted border-transparent"
        }`}
      >
        <div className="flex items-center gap-3">
          <Icon className="w-4 h-4" />
          <span>{label}</span>
        </div>
        {badge && (
          <span
            className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
              badgeType === "green"
                ? "bg-[var(--color-green-50)] text-[var(--color-green)]"
                : badgeType === "neutral"
                ? "bg-muted text-muted-foreground"
                : "bg-primary text-primary-foreground"
            }`}
          >
            {badge}
          </span>
        )}
      </div>
    </Link>
  );
}

// Real, live-computed badge counts for the nav items -- replaces the previous hardcoded
// badge="1" / badge="5" placeholders with numbers that actually reflect current state.
function useNavBadgeCounts() {
  const { token, employee } = useAuth();
  const [unreadNotifs, setUnreadNotifs] = useState(0);
  const [pendingPkt, setPendingPkt] = useState(0);
  const [achievementsUnlocked, setAchievementsUnlocked] = useState(0);
  const [certificationsEarned, setCertificationsEarned] = useState(0);

  useEffect(() => {
    if (!token) return;

    const refresh = () => {
      apiGet("/notifications/my", token).then((data) => {
        if (data) setUnreadNotifs(data.filter((n: any) => !n.isRead).length);
      });

      Promise.all([apiGet("/toll-gate-groups", token), apiGet("/pkt/history", token)]).then(([groupsData, historyData]) => {
        const groups = groupsData?.tollGates ?? [];
        const history = historyData ?? [];
        const availableIds = new Set(groups.filter((g: any) => g.available).map((g: any) => g.id));
        const attemptedIds = new Set(history.map((h: any) => String(h.moduleId ?? h.id)));
        let pending = 0;
        availableIds.forEach((id: any) => { if (!attemptedIds.has(String(id))) pending++; });
        setPendingPkt(pending);

        const passed = new Set(
          history
            .filter((h: any) => h.totalQuestions > 0 && h.correct / h.totalQuestions >= 0.85)
            .map((h: any) => h.moduleId),
        );
        setCertificationsEarned(passed.size);
      });

      Promise.all([
        apiGet("/attendance/streak", token),
        apiGet("/attendance/batch", token),
        apiGet("/leaderboard", token),
      ]).then(([streakData, batchData, lbData]) => {
        const streak = streakData?.currentStreak ?? 0;
        const attendancePct = batchData?.percentage ?? 0;
        const selfEntry = (lbData ?? []).find((e: any) => e.employeeId === employee?.id);
        const rank = selfEntry?.rank ?? null;
        let unlocked = 0;
        if (streak >= 7) unlocked++;
        if (attendancePct >= 90) unlocked++;
        if (rank !== null && rank <= 3) unlocked++;
        if (streak >= 30) unlocked++;
        setAchievementsUnlocked(unlocked);
      });
    };

    refresh();
    const id = setInterval(refresh, 60000);
    return () => clearInterval(id);
  }, [token, employee]);

  return { unreadNotifs, pendingPkt, achievementsUnlocked, certificationsEarned };
}

export function AppSidebar() {
  const { employee, logout } = useAuth();
  const [, navigate] = useLocation();
  const { unreadNotifs, pendingPkt, achievementsUnlocked, certificationsEarned } = useNavBadgeCounts();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const initials = employee?.name
    ? employee.name
        .split(" ")
        .map((n) => n[0])
        .join("")
        .substring(0, 2)
    : "SD";
  const canReviewVoicePractice = ["trainer", "manager", "admin", "super_admin"].includes(employee?.role ?? "");
  const isAdmin = ["admin", "super_admin"].includes(employee?.role ?? "");

  return (
    <aside className="w-[264px] h-screen bg-sidebar border-r border-border flex flex-col shrink-0 overflow-y-auto">
      <div className="p-6 flex items-center gap-3 border-b border-border/40">
        <svg width="34" height="34" viewBox="0 0 48 48" fill="none">
          <path d="M16 4H30L42 16V32L30 44H16L4 32V16L16 4Z" fill="#E2231A" />
          <path d="M14 14H22L28 20H20L14 14Z" fill="#fff" />
          <path d="M14 14L28 20L22 32H14L20 20L14 14Z" fill="#fff" fillOpacity="0.55" />
        </svg>
        <div className="flex flex-col">
          <span className="font-bold text-foreground text-sm tracking-tight leading-tight">Snapdeal</span>
          <span className="text-xs text-muted-foreground font-medium">Learning Hub</span>
        </div>
      </div>

      <div className="flex-1 py-6 px-4 flex flex-col gap-6">
        <div>
          <p className="text-[11px] font-bold text-muted-foreground/60 uppercase tracking-wider mb-2 px-3">Overview</p>
          <NavItem href="/dashboard" icon={LayoutGrid} label="Dashboard" />
          {canReviewVoicePractice && <NavItem href="/trainer-dashboard" icon={BarChart3} label="Trainer Dashboard" />}
          {isAdmin && <NavItem href="/admin-progress" icon={ShieldCheck} label="Admin Progress" />}
        </div>

        <div>
          <p className="text-[11px] font-bold text-muted-foreground/60 uppercase tracking-wider mb-2 px-3">Learning</p>
          <div className="flex flex-col gap-0.5">
            <NavItem href="/videos" icon={Video} label="Videos" />
            <NavItem href="/downloads" icon={FileDown} label="Downloads" />
            <NavItem href="/pkt" icon={CheckSquare} label="PKT" badge={pendingPkt > 0 ? String(pendingPkt) : undefined} />
          </div>
        </div>

        <div>
          <p className="text-[11px] font-bold text-muted-foreground/60 uppercase tracking-wider mb-2 px-3">Gamification</p>
          <NavItem href="/arcade" icon={Gamepad2} label="SnapLand Jump" badge="New" badgeType="green" />
        </div>

        <div>
          <p className="text-[11px] font-bold text-muted-foreground/60 uppercase tracking-wider mb-2 px-3">Updates</p>
          <NavItem href="/notifications" icon={Bell} label="What's New" badge={unreadNotifs > 0 ? String(unreadNotifs) : undefined} />
        </div>

        <div>
          <p className="text-[11px] font-bold text-muted-foreground/60 uppercase tracking-wider mb-2 px-3">Progress</p>
          <div className="flex flex-col gap-0.5">
            <NavItem href="/achievements" icon={Trophy} label="Achievements" badge={achievementsUnlocked > 0 ? String(achievementsUnlocked) : undefined} badgeType="green" />
            <NavItem href="/certifications" icon={Award} label="Certifications" badge={certificationsEarned > 0 ? String(certificationsEarned) : undefined} badgeType="green" />
          </div>
        </div>

        <div>
          <p className="text-[11px] font-bold text-muted-foreground/60 uppercase tracking-wider mb-2 px-3">Assistance</p>
          <NavItem href="/ai-coach" icon={Bot} label="Practice with AI" badge="Soon" badgeType="neutral" />
          {canReviewVoicePractice && <NavItem href="/voice-practice-results" icon={BarChart3} label="Voice Coach Results" />}
        </div>
      </div>

      <div className="p-4 border-t border-border mt-auto flex flex-col gap-1">
        <button
          type="button"
          onClick={() => window.dispatchEvent(new Event("lms:open-tour"))}
          className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-semibold text-primary bg-primary/5 hover:bg-primary/10 transition-colors"
          data-testid="button-take-tour"
        >
          <Compass className="w-4 h-4" /> Take a tour
        </button>
        <Link href="/profile" className="flex items-center gap-3 px-2 py-2 hover:bg-muted rounded-lg transition-colors cursor-pointer" data-testid="link-profile">
          <Avatar className="h-9 w-9 border border-border">
            <AvatarFallback className="bg-primary/10 text-primary text-xs font-semibold">{initials}</AvatarFallback>
          </Avatar>
          <div className="flex flex-col overflow-hidden">
            <span className="text-sm font-semibold text-foreground truncate">{employee?.name || "Employee"}</span>
            <span className="text-xs text-muted-foreground truncate">{employee?.role || "Team Member"} • {employee?.departmentName || "CS Ops"}</span>
          </div>
        </Link>
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-primary/5 hover:text-primary rounded-lg transition-colors cursor-pointer"
          data-testid="button-logout"
        >
          <LogOut className="w-4 h-4" />
          <span>Log out</span>
        </button>
      </div>
    </aside>
  );
}
