import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { useLogin } from "@workspace/api-client-react";
import useAuth from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import {
  ArrowRight, Headphones, Play, FileText, LayoutGrid,
  MessageSquare, Bot, ListChecks, ThumbsUp,
  Gauge, CheckCircle2, HelpCircle, BarChart3, Award,
  Volume2, VolumeX,
} from "lucide-react";



// ─── Learning Journey Animation (premium version) ──────────────────────────────
// LEARN -> PRACTICE -> ASSESS -> CERTIFY, looping continuously. A central advisor stays
// anchored while four detailed mini-UI cards physically orbit around them on a true circular
// path (not just fixed positions), connected by animated energy lines, crossfading content to
// match each phase, before converging into an elaborate glowing certification badge. Layered
// ambient background blobs add depth. Pure SVG/CSS + framer-motion -- no external assets.

type JourneyPhase = 0 | 1 | 2 | 3; // 0 Learn, 1 Practice, 2 Assess, 3 Certify

const PHASE_NAMES = ["Learn", "Practice", "Assess", "Certify"];
const PHASE_DURATIONS = [3600, 3600, 3600, 4600];
const ORBIT_RADIUS = 128;
const ORBIT_DURATION = 26; // seconds for one full revolution

// Precompute a smooth circular path (nine points closing the loop) for a satellite starting
// at `startAngleDeg`. Animating x/y directly (rather than a CSS rotate transform) means the
// card content automatically stays upright while still physically revolving around the center.
function orbitPath(startAngleDeg: number, radius: number) {
  const xs: number[] = [];
  const ys: number[] = [];
  for (let step = 0; step <= 8; step++) {
    const angle = ((startAngleDeg + step * 45) * Math.PI) / 180;
    xs.push(Math.cos(angle) * radius);
    ys.push(Math.sin(angle) * radius);
  }
  return { xs, ys };
}

function AmbientBlobs() {
  return (
    <>
      <motion.div
        className="absolute rounded-full pointer-events-none"
        style={{ width: 340, height: 340, left: "-8%", top: "-6%", background: "radial-gradient(circle, rgba(255,120,120,0.22), transparent 70%)", filter: "blur(30px)" }}
        animate={{ x: [0, 30, 0], y: [0, 20, 0] }}
        transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        className="absolute rounded-full pointer-events-none"
        style={{ width: 280, height: 280, right: "-6%", bottom: "0%", background: "radial-gradient(circle, rgba(255,200,140,0.14), transparent 70%)", filter: "blur(30px)" }}
        animate={{ x: [0, -25, 0], y: [0, -15, 0] }}
        transition={{ duration: 14, repeat: Infinity, ease: "easeInOut", delay: 1 }}
      />
      <motion.div
        className="absolute rounded-full pointer-events-none"
        style={{ width: 220, height: 220, left: "38%", top: "60%", background: "radial-gradient(circle, rgba(255,255,255,0.08), transparent 70%)", filter: "blur(24px)" }}
        animate={{ x: [0, 20, 0], y: [0, -20, 0] }}
        transition={{ duration: 10, repeat: Infinity, ease: "easeInOut", delay: 0.5 }}
      />
    </>
  );
}

