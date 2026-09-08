import { useEffect, useState } from "react";
import { Link } from "wouter";
import { AppLayout } from "@/components/layout/AppLayout";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import useAuth from "@/hooks/use-auth";
import {
  Flame, Trophy, Medal, Star, ChevronRight, Video, Bot,
  TrendingUp, CheckCircle2, User
} from "lucide-react";

// ---- helpers ----
function apiGet(path: string, token: string) {
  return fetch(`/api${path}`, { headers: { Authorization: `Bearer ${token}` } }).then((r) =>
    r.ok ? r.json() : null,
  );
}
function apiPost(path: string, token: string) {
  return fetch(`/api${path}`, { method: "POST", headers: { Authorization: `Bearer ${token}` } }).then((r) =>
    r.ok ? r.json() : null,
  );
}

type StreakData = {
  currentStreak: number;
  lastSeven: { date: string; label: string; present: boolean }[];
};
type BatchData = { percentage: number; daysPresent: number; totalDays: number; batchName: string };
type LeaderEntry = {
  rank: number;
  employeeName: string;
  overallScore: number;
  modulesCompleted: number;
};

// ---- sub-components ----

function WelcomeBanner({ name }: { name: string }) {
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const firstName = name?.split(" ")[0] ?? name;
  return (
    <div
      className="rounded-2xl p-6 flex flex-col gap-2 relative overflow-hidden"
      style={{ background: "linear-gradient(120deg, #E2231A 0%, #C81E16 60%, #A8170F 100%)" }}
    >
      <div className="absolute inset-0 opacity-5 pointer-events-none flex items-end justify-end p-4">
        <svg width="160" height="160" viewBox="0 0 48 48" fill="none">
          <path d="M16 4H30L42 16V32L30 44H16L4 32V16L16 4Z" fill="#fff" />
        </svg>
      </div>
      <p className="text-white/80 text-sm font-medium relative z-10">{greeting},</p>
      <h2 className="text-2xl font-bold text-white leading-tight relative z-10">{firstName}! 👋</h2>
      <p className="text-white/70 text-sm relative z-10 mt-1">Welcome back to your training. Keep the streak alive!</p>
    </div>
  );
}

