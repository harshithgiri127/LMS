import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { AppLayout } from "@/components/layout/AppLayout";
import useAuth from "@/hooks/use-auth";
import { Lock, Star, CheckCircle2, Sparkles, X } from "lucide-react";

function apiGet(path: string, token: string) {
  return fetch(`/api${path}`, { headers: { Authorization: `Bearer ${token}` } }).then((r) => (r.ok ? r.json() : null));
}

interface World {
  id: string;
  number: number;
  title: string;
  subtitle: string;
  tollGateIds: string[]; // which real Toll Gates must be passed for this World to count as complete
  color: string; // tailwind gradient classes
}

// Each World maps to real Toll Gate(s) from the PKT system already built -- completion here
// is never invented, it's the same pass/fail data trainers manage from their dashboard.
const WORLDS: World[] = [
  { id: "w1", number: 1, title: "Process Basics", subtitle: "Pre-Order & Pre-Delivery", tollGateIds: ["1"], color: "from-sky-400 to-sky-600" },
  { id: "w2", number: 2, title: "Customer Experience", subtitle: "Post Delivery & Refunds", tollGateIds: ["2", "3"], color: "from-emerald-400 to-emerald-600" },
  { id: "w3", number: 3, title: "Escalation Desk", subtitle: "Complex Case Handling", tollGateIds: ["ed-1"], color: "from-orange-400 to-orange-600" },
  { id: "w4", number: 4, title: "Resolution Mastery", subtitle: "Lapsed Customer Recovery", tollGateIds: ["winback-1"], color: "from-purple-400 to-purple-600" },
  { id: "w5", number: 5, title: "Advanced CX", subtitle: "Reach Level 5 to complete", tollGateIds: [], color: "from-amber-400 to-amber-600" },
];

type WorldStatus = "locked" | "unlocked" | "completed";

function HeroFigure() {
  return (
    <motion.div animate={{ y: [0, -6, 0] }} transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}>
      <svg width="46" height="52" viewBox="0 0 46 52" fill="none">
        {/* cape */}
        <path d="M8 20C4 26 3 36 6 44L14 38L8 20Z" fill="#E2231A" />
        <path d="M38 20C42 26 43 36 40 44L32 38L38 20Z" fill="#E2231A" />
        {/* body */}
        <rect x="14" y="20" width="18" height="20" rx="6" fill="#2563EB" />
        {/* head */}
        <circle cx="23" cy="14" r="9" fill="#FBCFA0" />
        {/* mask */}
        <path d="M15 12C15 10 18 8 23 8C28 8 31 10 31 12V15C31 16.5 29 17.5 23 17.5C17 17.5 15 16.5 15 15V12Z" fill="#E2231A" />
        {/* emblem */}
        <path d="M20 24H26L28 28H24L22 32L20 28H16L20 24Z" fill="#FFD34D" />
      </svg>
    </motion.div>
  );
}

function WorldNode({ world, status, isCurrent, onClick, side }: {
  world: World; status: WorldStatus; isCurrent: boolean; onClick: () => void; side: "left" | "right";
}) {
  return (
    <div className={`flex items-center gap-4 ${side === "right" ? "flex-row-reverse text-right" : ""}`}>
      <motion.button
        onClick={status !== "locked" ? onClick : undefined}
        disabled={status === "locked"}
        whileHover={status !== "locked" ? { scale: 1.08 } : {}}
        whileTap={status !== "locked" ? { scale: 0.95 } : {}}
        className="relative shrink-0"
      >
        {status === "unlocked" && (
          <motion.span
            className={`absolute inset-0 rounded-full bg-gradient-to-br ${world.color}`}
            animate={{ scale: [1, 1.25, 1], opacity: [0.5, 0, 0.5] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: "easeOut" }}
          />
        )}
        <div
          className={`relative w-16 h-16 rounded-full flex items-center justify-center text-white font-black text-lg shadow-lg ${
            status === "locked" ? "bg-muted text-muted-foreground" : `bg-gradient-to-br ${world.color}`
          }`}
        >
          {status === "locked" ? <Lock className="w-6 h-6" /> : status === "completed" ? <Star className="w-7 h-7 fill-white" /> : world.number}
        </div>
        {isCurrent && (
          <div className="absolute -top-9 left-1/2 -translate-x-1/2">
            <HeroFigure />
          </div>
        )}
      </motion.button>
      <div className={`${status === "locked" ? "opacity-50" : ""}`}>
        <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">World {world.number}</p>
        <p className="text-sm font-bold text-foreground">{world.title}</p>
        <p className="text-xs text-muted-foreground">{world.subtitle}</p>
      </div>
    </div>
  );
}