function AdvisorFigure({ visible, building }: { visible: boolean; building: boolean }) {
  return (
    <motion.div
      className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-10"
      animate={{ opacity: visible ? 1 : 0, scale: visible ? 1 : 1.4 }}
      transition={{ duration: 0.5, ease: "easeInOut" }}
    >
      <motion.div
        animate={{ y: [0, -6, 0] }}
        transition={{ duration: 3.2, repeat: Infinity, ease: "easeInOut" }}
      >
        <svg width="104" height="118" viewBox="0 0 96 110" fill="none">
          <motion.circle
            cx="48" cy="52" r="50" fill="url(#advisorGlow)"
            animate={{ opacity: building ? [0.6, 1, 0.6] : 1, scale: building ? [1, 1.15, 1] : 1 }}
            transition={{ duration: 1.2, repeat: building ? Infinity : 0, ease: "easeInOut" }}
          />
          <circle cx="48" cy="52" r="34" fill="none" stroke="rgba(255,255,255,0.15)" strokeWidth="1" />
          <path d="M20 108C20 88 32 76 48 76C64 76 76 88 76 108" stroke="#fff" strokeOpacity="0.95" strokeWidth="3" fill="rgba(255,255,255,0.1)" />
          <circle cx="48" cy="48" r="22" fill="rgba(255,255,255,0.14)" stroke="#fff" strokeOpacity="0.95" strokeWidth="3" />
          <path d="M28 42C28 28 37 18 48 18C59 18 68 28 68 42" stroke="#fff" strokeWidth="3" fill="none" />
          <rect x="23" y="40" width="9" height="16" rx="4" fill="#fff" />
          <rect x="64" y="40" width="9" height="16" rx="4" fill="#fff" />
          <path d="M27 56C27 66 36 70 42 70" stroke="#fff" strokeWidth="2.5" fill="none" strokeLinecap="round" />
          <defs>
            <radialGradient id="advisorGlow" cx="0.5" cy="0.5" r="0.5">
              <stop offset="0%" stopColor="#fff" stopOpacity="0.2" />
              <stop offset="100%" stopColor="#fff" stopOpacity="0" />
            </radialGradient>
          </defs>
        </svg>
      </motion.div>
    </motion.div>
  );
}

// Thin animated energy line from the center to a satellite at a given static angle. Drawn as
// a simple rotated div so it doesn't need to track the orbiting satellite exactly -- it reads
// as ambient "connection" texture rather than a literal pointer.
function EnergyLine({ angle, visible }: { angle: number; visible: boolean }) {
  return (
    <motion.div
      className="absolute left-1/2 top-1/2 origin-left pointer-events-none"
      style={{ width: ORBIT_RADIUS, height: 1, transform: `rotate(${angle}deg)` }}
      animate={{ opacity: visible ? [0.1, 0.35, 0.1] : 0 }}
      transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
    >
      <div className="w-full h-full" style={{ background: "linear-gradient(90deg, rgba(255,255,255,0.5), transparent)" }} />
    </motion.div>
  );
}

interface SatelliteContent {
  Icon: any;
  accent: string;
  detail: "bar" | "dots" | "lines" | "grid" | "ring" | "check" | "pulse" | "chart";
}

const PHASE_CONTENT: Record<Exclude<JourneyPhase, 3>, SatelliteContent[]> = {
  0: [
    { Icon: Play, accent: "#fff", detail: "bar" },
    { Icon: Headphones, accent: "#fff", detail: "pulse" },
    { Icon: FileText, accent: "#fff", detail: "lines" },
    { Icon: LayoutGrid, accent: "#fff", detail: "grid" },
  ],
  1: [
    { Icon: MessageSquare, accent: "#fff", detail: "dots" },
    { Icon: Bot, accent: "#fff", detail: "pulse" },
    { Icon: ListChecks, accent: "#fff", detail: "check" },
    { Icon: ThumbsUp, accent: "#fff", detail: "bar" },
  ],
  2: [
    { Icon: Gauge, accent: "#fff", detail: "ring" },
    { Icon: CheckCircle2, accent: "#fff", detail: "check" },
    { Icon: HelpCircle, accent: "#fff", detail: "lines" },
    { Icon: BarChart3, accent: "#fff", detail: "chart" },
  ],
};

