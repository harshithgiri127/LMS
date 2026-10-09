import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  PlayCircle, Lock, ClipboardCheck, FileDown, CheckSquare, Trophy, Sparkles, X, ChevronLeft, ChevronRight,
  BarChart3, Users, Activity, SlidersHorizontal, UserPlus, Gauge,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import useAuth from "@/hooks/use-auth";

type Step = { icon: any; title: string; body: string; where: string; tone: string };

const ADVISOR_STEPS: Step[] = [
  { icon: Sparkles, tone: "from-rose-500 to-red-600", title: "Welcome to the Snapdeal Learning Hub", body: "This is where your training happens. In 2 minutes you will know where everything is. You can reopen this tour any time from “Take a tour” in the left menu.", where: "Left menu" },
  { icon: PlayCircle, tone: "from-sky-500 to-blue-600", title: "Videos — your training path", body: "Open Videos and pick your section (for example Win-back). Videos are grouped by subject. Watch each one fully with sound on — you can pause and go back 10 seconds, but you cannot skip ahead.", where: "Left menu → Videos" },
  { icon: Lock, tone: "from-slate-500 to-slate-700", title: "One video at a time", body: "The next video unlocks only after you finish the one before it. A locked card shows a lock — just complete the previous video. If you switch to another browser tab while watching, the video restarts, so stay on the page.", where: "Videos page" },
  { icon: ClipboardCheck, tone: "from-amber-500 to-orange-600", title: "Quick quiz after each video", body: "When a video ends, a short knowledge check appears. You need at least 70% to pass and open the next video. Not passed? Try again — questions and options are shuffled every time.", where: "Right after the video" },
  { icon: FileDown, tone: "from-emerald-500 to-green-600", title: "Download your scripts", body: "Press the red Download button on the Videos page (or Downloads in the menu) to get the Win-back Scripts Playbook. Keep it open while you practise.", where: "Videos page → Download" },
  { icon: CheckSquare, tone: "from-violet-500 to-purple-600", title: "PKT — your assessment", body: "PKT is your Process Knowledge Test. When a test is live you will see a red number next to PKT in the menu. Take it when your trainer tells you.", where: "Left menu → PKT" },
  { icon: Trophy, tone: "from-yellow-500 to-amber-600", title: "Track progress & have fun", body: "Achievements and Certifications show what you have earned. Play SnapLand Jump for a quick break. Stuck anywhere? Ask your trainer — you’re all set!", where: "Left menu" },
];

const TRAINER_STEPS: Step[] = [
  { icon: Sparkles, tone: "from-rose-500 to-red-600", title: "Welcome, Trainer", body: "This short tour shows where to manage batches, control what advisors can see, and watch their learning live. Reopen it any time from “Take a tour”.", where: "Left menu" },
  { icon: BarChart3, tone: "from-sky-500 to-blue-600", title: "Trainer Dashboard", body: "Your control room. Advisor status, PKT (Toll Gate) results and batch tools all live here. Open it from Trainer Dashboard in the menu.", where: "Left menu → Trainer Dashboard" },
  { icon: SlidersHorizontal, tone: "from-violet-500 to-purple-600", title: "Batch Video Access", body: "Tick which sections each batch can see. Batches are grouped Year → Month so the list stays short — the latest month opens first and search finds any batch. The “Video quiz” switch turns the post-video quiz on or off per batch.", where: "Trainer Dashboard" },
  { icon: UserPlus, tone: "from-emerald-500 to-green-600", title: "Create a new batch", body: "Type one advisor per line as “Name, User ID, Password”. User ID and password are optional — press “Suggest IDs & passwords” to fill them in, edit what you like, then Create. Download the CSV and share it; passwords cannot be viewed again later.", where: "Trainer Dashboard → Create New Batch" },
  { icon: Activity, tone: "from-amber-500 to-orange-600", title: "Live Learner Tracking", body: "Refreshes every 5 seconds. See who is watching right now, watch time, pauses, where they went back, tab switches, quiz attempts, scores and the exact questions they got wrong. Click any advisor for the full per-video detail.", where: "Trainer Dashboard → Live Learner Tracking" },
  { icon: Gauge, tone: "from-slate-500 to-slate-700", title: "You are never locked", body: "As a trainer, every video is open to you. You can seek, skip and play at 1.25x, 1.5x, 1.7x or 2x. Your own viewing is not counted in advisor tracking.", where: "Videos page" },
  { icon: FileDown, tone: "from-yellow-500 to-amber-600", title: "Downloads & questions", body: "Scripts for advisors sit under Downloads. PKT questions are managed from the Toll Gate cards on your dashboard. That’s the tour — happy training!", where: "Left menu → Downloads" },
];

