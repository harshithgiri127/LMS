import { useEffect, useState } from "react";
import { Link } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { AppLayout } from "@/components/layout/AppLayout";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import useAuth from "@/hooks/use-auth";
import { useListCourses, useGetMyProgress, useGetPktHistory } from "@workspace/api-client-react";
import {
  Flame, Trophy, Medal, Star, ChevronRight, Video, Bot,
  TrendingUp, CheckCircle2, User, Crown, Lock, Target, Zap, Award, Clock,
  PartyPopper, X, PlayCircle, CheckSquare, History
} from "lucide-react";

// Single source of truth for badge unlock thresholds -- used both for display (BadgeShowcase)
// and for detecting a NEWLY unlocked badge worth celebrating (in the main component below).
// Keeping this in one place means the two can never drift out of sync with each other.
function computeBadges(streak: number, attendancePct: number | null, rank: number | null) {
  return [
    { id: "streak7", label: "Week Warrior", desc: "7-day login streak", icon: Flame, unlocked: streak >= 7, color: "orange", current: Math.min(streak, 7), target: 7 },
    { id: "attendance90", label: "Reliable", desc: "90%+ attendance", icon: Target, unlocked: attendancePct !== null && attendancePct >= 90, color: "green", current: Math.min(attendancePct ?? 0, 90), target: 90 },
    { id: "top3", label: "Top Performer", desc: "Top 3 on leaderboard", icon: Trophy, unlocked: rank !== null && rank <= 3, color: "amber", current: null, target: null },
    { id: "streak30", label: "Habit Builder", desc: "30-day login streak", icon: Zap, unlocked: streak >= 30, color: "purple", current: Math.min(streak, 30), target: 30 },
  ];
}

const SEEN_BADGES_KEY = "lms_seen_unlocked_badges";
function loadSeenBadgeIds(): Set<string> {
  try {
    const raw = localStorage.getItem(SEEN_BADGES_KEY);
    return raw ? new Set(JSON.parse(raw)) : new Set();
  } catch { return new Set(); }
}
function saveSeenBadgeIds(ids: Set<string>) {
  try { localStorage.setItem(SEEN_BADGES_KEY, JSON.stringify([...ids])); } catch { /* ignore */ }
}

// A proper celebration moment the first time a badge unlocks -- not just quietly turning
// green in the grid. Only ever shown once per badge (tracked in localStorage), so it doesn't
// re-trigger on every page load once you've already seen it.
function BadgeCelebrationModal({ badge, onClose }: { badge: { label: string; desc: string; icon: any }; onClose: () => void }) {
  const Icon = badge.icon;
  const particles = Array.from({ length: 10 });
  return (
    <motion.div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.8, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.9 }}
        transition={{ type: "spring", stiffness: 300, damping: 22 }}
        onClick={(e) => e.stopPropagation()}
        className="relative bg-card rounded-3xl p-8 max-w-sm w-full text-center flex flex-col items-center gap-4 shadow-2xl overflow-hidden"
      >
        <div className="absolute inset-0 pointer-events-none">
          {particles.map((_, i) => {
            const angle = (i / particles.length) * Math.PI * 2;
            const dist = 100 + (i % 3) * 30;
            return (
              <motion.span
                key={i}
                className="absolute left-1/2 top-1/2 rounded-full"
                style={{ width: 5, height: 5, backgroundColor: ["#E2231A", "#FFD34D", "#22c55e"][i % 3] }}
                initial={{ x: 0, y: 0, opacity: 1 }}
                animate={{ x: Math.cos(angle) * dist, y: Math.sin(angle) * dist, opacity: 0 }}
                transition={{ duration: 1.2, ease: "easeOut" }}
              />
            );
          })}
        </div>
        <button onClick={onClose} className="absolute top-3 right-3 text-muted-foreground hover:text-foreground">
          <X className="w-4 h-4" />
        </button>
        <motion.div
          initial={{ scale: 0, rotate: -20 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: "spring", stiffness: 260, damping: 14, delay: 0.15 }}
          className="w-20 h-20 rounded-full bg-gradient-to-br from-amber-300 to-amber-500 flex items-center justify-center shadow-lg relative z-10"
        >
          <Icon className="w-10 h-10 text-white" />
        </motion.div>
        <div className="relative z-10">
          <p className="text-xs font-black uppercase tracking-widest text-amber-600 flex items-center justify-center gap-1.5">
            <PartyPopper className="w-3.5 h-3.5" /> Badge Unlocked
          </p>
          <h3 className="text-xl font-bold text-foreground mt-1">{badge.label}</h3>
          <p className="text-sm text-muted-foreground mt-1">{badge.desc}</p>
        </div>
        <button onClick={onClose} className="relative z-10 mt-2 bg-primary hover:bg-primary/90 text-white font-bold px-6 py-2.5 rounded-xl text-sm transition-colors">
          Awesome!
        </button>
      </motion.div>
    </motion.div>
  );
}