function SatelliteDetail({ kind }: { kind: SatelliteContent["detail"] }) {
  if (kind === "bar") {
    return (
      <div className="w-8 h-1 rounded-full bg-white/20 overflow-hidden mt-1.5">
        <motion.div className="h-full bg-white/80 rounded-full" animate={{ width: ["20%", "90%", "20%"] }} transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }} />
      </div>
    );
  }
  if (kind === "dots") {
    return (
      <div className="flex gap-0.5 mt-1.5">
        {[0, 1, 2].map((i) => (
          <motion.span key={i} className="w-1 h-1 rounded-full bg-white/80" animate={{ opacity: [0.3, 1, 0.3], y: [0, -2, 0] }} transition={{ duration: 1, repeat: Infinity, delay: i * 0.15 }} />
        ))}
      </div>
    );
  }
  if (kind === "lines") {
    return (
      <div className="flex flex-col gap-1 mt-1.5 items-center">
        <div className="w-8 h-1 rounded-full bg-white/25" />
        <div className="w-5 h-1 rounded-full bg-white/20" />
      </div>
    );
  }
  if (kind === "grid") {
    return (
      <div className="grid grid-cols-2 gap-1 mt-1.5">
        {[0, 1, 2, 3].map((i) => (
          <motion.span key={i} className="w-1.5 h-1.5 rounded-[2px] bg-white/70" animate={{ opacity: [0.3, 1, 0.3] }} transition={{ duration: 1.6, repeat: Infinity, delay: i * 0.2 }} />
        ))}
      </div>
    );
  }
  if (kind === "ring") {
    return (
      <div className="relative w-6 h-6 mt-1">
        <svg width="24" height="24" viewBox="0 0 24 24" className="-rotate-90">
          <circle cx="12" cy="12" r="9" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="3" />
          <motion.circle
            cx="12" cy="12" r="9" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round"
            strokeDasharray="56.5"
            animate={{ strokeDashoffset: [56.5, 10, 56.5] }}
            transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
          />
        </svg>
      </div>
    );
  }
  if (kind === "check") {
    return (
      <motion.div
        className="w-4 h-4 rounded-full bg-emerald-400/90 flex items-center justify-center mt-1.5"
        animate={{ scale: [0.8, 1, 0.8] }}
        transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
      >
        <CheckCircle2 className="w-3 h-3 text-white" strokeWidth={3} />
      </motion.div>
    );
  }
  if (kind === "pulse") {
    return (
      <motion.span
        className="w-1.5 h-1.5 rounded-full bg-emerald-300 mt-1.5"
        animate={{ opacity: [1, 0.3, 1], scale: [1, 1.4, 1] }}
        transition={{ duration: 1.2, repeat: Infinity, ease: "easeInOut" }}
      />
    );
  }
  // chart
  return (
    <div className="flex items-end gap-0.5 h-3 mt-1.5">
      {[0.4, 0.9, 0.6].map((h, i) => (
        <motion.span
          key={i}
          className="w-1 bg-white/70 rounded-t-[1px]"
          animate={{ height: [`${h * 40}%`, `${h * 100}%`, `${h * 40}%`] }}
          transition={{ duration: 1.6, repeat: Infinity, delay: i * 0.2, ease: "easeInOut" }}
        />
      ))}
    </div>
  );
}

function OrbitingSatellite({ startAngle, content, phaseKey }: { startAngle: number; content: SatelliteContent; phaseKey: number }) {
  const { xs, ys } = orbitPath(startAngle, ORBIT_RADIUS);
  const { Icon, detail } = content;
  return (
    <motion.div
      className="absolute left-1/2 top-1/2 z-20"
      style={{ marginLeft: -26, marginTop: -26 }}
      animate={{ x: xs, y: ys }}
      transition={{ duration: ORBIT_DURATION, repeat: Infinity, ease: "linear", times: [0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875, 1] }}
    >
      <AnimatePresence mode="wait">
        <motion.div
          key={phaseKey}
          initial={{ opacity: 0, scale: 0.6 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.5 }}
          transition={{ duration: 0.35 }}
          className="w-[52px] h-[52px] rounded-2xl bg-white/10 backdrop-blur-md border border-white/25 flex flex-col items-center justify-center shadow-xl"
          style={{ boxShadow: "0 4px 20px rgba(0,0,0,0.25), inset 0 1px 1px rgba(255,255,255,0.2)" }}
        >
          <Icon className="w-4 h-4 text-white" strokeWidth={2.2} />
          <SatelliteDetail kind={detail} />
        </motion.div>
      </AnimatePresence>
    </motion.div>
  );
}

