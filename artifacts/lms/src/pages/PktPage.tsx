import { useState, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import useAuth from "@/hooks/use-auth";
import {
  CheckSquare, Clock, Lock, AlertCircle, Send, CheckCircle2, XCircle,
  ChevronRight, ChevronLeft, FileText, Info, LayoutGrid, RotateCcw, Trophy,
} from "lucide-react";

// ── Types ──────────────────────────────────────────────────────────────────────
interface PKTQuestion {
  seq: number;
  id: number;
  text: string;
  options: string[];
}

interface TollGateSummary {
  id: string;
  group: "CMN" | "ED" | "Winback";
  groupLabel: string;
  title: string;
  subtitle: string;
  order: number;
  questionCount: number;
  isReleased: boolean;
  available: boolean;
}

interface SubmitResult {
  questionId: number;
  questionText: string | null;
  selectedOption: string;
  correctOption: string | null;
  isCorrect: boolean;
}

interface SubmitResponse {
  score: number;
  correct: number;
  total: number;
  passed: boolean;
  results: SubmitResult[];
}

type PageState = "selecting" | "intro" | "taking" | "submitted";

// ── Helper ────────────────────────────────────────────────────────────────────
function apiGet(path: string, token: string) {
  return fetch(`/api${path}`, { headers: { Authorization: `Bearer ${token}` } }).then((r) =>
    r.ok ? r.json() : Promise.reject(r),
  );
}

function apiPost(path: string, token: string, body: unknown) {
  return fetch(`/api${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(body),
  }).then((r) => (r.ok ? r.json() : Promise.reject(r)));
}

// ── Question card ─────────────────────────────────────────────────────────────
// Selection is shown in a neutral slate color, deliberately NOT red or green -- picking an
// answer should never look like it's telling you whether you're right or wrong. Correctness
// is only ever revealed after the whole attempt is submitted.
function QuestionCard({
  q,
  selected,
  onSelect,
  index,
}: {
  q: PKTQuestion;
  selected: string | null;
  onSelect: (opt: string) => void;
  index: number;
}) {
  const labels = ["A", "B", "C", "D", "E"];
  return (
    <div className="bg-card border border-border rounded-2xl p-5 flex flex-col gap-4">
      <div className="flex items-start gap-3">
        <span className="shrink-0 w-7 h-7 rounded-full bg-slate-100 text-slate-700 text-xs font-black flex items-center justify-center mt-0.5">
          {index + 1}
        </span>
        <p className="text-sm font-semibold text-foreground leading-snug">{q.text}</p>
      </div>
      <div className="flex flex-col gap-2 ml-10">
        {q.options.map((opt, oi) => {
          const isSelected = selected === opt;
          return (
            <button
              key={oi}
              type="button"
              onClick={() => onSelect(opt)}
              className={`flex items-center gap-3 w-full text-left px-4 py-3 rounded-xl border-2 text-sm font-medium transition-all duration-150 ${
                isSelected
                  ? "border-slate-700 bg-slate-100 text-foreground"
                  : "border-border hover:border-slate-300 hover:bg-muted/40 text-foreground"
              }`}
            >
              <span
                className={`w-6 h-6 rounded-full border-2 flex items-center justify-center text-xs font-black shrink-0 transition-all ${
                  isSelected
                    ? "bg-slate-700 border-slate-700 text-white"
                    : "border-muted-foreground/30 text-muted-foreground"
                }`}
              >
                {labels[oi]}
              </span>
              {opt}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ── Selection screen: "which PKT do you want to take?" ─────────────────────────
function TollGateCard({ tg, onSelect }: { tg: TollGateSummary; onSelect: () => void }) {
  return (
    <button
      onClick={tg.available ? onSelect : undefined}
      disabled={!tg.available}
      data-testid={`toll-gate-card-${tg.id}`}
      className={`flex items-center gap-3 rounded-2xl p-4 text-left border transition-all w-full ${
        tg.available
          ? "bg-card border-border hover:border-primary/40 hover:shadow-sm cursor-pointer"
          : "bg-muted/40 border-border opacity-70 cursor-not-allowed"
      }`}
    >
      <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${tg.available ? "bg-primary/10" : "bg-muted"}`}>
        {tg.available ? <CheckSquare className="w-4 h-4 text-primary" /> : <Lock className="w-4 h-4 text-muted-foreground" />}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-bold text-foreground">{tg.title}</p>
        <p className="text-xs text-muted-foreground">{tg.subtitle}</p>
      </div>
      {tg.available ? (
        <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
      ) : tg.questionCount === 0 ? (
        <Badge variant="outline" className="shrink-0 text-[10px]">No questions yet</Badge>
      ) : (
        <Badge variant="outline" className="shrink-0 text-[10px] border-amber-300 text-amber-700 bg-amber-50">Locked by trainer</Badge>
      )}
    </button>
  );
}