interface ActivityItem {
  id: string;
  type: "lesson" | "pkt";
  title: string;
  detail: string;
  timestamp: string;
}

// Honest activity feed -- built only from real completed-lesson and PKT-attempt records
// already fetched elsewhere on this page. Nothing here is invented or simulated.
function RecentActivityFeed({ items }: { items: ActivityItem[] }) {
  if (items.length === 0) {
    return (
      <div className="bg-card border border-border rounded-2xl p-5">
        <div className="flex items-center gap-2 mb-2">
          <div className="w-8 h-8 rounded-xl bg-slate-100 flex items-center justify-center">
            <History className="w-4 h-4 text-slate-600" />
          </div>
          <span className="font-bold text-foreground">Recent Activity</span>
        </div>
        <p className="text-sm text-muted-foreground py-4 text-center">Nothing here yet -- watch a video or attempt a PKT to see it appear.</p>
      </div>
    );
  }
  return (
    <div className="bg-card border border-border rounded-2xl p-5">
      <div className="flex items-center gap-2 mb-4">
        <div className="w-8 h-8 rounded-xl bg-slate-100 flex items-center justify-center">
          <History className="w-4 h-4 text-slate-600" />
        </div>
        <span className="font-bold text-foreground">Recent Activity</span>
      </div>
      <div className="flex flex-col gap-1">
        {items.map((item, idx) => {
          const Icon = item.type === "lesson" ? PlayCircle : CheckSquare;
          const iconColor = item.type === "lesson" ? "text-blue-600 bg-blue-100" : "text-primary bg-primary/10";
          return (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3, delay: idx * 0.05 }}
              className="flex items-center gap-3 py-2.5 border-b border-border/60 last:border-0"
            >
              <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${iconColor}`}>
                <Icon className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-foreground truncate">{item.title}</p>
                <p className="text-xs text-muted-foreground">{item.detail}</p>
              </div>
              <span className="text-[11px] text-muted-foreground shrink-0">
                {new Date(item.timestamp).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
              </span>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

// Lightweight count-up animation for numbers (XP, %, etc.) -- no extra dependency needed.
function useCountUp(target: number, durationMs = 900) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    let raf: number;
    const start = performance.now();
    const from = 0;
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3); // ease-out cubic
      setValue(Math.round(from + (target - from) * eased));
      if (progress < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, durationMs]);
  return value;
}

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

// A gentle fade+rise entrance wrapper -- used to stagger every major section on load so the
// page feels alive without being showy. delay is in seconds.
function Reveal({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay, ease: "easeOut" }}
    >
      {children}
    </motion.div>
  );
}

// ---- sub-components ----
// ─── Badge Showcase ────────────────────────────────────────────────────────────
// Deliberately kept to a handful of MEANINGFUL, threshold-based badges rather than handing
// one out for every click -- research on LMS gamification is consistent that over-awarding
// badges makes them stop meaning anything. Each one below ties to a real, visible milestone
// already shown elsewhere on this page (streak, attendance, rank), so nothing here is invented.
function BadgeShowcase({ streak, attendancePct, rank }: { streak: number; attendancePct: number | null; rank: number | null }) {
  const badges = computeBadges(streak, attendancePct, rank);

  const gradients: Record<string, string> = {
    orange: "from-orange-400 to-orange-600",
    green: "from-emerald-400 to-emerald-600",
    amber: "from-amber-400 to-amber-600",
    purple: "from-purple-400 to-purple-600",
  };
  const glowColors: Record<string, string> = {
    orange: "shadow-orange-300/50",
    green: "shadow-emerald-300/50",
    amber: "shadow-amber-300/50",
    purple: "shadow-purple-300/50",
  };

  return (
    <div className="bg-card border border-border rounded-2xl p-5">
      <div className="flex items-center gap-2 mb-4">
        <div className="w-8 h-8 rounded-xl bg-amber-100 flex items-center justify-center">
          <Award className="w-4 h-4 text-amber-600" />
        </div>
        <span className="font-bold text-foreground">Badges</span>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {badges.map((badge, idx) => {
          const Icon = badge.icon;
          return (
            <motion.div
              key={badge.id}
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              whileHover={badge.unlocked ? { y: -4, scale: 1.02 } : {}}
              transition={{ duration: 0.3, delay: idx * 0.08, ease: "easeOut" }}
              className={`relative flex flex-col items-center text-center gap-2 p-4 rounded-2xl overflow-hidden ${
                badge.unlocked
                  ? `bg-gradient-to-br ${gradients[badge.color]} shadow-lg ${glowColors[badge.color]}`
                  : "bg-gradient-to-b from-muted/50 to-muted/20 border border-border"
              }`}
            >
              {/* Shine sweep across unlocked badges */}
              {badge.unlocked && (
                <motion.div
                  className="absolute inset-0 pointer-events-none"
                  style={{ background: "linear-gradient(115deg, transparent 40%, rgba(255,255,255,0.35) 50%, transparent 60%)" }}
                  initial={{ x: "-120%" }}
                  animate={{ x: "120%" }}
                  transition={{ duration: 1.4, delay: 1 + idx * 0.15, repeat: Infinity, repeatDelay: 3, ease: "easeInOut" }}
                />
              )}
              <motion.div
                className={`relative w-11 h-11 rounded-full flex items-center justify-center ${badge.unlocked ? "bg-white/25" : "bg-card shadow-sm border border-border"}`}
                animate={badge.unlocked ? { scale: [1, 1.08, 1] } : {}}
                transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
              >
                {badge.unlocked ? <Icon className="w-5 h-5 text-white" strokeWidth={2.2} /> : <Icon className="w-5 h-5 text-muted-foreground/50" strokeWidth={2} />}
              </motion.div>
              <p className={`relative text-xs font-bold ${badge.unlocked ? "text-white" : "text-foreground"}`}>{badge.label}</p>
              <p className={`relative text-[10px] leading-tight ${badge.unlocked ? "text-white/80" : "text-muted-foreground"}`}>{badge.desc}</p>

              {/* Real progress toward locked badges -- honest numbers, not just a bare lock */}
              {!badge.unlocked && badge.target !== null && (
                <div className="relative w-full flex flex-col gap-1 mt-0.5">
                  <div className="h-1.5 w-full rounded-full bg-border overflow-hidden">
                    <motion.div
                      className={`h-full rounded-full bg-gradient-to-r ${gradients[badge.color]}`}
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.round(((badge.current ?? 0) / badge.target) * 100)}%` }}
                      transition={{ duration: 0.8, delay: 0.3, ease: "easeOut" }}
                    />
                  </div>
                  <p className="text-[9px] text-muted-foreground font-medium">
                    {badge.id === "attendance90" ? `${Math.round(badge.current ?? 0)}% / ${badge.target}%` : `${badge.current} / ${badge.target} days`}
                  </p>
                </div>
              )}
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