function StreakCard({ data }: { data: StreakData | null }) {
  if (!data) return <Skeleton className="h-40 rounded-2xl" />;
  const today = new Date().toISOString().split("T")[0];

  return (
    <div className="bg-card border border-border rounded-2xl p-5 flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-orange-100 flex items-center justify-center">
            <Flame className="w-4 h-4 text-orange-500" />
          </div>
          <span className="font-bold text-foreground">Login Streak</span>
        </div>
        <Badge className="bg-orange-100 text-orange-700 border-0 text-xs font-bold">
          {data.currentStreak} day{data.currentStreak !== 1 ? "s" : ""}
        </Badge>
      </div>

      <div className="flex items-center gap-2">
        {data.lastSeven.map((day, idx) => (
          <div key={idx} className="flex flex-col items-center gap-1.5 flex-1">
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border-2 transition-all ${
                day.date === today
                  ? day.present
                    ? "bg-orange-500 border-orange-500 text-white"
                    : "border-orange-300 text-orange-400 bg-orange-50"
                  : day.present
                  ? "bg-orange-400 border-orange-400 text-white"
                  : "bg-muted border-border text-muted-foreground"
              }`}
            >
              {day.present && day.date !== today ? (
                <CheckCircle2 className="w-3.5 h-3.5" />
              ) : (
                day.label
              )}
            </div>
            <span className="text-[10px] text-muted-foreground font-medium">{day.label}</span>
          </div>
        ))}
      </div>

      <p className="text-xs text-muted-foreground">
        {data.currentStreak > 0
          ? `🔥 ${data.currentStreak}-day streak! Keep logging in daily to maintain it.`
          : "Log in every day to build your streak!"}
      </p>
    </div>
  );
}

function AttendanceCard({ data }: { data: BatchData | null }) {
  if (!data) return <Skeleton className="h-40 rounded-2xl" />;
  const pct = data.percentage;
  const radius = 36;
  const circ = 2 * Math.PI * radius;
  const dash = circ * (pct / 100);
  const color = pct >= 80 ? "#22c55e" : pct >= 60 ? "#f59e0b" : "#ef4444";

  return (
    <div className="bg-card border border-border rounded-2xl p-5 flex flex-col gap-4">
      <div className="flex items-center gap-2">
        <div className="w-8 h-8 rounded-xl bg-primary/10 flex items-center justify-center">
          <TrendingUp className="w-4 h-4 text-primary" />
        </div>
        <span className="font-bold text-foreground">Batch Attendance</span>
      </div>

      <div className="flex items-center gap-5">
        <div className="relative w-20 h-20 shrink-0">
          <svg width="80" height="80" viewBox="0 0 80 80" className="-rotate-90">
            <circle cx="40" cy="40" r={radius} fill="none" stroke="hsl(var(--border))" strokeWidth="8" />
            <circle
              cx="40"
              cy="40"
              r={radius}
              fill="none"
              stroke={color}
              strokeWidth="8"
              strokeDasharray={`${dash} ${circ}`}
              strokeLinecap="round"
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-lg font-bold text-foreground">{pct}%</span>
          </div>
        </div>

        <div className="flex flex-col gap-1">
          <p className="text-sm font-semibold text-foreground">{data.batchName}</p>
          <p className="text-xs text-muted-foreground">
            {data.daysPresent} of {data.totalDays} days attended
          </p>
          <Badge
            className={`text-xs border-0 w-fit mt-1 ${
              pct >= 80 ? "bg-green-100 text-green-700" : pct >= 60 ? "bg-amber-100 text-amber-700" : "bg-red-100 text-red-700"
            }`}
          >
            {pct >= 80 ? "✓ Above target" : pct >= 60 ? "⚠ Below target" : "✗ Low attendance"}
          </Badge>
        </div>
      </div>

      <p className="text-xs text-muted-foreground">Maintain attendance above 80% to receive your certificate.</p>
    </div>
  );
}

function LeaderboardCard({ entries, selfId }: { entries: LeaderEntry[] | null; selfId: number | undefined }) {
  if (!entries) return <Skeleton className="h-64 rounded-2xl" />;

  const selfEntry = entries.find((e: any) => e.employeeId === selfId);
  const top5 = entries.slice(0, 5);

  const rankIcon = (rank: number) => {
    if (rank === 1) return <Medal className="w-4 h-4 text-amber-500" />;
    if (rank === 2) return <Medal className="w-4 h-4 text-slate-400" />;
    if (rank === 3) return <Medal className="w-4 h-4 text-amber-700" />;
    return <span className="text-xs font-bold text-muted-foreground w-4 text-center">{rank}</span>;
  };

  return (
    <div className="bg-card border border-border rounded-2xl p-5 flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-amber-100 flex items-center justify-center">
            <Trophy className="w-4 h-4 text-amber-600" />
          </div>
          <span className="font-bold text-foreground">Leaderboard</span>
        </div>
        <Badge className="bg-muted text-muted-foreground border-0 text-xs">{entries.length} members</Badge>
      </div>

      <div className="flex flex-col gap-1">
        {top5.map((entry) => {
          const isSelf = (entry as any).employeeId === selfId;
          return (
            <div
              key={(entry as any).employeeId}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all ${
                isSelf ? "bg-primary/5 border border-primary/20" : "hover:bg-muted/50"
              }`}
            >
              <div className="w-5 flex items-center justify-center shrink-0">{rankIcon(entry.rank)}</div>
              <div className="w-7 h-7 rounded-full bg-gradient-to-br from-primary/20 to-primary/10 flex items-center justify-center shrink-0">
                <User className="w-3.5 h-3.5 text-primary" />
              </div>
              <span className={`flex-1 text-sm font-medium truncate ${isSelf ? "text-primary font-semibold" : "text-foreground"}`}>
                {isSelf ? "You" : entry.employeeName}
              </span>
              <div className="flex items-center gap-1 shrink-0">
                <Star className="w-3 h-3 text-amber-400" />
                <span className="text-xs font-bold text-foreground">{Math.round(entry.overallScore)}</span>
              </div>
            </div>
          );
        })}
      </div>

      {selfEntry && selfEntry.rank > 5 && (
        <div className="border-t border-dashed border-border pt-3">
          <div className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-primary/5 border border-primary/20">
            <div className="w-5 flex items-center justify-center shrink-0">
              <span className="text-xs font-bold text-primary">{selfEntry.rank}</span>
            </div>
            <div className="w-7 h-7 rounded-full bg-primary/20 flex items-center justify-center shrink-0">
              <User className="w-3.5 h-3.5 text-primary" />
            </div>
            <span className="flex-1 text-sm font-semibold text-primary">You</span>
            <div className="flex items-center gap-1 shrink-0">
              <Star className="w-3 h-3 text-amber-400" />
              <span className="text-xs font-bold text-primary">{Math.round(selfEntry.overallScore)}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function QuickActionCard({ icon: Icon, label, description, href, badge }: {
  icon: any; label: string; description: string; href: string; badge?: string;
}) {
  return (
    <Link href={href} className="block">
      <div className="bg-card border border-border rounded-2xl p-5 hover:shadow-md hover:border-primary/30 transition-all cursor-pointer group">
        <div className="flex items-center justify-between mb-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center group-hover:bg-primary/20 transition-colors">
            <Icon className="w-5 h-5 text-primary" />
          </div>
          {badge && (
            <Badge className="bg-green-100 text-green-700 border-0 text-xs">{badge}</Badge>
          )}
        </div>
        <p className="font-bold text-foreground text-sm">{label}</p>
        <p className="text-xs text-muted-foreground mt-0.5">{description}</p>
        <div className="flex items-center gap-1 mt-3 text-primary text-xs font-semibold">
          Open <ChevronRight className="w-3.5 h-3.5" />
        </div>
      </div>
    </Link>
  );
}

export default function DashboardPage() {
  const { token, employee } = useAuth();
  const [streak, setStreak] = useState<StreakData | null>(null);
  const [batch, setBatch] = useState<BatchData | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderEntry[] | null>(null);

  useEffect(() => {
    if (!token) return;

    // Check-in attendance for today
    apiPost("/attendance/checkin", token);

    // Fetch all dashboard data in parallel
    Promise.all([
      apiGet("/attendance/streak", token),
      apiGet("/attendance/batch", token),
      apiGet("/leaderboard", token),
    ]).then(([streakData, batchData, lbData]) => {
      if (streakData) setStreak(streakData);
      if (batchData) setBatch(batchData);
      if (lbData) setLeaderboard(lbData);
    });
  }, [token]);

  const name = employee?.name ?? "Learner";

  return (
    <AppLayout title="Dashboard">
      <div className="flex flex-col gap-6">
        <WelcomeBanner name={name} />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <StreakCard data={streak} />
          <AttendanceCard data={batch} />
        </div>

        <LeaderboardCard entries={leaderboard} selfId={(employee as any)?.id} />

        <div>
          <h3 className="text-sm font-bold text-muted-foreground uppercase tracking-wider mb-3">Quick Actions</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <QuickActionCard
              icon={Video}
              label="Training Videos"
              description="Continue your video lessons. Unlock the next module."
              href="/videos"
            />
            <QuickActionCard
              icon={Bot}
              label="Practice with AI"
              description="Simulate real customer scenarios and test your knowledge."
              href="/ai-coach"
              badge="Live"
            />
            <QuickActionCard
              icon={Trophy}
              label="Achievements"
              description="View your earned badges and track your progress."
              href="/achievements"
            />
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