const TRAINER_ROLES = ["trainer", "admin", "super_admin", "manager"];

export function GuidedTour() {
  const { employee } = useAuth();
  const kind = employee && TRAINER_ROLES.includes(employee.role) ? "trainer" : "advisor";
  const steps = kind === "trainer" ? TRAINER_STEPS : ADVISOR_STEPS;
  const [open, setOpen] = useState(false);
  const [i, setI] = useState(0);
  const storageKey = employee ? `lms_tour_v1_${employee.employeeId}_${kind}` : null;

  // Shown automatically the first time someone logs in with a given role.
  useEffect(() => {
    if (!storageKey) return;
    try {
      if (!localStorage.getItem(storageKey)) { setI(0); setOpen(true); }
    } catch { /* storage unavailable: skip auto-open */ }
  }, [storageKey]);

  useEffect(() => {
    const handler = () => { setI(0); setOpen(true); };
    window.addEventListener("lms:open-tour", handler);
    return () => window.removeEventListener("lms:open-tour", handler);
  }, []);

  const close = () => {
    setOpen(false);
    try { if (storageKey) localStorage.setItem(storageKey, "done"); } catch { /* ignore */ }
  };

  const step = steps[i];
  const Icon = step.icon;
  const last = i === steps.length - 1;

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} data-testid="guided-tour">
          <motion.div key={i} className="w-full max-w-lg bg-card rounded-3xl overflow-hidden shadow-2xl" initial={{ y: 16, opacity: 0, scale: 0.98 }} animate={{ y: 0, opacity: 1, scale: 1 }} transition={{ duration: 0.22 }}>
            <div className={`relative bg-gradient-to-br ${step.tone} text-white px-7 pt-8 pb-10`}>
              <button onClick={close} className="absolute top-4 right-4 w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center" aria-label="Skip tour"><X className="w-4 h-4" /></button>
              <div className="w-14 h-14 rounded-2xl bg-white/20 flex items-center justify-center mb-4"><Icon className="w-7 h-7" /></div>
              <p className="text-[11px] font-bold uppercase tracking-widest text-white/80 mb-1">{kind === "trainer" ? "Trainer tour" : "Getting started"} · Step {i + 1} of {steps.length}</p>
              <h2 className="text-2xl font-bold leading-tight">{step.title}</h2>
            </div>
            <div className="px-7 py-6 flex flex-col gap-4">
              <p className="text-sm text-foreground leading-relaxed">{step.body}</p>
              <p className="text-xs font-semibold text-muted-foreground bg-muted/60 rounded-lg px-3 py-2 w-fit">📍 {step.where}</p>
              <div className="flex items-center justify-between pt-2">
                <div className="flex gap-1.5">
                  {steps.map((_, d) => <span key={d} className={`h-1.5 rounded-full transition-all ${d === i ? "w-6 bg-primary" : "w-1.5 bg-border"}`} />)}
                </div>
                <div className="flex items-center gap-2">
                  {i > 0 ? (
                    <Button variant="outline" size="sm" onClick={() => setI(i - 1)} className="gap-1"><ChevronLeft className="w-4 h-4" /> Back</Button>
                  ) : (
                    <Button variant="ghost" size="sm" onClick={close}>Skip</Button>
                  )}
                  <Button size="sm" onClick={() => (last ? close() : setI(i + 1))} className="bg-primary hover:bg-primary/90 gap-1">
                    {last ? "Got it" : "Next"} {!last && <ChevronRight className="w-4 h-4" />}
                  </Button>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