// ─── Daily Quest ───────────────────────────────────────────────────────────────
// A simple, always-visible nudge toward today's most useful action. Framed as a "quest" with
// a clear reward (keeping the streak alive) -- the loss-aversion framing that makes Duolingo's
// streak mechanic work, applied honestly here (no fake timers or invented rewards).
// Bold, colorful stat cards -- same visual language as the Trainer Dashboard's cohort
// overview cards, brought over here so the advisor dashboard has that same "fascinating"
// punch instead of small icons crammed into the banner. Numbers are the same real,
// already-computed values (trainingHours/courseCount/tollGatesPassed), just given more
// visual weight.
function BoldStatCard({ label, value, bg, icon: Icon, delay = 0 }: {
  label: string; value: number; bg: string; icon: any; delay?: number;
}) {
  const animatedValue = useCountUp(value);
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay, ease: "easeOut" }}
      whileHover={{ y: -3 }}
      className={`rounded-2xl p-5 flex items-center justify-between ${bg} shadow-sm`}
    >
      <div>
        <p className="text-3xl font-bold text-white">{animatedValue}</p>
        <p className="text-xs font-medium text-white/85 mt-1">{label}</p>
      </div>
      <div className="w-11 h-11 rounded-full bg-white/15 flex items-center justify-center shrink-0">
        <Icon className="w-5 h-5 text-white" />
      </div>
    </motion.div>
  );
}