function WorldCompleteModal({ world, onClose }: { world: World; onClose: () => void }) {
  return (
    <motion.div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
        onClick={(e) => e.stopPropagation()}
        className={`relative bg-gradient-to-br ${world.color} rounded-3xl p-8 max-w-sm w-full text-center text-white shadow-2xl`}
      >
        <button onClick={onClose} className="absolute top-3 right-3 text-white/70 hover:text-white"><X className="w-5 h-5" /></button>
        <Sparkles className="w-10 h-10 mx-auto mb-3" />
        <p className="text-xs font-black uppercase tracking-widest text-white/80">World {world.number} Cleared!</p>
        <h3 className="text-2xl font-bold mt-1">{world.title}</h3>
        <p className="text-sm text-white/80 mt-2">You're one step closer to becoming a SnapHero.</p>
      </motion.div>
    </motion.div>
  );
}

export default function SnapLandPage() {
  const { token, employee } = useAuth();
  const [, setLocation] = useLocation();
  const [passedGates, setPassedGates] = useState<Set<string> | null>(null);
  const [xp, setXp] = useState(0);
  const [celebrating, setCelebrating] = useState<World | null>(null);

  useEffect(() => {
    if (!token) return;
    const allGateIds = ["1", "2", "3", "ed-1", "winback-1"];
    Promise.all(allGateIds.map((id) => apiGet(`/toll-gate/${id}/status`, token))).then((results) => {
      const passed = new Set<string>();
      results.forEach((r, i) => {
        if (r?.hasAttended && r.score !== null && r.score >= 80) passed.add(allGateIds[i]);
      });
      setPassedGates(passed);
    });
    apiGet("/leaderboard", token).then((data) => {
      const selfEntry = (data ?? []).find((e: any) => e.employeeId === (employee as any)?.id);
      if (selfEntry) setXp(Math.round(selfEntry.overallScore));
    });
  }, [token, employee]);

  const level = Math.floor(xp / 100) + 1;

  const worldStatus = (world: World, index: number): WorldStatus => {
    if (!passedGates) return "locked";
    const isComplete =
      world.tollGateIds.length > 0
        ? world.tollGateIds.every((id) => passedGates.has(id))
        : level >= 5;
    if (isComplete) return "completed";
    if (index === 0) return "unlocked";
    const prevComplete = worldStatus(WORLDS[index - 1], index - 1) === "completed";
    return prevComplete ? "unlocked" : "locked";
  };

  const statuses = WORLDS.map((w, i) => worldStatus(w, i));
  const currentIndex = statuses.findIndex((s) => s === "unlocked");

  // Celebrate the first time a World newly completes -- tracked in localStorage, same pattern
  // as the Dashboard's badge celebrations, so it never re-fires on a later visit.
  useEffect(() => {
    if (!passedGates) return;
    const SEEN_KEY = "snapland_seen_completed_worlds";
    let seen: Set<string>;
    try {
      seen = new Set(JSON.parse(localStorage.getItem(SEEN_KEY) ?? "[]"));
    } catch {
      seen = new Set();
    }
    const newlyCompleted = WORLDS.find((w, i) => statuses[i] === "completed" && !seen.has(w.id));
    if (newlyCompleted) {
      setCelebrating(newlyCompleted);
      seen.add(newlyCompleted.id);
      try { localStorage.setItem(SEEN_KEY, JSON.stringify([...seen])); } catch { /* ignore */ }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [passedGates, xp]);

  return (
    <AppLayout title="SnapLand">
      <div className="max-w-2xl mx-auto flex flex-col gap-8 pb-12">
        <div
          className="rounded-2xl p-6 relative overflow-hidden text-center"
          style={{ background: "linear-gradient(135deg, #E2231A 0%, #A8170F 100%)" }}
        >
          <p className="text-white/80 text-xs font-bold uppercase tracking-widest">🎮 SnapLand</p>
          <h2 className="text-white font-black text-2xl mt-1">🦸 Become a SnapHero</h2>
          <p className="text-white/80 text-sm mt-1">Master every process. Clear every challenge.</p>
        </div>

        {!passedGates ? (
          <p className="text-center text-sm text-muted-foreground py-12">Loading your journey...</p>
        ) : (
          <div className="relative flex flex-col gap-10 py-4">
            {/* winding connector path */}
            <svg className="absolute left-1/2 top-8 bottom-8 -translate-x-1/2 w-4 -z-10" preserveAspectRatio="none" viewBox="0 0 4 100" style={{ height: "calc(100% - 4rem)" }}>
              <line x1="2" y1="0" x2="2" y2="100" stroke="hsl(var(--border))" strokeWidth="3" strokeDasharray="2 6" strokeLinecap="round" />
            </svg>

            {WORLDS.map((world, i) => (
              <div key={world.id} className={i % 2 === 0 ? "self-start ml-2" : "self-end mr-2"}>
                <WorldNode
                  world={world}
                  status={statuses[i]}
                  isCurrent={i === currentIndex}
                  side={i % 2 === 0 ? "left" : "right"}
                  onClick={() => setLocation("/pkt")}
                />
              </div>
            ))}
          </div>
        )}
      </div>

      <AnimatePresence>
        {celebrating && <WorldCompleteModal world={celebrating} onClose={() => setCelebrating(null)} />}
      </AnimatePresence>
    </AppLayout>
  );
}