function TollGateSelector({ groups, onSelect }: { groups: TollGateSummary[] | null; onSelect: (tg: TollGateSummary) => void }) {
  const byGroup: Record<string, TollGateSummary[]> = {};
  (groups ?? []).forEach((tg) => {
    byGroup[tg.groupLabel] = byGroup[tg.groupLabel] ?? [];
    byGroup[tg.groupLabel].push(tg);
  });
  const groupOrder = ["CMN", "ED", "Win-back"];

  return (
    <AppLayout title="Process Knowledge Test">
      <div className="max-w-2xl mx-auto flex flex-col gap-6">
        <div
          className="rounded-2xl p-6 relative overflow-hidden"
          style={{ background: "linear-gradient(120deg, #E2231A 0%, #C81E16 60%, #A8170F 100%)" }}
        >
          <div className="absolute inset-0 opacity-5 flex items-end justify-end p-4">
            <svg width="120" height="120" viewBox="0 0 48 48" fill="none">
              <path d="M16 4H30L42 16V32L30 44H16L4 32V16L16 4Z" fill="#fff" />
            </svg>
          </div>
          <div className="relative z-10 flex items-center gap-3">
            <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
              <LayoutGrid className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-white/70 text-xs font-semibold uppercase tracking-wider">Snapdeal CX</p>
              <h2 className="text-white font-bold text-lg leading-tight">Process Knowledge Test</h2>
            </div>
          </div>
          <p className="text-white/80 text-sm relative z-10 mt-2">Choose which PKT you want to take.</p>
        </div>

        {!groups ? (
          <div className="flex flex-col gap-3">
            {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-20 rounded-2xl" />)}
          </div>
        ) : (
          groupOrder.map((groupLabel) => {
            const tollGates = byGroup[groupLabel];
            if (!tollGates || tollGates.length === 0) return null;
            return (
              <div key={groupLabel} className="flex flex-col gap-3">
                <p className="text-sm font-bold text-foreground uppercase tracking-wider">{groupLabel}</p>
                <div className="flex flex-col gap-2">
                  {tollGates.map((tg) => (
                    <TollGateCard key={tg.id} tg={tg} onSelect={() => onSelect(tg)} />
                  ))}
                </div>
              </div>
            );
          })
        )}
      </div>
    </AppLayout>
  );
}

// ── Certificate ──────────────────────────────────────────────────────────────
// Rendered as a full-screen overlay; printing (Ctrl+P -> Save as PDF) captures only this,
// since everything else is hidden via the print stylesheet below. No new dependencies needed.
function Certificate({
  advisorName, tollGateTitle, score, date, onClose,
}: {
  advisorName: string; tollGateTitle: string; score: number; date: Date; onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
      <style>{`
        @media print {
          body * { visibility: hidden; }
          #pkt-certificate, #pkt-certificate * { visibility: visible; }
          #pkt-certificate { position: fixed; inset: 0; margin: 0; box-shadow: none !important; border: none !important; }
          .no-print { display: none !important; }
        }
      `}</style>
      <div className="flex flex-col gap-4 max-w-2xl w-full">
        <div
          id="pkt-certificate"
          className="bg-white rounded-2xl p-12 flex flex-col items-center text-center gap-4 border-8"
          style={{ borderColor: "#E2231A" }}
        >
          <svg width="56" height="56" viewBox="0 0 48 48" fill="none">
            <path d="M16 4H30L42 16V32L30 44H16L4 32V16L16 4Z" fill="#E2231A" />
            <path d="M14 14H22L28 20H20L14 14Z" fill="#fff" />
            <path d="M14 14L28 20L22 32H14L20 20L14 14Z" fill="#fff" fillOpacity="0.55" />
          </svg>
          <p className="text-xs font-bold text-muted-foreground uppercase tracking-[0.3em]">Snapdeal CX Learning Hub</p>
          <h1 className="text-3xl font-black text-foreground">Certificate of Achievement</h1>
          <p className="text-sm text-muted-foreground">This certifies that</p>
          <p className="text-2xl font-bold" style={{ color: "#E2231A" }}>{advisorName}</p>
          <p className="text-sm text-muted-foreground max-w-md">
            has successfully passed the Process Knowledge Test for
          </p>
          <p className="text-xl font-bold text-foreground">{tollGateTitle}</p>
          <div className="flex items-center gap-8 mt-2">
            <div>
              <p className="text-2xl font-black text-emerald-600">{score}%</p>
              <p className="text-xs text-muted-foreground">Final Score</p>
            </div>
            <div>
              <p className="text-sm font-bold text-foreground">{date.toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" })}</p>
              <p className="text-xs text-muted-foreground">Date Certified</p>
            </div>
          </div>
        </div>
        <div className="no-print flex gap-3">
          <Button variant="outline" onClick={onClose} className="flex-1 bg-white">Close</Button>
          <Button onClick={() => window.print()} className="flex-1 gap-2 bg-primary hover:bg-primary/90">
            Print / Save as PDF
          </Button>
        </div>
      </div>
    </div>
  );
}

// ── Main page ────────────────────────────────────────────────────────────────
export default function PktPage() {
  const { token, employee } = useAuth();
  const [pageState, setPageState] = useState<PageState>("selecting");
  const [tollGateGroups, setTollGateGroups] = useState<TollGateSummary[] | null>(null);
  const [selectedTollGate, setSelectedTollGate] = useState<TollGateSummary | null>(null);
  const [questions, setQuestions] = useState<PKTQuestion[]>([]);
  const [advisorName, setAdvisorName] = useState("");
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitResult, setSubmitResult] = useState<SubmitResponse | null>(null);
  const [showCertificate, setShowCertificate] = useState(false);
  const formRef = useRef<HTMLDivElement>(null);

  // Pre-fill name from employee record
  useEffect(() => {
    if (employee?.name && employee.name !== "CX Learner") {
      setAdvisorName(employee.name);
    }
  }, [employee]);

  // Load the list of available Toll Gates for the selection screen
  useEffect(() => {
    if (!token) return;
    apiGet("/toll-gate-groups", token)
      .then((data) => setTollGateGroups(data.tollGates))
      .catch(() => setTollGateGroups([]));
  }, [token]);

  const selectTollGate = (tg: TollGateSummary) => {
    setSelectedTollGate(tg);
    setError(null);
    setPageState("intro");
  };

  const backToSelection = () => {
    setSelectedTollGate(null);
    setQuestions([]);
    setAnswers({});
    setSubmitResult(null);
    setError(null);
    setPageState("selecting");
  };

  const loadQuestions = async () => {
    if (!token || !selectedTollGate) return;
    setLoading(true);
    setError(null);
    try {
      const data = await apiGet(`/toll-gate/${selectedTollGate.id}/questions`, token);
      setQuestions(data.questions);
      setAnswers({});
      setSubmitResult(null);
      setPageState("taking");
    } catch {
      setError("Failed to load questions. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // Reattempt -- fetches a fresh random set from the full question bank (which may include
  // different questions than last time, since it's a random draw from the whole pool).
  const reattempt = () => {
    loadQuestions();
  };

  const handleSubmit = async () => {
    if (!token || !selectedTollGate) return;
    if (!advisorName.trim()) {
      setError("Please enter your full name before submitting.");
      return;
    }
    const unanswered = questions.filter((q) => !answers[q.id]);
    if (unanswered.length > 0) {
      setError(`Please answer all questions. ${unanswered.length} question${unanswered.length > 1 ? "s" : ""} remaining.`);
      const firstUnanswered = document.querySelector(`[data-qid="${unanswered[0].id}"]`);
      firstUnanswered?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const result = await apiPost(`/toll-gate/${selectedTollGate.id}/submit`, token, {
        advisorName: advisorName.trim(),
        answers: questions.map((q) => ({
          questionId: q.id,
          selectedOption: answers[q.id],
        })),
      });
      setSubmitResult(result);
      setPageState("submitted");
    } catch {
      setError("Submission failed. Please check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const answeredCount = Object.keys(answers).length;
  const progress = questions.length > 0 ? Math.round((answeredCount / questions.length) * 100) : 0;

  // ── Selection screen ─────────────────────────────────────────────────────
  if (pageState === "selecting" || !selectedTollGate) {
    return <TollGateSelector groups={tollGateGroups} onSelect={selectTollGate} />;
  }

  // ── Intro screen ──────────────────────────────────────────────────────────
  if (pageState === "intro") {
    return (
      <AppLayout title="Process Knowledge Test">
        <div className="max-w-2xl mx-auto flex flex-col gap-6">
          <button
            onClick={backToSelection}
            className="flex items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-foreground transition-colors w-fit"
          >
            <ChevronLeft className="w-4 h-4" /> Back to PKT selection
          </button>

          {/* Header */}
          <div
            className="rounded-2xl p-6 relative overflow-hidden"
            style={{ background: "linear-gradient(120deg, #E2231A 0%, #C81E16 60%, #A8170F 100%)" }}
          >
            <div className="absolute inset-0 opacity-5 flex items-end justify-end p-4">
              <svg width="120" height="120" viewBox="0 0 48 48" fill="none">
                <path d="M16 4H30L42 16V32L30 44H16L4 32V16L16 4Z" fill="#fff" />
              </svg>
            </div>
            <div className="relative z-10 flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
                <CheckSquare className="w-5 h-5 text-white" />
              </div>
              <div>
                <p className="text-white/70 text-xs font-semibold uppercase tracking-wider">Snapdeal CX &middot; {selectedTollGate.groupLabel}</p>
                <h2 className="text-white font-bold text-lg leading-tight">PKT — {selectedTollGate.title}</h2>
              </div>
            </div>
            <p className="text-white/80 text-sm relative z-10">{selectedTollGate.subtitle}</p>
          </div>

          {/* Details card */}
          <div className="bg-card border border-border rounded-2xl p-6 flex flex-col gap-5">
            <div className="grid grid-cols-2 gap-4">
              {[
                { label: "Questions This Attempt", value: String(Math.min(15, selectedTollGate.questionCount)) },
                { label: "Toll Gate", value: selectedTollGate.title },
                { label: "Time Limit", value: "No time limit" },
                { label: "Passing Score", value: "80%" },
              ].map((item) => (
                <div key={item.label} className="flex flex-col gap-0.5">
                  <p className="text-xs text-muted-foreground font-medium">{item.label}</p>
                  <p className="text-sm font-bold text-foreground">{item.value}</p>
                </div>
              ))}
            </div>

            <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 flex flex-col gap-2">
              <p className="text-sm font-bold text-amber-900 flex items-center gap-2">
                <Info className="w-4 h-4" /> Instructions
              </p>
              <ul className="text-xs text-amber-800 space-y-1 list-disc list-inside">
                <li>Enter your full Advisor Name in the first field.</li>
                <li>Answer every question carefully -- each has only ONE correct answer.</li>
                <li>Questions and answer order are shuffled fresh -- every attempt is unique.</li>
                <li>You cannot edit your response after submission.</li>
                <li>You'll see your score and a full right/wrong breakdown immediately after submitting.</li>
                <li>If you don't pass, you can reattempt right away with a fresh set of questions.</li>
              </ul>
            </div>

            {/* Name field */}
            <div className="flex flex-col gap-2">
              <label className="text-sm font-bold text-foreground">
                Your Full Name <span className="text-primary">*</span>
              </label>
              <Input
                value={advisorName}
                onChange={(e) => setAdvisorName(e.target.value)}
                placeholder="Enter your full name exactly as registered"
                className="h-11"
              />
              <p className="text-xs text-muted-foreground">Enter your full name as registered in the system.</p>
            </div>

            {error && (
              <div className="flex items-center gap-2 text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
                <AlertCircle className="w-4 h-4 shrink-0" /> {error}
              </div>
            )}

            <Button
              onClick={loadQuestions}
              disabled={loading || !advisorName.trim()}
              className="w-full h-12 bg-primary hover:bg-primary/90 font-bold gap-2"
            >
              {loading ? "Loading Questions…" : <>Start PKT <ChevronRight className="w-4 h-4" /></>}
            </Button>
          </div>
        </div>
      </AppLayout>
    );
  }

  // ── Submitted screen -- real score + full right/wrong breakdown, with reattempt ─────────
  if (pageState === "submitted" && submitResult) {
    return (
      <AppLayout title="Process Knowledge Test">
        <div className="max-w-2xl mx-auto flex flex-col gap-6 py-8">
          <motion.div
            initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
            className="rounded-2xl p-6 flex flex-col items-center text-center gap-3"
            style={{ background: submitResult.passed ? "linear-gradient(120deg, #22C55E, #15803D)" : "linear-gradient(120deg, #64748B, #334155)" }}
          >
            <div className="w-16 h-16 rounded-full bg-white/20 flex items-center justify-center">
              {submitResult.passed ? <Trophy className="w-8 h-8 text-white" /> : <RotateCcw className="w-8 h-8 text-white" />}
            </div>
            <div>
              <p className="text-white/80 text-xs font-bold uppercase tracking-wider">{selectedTollGate.title}</p>
              <h2 className="text-white font-black text-3xl mt-1">{submitResult.score}%</h2>
              <p className="text-white/90 text-sm mt-1">
                {submitResult.correct} of {submitResult.total} correct — {submitResult.passed ? "Passed!" : "Not quite there yet"}
              </p>
            </div>
          </motion.div>

          <div className="flex flex-col gap-2">
            <p className="text-sm font-bold text-foreground">Your Answers</p>
            {submitResult.results.map((r, i) => (
              <div
                key={r.questionId}
                className={`rounded-xl border p-4 flex flex-col gap-1.5 ${r.isCorrect ? "border-emerald-200 bg-emerald-50" : "border-red-200 bg-red-50"}`}
              >
                <div className="flex items-start gap-2">
                  {r.isCorrect ? <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" /> : <XCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />}
                  <p className="text-sm font-semibold text-foreground">{i + 1}. {r.questionText}</p>
                </div>
                <div className="pl-6 text-xs flex flex-col gap-0.5">
                  <p className={r.isCorrect ? "text-emerald-700" : "text-red-700"}>Your answer: {r.selectedOption}</p>
                  {!r.isCorrect && <p className="text-emerald-700 font-medium">Correct answer: {r.correctOption}</p>}
                </div>
              </div>
            ))}
          </div>

          <div className="flex gap-3">
            <Button variant="outline" onClick={backToSelection} className="flex-1 gap-2">
              <ChevronLeft className="w-4 h-4" /> Back to PKT selection
            </Button>
            {submitResult.passed ? (
              <Button onClick={() => setShowCertificate(true)} className="flex-1 gap-2 bg-emerald-600 hover:bg-emerald-700">
                <Trophy className="w-4 h-4" /> Download Certificate
              </Button>
            ) : (
              <Button onClick={reattempt} className="flex-1 gap-2 bg-primary hover:bg-primary/90">
                <RotateCcw className="w-4 h-4" /> Reattempt
              </Button>
            )}
          </div>
        </div>

        {showCertificate && (
          <Certificate
            advisorName={advisorName}
            tollGateTitle={selectedTollGate.title}
            score={submitResult.score}
            date={new Date()}
            onClose={() => setShowCertificate(false)}
          />
        )}
      </AppLayout>
    );
  }

  // ── Quiz screen ───────────────────────────────────────────────────────────
  return (
    <AppLayout title="Process Knowledge Test">
      <div className="max-w-2xl mx-auto flex flex-col gap-4">
        {/* Sticky header */}
        <div className="sticky top-0 z-10 bg-background/95 backdrop-blur pb-2 pt-0 -mt-2">
          <div className="bg-card border border-border rounded-2xl px-5 py-4 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold text-primary uppercase tracking-wider">PKT — {selectedTollGate.title}</p>
                <p className="text-sm font-semibold text-foreground mt-0.5">{selectedTollGate.subtitle}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Badge className={`text-xs border-0 ${answeredCount === questions.length ? "bg-slate-700 text-white" : "bg-muted text-muted-foreground"}`}>
                  {answeredCount}/{questions.length} answered
                </Badge>
              </div>
            </div>
            {/* Progress bar */}
            <div className="h-1.5 bg-muted rounded-full overflow-hidden">
              <div
                className="h-full bg-slate-700 rounded-full transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        </div>

        {/* Advisor name banner */}
        <div className="flex items-center gap-2 px-4 py-2.5 bg-muted/60 rounded-xl border border-border text-sm text-muted-foreground">
          <FileText className="w-4 h-4 shrink-0" />
          Advisor: <span className="font-bold text-foreground">{advisorName}</span>
          <span className="ml-auto text-xs">PKT &middot; {selectedTollGate.title}</span>
        </div>

        {/* Questions */}
        <div ref={formRef} className="flex flex-col gap-4">
          {loading
            ? Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-40 rounded-2xl" />)
            : questions.map((q, idx) => (
                <div key={q.id} data-qid={q.id}>
                  <QuestionCard
                    q={q}
                    selected={answers[q.id] ?? null}
                    onSelect={(opt) => setAnswers((prev) => ({ ...prev, [q.id]: opt }))}
                    index={idx}
                  />
                </div>
              ))}
        </div>

        {/* Error */}
        {error && (
          <div className="flex items-center gap-2 text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
            <AlertCircle className="w-4 h-4 shrink-0" /> {error}
          </div>
        )}

        {/* Submit */}
        <div className="bg-card border border-border rounded-2xl p-5 flex flex-col gap-4">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Lock className="w-4 h-4 shrink-0" />
            <span>Once submitted, you cannot edit your answers. You'll see your score right away.</span>
          </div>
          <Button
            onClick={handleSubmit}
            disabled={submitting || answeredCount < questions.length}
            className="w-full h-12 bg-primary hover:bg-primary/90 font-bold gap-2"
          >
            {submitting ? (
              "Submitting…"
            ) : answeredCount < questions.length ? (
              <>
                <AlertCircle className="w-4 h-4" />
                Answer all {questions.length - answeredCount} remaining question{questions.length - answeredCount !== 1 ? "s" : ""} to submit
              </>
            ) : (
              <>
                <Send className="w-4 h-4" /> Submit PKT
              </>
            )}
          </Button>
        </div>
      </div>
    </AppLayout>
  );
}