function DailyQuestCard() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="rounded-2xl p-5 border border-primary/20 bg-gradient-to-r from-primary/5 to-transparent flex items-center justify-between gap-4 flex-wrap"
    >
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
          <Target className="w-5 h-5 text-primary" />
        </div>
        <div>
          <p className="text-sm font-bold text-foreground">Today's Quest</p>
          <p className="text-xs text-muted-foreground mt-0.5">Watch one training video today to keep your streak alive.</p>
        </div>
      </div>
      <Link href="/videos">
        <motion.span
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-white bg-primary hover:bg-primary/90 px-4 py-2 rounded-xl cursor-pointer"
        >
          Start now <ChevronRight className="w-3.5 h-3.5" />
        </motion.span>
      </Link>
    </motion.div>
  );
}


type InProgressCourse = { id: number; name: string; percent: number };

function WelcomeBanner({ name, xp, trainingHours, courseCount, tollGatesPassed, inProgressCourses }: {
  name: string; xp: number; trainingHours: number; courseCount: number; tollGatesPassed: number;
  inProgressCourses: InProgressCourse[];
}) {
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const firstName = name?.split(" ")[0] ?? name;

  // Simple, transparent level curve: 100 XP per level. Shown as a small crown chip with a
  // progress ring toward the next level -- gives the same "always making progress" feeling
  // Duolingo's level system does, without inventing hidden math.
  const level = Math.floor(xp / 100) + 1;
  const xpIntoLevel = xp % 100;
  const ringRadius = 15;
  const ringCirc = 2 * Math.PI * ringRadius;
  const ringDash = ringCirc * (xpIntoLevel / 100);
  const animatedXp = useCountUp(xp);

  return (
    <div
      className="rounded-2xl p-6 flex flex-col gap-2 relative overflow-hidden"
      style={{
        background: "linear-gradient(120deg, #E2231A 0%, #C81E16 60%, #A8170F 100%)",
        backgroundSize: "200% 200%",
        animation: "bannerDrift 16s ease-in-out infinite",
      }}
    >
      <div className="absolute inset-0 opacity-5 pointer-events-none flex items-end justify-end p-4">
        <svg width="160" height="160" viewBox="0 0 48 48" fill="none">
          <path d="M16 4H30L42 16V32L30 44H16L4 32V16L16 4Z" fill="#fff" />
        </svg>
      </div>

      {/* small floating hexagon accents, purely ambient */}
      <motion.svg
        width="28" height="28" viewBox="0 0 48 48" fill="none"
        style={{ position: "absolute", top: "18%", left: "62%", opacity: 0.12 }}
        animate={{ y: [0, -8, 0] }}
        transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
      >
        <path d="M16 4H30L42 16V32L30 44H16L4 32V16L16 4Z" fill="#fff" />
      </motion.svg>
      <motion.svg
        width="18" height="18" viewBox="0 0 48 48" fill="none"
        style={{ position: "absolute", bottom: "14%", left: "78%", opacity: 0.15 }}
        animate={{ y: [0, -6, 0] }}
        transition={{ duration: 4, delay: 1, repeat: Infinity, ease: "easeInOut" }}
      >
        <path d="M16 4H30L42 16V32L30 44H16L4 32V16L16 4Z" fill="#fff" />
      </motion.svg>

      {/* one-time diagonal shimmer sweep on load */}
      <motion.div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: "linear-gradient(100deg, transparent 30%, rgba(255,255,255,0.16) 45%, transparent 60%)",
        }}
        initial={{ x: "-120%" }}
        animate={{ x: "120%" }}
        transition={{ duration: 1.1, delay: 0.3, ease: "easeInOut" }}
      />

      <div className="flex items-start justify-between gap-4 relative z-10 flex-wrap">
        <div>
          <p className="text-white/80 text-sm font-medium">{greeting},</p>
          <h2 className="text-2xl font-bold text-white leading-tight">{firstName}! 👋</h2>
          <p className="text-white/70 text-sm mt-1">Here's your progress this week.</p>

          {/* In-progress course chips -- only real courses with partial completion, up to 3 */}
          {inProgressCourses.length > 0 && (
            <motion.div
              className="flex items-center gap-4 mt-3 flex-wrap"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.2 }}
            >
              {inProgressCourses.map((c) => (
                <div key={c.id} className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-full bg-white/20 flex items-center justify-center text-[10px] font-bold text-white shrink-0">
                    {c.name.slice(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <p className="text-white text-xs font-semibold leading-none">{c.name}</p>
                    <p className="text-white/70 text-[11px] mt-0.5">{c.percent}%</p>
                  </div>
                </div>
              ))}
            </motion.div>
          )}
        </div>

        <div className="flex items-center gap-5 shrink-0">
          {/* Level chip with progress ring toward next level */}
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.4, delay: 0.3 }}
            className="flex flex-col items-center gap-1 bg-white/15 backdrop-blur-sm rounded-2xl px-4 py-3 shrink-0"
          >
            <div className="relative w-10 h-10">
              <svg width="40" height="40" viewBox="0 0 40 40" className="-rotate-90">
                <circle cx="20" cy="20" r={ringRadius} fill="none" stroke="rgba(255,255,255,0.25)" strokeWidth="4" />
                <motion.circle
                  cx="20" cy="20" r={ringRadius} fill="none" stroke="#FFD34D" strokeWidth="4" strokeLinecap="round"
                  strokeDasharray={`${ringCirc} ${ringCirc}`}
                  initial={{ strokeDashoffset: ringCirc }}
                  animate={{ strokeDashoffset: ringCirc - ringDash }}
                  transition={{ duration: 1, delay: 0.5, ease: "easeOut" }}
                />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <Crown className="w-4 h-4 text-amber-300" />
              </div>
            </div>
            <p className="text-white text-xs font-bold whitespace-nowrap">Level {level}</p>
            <p className="text-white/70 text-[10px] font-medium whitespace-nowrap">{animatedXp} XP</p>
          </motion.div>
        </div>
      </div>

      <style>{`
        @keyframes bannerDrift {
          0%, 100% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
        }
      `}</style>
    </div>
  );
}

