import { useCallback, useEffect, useMemo, useState } from "react";
import { BarChart3, ChevronDown, RefreshCw, UserRound } from "lucide-react";
import useAuth from "@/hooks/use-auth";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AppLayout } from "@/components/layout/AppLayout";

type Verdict = "correct" | "partial" | "incorrect" | "irrelevant";

export type VoicePracticeStepResult = {
  stepId: string;
  question: string;
  transcript: string;
  verdict: Verdict;
  points: number;
  covered: string[];
  missing: string[];
  correction: string | null;
  expectedAnswer: string;
  coachTip: string | null;
};

export type VoicePracticeAttempt = {
  id: number;
  advisor: { id: number; employeeId: string; name: string };
  scenarioId: string;
  scenarioTitle: string;
  score: number;
  totalSteps: number;
  stepResults: VoicePracticeStepResult[];
  completedAt: string;
};

const trainerRoles = new Set(["trainer", "manager", "admin", "super_admin"]);

function verdictClass(verdict: Verdict) {
  if (verdict === "correct") return "bg-green-100 text-green-700";
  if (verdict === "partial") return "bg-amber-100 text-amber-700";
  if (verdict === "irrelevant") return "bg-slate-100 text-slate-700";
  return "bg-red-100 text-red-700";
}

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Recently"
    : date.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
}

function scorePercent(attempt: VoicePracticeAttempt) {
  return attempt.totalSteps ? Math.round((attempt.score / attempt.totalSteps) * 100) : 0;
}

function AttemptDetails({ attempt, showAdvisor = false }: { attempt: VoicePracticeAttempt; showAdvisor?: boolean }) {
  return (
    <details className="bg-card border border-border rounded-2xl group">
      <summary className="list-none cursor-pointer p-4 flex items-center gap-4">
        <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
          <BarChart3 className="w-5 h-5 text-primary" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-foreground truncate">{attempt.scenarioTitle}</p>
          <p className="text-xs text-muted-foreground mt-0.5">
            {showAdvisor ? `${attempt.advisor.name} · ${attempt.advisor.employeeId} · ` : ""}
            {formatDate(attempt.completedAt)}
          </p>
        </div>
        <div className="text-right shrink-0">
          <p className="font-bold text-foreground">{attempt.score}/{attempt.totalSteps}</p>
          <p className="text-xs text-muted-foreground">{scorePercent(attempt)}%</p>
        </div>
        <ChevronDown className="w-4 h-4 text-muted-foreground transition-transform group-open:rotate-180" />
      </summary>

      <div className="border-t border-border p-4 flex flex-col gap-3">
        {attempt.stepResults.map((step, index) => (
          <div key={`${attempt.id}-${step.stepId}`} className="rounded-xl border border-border bg-muted/30 p-3">
            <div className="flex items-start justify-between gap-3">
              <p className="text-sm font-semibold text-foreground">Step {index + 1}: {step.question}</p>
              <Badge className={`${verdictClass(step.verdict)} border-0 capitalize shrink-0`}>{step.verdict}</Badge>
            </div>
            {step.transcript && (
              <p className="text-sm text-muted-foreground mt-2">
                <span className="font-medium text-foreground">Advisor answer:</span> {step.transcript}
              </p>
            )}
            {step.missing.length > 0 && (
              <p className="text-xs text-red-700 mt-2">
                Missed: {step.missing.join(" · ")}
              </p>
            )}
            {step.covered.length > 0 && (
              <p className="text-xs text-green-700 mt-1">
                Covered: {step.covered.join(" · ")}
              </p>
            )}
          </div>
        ))}
      </div>
    </details>
  );
}

function usePracticeResults(path: string, refreshKey = 0) {
  const { token } = useAuth();
  const [results, setResults] = useState<VoicePracticeAttempt[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`/api${path}`, { headers: { Authorization: `Bearer ${token}` } });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to load practice results.");
      setResults(Array.isArray(data.results) ? data.results : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load practice results.");
    } finally {
      setLoading(false);
    }
  }, [path, token]);

  useEffect(() => { void refresh(); }, [refresh, refreshKey]);
  return { results, loading, error, refresh };
}

function ResultsState({ loading, error, onRetry }: { loading: boolean; error: string | null; onRetry: () => void }) {
  if (loading) return <p className="text-sm text-muted-foreground py-4">Loading practice results…</p>;
  if (!error) return null;
  return (
    <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700 flex items-center justify-between gap-3">
      <span>{error}</span>
      <Button variant="outline" size="sm" onClick={onRetry}>Try again</Button>
    </div>
  );
}