function CertificationBadge() {
  const particles = Array.from({ length: 14 });
  const particleColors = ["#FFE8A3", "#FF9B9B", "#FFFFFF", "#FFD37A"];
  return (
    <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 flex items-center justify-center">
      {/* concentric expanding light rings */}
      {[0, 0.5, 1].map((delay, i) => (
        <motion.div
          key={i}
          className="absolute rounded-full border border-amber-200/40"
          initial={{ width: 60, height: 60, opacity: 0.8 }}
          animate={{ width: 220, height: 220, opacity: 0 }}
          transition={{ duration: 2.4, repeat: Infinity, delay, ease: "easeOut" }}
        />
      ))}

      {/* rotating light sweep ring */}
      <motion.div
        className="absolute w-44 h-44 rounded-full"
        style={{ background: "conic-gradient(from 0deg, transparent, rgba(255,215,120,0.55), transparent 30%)" }}
        animate={{ rotate: 360 }}
        transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
      />

      {/* multi-colored particle burst */}
      {particles.map((_, i) => {
        const angle = (i / particles.length) * Math.PI * 2;
        const dist = 60 + (i % 3) * 20;
        return (
          <motion.span
            key={i}
            className="absolute rounded-full"
            style={{ width: 3, height: 3, backgroundColor: particleColors[i % particleColors.length] }}
            initial={{ x: 0, y: 0, opacity: 0 }}
            animate={{ x: Math.cos(angle) * dist, y: Math.sin(angle) * dist, opacity: [0, 1, 0] }}
            transition={{ duration: 1.8, delay: 0.3 + (i % 4) * 0.08, repeat: Infinity, repeatDelay: 2.4, ease: "easeOut" }}
          />
        );
      })}

      {/* badge itself */}
      <motion.div
        initial={{ opacity: 0, scale: 0.4, rotate: -15 }}
        animate={{ opacity: 1, scale: 1, rotate: 0 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        className="relative w-28 h-28 rounded-full flex items-center justify-center overflow-hidden"
        style={{
          background: "linear-gradient(135deg, #FFE8A3 0%, #E8B84B 35%, #C4922B 70%, #FFE8A3 100%)",
          boxShadow: "0 10px 36px rgba(0,0,0,0.4), inset 0 2px 5px rgba(255,255,255,0.65), inset 0 -3px 8px rgba(0,0,0,0.3)",
        }}
      >
        <div className="absolute inset-1 rounded-full border border-white/50" />
        {/* diagonal shine sweep across the badge face */}
        <motion.div
          className="absolute inset-0"
          style={{ background: "linear-gradient(115deg, transparent 40%, rgba(255,255,255,0.55) 50%, transparent 60%)" }}
          initial={{ x: "-120%" }}
          animate={{ x: "120%" }}
          transition={{ duration: 1.6, repeat: Infinity, repeatDelay: 1.8, ease: "easeInOut" }}
        />
        <Award className="w-11 h-11 text-white drop-shadow-md relative z-10" strokeWidth={2.2} />
      </motion.div>
    </div>
  );
}

// Ambient sound for the journey animation -- same Web Audio synthesis technique as the sign-in
// button (no audio files needed). Starts muted by default: browsers block audio that plays
// before any click happens anyway, and it's more considerate for a login screen no one is
// expecting sound from. The speaker toggle both unlocks and controls it.
function playWhoosh(startFreq: number, endFreq: number, duration = 0.4, volume = 0.06) {
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    const ctx = new AudioContextClass();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(startFreq, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(endFreq, ctx.currentTime + duration);
    gain.gain.setValueAtTime(0, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(volume, ctx.currentTime + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  } catch { /* ignore -- never block the animation over this */ }
}
function playChime(frequencies: number[], noteDuration = 0.18, volume = 0.09) {
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    const ctx = new AudioContextClass();
    frequencies.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      const startTime = ctx.currentTime + i * noteDuration * 0.85;
      gain.gain.setValueAtTime(0, startTime);
      gain.gain.linearRampToValueAtTime(volume, startTime + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + noteDuration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(startTime);
      osc.stop(startTime + noteDuration);
    });
  } catch { /* ignore */ }
}
// One distinct soft tone per phase transition, rising in pitch through the journey, with a
// fuller triumphant chime for the certification reveal.
const PHASE_SOUNDS: (() => void)[] = [
  () => playWhoosh(220, 330, 0.4),
  () => playWhoosh(330, 440, 0.4),
  () => playWhoosh(440, 587, 0.4),
  () => playChime([523.25, 659.25, 783.99, 1046.5], 0.2, 0.1),
];

function LearningJourneyAnimation() {
  const [phase, setPhase] = useState<JourneyPhase>(0);
  const [soundOn, setSoundOn] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let idx: JourneyPhase = 0;
    let timeoutId: ReturnType<typeof setTimeout>;
    const advance = () => {
      if (cancelled) return;
      setPhase(idx);
      timeoutId = setTimeout(() => {
        idx = ((idx + 1) % 4) as JourneyPhase;
        advance();
      }, PHASE_DURATIONS[idx]);
    };
    advance();
    return () => { cancelled = true; clearTimeout(timeoutId); };
  }, []);

  // Play a sound on every phase change once the visitor has turned sound on. Skipped entirely
  // while muted, so nothing ever tries to play before a click has unlocked audio.
  useEffect(() => {
    if (!soundOn) return;
    PHASE_SOUNDS[phase]();
  }, [phase, soundOn]);

  const isCertifyPhase = phase === 3;
  const angles = [-90, 0, 90, 180]; // top, right, bottom, left starting points

  return (
    <div className="relative w-full h-[320px] my-2 overflow-visible">
      {/* Subtle film-grain texture for a more cinematic, premium feel */}
      <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-[0.05] mix-blend-overlay">
        <filter id="grainFilter">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch" />
        </filter>
        <rect width="100%" height="100%" filter="url(#grainFilter)" />
      </svg>

      {/* Sound toggle -- defaults off; a click here both unlocks audio and turns it on */}
      <motion.button
        onClick={() => {
          const next = !soundOn;
          setSoundOn(next);
          if (next) playWhoosh(500, 640, 0.25, 0.05); // quick confirmation blip on enabling
        }}
        whileHover={{ scale: 1.08 }}
        whileTap={{ scale: 0.92 }}
        className="absolute top-0 right-0 z-30 w-8 h-8 rounded-full bg-white/10 backdrop-blur-sm border border-white/20 flex items-center justify-center"
        title={soundOn ? "Mute animation sound" : "Enable animation sound"}
      >
        {soundOn ? <Volume2 className="w-3.5 h-3.5 text-white" /> : <VolumeX className="w-3.5 h-3.5 text-white/70" />}
      </motion.button>

      <AmbientBlobs />

      {/* fine ambient glow particles scattered in the field */}
      {[...Array(6)].map((_, i) => (
        <motion.span
          key={i}
          className="absolute w-1 h-1 rounded-full bg-white/40"
          style={{ top: `${10 + i * 14}%`, left: `${8 + (i % 4) * 24}%` }}
          animate={{ opacity: [0.15, 0.6, 0.15], y: [0, -10, 0] }}
          transition={{ duration: 4 + i, repeat: Infinity, ease: "easeInOut", delay: i * 0.4 }}
        />
      ))}

      {angles.map((angle, i) => (
        <EnergyLine key={i} angle={angle} visible={!isCertifyPhase} />
      ))}

      <AdvisorFigure visible={!isCertifyPhase} building={phase === 2} />

      {!isCertifyPhase &&
        angles.map((angle, i) => (
          <OrbitingSatellite
            key={i}
            startAngle={angle}
            content={PHASE_CONTENT[phase as Exclude<JourneyPhase, 3>][i]}
            phaseKey={phase}
          />
        ))}

      <AnimatePresence>
        {isCertifyPhase && <CertificationBadge key="badge" />}
      </AnimatePresence>

      {/* phase label + dots */}
      <div className="absolute bottom-0 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2">
        <AnimatePresence mode="wait">
          <motion.p
            key={phase}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.3 }}
            className="text-white/70 text-xs font-semibold tracking-[0.2em] uppercase"
          >
            {PHASE_NAMES[phase]}
          </motion.p>
        </AnimatePresence>
        <div className="flex items-center gap-2">
          {PHASE_NAMES.map((label, i) => (
            <motion.span
              key={label}
              className="w-1.5 h-1.5 rounded-full"
              animate={{ backgroundColor: phase === i ? "#fff" : "rgba(255,255,255,0.3)", scale: phase === i ? 1.3 : 1 }}
              transition={{ duration: 0.3 }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

// Short, pleasant sounds synthesized on the fly with the Web Audio API -- no audio file needed,
// works in every browser, and since it's triggered directly by the click itself, browser
// autoplay restrictions don't block it (a real user gesture already unlocked audio).
function playTone(frequencies: number[], noteDuration = 0.14, type: OscillatorType = "sine") {
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    const ctx = new AudioContextClass();
    frequencies.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      const startTime = ctx.currentTime + i * noteDuration;
      gain.gain.setValueAtTime(0, startTime);
      gain.gain.linearRampToValueAtTime(0.13, startTime + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + noteDuration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(startTime);
      osc.stop(startTime + noteDuration);
    });
  } catch {
    // Audio unsupported/blocked -- fail silently, never block the actual login flow over this.
  }
}
const playClickSound = () => playTone([392], 0.07, "sine");
const playSuccessSound = () => playTone([523.25, 659.25, 783.99], 0.13, "sine"); // ascending C-E-G chime
const playErrorSound = () => playTone([311.13, 233.08], 0.16, "sine"); // descending, low

export default function LoginPage() {
  const [, setLocation] = useLocation();
  const { login } = useAuth();
  const { toast } = useToast();
  const loginRequest = useLogin();

  const [employeeId, setEmployeeId] = useState("");
  const [password, setPassword] = useState("");
  const [submitStatus, setSubmitStatus] = useState<"idle" | "loading" | "success" | "error">("idle");

  const handleLogin = (event: React.FormEvent) => {
    event.preventDefault();
    playClickSound();
    setSubmitStatus("loading");

    loginRequest.mutate(
      {
        data: {
          employeeId: employeeId.trim().toUpperCase(),
          password,
        },
      },
      {
        onSuccess: (result) => {
          setSubmitStatus("success");
          playSuccessSound();
          login(result.token, result.employee);
          // Hold on the success state briefly so the checkmark/chime actually get seen
          // before the page navigates away.
          setTimeout(() => setLocation("/dashboard"), 750);
        },
        onError: () => {
          setSubmitStatus("error");
          playErrorSound();
          toast({
            title: "Sign-in failed",
            description: "Please check your User ID and password and try again.",
            variant: "destructive",
          });
          setTimeout(() => setSubmitStatus("idle"), 900);
        },
      },
    );
  };

  return (
    <div className="min-h-[100dvh] flex w-full overflow-hidden">
      <div
        className="hidden lg:flex flex-1 relative flex-col p-12 overflow-hidden"
        style={{
          background: "linear-gradient(160deg, #7A0D14 0%, #A8170F 45%, #5C0A0F 100%)",
          backgroundSize: "200% 200%",
          animation: "gradientDrift 14s ease-in-out infinite",
        }}
      >
        <motion.div
          className="relative z-10"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
        >
          <motion.div
            className="w-14 h-14 bg-white rounded-2xl flex items-center justify-center mb-6 shadow-xl relative"
            initial={{ opacity: 0, scale: 0.7 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.1, ease: "easeOut" }}
          >
            <motion.div
              className="absolute inset-0 rounded-2xl bg-white"
              animate={{ opacity: [0.5, 0, 0.5], scale: [1, 1.35, 1] }}
              transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
              style={{ zIndex: -1 }}
            />
            <svg width="34" height="34" viewBox="0 0 48 48" fill="none">
              <path d="M16 4H30L42 16V32L30 44H16L4 32V16L16 4Z" fill="#E2231A" />
              <path d="M14 14H22L28 20H20L14 14Z" fill="#fff" />
              <path d="M14 14L28 20L22 32H14L20 20L14 14Z" fill="#fff" fillOpacity="0.55" />
            </svg>
          </motion.div>
          <h1 className="text-3xl font-bold text-white tracking-tight leading-tight max-w-md">Snapdeal Learning Hub</h1>
          <p className="text-white/70 text-base mt-2 max-w-sm font-medium">A modern learning and certification platform for CX Ops.</p>
        </motion.div>

        <div className="flex-1 flex items-center justify-center relative z-10">
          <LearningJourneyAnimation />
        </div>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center p-8 bg-white relative">
        <div className="w-full max-w-[400px]">
          <motion.div
            className="lg:hidden flex items-center gap-3 mb-8"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
          >
            <svg width="34" height="34" viewBox="0 0 48 48" fill="none">
              <path d="M16 4H30L42 16V32L30 44H16L4 32V16L16 4Z" fill="#E2231A" />
              <path d="M14 14H22L28 20H20L14 14Z" fill="#fff" />
              <path d="M14 14L28 20L22 32H14L20 20L14 14Z" fill="#fff" fillOpacity="0.55" />
            </svg>
            <span className="font-bold text-xl tracking-tight">Snapdeal Learning</span>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.15, ease: "easeOut" }}
          >
            <h2 className="text-[28px] font-bold tracking-tight text-[#16181D]">Welcome back</h2>
            <p className="text-[#6B7280] mt-2 mb-9 text-[15px] leading-relaxed">Sign in with your Employee ID to continue your training.</p>

            <form onSubmit={handleLogin} className="space-y-6">
              <div className="space-y-2">
                <label htmlFor="employeeId" className="text-[13px] font-bold text-[#16181D] uppercase tracking-wide">Employee ID</label>
                <Input
                  id="employeeId"
                  value={employeeId}
                  onChange={(event) => setEmployeeId(event.target.value)}
                  placeholder="e.g. CX-7KQ2M9"
                  className="h-12 bg-white transition-all duration-200 focus-visible:ring-2 focus-visible:ring-[#E2231A]/30 focus-visible:border-[#E2231A] text-[15px]"
                  required
                  autoComplete="username"
                  data-testid="input-user-id"
                />
              </div>

              <div className="space-y-2">
                <label htmlFor="password" className="text-[13px] font-bold text-[#16181D] uppercase tracking-wide">Password</label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter your password"
                  className="h-12 bg-white transition-all duration-200 focus-visible:ring-2 focus-visible:ring-[#E2231A]/30 focus-visible:border-[#E2231A] text-[15px]"
                  required
                  autoComplete="current-password"
                  data-testid="input-password"
                />
              </div>

              <motion.div
                whileHover={submitStatus === "idle" ? { scale: 1.015 } : {}}
                whileTap={submitStatus === "idle" ? { scale: 0.985 } : {}}
                animate={submitStatus === "error" ? { x: [0, -8, 8, -6, 6, -3, 3, 0] } : {}}
                transition={{ duration: 0.4 }}
              >
                <Button
                  type="submit"
                  className={`w-full h-12 text-base font-bold mt-1 group shadow-lg transition-colors duration-300 ${
                    submitStatus === "success"
                      ? "bg-emerald-500 hover:bg-emerald-500 shadow-emerald-500/25"
                      : submitStatus === "error"
                      ? "bg-[#E2231A] hover:bg-[#B91C12] shadow-red-500/20"
                      : "bg-[#E2231A] hover:bg-[#B91C12] shadow-[#E2231A]/20"
                  }`}
                  disabled={submitStatus === "loading" || submitStatus === "success"}
                  data-testid="button-login"
                >
                  <AnimatePresence mode="wait">
                    {submitStatus === "success" ? (
                      <motion.span
                        key="success"
                        initial={{ opacity: 0, scale: 0.5 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ type: "spring", stiffness: 400, damping: 15 }}
                        className="flex items-center justify-center gap-2"
                      >
                        <CheckCircle2 className="w-5 h-5" /> Success
                      </motion.span>
                    ) : submitStatus === "loading" ? (
                      <motion.span
                        key="loading"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="flex items-center justify-center gap-2"
                      >
                        <motion.span
                          className="w-4 h-4 rounded-full border-2 border-white/40 border-t-white"
                          animate={{ rotate: 360 }}
                          transition={{ duration: 0.6, repeat: Infinity, ease: "linear" }}
                        />
                        Signing in...
                      </motion.span>
                    ) : (
                      <motion.span
                        key="idle"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="flex items-center justify-center gap-2"
                      >
                        Sign In
                        <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
                      </motion.span>
                    )}
                  </AnimatePresence>
                </Button>
              </motion.div>
            </form>
          </motion.div>
        </div>

        <motion.div
          className="absolute bottom-8 text-center w-full text-xs font-medium text-[#878D99]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.6 }}
        >
          Powered by Snapdeal Learning
        </motion.div>
      </div>

      <style>{`
        @keyframes gradientDrift {
          0%, 100% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
        }
      `}</style>
    </div>
  );
}