function StreakCard({ data }: { data: StreakData | null }) {
  if (!data) return <Skeleton className="h-40 rounded-2xl" />;
  const today = new Date().toISOString().split("T")[0];

  return (
    <div className="bg-card border border-border rounded-2xl p-5 flex flex-col gap-4 hover:shadow-md transition-shadow duration-300">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <motion.div
            className="w-8 h-8 rounded-xl bg-orange-100 flex items-center justify-center"
            animate={data.currentStreak > 0 ? { scale: [1, 1.12, 1] } : {}}
            transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
          >
            <Flame className="w-4 h-4 text-orange-500" />
          </motion.div>
          <span className="font-bold text-foreground">Login Streak</span>
        </div>
        <Badge className="bg-orange-100 text-orange-700 border-0 text-xs font-bold">
          {data.currentStreak} day{data.currentStreak !== 1 ? "s" : ""}
        </Badge>
      </div>

      <div className="flex items-center gap-2">
        {data.lastSeven.map((day, idx) => (
          <motion.div
            key={idx}
            className="flex flex-col items-center gap-1.5 flex-1"
            initial={{ opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.3, delay: idx * 0.06, ease: "easeOut" }}
          >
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
          </motion.div>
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
    <div className="bg-card border border-border rounded-2xl p-5 flex flex-col gap-4 hover:shadow-md transition-shadow duration-300">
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
            <motion.circle
              cx="40"
              cy="40"
              r={radius}
              fill="none"
              stroke={color}
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={`${circ} ${circ}`}
              initial={{ strokeDashoffset: circ }}
              animate={{ strokeDashoffset: circ - dash }}
              transition={{ duration: 1, delay: 0.2, ease: "easeOut" }}
            />
          </svg>
          <motion.div
            className="absolute inset-0 flex items-center justify-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.4, delay: 0.8 }}
          >
            <span className="text-lg font-bold text-foreground">{pct}%</span>
          </motion.div>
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
    <div className="bg-card border border-border rounded-2xl p-5 flex flex-col gap-4 hover:shadow-md transition-shadow duration-300">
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
        {top5.map((entry, idx) => {
          const isSelf = (entry as any).employeeId === selfId;
          return (
            <motion.div
              key={(entry as any).employeeId}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3, delay: idx * 0.06, ease: "easeOut" }}
              whileHover={{ x: 2 }}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-colors ${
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
            </motion.div>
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
      <motion.div
        whileHover={{ y: -4 }}
        transition={{ duration: 0.2, ease: "easeOut" }}
        className="bg-card border border-border rounded-2xl p-5 hover:shadow-lg hover:border-primary/30 transition-shadow cursor-pointer group"
      >
        <div className="flex items-center justify-between mb-3">
          <motion.div
            className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center group-hover:bg-primary/20 transition-colors"
            whileHover={{ rotate: 8, scale: 1.08 }}
            transition={{ duration: 0.2 }}
          >
            <Icon className="w-5 h-5 text-primary" />
          </motion.div>
          {badge && (
            <Badge className="bg-green-100 text-green-700 border-0 text-xs">{badge}</Badge>
          )}
        </div>
        <p className="font-bold text-foreground text-sm">{label}</p>
        <p className="text-xs text-muted-foreground mt-0.5">{description}</p>
        <div className="flex items-center gap-1 mt-3 text-primary text-xs font-semibold">
          Open <ChevronRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-1" />
        </div>
      </motion.div>
    </Link>
  );
}

export default function DashboardPage() {
  const { token, employee } = useAuth();
  const [streak, setStreak] = useState<StreakData | null>(null);
  const [batch, setBatch] = useState<BatchData | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderEntry[] | null>(null);

  const authRequest = token ? { headers: { Authorization: `Bearer ${token}` } } : undefined;
  const { data: courses } = useListCourses({ request: authRequest });
  const { data: myProgress } = useGetMyProgress({ request: authRequest });
  const { data: pktHistory } = useGetPktHistory({ request: authRequest });

  useEffect(() => {
    if (!token) return;

    // Record today's check-in FIRST, and wait for it, before asking for streak/attendance --
    // otherwise the streak calculation can run before today's check-in row actually exists,
    // undercounting the streak by one day.
    apiPost("/attendance/checkin", token).finally(() => {
      Promise.all([
        apiGet("/attendance/streak", token),
        apiGet("/attendance/batch", token),
        apiGet("/leaderboard", token),
      ]).then(([streakData, batchData, lbData]) => {
        if (streakData) setStreak(streakData);
        if (batchData) setBatch(batchData);
        if (lbData) setLeaderboard(lbData);
      });
    });
  }, [token]);

  const name = employee?.name ?? "Learner";

  // Derived gamification values -- computed from data already fetched above, nothing invented
  // or stored separately. XP is the same overallScore already shown on the leaderboard.
  const selfLeaderEntry = leaderboard?.find((e: any) => e.employeeId === (employee as any)?.id) ?? null;
  const xp = selfLeaderEntry ? Math.round(selfLeaderEntry.overallScore) : 0;
  const rank = selfLeaderEntry?.rank ?? null;

  // Real course/hours/toll-gate stats for the banner -- every number below is computed from
  // actual fetched data (courses+lessons, completed-lesson progress, PKT attempt history).
  // Nothing here is a placeholder or invented figure.
  const completedLessonIds = new Set(
    (myProgress ?? []).filter((p: any) => p.status === "completed").map((p: any) => p.lessonId)
  );
  const allLessons = (courses ?? []).flatMap((c: any) => c.lessons ?? []);
  const trainingHours = Math.round(
    allLessons.filter((l: any) => completedLessonIds.has(l.id)).reduce((sum: number, l: any) => sum + (l.durationMins ?? 0), 0) / 60
  );
  const courseCount = (courses ?? []).length;
  // A Toll Gate counts as "passed" the first time any attempt on that module clears 85%.
  const passedModuleIds = new Set(
    (pktHistory ?? [])
      .filter((s: any) => s.totalQuestions > 0 && s.correct / s.totalQuestions >= 0.85)
      .map((s: any) => s.moduleId)
  );
  const tollGatesPassed = passedModuleIds.size;

  const inProgressCourses = (courses ?? [])
    .map((c: any) => {
      const lessons = c.lessons ?? [];
      if (lessons.length === 0) return null;
      const completed = lessons.filter((l: any) => completedLessonIds.has(l.id)).length;
      const percent = Math.round((completed / lessons.length) * 100);
      return { id: c.id, name: c.title, percent };
    })
    .filter((c: any) => c && c.percent > 0 && c.percent < 100)
    .slice(0, 3) as InProgressCourse[];

  // Celebration detection: compare currently-unlocked badges against the set we've already
  // shown a celebration for (tracked in localStorage). Only the FIRST time a badge unlocks
  // does this fire -- reloading the page after that never re-triggers it.
  const [celebrationBadge, setCelebrationBadge] = useState<ReturnType<typeof computeBadges>[number] | null>(null);
  useEffect(() => {
    if (!streak || !batch) return; // wait until real data has loaded
    const currentBadges = computeBadges(streak.currentStreak, batch.percentage, rank);
    const seen = loadSeenBadgeIds();
    const newlyUnlocked = currentBadges.find((b) => b.unlocked && !seen.has(b.id));
    if (newlyUnlocked) {
      setCelebrationBadge(newlyUnlocked);
      seen.add(newlyUnlocked.id);
      saveSeenBadgeIds(seen);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [streak, batch, rank]);

  // Recent Activity: built only from real completed-lesson and PKT-attempt records already
  // fetched above for other cards on this page -- nothing simulated.
  const activityItems: ActivityItem[] = [
    ...(myProgress ?? [])
      .filter((p: any) => p.status === "completed" && p.updatedAt)
      .map((p: any) => ({
        id: `lesson-${p.id}`,
        type: "lesson" as const,
        title: p.lessonTitle || "Training video",
        detail: "Video completed",
        timestamp: p.updatedAt,
      })),
    ...(pktHistory ?? []).map((h: any) => ({
      id: `pkt-${h.id}`,
      type: "pkt" as const,
      title: h.moduleName || "PKT Toll Gate",
      detail: `Scored ${h.correct}/${h.totalQuestions}`,
      timestamp: h.completedAt,
    })),
  ]
    .filter((item) => item.timestamp)
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    .slice(0, 6);

  return (
    <AppLayout title="Dashboard">
      <AnimatePresence>
        {celebrationBadge && (
          <BadgeCelebrationModal badge={celebrationBadge} onClose={() => setCelebrationBadge(null)} />
        )}
      </AnimatePresence>
      <div className="flex flex-col gap-6">
        <Reveal delay={0}>
          <WelcomeBanner
            name={name} xp={xp}
            trainingHours={trainingHours} courseCount={courseCount} tollGatesPassed={tollGatesPassed}
            inProgressCourses={inProgressCourses}
          />
        </Reveal>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <BoldStatCard label="Training Hours" value={trainingHours} bg="bg-gradient-to-br from-slate-700 to-slate-900" icon={Clock} delay={0.04} />
          <BoldStatCard label="Courses" value={courseCount} bg="bg-gradient-to-br from-blue-500 to-blue-700" icon={Video} delay={0.08} />
          <BoldStatCard label="Toll Gates Passed" value={tollGatesPassed} bg="bg-gradient-to-br from-amber-500 to-amber-700" icon={Award} delay={0.12} />
        </div>

        <Reveal delay={0.06}>
          <DailyQuestCard />
        </Reveal>

        <Reveal delay={0.12}>
          <BadgeShowcase streak={streak?.currentStreak ?? 0} attendancePct={batch?.percentage ?? null} rank={rank} />
        </Reveal>

        <Reveal delay={0.18}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <StreakCard data={streak} />
            <AttendanceCard data={batch} />
          </div>
        </Reveal>

        <Reveal delay={0.24}>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <LeaderboardCard entries={leaderboard} selfId={(employee as any)?.id} />
            <RecentActivityFeed items={activityItems} />
          </div>
        </Reveal>

        <Reveal delay={0.3}>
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
        </Reveal>
      </div>
    </AppLayout>
  );
}