export function MyVoicePracticeHistory({ refreshKey }: { refreshKey?: number }) {
  const { results, loading, error, refresh } = usePracticeResults("/voice-practice/my", refreshKey);

  return (
    <section className="flex flex-col gap-3 pt-2">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm font-bold text-foreground">Your practice history</p>
          <p className="text-xs text-muted-foreground mt-0.5">Completed Voice Coach scenarios are saved here.</p>
        </div>
        <Button variant="ghost" size="icon" onClick={refresh} aria-label="Refresh practice history">
          <RefreshCw className="w-4 h-4" />
        </Button>
      </div>
      <ResultsState loading={loading} error={error} onRetry={refresh} />
      {!loading && !error && results.length === 0 && (
        <div className="rounded-2xl border border-dashed border-border bg-muted/20 p-5 text-sm text-muted-foreground">
          Complete a scenario to start building your history.
        </div>
      )}
      <div className="flex flex-col gap-3">
        {results.slice(0, 5).map((attempt) => <AttemptDetails key={attempt.id} attempt={attempt} />)}
      </div>
    </section>
  );
}

export default function VoicePracticeResultsPage() {
  const { employee } = useAuth();
  const { results, loading, error, refresh } = usePracticeResults("/voice-practice/results");
  const [advisorId, setAdvisorId] = useState("all");

  const advisors = useMemo(() => {
    const people = new Map<number, VoicePracticeAttempt["advisor"]>();
    results.forEach((attempt) => people.set(attempt.advisor.id, attempt.advisor));
    return [...people.values()].sort((a, b) => a.name.localeCompare(b.name));
  }, [results]);
  const visibleResults = advisorId === "all"
    ? results
    : results.filter((attempt) => attempt.advisor.id === Number(advisorId));
  const averageScore = visibleResults.length
    ? Math.round(visibleResults.reduce((sum, attempt) => sum + scorePercent(attempt), 0) / visibleResults.length)
    : 0;

  if (!employee || !trainerRoles.has(employee.role)) {
    return (
      <AppLayout title="Voice Coach Results">
        <div className="max-w-xl mx-auto py-12 text-center">
          <UserRound className="w-10 h-10 text-muted-foreground mx-auto mb-4" />
          <h2 className="text-xl font-bold text-foreground">Trainer access required</h2>
          <p className="text-sm text-muted-foreground mt-2">Voice Coach results are available to trainers and administrators.</p>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout title="Voice Coach Results">
      <div className="flex flex-col gap-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="text-sm font-bold text-foreground">Advisor practice results</p>
            <p className="text-sm text-muted-foreground mt-1">Review completed scenarios, scores, and the concepts each advisor missed.</p>
          </div>
          <Button variant="outline" onClick={refresh} className="gap-2"><RefreshCw className="w-4 h-4" /> Refresh</Button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="rounded-2xl border border-border bg-card p-4"><p className="text-xs text-muted-foreground">Advisors practised</p><p className="text-2xl font-bold mt-1">{advisors.length}</p></div>
          <div className="rounded-2xl border border-border bg-card p-4"><p className="text-xs text-muted-foreground">Completed attempts</p><p className="text-2xl font-bold mt-1">{visibleResults.length}</p></div>
          <div className="rounded-2xl border border-border bg-card p-4"><p className="text-xs text-muted-foreground">Average score</p><p className="text-2xl font-bold mt-1">{averageScore}%</p></div>
        </div>

        <label className="flex flex-col gap-2 max-w-sm text-sm font-medium text-foreground">
          View results for
          <select value={advisorId} onChange={(event) => setAdvisorId(event.target.value)} className="h-10 rounded-lg border border-input bg-background px-3 text-sm">
            <option value="all">All advisors</option>
            {advisors.map((advisor) => <option key={advisor.id} value={advisor.id}>{advisor.name} ({advisor.employeeId})</option>)}
          </select>
        </label>

        <ResultsState loading={loading} error={error} onRetry={refresh} />
        {!loading && !error && visibleResults.length === 0 && (
          <div className="rounded-2xl border border-dashed border-border bg-muted/20 p-8 text-center text-sm text-muted-foreground">
            No completed Voice Coach attempts match this advisor yet.
          </div>
        )}
        <div className="flex flex-col gap-3">
          {visibleResults.map((attempt) => <AttemptDetails key={attempt.id} attempt={attempt} showAdvisor />)}
        </div>
      </div>
    </AppLayout>
  );
}