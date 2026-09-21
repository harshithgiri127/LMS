import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import useAuth from "@/hooks/use-auth";
import { Heart, Lock, RotateCcw, Sparkles, Maximize, Settings2 } from "lucide-react";

// ─────────────────────────────────────────────────────────────────────────────
// API helpers
// ─────────────────────────────────────────────────────────────────────────────
function apiGet(path: string, token: string) {
  return fetch(`/api${path}`, { headers: { Authorization: `Bearer ${token}` } }).then((r) => (r.ok ? r.json() : Promise.reject(r)));
}
function apiPost(path: string, token: string, body?: unknown) {
  return fetch(`/api${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: body ? JSON.stringify(body) : undefined,
  }).then((r) => (r.ok ? r.json() : Promise.reject(r)));
}

// ─────────────────────────────────────────────────────────────────────────────
// Sound design -- all synthesized live with the Web Audio API, so nothing needs
// an external audio file. Each helper builds a small envelope-shaped tone or
// short sequence of tones; none of them ever throw or block gameplay.
// ─────────────────────────────────────────────────────────────────────────────
function getAudioContext(): AudioContext | null {
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    return new AudioContextClass();
  } catch {
    return null;
  }
}

function playTone(frequencies: number[], noteDuration = 0.14, type: OscillatorType = "sine", volume = 0.13) {
  const ctx = getAudioContext();
  if (!ctx) return;
  frequencies.forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    const startTime = ctx.currentTime + i * noteDuration * 0.8;
    gain.gain.setValueAtTime(0, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + noteDuration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + noteDuration);
  });
}

// A "ribbit"-ish croak: two quick low-pitched pulses with a fast frequency dip,
// closer to a real frog sound than a plain tone.
function playRibbit() {
  const ctx = getAudioContext();
  if (!ctx) return;
  [0, 0.09].forEach((offset) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sawtooth";
    const start = ctx.currentTime + offset;
    osc.frequency.setValueAtTime(180, start);
    osc.frequency.exponentialRampToValueAtTime(90, start + 0.08);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(0.09, start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.09);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.1);
  });
}

// A quick upward "boing" for a successful hop landing.
function playHopBoing() {
  const ctx = getAudioContext();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(220, ctx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(440, ctx.currentTime + 0.12);
  gain.gain.setValueAtTime(0, ctx.currentTime);
  gain.gain.linearRampToValueAtTime(0.12, ctx.currentTime + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.15);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + 0.16);
}

const playCorrectSound = () => playTone([523.25, 659.25, 783.99], 0.13, "sine", 0.14);
const playVictorySound = () => playTone([523.25, 659.25, 783.99, 1046.5], 0.16, "sine", 0.15);

// A sharp screech for the eagle swoop.
function playEagleScreech() {
  const ctx = getAudioContext();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sawtooth";
  osc.frequency.setValueAtTime(1200, ctx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(400, ctx.currentTime + 0.35);
  gain.gain.setValueAtTime(0, ctx.currentTime);
  gain.gain.linearRampToValueAtTime(0.1, ctx.currentTime + 0.03);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + 0.42);
}

// A deep splash/thud for the shark attack.
function playSharkSplash() {
  const ctx = getAudioContext();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(150, ctx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(50, ctx.currentTime + 0.3);
  gain.gain.setValueAtTime(0, ctx.currentTime);
  gain.gain.linearRampToValueAtTime(0.18, ctx.currentTime + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + 0.36);

  for (let i = 0; i < 4; i++) {
    const n = ctx.createOscillator();
    const g = ctx.createGain();
    n.type = "square";
    n.frequency.value = 300 + Math.random() * 500;
    const t = ctx.currentTime + i * 0.02;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.04, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
    n.connect(g);
    g.connect(ctx.destination);
    n.start(t);
    n.stop(t + 0.06);
  }
}

// A dramatic rising rumble for the final, game-ending attack.
function playFinalAttackSound() {
  const ctx = getAudioContext();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sawtooth";
  osc.frequency.setValueAtTime(80, ctx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(50, ctx.currentTime + 0.6);
  gain.gain.setValueAtTime(0, ctx.currentTime);
  gain.gain.linearRampToValueAtTime(0.2, ctx.currentTime + 0.1);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.7);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + 0.72);
  setTimeout(() => playEagleScreech(), 150);
}

function playHeartPop() {
  playTone([300, 220], 0.12, "triangle", 0.08);
}

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────
interface ArcadeQuestion {
  id: number;
  text: string;
  difficulty: number;
  options: string[];
}

type GameState = "checking" | "locked" | "loading" | "playing" | "gameover" | "victory";
type PadFeedback = "idle" | "selected-correct" | "selected-wrong" | "dim";
type PredatorAttack = "none" | "eagle" | "shark" | "final";

const START_LIVES = 3;

const PAD_POSITIONS: { top: string; left: string }[] = [
  { top: "8%", left: "10%" },
  { top: "5%", left: "64%" },
  { top: "48%", left: "4%" },
  { top: "44%", left: "70%" },
];
const HOME_POSITION = { top: "72%", left: "42%" };
const ANSWER_LETTERS = ["A", "B", "C", "D"];

// Purely decorative background pads (non-interactive) filling out the board so the scene
// reads as a fuller pond, like the reference -- fixed positions, never overlapping the real
// answer-pad slots above.
const DECORATIVE_PAD_POSITIONS: { top: string; left: string; size: number }[] = [
  { top: "20%", left: "88%", size: 60 },
  { top: "26%", left: "36%", size: 50 },
  { top: "62%", left: "90%", size: 56 },
  { top: "58%", left: "20%", size: 44 },
];

// A small green circular letter badge (A/B/C/D) that sits just above its answer pad.
function AnswerLetterBadge({ letter }: { letter: string }) {
  return (
    <div
      className="absolute -top-9 left-1/2 -translate-x-1/2 w-7 h-7 rounded-full bg-emerald-500 border-2 border-white flex items-center justify-center shadow-md z-10"
    >
      <span className="text-white font-black text-xs">{letter}</span>
    </div>
  );
}

// A plain, non-interactive lily pad used only for scene decoration.
function DecorativePad({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" className="drop-shadow-md opacity-90">
      <path d="M50 6 A44 44 0 1 1 14 22 Z" fill="#355C2C" stroke="rgba(0,0,0,0.12)" strokeWidth="1" />
      {[20, 70, 120, 200, 280].map((angle) => (
        <line
          key={angle}
          x1="50" y1="50"
          x2={50 + 36 * Math.cos((angle * Math.PI) / 180)}
          y2={50 + 36 * Math.sin((angle * Math.PI) / 180)}
          stroke="#2A4B23"
          strokeWidth="1"
          opacity="0.5"
        />
      ))}
    </svg>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Visual sub-components
// ─────────────────────────────────────────────────────────────────────────────
function LilyPad({ label, onClick, state, size = 104 }: { label: string; onClick: () => void; state: PadFeedback; size?: number }) {
  const fill =
    state === "selected-correct" ? "#22C55E" :
    state === "selected-wrong" ? "#EF4444" :
    state === "dim" ? "#2E4A28" :
    "#3F6B34";
  const opacity = state === "dim" ? 0.45 : 1;

  return (
    <motion.button
      onClick={onClick}
      disabled={state !== "idle"}
      whileHover={state === "idle" ? { scale: 1.08, y: -3 } : {}}
      whileTap={state === "idle" ? { scale: 0.94 } : {}}
      animate={
        state === "selected-correct" ? { scale: [1, 1.2, 1] } :
        state === "selected-wrong" ? { scale: [1, 1.1, 1] } : {}
      }
      transition={{ duration: 0.35 }}
      style={{ width: size, height: size, opacity }}
      className="relative flex flex-col items-center justify-center transition-opacity duration-300"
    >
      <span className="absolute inset-[-12%] rounded-full border border-white/25" />
      <svg width={size} height={size} viewBox="0 0 100 100" className="drop-shadow-lg">
        <path d="M50 6 A44 44 0 1 1 14 22 Z" fill={fill} stroke="rgba(0,0,0,0.15)" strokeWidth="1" />
        {[0, 45, 90, 135, 180, 225, 270].map((angle) => (
          <line
            key={angle}
            x1="50" y1="50"
            x2={50 + 40 * Math.cos((angle * Math.PI) / 180)}
            y2={50 + 40 * Math.sin((angle * Math.PI) / 180)}
            stroke={state === "idle" || state === "dim" ? "#2F5326" : "rgba(255,255,255,0.4)"}
            strokeWidth="1"
            opacity="0.6"
          />
        ))}
      </svg>
      <span className="absolute inset-0 flex items-center justify-center px-3 text-center text-white font-bold text-xs leading-tight" style={{ textShadow: "0 1px 3px rgba(0,0,0,0.5)" }}>
        {label}
      </span>
    </motion.button>
  );
}

function HomePad() {
  return (
    <svg width="128" height="128" viewBox="0 0 100 100" className="drop-shadow-lg">
      <path d="M50 6 A44 44 0 1 1 14 22 Z" fill="#2F5326" stroke="rgba(0,0,0,0.15)" strokeWidth="1" />
    </svg>
  );
}

function FrogSprite({ jolt }: { jolt: "none" | "success" | "fail" }) {
  return (
    <motion.div
      animate={
        jolt === "success" ? { scaleY: [1, 0.8, 1.15, 1], scaleX: [1, 1.1, 0.95, 1] } :
        jolt === "fail" ? { x: [0, -4, 4, -3, 3, 0] } :
        { y: [0, -3, 0] }
      }
      transition={{ duration: jolt === "none" ? 1.8 : 0.4, repeat: jolt === "none" ? Infinity : 0, ease: "easeInOut" }}
    >
      <svg width="52" height="44" viewBox="0 0 56 48" fill="none">
        <ellipse cx="10" cy="38" rx="9" ry="6" fill="#2F9E44" />
        <ellipse cx="46" cy="38" rx="9" ry="6" fill="#2F9E44" />
        <ellipse cx="28" cy="30" rx="22" ry="15" fill="#40C057" />
        <ellipse cx="28" cy="35" rx="14" ry="8" fill="#EAF9E7" />
        <ellipse cx="14" cy="40" rx="5" ry="4" fill="#2F9E44" />
        <ellipse cx="42" cy="40" rx="5" ry="4" fill="#2F9E44" />
        <circle cx="17" cy="14" r="8" fill="#40C057" />
        <circle cx="39" cy="14" r="8" fill="#40C057" />
        <circle cx="17" cy="13" r="4.5" fill="white" />
        <circle cx="39" cy="13" r="4.5" fill="white" />
        <circle cx="18" cy="14" r="2.3" fill="#16181D" />
        <circle cx="40" cy="14" r="2.3" fill="#16181D" />
        <path d="M18 26 Q28 32 38 26" stroke="#16181D" strokeWidth="1.6" fill="none" strokeLinecap="round" />
      </svg>
    </motion.div>
  );
}

function FrogTravel({
  from, to, phase, jolt, hidden,
}: {
  from: { top: string; left: string };
  to: { top: string; left: string };
  phase: "idle" | "jumping" | "landed";
  jolt: "none" | "success" | "fail";
  hidden?: boolean;
}) {
  if (hidden) return null;
  return (
    <motion.div
      className="absolute z-20"
      style={{ transform: "translate(-50%, -50%)" }}
      animate={{ top: phase === "idle" ? from.top : to.top, left: phase === "idle" ? from.left : to.left }}
      transition={{ duration: 0.55, ease: "easeInOut" }}
    >
      <motion.div
        animate={phase === "jumping" ? { y: [0, -46, 0] } : { y: 0 }}
        transition={{ duration: 0.55, ease: "easeOut" }}
      >
        <FrogSprite jolt={jolt} />
      </motion.div>
    </motion.div>
  );
}

function WaterBackground() {
  return (
    <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, #7DD3FC, #0EA5E9)", zIndex: 0 }}>
      <svg className="absolute inset-0 w-full h-full opacity-25" preserveAspectRatio="none" viewBox="0 0 400 300">
        <path d="M0 40 Q100 10 200 40 T400 40" stroke="white" strokeWidth="3" fill="none" />
        <path d="M0 100 Q100 70 200 100 T400 100" stroke="white" strokeWidth="3" fill="none" />
        <path d="M0 160 Q100 190 200 160 T400 160" stroke="white" strokeWidth="3" fill="none" />
        <path d="M0 220 Q100 250 200 220 T400 220" stroke="white" strokeWidth="3" fill="none" />
        <path d="M0 280 Q100 250 200 280 T400 280" stroke="white" strokeWidth="3" fill="none" />
      </svg>
    </div>
  );
}

function FloatingScore({ points }: { points: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 0, scale: 0.7 }}
      animate={{ opacity: [0, 1, 1, 0], y: -50, scale: 1 }}
      transition={{ duration: 1, ease: "easeOut" }}
      className="absolute top-1/3 left-1/2 -translate-x-1/2 text-emerald-100 font-black text-2xl pointer-events-none z-30"
      style={{ textShadow: "0 2px 6px rgba(0,0,0,0.4)" }}
    >
      +{points}
    </motion.div>
  );
}

function LifeHeart({ alive, justLost }: { alive: boolean; justLost: boolean }) {
  return (
    <motion.div
      animate={justLost ? { scale: [1, 1.6, 0], rotate: [0, -15, 15, 0] } : { scale: 1 }}
      transition={{ duration: 0.5 }}
    >
      <Heart className={`w-5 h-5 transition-colors ${alive ? "fill-red-500 text-red-500" : "text-muted-foreground/25"}`} />
    </motion.div>
  );
}

function EagleAttackOverlay({ frogPos }: { frogPos: { top: string; left: string } }) {
  useEffect(() => { playEagleScreech(); }, []);
  return (
    <div className="absolute inset-0 z-40 overflow-hidden pointer-events-none">
      {/* the frog, grabbed and carried off by the eagle -- stays put until contact, then
          travels the exact same path as the eagle for the rest of the swoop */}
      <motion.div
        className="absolute z-10"
        style={{ transform: "translate(-50%, -50%)" }}
        initial={{ top: frogPos.top, left: frogPos.left, opacity: 1 }}
        animate={{ top: [frogPos.top, frogPos.top, "-30%"], left: [frogPos.left, frogPos.left, "115%"] }}
        transition={{ duration: 1.3, times: [0, 0.4, 1], ease: "easeInOut" }}
      >
        <motion.div animate={{ scale: [1, 1, 0.8, 0.8] }} transition={{ duration: 1.3, times: [0, 0.4, 0.5, 1] }}>
          <FrogSprite jolt="fail" />
        </motion.div>
      </motion.div>

      {/* the eagle, swooping in to exactly meet the frog's position, then flying off with it */}
      <motion.div
        className="absolute z-20"
        style={{ transform: "translate(-50%, -50%)" }}
        initial={{ top: "-25%", left: "-25%", rotate: -20 }}
        animate={{ top: ["-25%", frogPos.top, "-35%"], left: ["-25%", frogPos.left, "120%"], rotate: [-20, 0, 20] }}
        transition={{ duration: 1.3, times: [0, 0.4, 1], ease: "easeInOut" }}
      >
        <svg width="100" height="78" viewBox="0 0 90 70" fill="none">
          <path d="M45 30 L5 8 L20 32 L5 40 L45 40 L85 40 L70 32 L85 8 Z" fill="#6B4A2E" />
          <ellipse cx="45" cy="34" rx="10" ry="8" fill="#8B5E3C" />
          <path d="M45 30 L38 40 L52 40 Z" fill="#F4B400" />
          <circle cx="41" cy="30" r="2" fill="#16181D" />
          {/* talons, visible reaching down at the grab moment */}
          <path d="M43 40 L38 48 M47 40 L52 48" stroke="#F4B400" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </motion.div>

      {/* a bright flash right at the moment of contact */}
      <motion.div
        className="absolute inset-0 bg-white"
        initial={{ opacity: 0 }}
        animate={{ opacity: [0, 0, 0.5, 0] }}
        transition={{ duration: 1.3, times: [0, 0.38, 0.42, 0.5] }}
      />

      <div className="absolute inset-0 flex items-center justify-center">
        <motion.p
          initial={{ opacity: 0, scale: 0.6 }}
          animate={{ opacity: [0, 0, 1, 1, 0], scale: [0.6, 0.6, 1.15, 1, 1] }}
          transition={{ duration: 1.3, times: [0, 0.4, 0.5, 0.85, 1] }}
          className="text-white font-black text-2xl tracking-wide"
          style={{ textShadow: "0 2px 8px rgba(0,0,0,0.6)" }}
        >
          SNATCHED BY AN EAGLE!
        </motion.p>
      </div>
    </div>
  );
}

function SharkAttackOverlay({ frogPos }: { frogPos: { top: string; left: string } }) {
  useEffect(() => { playSharkSplash(); }, []);
  return (
    <div className="absolute inset-0 z-40 overflow-hidden pointer-events-none">
      {/* the frog, waiting at its actual spot until the bite lands */}
      <motion.div
        className="absolute z-10"
        style={{ transform: "translate(-50%, -50%)", top: frogPos.top, left: frogPos.left }}
        animate={{ scale: [1, 1, 1.3, 0], opacity: [1, 1, 1, 0] }}
        transition={{ duration: 1.3, times: [0, 0.55, 0.65, 0.72] }}
      >
        <FrogSprite jolt="fail" />
      </motion.div>

      {/* fin cutting toward the frog's exact position */}
      <motion.div
        className="absolute z-10"
        style={{ transform: "translate(-50%, -50%)", top: `calc(${frogPos.top} + 6%)` }}
        initial={{ left: "-15%" }}
        animate={{ left: [frogPos.left, frogPos.left] }}
        transition={{ duration: 0.5, delay: 0, ease: "easeIn" }}
      >
        <svg width="70" height="50" viewBox="0 0 70 50" fill="none">
          <path d="M0 40 Q30 10 60 5 L45 20 Q55 25 60 35 Q40 30 20 38 Z" fill="#5A6B75" />
        </svg>
      </motion.div>

      {/* the lunge and bite, right at the frog's position */}
      <motion.div
        className="absolute z-20"
        style={{ transform: "translate(-50%, -50%)", ...frogPos }}
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: [0, 0, 1.4, 1], opacity: [0, 0, 1, 1, 0] }}
        transition={{ duration: 1.3, times: [0, 0.5, 0.6, 0.65, 0.85] }}
      >
        <svg width="120" height="100" viewBox="0 0 110 90" fill="none">
          <path d="M10 70 Q20 20 60 10 Q90 5 100 30 Q70 20 45 40 Q60 45 65 65 Q35 55 25 70 Z" fill="#3D4B54" />
          <path d="M55 30 L75 15 L70 35 Z" fill="#3D4B54" />
          {[...Array(6)].map((_, i) => (
            <path key={i} d={`M${30 + i * 8} 45 L${33 + i * 8} 38 L${36 + i * 8} 45 Z`} fill="white" />
          ))}
        </svg>
      </motion.div>

      {/* splash particles at the frog's position */}
      {[...Array(10)].map((_, i) => (
        <motion.span
          key={i}
          className="absolute rounded-full bg-white/80 z-20"
          style={{ ...frogPos, width: 6, height: 6, transform: "translate(-50%, -50%)" }}
          initial={{ y: 0, opacity: 0 }}
          animate={{ y: -30 - i * 5, opacity: [0, 1, 0], x: (i % 2 === 0 ? 1 : -1) * (10 + i * 5) }}
          transition={{ duration: 0.6, delay: 0.65 + i * 0.015 }}
        />
      ))}

      <div className="absolute inset-0 flex items-center justify-center">
        <motion.p
          initial={{ opacity: 0, scale: 0.6 }}
          animate={{ opacity: [0, 0, 1, 1, 0], scale: [0.6, 0.6, 1.15, 1, 1] }}
          transition={{ duration: 1.3, times: [0, 0.5, 0.65, 0.85, 1] }}
          className="text-white font-black text-2xl tracking-wide"
          style={{ textShadow: "0 2px 8px rgba(0,0,0,0.6)" }}
        >
          GULP! A SHARK GOT YOU!
        </motion.p>
      </div>
    </div>
  );
}

function FinalAttackOverlay() {
  useEffect(() => { playFinalAttackSound(); }, []);
  return (
    <motion.div
      className="absolute inset-0 z-50 overflow-hidden bg-black flex items-center justify-center"
      animate={{ x: [0, -6, 6, -4, 4, 0], y: [0, 4, -4, 2, -2, 0] }}
      transition={{ duration: 0.5, repeat: 2 }}
    >
      <motion.div
        initial={{ scale: 0.3, opacity: 0 }}
        animate={{ scale: [0.3, 2.4], opacity: [0, 1] }}
        transition={{ duration: 0.9, ease: "easeIn" }}
      >
        <svg width="200" height="160" viewBox="0 0 200 160" fill="none">
          <ellipse cx="100" cy="90" rx="90" ry="60" fill="#111827" />
          <circle cx="60" cy="70" r="10" fill="#EF4444" />
          <circle cx="140" cy="70" r="10" fill="#EF4444" />
          <path d="M40 110 Q100 150 160 110 Q100 100 40 110Z" fill="#7F1D1D" />
          {[...Array(8)].map((_, i) => (
            <path key={i} d={`M${45 + i * 14} 112 L${52 + i * 14} 100 L${59 + i * 14} 112 Z`} fill="white" />
          ))}
        </svg>
      </motion.div>
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: [0, 1] }}
        transition={{ delay: 0.6, duration: 0.3 }}
        className="absolute text-white font-black text-3xl tracking-widest"
        style={{ textShadow: "0 2px 10px rgba(0,0,0,0.8)" }}
      >
        GAME OVER
      </motion.p>
    </motion.div>
  );
}

function SnapdealAward({ score }: { score: number }) {
  const particles = Array.from({ length: 10 });
  return (
    <div className="relative flex items-center justify-center">
      {particles.map((_, i) => {
        const angle = (i / particles.length) * Math.PI * 2;
        return (
          <motion.span
            key={i}
            className="absolute rounded-full"
            style={{ width: 4, height: 4, backgroundColor: ["#FFD34D", "#E2231A", "#ffffff"][i % 3] }}
            initial={{ x: 0, y: 0, opacity: 0 }}
            animate={{ x: Math.cos(angle) * 70, y: Math.sin(angle) * 70, opacity: [0, 1, 0] }}
            transition={{ duration: 1.6, delay: 0.3, repeat: Infinity, repeatDelay: 2, ease: "easeOut" }}
          />
        );
      })}
      <motion.div
        initial={{ scale: 0, rotate: -20 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ type: "spring", stiffness: 260, damping: 14 }}
        className="relative w-24 h-24 rounded-full flex flex-col items-center justify-center shadow-xl"
        style={{ background: "linear-gradient(135deg, #FFE8A3, #E8B84B, #C4922B, #FFE8A3)" }}
      >
        <div className="absolute inset-1 rounded-full border border-white/50" />
        <svg width="30" height="30" viewBox="0 0 48 48" fill="none">
          <path d="M16 4H30L42 16V32L30 44H16L4 32V16L16 4Z" fill="#E2231A" />
          <path d="M14 14H22L28 20H20L14 14Z" fill="#fff" />
          <path d="M14 14L28 20L22 32H14L20 20L14 14Z" fill="#fff" fillOpacity="0.55" />
        </svg>
        <p className="text-[9px] font-black text-white mt-1">MASTERY</p>
      </motion.div>
    </div>
  );
}

export default function ArcadeGamePage() {
  const { token } = useAuth();
  const [gameState, setGameState] = useState<GameState>("checking");
  const [questions, setQuestions] = useState<ArcadeQuestion[]>([]);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [lives, setLives] = useState(START_LIVES);
  const [justLostLifeIndex, setJustLostLifeIndex] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [padFeedback, setPadFeedback] = useState<"none" | "correct" | "wrong">("none");
  const [floatingPoints, setFloatingPoints] = useState<number | null>(null);
  const [frogPhase, setFrogPhase] = useState<"idle" | "jumping" | "landed">("idle");
  const [targetPos, setTargetPos] = useState(HOME_POSITION);
  const [attackFrogPos, setAttackFrogPos] = useState(HOME_POSITION);
  const [predatorAttack, setPredatorAttack] = useState<PredatorAttack>("none");
  const [timeLeft, setTimeLeft] = useState(20); // visual pacing only -- does not auto-submit or affect scoring
  const runSubmitted = useRef(false);

  const checkStatus = () => {
    if (!token) return;
    setGameState("checking");
    apiGet("/arcade/status", token).then((data) => {
      setGameState(data?.available ? "loading" : "locked");
    }).catch(() => setGameState("locked"));
  };
  useEffect(checkStatus, [token]);

  const startGame = () => {
    if (!token) return;
    apiGet("/arcade/questions", token).then((data) => {
      setQuestions(data.questions);
      setQuestionIndex(0);
      setLives(START_LIVES);
      setJustLostLifeIndex(null);
      setScore(0);
      setPadFeedback("none");
      setSelected(null);
      setFloatingPoints(null);
      setFrogPhase("idle");
      setTargetPos(HOME_POSITION);
      setPredatorAttack("none");
      runSubmitted.current = false;
      setGameState("playing");
    }).catch(() => setGameState("locked"));
  };
  useEffect(() => { if (gameState === "loading") startGame(); }, [gameState === "loading"]);

  // Visual countdown ring, resets each question -- purely cosmetic pacing, matching the
  // reference's timer. It never auto-submits or penalizes; all real scoring/lives logic is
  // untouched, exactly as instructed.
  useEffect(() => {
    if (gameState !== "playing") return;
    setTimeLeft(20);
    const id = setInterval(() => setTimeLeft((t) => (t > 0 ? t - 1 : 0)), 1000);
    return () => clearInterval(id);
  }, [gameState, questionIndex]);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  };

  const currentQuestion = questions[questionIndex];

  const submitRun = (completed: boolean, finalScore: number, cleared: number) => {
    if (!token || runSubmitted.current) return;
    runSubmitted.current = true;
    apiPost("/arcade/submit-run", token, { score: finalScore, questionsCleared: cleared, completed }).catch(() => {});
  };

  const goToNextQuestionOrEnd = (finalScoreForWin: number, clearedCount: number) => {
    if (questionIndex + 1 >= questions.length) {
      playVictorySound();
      submitRun(true, finalScoreForWin, clearedCount);
      setGameState("victory");
    } else {
      setQuestionIndex((i) => i + 1);
      setSelected(null);
      setPadFeedback("none");
      setFrogPhase("idle");
    }
  };

  const handleAnswer = async (option: string, padPosition: { top: string; left: string }) => {
    if (!currentQuestion || selected || !token) return;
    setSelected(option);
    setTargetPos(padPosition);
    setFrogPhase("jumping");
    playRibbit();

    try {
      const result = await apiPost("/arcade/check-answer", token, { questionId: currentQuestion.id, selectedOption: option });
      const isCorrect = Boolean(result?.isCorrect);

      setTimeout(() => {
        setFrogPhase("landed");

        if (isCorrect) {
          setPadFeedback("correct");
          playHopBoing();
          playCorrectSound();
          const points = 10 * currentQuestion.difficulty;
          setFloatingPoints(points);
          const newScore = score + points;
          setScore(newScore);
          setTimeout(() => {
            setFloatingPoints(null);
            goToNextQuestionOrEnd(newScore, questionIndex + 1);
          }, 900);
        } else {
          setPadFeedback("wrong");
          const newLives = lives - 1;
          const attackType: PredatorAttack = newLives === 2 ? "eagle" : newLives === 1 ? "shark" : "final";
          setJustLostLifeIndex(lives - 1);
          playHeartPop();
          setLives(newLives);
          setAttackFrogPos(padPosition); // capture exactly where the frog was caught, before it resets home

          setTimeout(() => {
            setPredatorAttack(attackType);
            setTargetPos(HOME_POSITION);
            setFrogPhase("idle");
          }, 350);

          const attackDuration = attackType === "final" ? 1600 : 1350;
          setTimeout(() => {
            setPredatorAttack("none");
            setJustLostLifeIndex(null);
            if (newLives <= 0) {
              submitRun(false, score, questionIndex);
              setGameState("gameover");
            } else {
              goToNextQuestionOrEnd(score, questionIndex);
            }
          }, attackDuration);
        }
      }, 550);
    } catch {
      setSelected(null);
      setFrogPhase("idle");
    }
  };

  const progressPct = questions.length > 0 ? Math.round((questionIndex / questions.length) * 100) : 0;

  return (
    <AppLayout title="SnapLand Jump">
      <div className="max-w-2xl mx-auto flex flex-col gap-6">
        {/* Top HUD -- green bar with Lives (left), Title (center), Score (right) */}
        <div className="rounded-2xl overflow-hidden shadow-sm" style={{ background: "linear-gradient(180deg, #22C55E, #16A34A)" }}>
          <div className="flex items-center justify-between px-5 py-3">
            <div className="flex flex-col items-center gap-0.5">
              <span className="text-white/80 text-[10px] font-bold uppercase tracking-wider">Lives</span>
              <div className="flex items-center gap-1">
                {Array.from({ length: START_LIVES }).map((_, i) => (
                  <LifeHeart key={i} alive={i < lives} justLost={justLostLifeIndex === i} />
                ))}
              </div>
            </div>
            <p className="text-white font-black text-lg tracking-tight">🐸 SnapLand Jump</p>
            <div className="flex flex-col items-center gap-0.5">
              <span className="text-white/80 text-[10px] font-bold uppercase tracking-wider">Score</span>
              <span className="text-white font-black text-lg">{score}</span>
            </div>
          </div>
        </div>

        {gameState === "checking" && <p className="text-center text-sm text-muted-foreground py-16">Checking availability...</p>}

        {gameState === "locked" && (
          <div className="flex flex-col items-center gap-4 py-16 text-center">
            <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center">
              <Lock className="w-7 h-7 text-muted-foreground" />
            </div>
            <div>
              <p className="font-bold text-foreground">Not released yet</p>
              <p className="text-sm text-muted-foreground mt-1">Your trainer hasn't turned this game on yet. Check back soon!</p>
            </div>
          </div>
        )}

        {gameState === "loading" && <p className="text-center text-sm text-muted-foreground py-16">Loading questions...</p>}

        {gameState === "playing" && currentQuestion && (
          <div className="flex flex-col gap-4">
            {/* Question panel -- white card with a dark-green "Question: X / Y" pill in the
                top-left corner, matching the reference composition */}
            <AnimatePresence mode="wait">
              <motion.div
                key={currentQuestion.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.3 }}
                className="relative bg-white rounded-2xl pt-6 pb-4 px-5 text-center shadow-md border border-border"
              >
                <span className="absolute -top-3 left-4 bg-emerald-700 text-white text-[11px] font-bold px-3 py-1 rounded-full shadow-sm">
                  Question: {questionIndex + 1} / {questions.length}
                </span>
                <span className="absolute -top-3 right-4 bg-sky-600 text-white text-[10px] font-bold px-2.5 py-1 rounded-full shadow-sm">
                  {"★".repeat(currentQuestion.difficulty)}
                </span>
                <p className="text-sm font-bold text-foreground mt-1">{currentQuestion.text}</p>
              </motion.div>
            </AnimatePresence>

            <div className="relative rounded-2xl overflow-hidden" style={{ height: 380 }}>
              <WaterBackground />

              <AnimatePresence>{floatingPoints !== null && <FloatingScore points={floatingPoints} />}</AnimatePresence>

              {/* purely decorative background pads, filling out the pond like the reference */}
              {DECORATIVE_PAD_POSITIONS.map((d, i) => (
                <div key={i} className="absolute z-[5] pointer-events-none" style={{ top: d.top, left: d.left, transform: "translate(-50%, -50%)" }}>
                  <DecorativePad size={d.size} />
                </div>
              ))}

              {currentQuestion.options.map((opt, i) => {
                const pos = PAD_POSITIONS[i % PAD_POSITIONS.length];
                const state: PadFeedback =
                  !selected ? "idle" :
                  selected === opt ? (padFeedback === "correct" ? "selected-correct" : padFeedback === "wrong" ? "selected-wrong" : "idle") :
                  "dim";
                return (
                  <div key={opt} className="absolute z-10" style={{ ...pos, transform: "translate(-50%, -50%)" }}>
                    <div className="relative">
                      <AnswerLetterBadge letter={ANSWER_LETTERS[i]} />
                      <LilyPad label={opt} state={state} onClick={() => handleAnswer(opt, pos)} />
                    </div>
                  </div>
                );
              })}

              <div className="absolute z-10" style={{ ...HOME_POSITION, transform: "translate(-50%, -50%)" }}>
                <HomePad />
              </div>

              <div className="absolute inset-0">
                <FrogTravel from={HOME_POSITION} to={targetPos} phase={frogPhase} jolt={padFeedback === "correct" ? "success" : padFeedback === "wrong" ? "fail" : "none"} hidden={predatorAttack !== "none"} />
              </div>

              <AnimatePresence>
                {predatorAttack === "eagle" && <EagleAttackOverlay key="eagle" frogPos={attackFrogPos} />}
                {predatorAttack === "shark" && <SharkAttackOverlay key="shark" frogPos={attackFrogPos} />}
                {predatorAttack === "final" && <FinalAttackOverlay key="final" />}
              </AnimatePresence>

              {/* Bottom-left: visual countdown ring (cosmetic pacing only) + settings icon */}
              <div className="absolute bottom-3 left-3 z-30 flex items-center gap-2">
                <div className="relative w-11 h-11">
                  <svg width="44" height="44" viewBox="0 0 44 44" className="-rotate-90">
                    <circle cx="22" cy="22" r="18" fill="white" />
                    <circle cx="22" cy="22" r="18" fill="none" stroke="#E5E7EB" strokeWidth="3" />
                    <motion.circle
                      cx="22" cy="22" r="18" fill="none" stroke="#22C55E" strokeWidth="3" strokeLinecap="round"
                      strokeDasharray={113}
                      animate={{ strokeDashoffset: 113 * (1 - timeLeft / 20) }}
                      transition={{ duration: 0.9, ease: "linear" }}
                    />
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="text-foreground font-black text-xs">{timeLeft}</span>
                  </div>
                </div>
                <div className="w-8 h-8 rounded-full bg-white/90 flex items-center justify-center shadow-md">
                  <Settings2 className="w-4 h-4 text-muted-foreground" />
                </div>
              </div>

              {/* Bottom-right: real fullscreen toggle */}
              <button
                onClick={toggleFullscreen}
                className="absolute bottom-3 right-3 z-30 w-9 h-9 rounded-full bg-white/90 flex items-center justify-center shadow-md hover:bg-white transition-colors"
                title="Toggle fullscreen"
              >
                <Maximize className="w-4 h-4 text-muted-foreground" />
              </button>
            </div>
          </div>
        )}

        {gameState === "gameover" && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            className="flex flex-col items-center gap-4 py-14 text-center rounded-2xl"
            style={{ background: "linear-gradient(180deg, #1F2E1A, #14200F)" }}
          >
            <p className="text-white font-black text-4xl tracking-tight">GAME OVER</p>
            <div className="w-full max-w-xs border-t border-white/20 pt-4 flex items-center justify-between px-8">
              <span className="text-white/70 text-sm font-bold">SCORE</span>
              <span className="text-white font-black text-2xl">{score}</span>
            </div>
            <Button onClick={() => setGameState("loading")} className="gap-2 bg-emerald-500 hover:bg-emerald-600 mt-2">
              <RotateCcw className="w-4 h-4" /> Retry
            </Button>
          </motion.div>
        )}

        {gameState === "victory" && (
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="flex flex-col items-center gap-4 py-12 text-center">
            <SnapdealAward score={score} />
            <div>
              <p className="font-black text-foreground text-xl flex items-center gap-1.5 justify-center"><Sparkles className="w-5 h-5 text-amber-500" /> You made it across!</p>
              <p className="text-sm text-muted-foreground mt-1">Final Score: {score}</p>
            </div>
            <Button onClick={() => setGameState("loading")} className="gap-2 bg-primary hover:bg-primary/90">
              <RotateCcw className="w-4 h-4" /> Play Again
            </Button>
          </motion.div>
        )}
      </div>
    </AppLayout>
  );
}
