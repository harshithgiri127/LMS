import { useState, useEffect, useRef } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import useAuth from "@/hooks/use-auth";
import {
  CheckSquare, Clock, Lock, AlertCircle, Send, CheckCircle2,
  ChevronRight, FileText, Info,
} from "lucide-react";

// ── Types ──────────────────────────────────────────────────────────────────────
interface PKTQuestion {
  seq: number;
  id: number;
  text: string;
  options: string[];
}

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
        <span className="shrink-0 w-7 h-7 rounded-full bg-primary/10 text-primary text-xs font-black flex items-center justify-center mt-0.5">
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
                  ? "border-primary bg-primary/5 text-foreground"
                  : "border-border hover:border-primary/30 hover:bg-muted/40 text-foreground"
              }`}
            >
              <span
                className={`w-6 h-6 rounded-full border-2 flex items-center justify-center text-xs font-black shrink-0 transition-all ${
                  isSelected
                    ? "bg-primary border-primary text-white"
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

// ── Main page ─────────────────────────────────────────────────────────────────
type PageState = "intro" | "taking" | "submitted";

export default function PktPage() {
  const { token, employee } = useAuth();
  const [pageState, setPageState] = useState<PageState>("intro");
  const [questions, setQuestions] = useState<PKTQuestion[]>([]);
  const [advisorName, setAdvisorName] = useState("");
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const formRef = useRef<HTMLDivElement>(null);

  // Pre-fill name from employee record
  useEffect(() => {
    if (employee?.name && employee.name !== "CX Learner") {
      setAdvisorName(employee.name);
    }
  }, [employee]);

  const loadQuestions = async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const data = await apiGet("/toll-gate/1/questions", token);
      setQuestions(data.questions);
      setAnswers({});
      setPageState("taking");
    } catch {
      setError("Failed to load questions. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    if (!token) return;
    if (!advisorName.trim()) {
      setError("Please enter your full name before submitting.");
      return;
    }
    const unanswered = questions.filter((q) => !answers[q.id]);
    if (unanswered.length > 0) {
      setError(`Please answer all questions. ${unanswered.length} question${unanswered.length > 1 ? "s" : ""} remaining.`);
      // Scroll to first unanswered
      const firstUnanswered = document.querySelector(`[data-qid="${unanswered[0].id}"]`);
      firstUnanswered?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      await apiPost("/toll-gate/1/submit", token, {
        advisorName: advisorName.trim(),
        answers: questions.map((q) => ({
          questionId: q.id,
          selectedOption: answers[q.id],
        })),
      });
      setPageState("submitted");
    } catch {
      setError("Submission failed. Please check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const answeredCount = Object.keys(answers).length;
  const progress = questions.length > 0 ? Math.round((answeredCount / questions.length) * 100) : 0;

  // ── Intro screen ──────────────────────────────────────────────────────────
  if (pageState === "intro") {
    return (
      <AppLayout title="Process Knowledge Test">
        <div className="max-w-2xl mx-auto flex flex-col gap-6">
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
                <p className="text-white/70 text-xs font-semibold uppercase tracking-wider">Snapdeal CX</p>
                <h2 className="text-white font-bold text-lg leading-tight">PKT — Toll Gate 1</h2>
              </div>
            </div>
            <p className="text-white/80 text-sm relative z-10">Pre Order & Pre Delivery</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[
              { title: "Toll Gate 2", subtitle: "Post Delivery" },
              { title: "Toll Gate 3", subtitle: "Refund & Post Delivery" },
            ].map((gate) => (
              <div
                key={gate.title}
                className="bg-muted/50 border border-border rounded-2xl p-4 flex items-center gap-3 opacity-75"
                data-testid={`locked-${gate.title.toLowerCase().replace(/\s+/g, "-")}`}
              >
                <div className="w-9 h-9 rounded-xl bg-muted flex items-center justify-center shrink-0">
                  <Lock className="w-4 h-4 text-muted-foreground" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-foreground">{gate.title}</p>
                  <p className="text-xs text-muted-foreground">{gate.subtitle}</p>
                </div>
                <Badge variant="outline" className="ml-auto shrink-0 text-[10px]">Locked</Badge>
              </div>
            ))}
          </div>

          {/* Details card */}
          <div className="bg-card border border-border rounded-2xl p-6 flex flex-col gap-5">
            <div className="grid grid-cols-2 gap-4">
              {[
                { label: "Total Questions", value: "15" },
                { label: "Question Mix", value: "80% Pre-Delivery + 20% Pre-Order" },
                { label: "Time Limit", value: "No time limit" },
                { label: "Passing Score", value: "Decided by trainer" },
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
                <li>Answer all 15 questions carefully.</li>
                <li>Each question has only ONE correct answer.</li>
                <li>Questions are shuffled — each attempt is unique.</li>
                <li>You cannot edit your response after submission.</li>
                <li>Results will be reviewed by your trainer. Your total score will appear in Achievements after submission.</li>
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

  // ── Submitted screen ──────────────────────────────────────────────────────
  if (pageState === "submitted") {
    return (
      <AppLayout title="Process Knowledge Test">
        <div className="max-w-lg mx-auto flex flex-col items-center gap-6 text-center py-16">
          <div className="w-20 h-20 rounded-full bg-green-100 flex items-center justify-center">
            <CheckCircle2 className="w-10 h-10 text-green-600" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-foreground">Response Submitted!</h2>
            <p className="text-muted-foreground mt-2 max-w-sm">
              Thank you, <strong>{advisorName}</strong>. Your PKT Toll Gate 1 response has been recorded.
            </p>
          </div>
          <div className="bg-card border border-border rounded-2xl p-6 w-full text-left flex flex-col gap-3">
            <p className="text-sm font-bold text-foreground">What happens next?</p>
            <ul className="text-sm text-muted-foreground space-y-2 list-disc list-inside">
              <li>Your trainer will review your responses.</li>
              <li>Results (pass/fail) will be shared by your trainer.</li>
              <li>If you pass, your <strong>Toll Gate 1 Certification</strong> will be unlocked in the Certifications section.</li>
            </ul>
          </div>
          <p className="text-xs text-muted-foreground">Your total score will appear in Achievements. Answer-level results and pass/fail remain private.</p>
        </div>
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
                <p className="text-xs font-bold text-primary uppercase tracking-wider">PKT — Toll Gate 1</p>
                <p className="text-sm font-semibold text-foreground mt-0.5">Pre Order & Pre Delivery</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Badge className={`text-xs border-0 ${answeredCount === questions.length ? "bg-green-100 text-green-700" : "bg-muted text-muted-foreground"}`}>
                  {answeredCount}/{questions.length} answered
                </Badge>
              </div>
            </div>
            {/* Progress bar */}
            <div className="h-1.5 bg-muted rounded-full overflow-hidden">
              <div
                className="h-full bg-primary rounded-full transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        </div>

        {/* Advisor name banner */}
        <div className="flex items-center gap-2 px-4 py-2.5 bg-muted/60 rounded-xl border border-border text-sm text-muted-foreground">
          <FileText className="w-4 h-4 shrink-0" />
          Advisor: <span className="font-bold text-foreground">{advisorName}</span>
          <span className="ml-auto text-xs">PKT · Toll Gate 1</span>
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
            <span>Once submitted, you cannot edit your answers. Your score will be reviewed by the trainer.</span>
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
