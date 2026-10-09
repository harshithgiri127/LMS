import { useEffect, useMemo, useState } from "react";
import { Check, X, ChevronRight, RotateCcw, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { WinbackQuizItem } from "@/lib/winback-video-quizzes";

export const QUIZ_PASS_PERCENT = 70;

type Prepared = { text: string; options: string[]; correctIndex: number };

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Fresh question order and option order on every attempt, so a retry is never a copy of the last.
function prepare(items: WinbackQuizItem[]): Prepared[] {
  return shuffle(items).map((it) => {
    const order = shuffle(it.o.map((_, i) => i));
    return { text: it.t, options: order.map((i) => it.o[i]), correctIndex: order.indexOf(it.a) };
  });
}

type Props = {
  videoTitle: string;
  items: WinbackQuizItem[];
  // Reported to the trainer dashboard: every answer, and the result of every attempt.
  onStart: () => void;
  onAnswer: (question: string, correct: boolean) => void;
  onSubmit: (score: number, total: number, passed: boolean) => void;
  onPassed: () => void;
};

export function WinbackQuiz({ videoTitle, items, onStart, onAnswer, onSubmit, onPassed }: Props) {
  const [attempt, setAttempt] = useState(1);
  const questions = useMemo(() => prepare(items), [items, attempt]);
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);
  const labels = ["A", "B", "C", "D"];

  // One "quiz started" signal per attempt (first mount and every retry).
  useEffect(() => { onStart(); }, [attempt]); // eslint-disable-line react-hooks/exhaustive-deps

  const total = questions.length;
  const q = questions[index];
  const need = Math.ceil((QUIZ_PASS_PERCENT / 100) * total);

  const choose = (i: number) => {
    if (picked !== null) return;
    setPicked(i);
    const correct = i === q.correctIndex;
    if (correct) setScore((s) => s + 1);
    onAnswer(q.text, correct);
  };

  const next = () => {
    if (index < total - 1) {
      setIndex(index + 1);
      setPicked(null);
      return;
    }
    const passed = score >= need;
    onSubmit(score, total, passed);
    setDone(true);
  };

  const retry = () => {
    setAttempt((a) => a + 1);
    setIndex(0);
    setPicked(null);
    setScore(0);
    setDone(false);
  };

  if (done) {
    const passed = score >= need;
    return (
      <div className="flex flex-col items-center gap-5 p-8 text-center" data-testid="winback-quiz-result">
        <div className={`w-24 h-24 rounded-full flex flex-col items-center justify-center text-white shadow-lg ${passed ? "bg-emerald-500" : "bg-amber-500"}`}>
          <span className="text-3xl font-black leading-none">{score}/{total}</span>
        </div>
        <div>
          <h3 className="text-xl font-bold text-foreground flex items-center justify-center gap-2">
            {passed && <Trophy className="w-5 h-5 text-amber-500" />}
            {passed ? "Well done — you passed!" : "Almost there — try again"}
          </h3>
          <p className="text-sm text-muted-foreground mt-1">
            {passed
              ? `You got ${score} of ${total} right. The next video is now open.`
              : `You need at least ${need} of ${total} correct (${QUIZ_PASS_PERCENT}%). Questions and options are shuffled on every try.`}
          </p>
        </div>
        {passed ? (
          <Button onClick={onPassed} className="bg-primary hover:bg-primary/90 gap-2" data-testid="winback-quiz-continue">
            Continue <ChevronRight className="w-4 h-4" />
          </Button>
        ) : (
          <Button onClick={retry} className="bg-primary hover:bg-primary/90 gap-2" data-testid="winback-quiz-retry">
            <RotateCcw className="w-4 h-4" /> Try again
          </Button>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5 p-6 sm:p-8" data-testid="winback-quiz">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-bold text-primary uppercase tracking-widest mb-1">Knowledge check{attempt > 1 ? ` · attempt ${attempt}` : ""}</p>
          <p className="text-sm text-muted-foreground">{videoTitle}</p>
        </div>
        <span className="text-xs font-semibold text-muted-foreground shrink-0">Question {index + 1} of {total}</span>
      </div>
      <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
        <div className="h-full bg-primary transition-all duration-300" style={{ width: `${((index + (picked !== null ? 1 : 0)) / total) * 100}%` }} />
      </div>

      <h3 className="text-lg font-bold text-foreground leading-snug">{q.text}</h3>

      <div className="flex flex-col gap-2.5">
        {q.options.map((opt, oi) => {
          const isPicked = picked === oi;
          const isRight = oi === q.correctIndex;
          let style = "border-border hover:border-primary/50 hover:bg-muted/40 cursor-pointer";
          if (picked !== null) {
            if (isRight) style = "border-emerald-500 bg-emerald-50 cursor-default";
            else if (isPicked) style = "border-red-400 bg-red-50 cursor-default";
            else style = "border-border opacity-50 cursor-default";
          }
          return (
            <button key={oi} onClick={() => choose(oi)} className={`flex items-center gap-3 w-full text-left px-4 py-3 rounded-xl border-2 transition-all ${style}`} data-testid={`winback-option-${oi}`}>
              <span className={`w-7 h-7 rounded-full border-2 flex items-center justify-center text-xs font-black shrink-0 ${
                picked !== null && isRight ? "bg-emerald-500 border-emerald-500 text-white"
                : picked !== null && isPicked ? "bg-red-500 border-red-500 text-white"
                : "border-muted-foreground/30 text-muted-foreground"}`}>
                {picked !== null && isRight ? <Check className="w-3.5 h-3.5" /> : picked !== null && isPicked ? <X className="w-3.5 h-3.5" /> : labels[oi]}
              </span>
              <span className="text-sm font-medium text-foreground">{opt}</span>
            </button>
          );
        })}
      </div>

      <Button onClick={next} disabled={picked === null} className="w-full bg-primary hover:bg-primary/90 gap-2" data-testid="winback-quiz-next">
        {index < total - 1 ? "Next question" : "See result"} <ChevronRight className="w-4 h-4" />
      </Button>
    </div>
  );
}
