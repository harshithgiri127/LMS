import { useEffect, useRef, useState } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { useListCourses, useGetMyProgress } from "@workspace/api-client-react";
import useAuth from "@/hooks/use-auth";
import { Play, Clock, CheckCircle2, Lock, X, Download, ChevronRight, Check, Trophy } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";

const CATEGORIES = [
  { label: "All", value: "all" },
  { label: "Pre-Order", value: "Pre-Order" },
  { label: "Pre-Delivery", value: "Pre-Delivery" },
  { label: "Post-Delivery", value: "Post-Delivery" },
  { label: "ED", value: "ED" },
];

const COURSE_CATEGORY_MAP: Record<string, string> = {
  "Customer Service Fundamentals": "all",
  "Pre-Order & Pre-Delivery": "Pre-Order",
  "Returns & Refunds": "Post-Delivery",
  "Escalation & Quality": "ED",
  "Soft Skills & Communication": "all",
};

interface Video {
  id: number;
  title: string;
  courseName: string;
  duration: number;
  isCompleted: boolean;
  isLocked: boolean;
  category: string;
  videoUrl?: string;
  videoKey?: string;
  quiz?: QuizQuestion[];
  requiresCompletion?: boolean;
  quizMode?: "replay-on-wrong";
  quizTitle?: string;
}

interface QuizQuestion {
  id: number;
  text: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

const ED_QUIZ: QuizQuestion[] = [
  {
    id: 1,
    text: "What is an Escalation Desk?",
    options: [
      "A team that handles complex customer issues that frontline agents cannot resolve",
      "A physical desk in the office reserved for team leaders",
      "A software tool used for tracking and closing tickets automatically",
      "A department that only processes product returns",
    ],
    correctIndex: 0,
    explanation: "The Escalation Desk is a specialised team that takes over complex or unresolved customer issues from frontline CS agents and works to resolve them within defined SLAs.",
  },
  {
    id: 2,
    text: "What does the Escalation Desk do?",
    options: [
      "Processes refunds automatically without agent involvement",
      "Manages inventory levels and shipping logistics",
      "Handles advanced complaints, escalated tickets, and ensures resolution within defined SLAs",
      "Trains new CS employees on CRM tools and SOPs",
    ],
    correctIndex: 2,
    explanation: "The Escalation Desk is responsible for resolving escalated tickets, managing complex complaints, coordinating cross-team resolutions, and ensuring all cases are closed within the defined SLA window.",
  },
];

const INTERNAL_TEAM_QUIZ: QuizQuestion[] = [
  {
    id: 101,
    text: "Where should internal team emails be sent from?",
    options: [
      "Gmail",
      "Kapture using Compose Email",
      "Customer's email",
      "Personal email",
    ],
    correctIndex: 1,
    explanation: "Internal team emails should be sent from Kapture using the Compose Email option so the communication stays within the approved ticket workflow.",
  },
  {
    id: 102,
    text: "Which template should be selected for internal team communication?",
    options: [
      "Customer Support",
      "Refund Template",
      "Internal Email",
      "Escalation Closure",
    ],
    correctIndex: 2,
    explanation: "Select the Internal Email template so the message follows the correct format for communication with internal stakeholders.",
  },
  {
    id: 103,
    text: "What should you do with the customer's email ID before sending an internal email?",
    options: [
      "Keep it in CC",
      "Move it to BCC",
      "Remove it from the To field",
      "Forward it to the internal team",
    ],
    correctIndex: 2,
    explanation: "Remove the customer's email ID from the To field before sending an internal email to keep the internal communication separate from the customer.",
  },
  {
    id: 104,
    text: "Why should Gmail not be used separately for internal ticket communication?",
    options: [
      "Gmail cannot send emails",
      "It delays the response",
      "Other stakeholders may not have visibility of the communication and resolution",
      "Customers cannot receive emails",
    ],
    correctIndex: 2,
    explanation: "Using Gmail separately can prevent other stakeholders from seeing the communication and resolution, reducing visibility on the ticket.",
  },
];

const ED_FUNDAMENTALS_QUIZ: QuizQuestion[] = [
  {
    id: 201,
    text: "What is the primary purpose of the Escalation Desk (ED)?",
    options: [
      "To handle all customer queries from the beginning",
      "To resolve complex cases that cannot be closed by 1st-level CX",
      "To handle only refund-related cases",
      "To manage delivery partners",
    ],
    correctIndex: 1,
    explanation: "The ED resolves complex cases that the 1st-level CX team cannot close within the standard process.",
  },
  {
    id: 202,
    text: "Why is the Escalation Desk needed?",
    options: [
      "To reduce the number of customer calls",
      "To provide a structured and consistent process for resolving escalations",
      "To replace the 1st-level CX team",
      "To handle only social media complaints",
    ],
    correctIndex: 1,
    explanation: "The ED provides a structured and consistent way to investigate, coordinate, and resolve escalated cases.",
  },
  {
    id: 203,
    text: "Which of the following can be a source of Escalation Desk cases?",
    options: [
      "Grievance Escalation",
      "CS Manager Escalation",
      "Social Escalation",
      "All of the above",
    ],
    correctIndex: 3,
    explanation: "Grievance, CS Manager, and Social Escalations can all become Escalation Desk cases.",
  },
  {
    id: 204,
    text: "What is the expected resolution timeline for an Escalation Desk case?",
    options: [
      "24 hours",
      "48 hours",
      "72 hours",
      "7 days",
    ],
    correctIndex: 1,
    explanation: "The expected resolution timeline for an Escalation Desk case is 48 hours.",
  },
  {
    id: 205,
    text: "When is a case generally handled by the Escalation Desk?",
    options: [
      "When the customer contacts for the first time",
      "When the case is already resolved",
      "When the 1st-level CX team cannot resolve the case and it requires higher expertise, authority, or action beyond SOPs",
      "When the customer wants to place a new order",
    ],
    correctIndex: 2,
    explanation: "Cases move to the ED when they require expertise, authority, or action beyond the 1st-level CX team's SOPs.",
  },
];

function shuffleQuestions(questions: QuizQuestion[]) {
  return [...questions].sort(() => Math.random() - 0.5);
}

function downloadQuizFile(questions: QuizQuestion[], videoTitle: string) {
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Quiz — ${videoTitle}</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: 'Segoe UI', Arial, sans-serif; background: #f6f6f7; color: #16181d; padding: 40px 20px; }
  .container { max-width: 720px; margin: 0 auto; background: #fff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 24px rgba(22,24,29,0.10); }
  .header { background: linear-gradient(120deg, #E2231A, #A8170F); padding: 32px 40px; color: #fff; }
  .header h1 { font-size: 22px; font-weight: 800; letter-spacing: -0.3px; }
  .header p { font-size: 13px; opacity: 0.8; margin-top: 6px; }
  .badge { display: inline-block; background: rgba(255,255,255,0.2); border-radius: 20px; padding: 3px 12px; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 12px; }
  .body { padding: 36px 40px; }
  .question { margin-bottom: 36px; }
  .question-number { font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.8px; color: #E2231A; margin-bottom: 8px; }
  .question-text { font-size: 16px; font-weight: 700; color: #16181d; margin-bottom: 16px; line-height: 1.5; }
  .options { display: flex; flex-direction: column; gap: 8px; margin-bottom: 14px; }
  .option { display: flex; align-items: flex-start; gap: 10px; padding: 12px 16px; border: 1.5px solid #E7E8EB; border-radius: 10px; font-size: 14px; }
  .option.correct { border-color: #16A34A; background: #EAF7EF; }
  .option-label { font-weight: 800; color: #4B505C; min-width: 20px; }
  .option.correct .option-label { color: #16A34A; }
  .option-text { color: #16181d; line-height: 1.45; }
  .explanation { background: #FDECEA; border-left: 3px solid #E2231A; border-radius: 0 8px 8px 0; padding: 12px 16px; font-size: 13px; color: #4B505C; line-height: 1.5; }
  .explanation strong { color: #B91C12; }
  .divider { border: none; border-top: 1.5px solid #E7E8EB; margin: 0 0 36px; }
  .footer { text-align: center; padding: 20px; background: #F6F6F7; font-size: 12px; color: #878D99; border-top: 1px solid #E7E8EB; }
  @media print { body { background: #fff; padding: 0; } .container { box-shadow: none; border-radius: 0; } }
</style>
</head>
<body>
<div class="container">
  <div class="header">
    <div class="badge">Escalation &amp; Quality</div>
    <h1>Knowledge Check — ${videoTitle}</h1>
    <p>Snapdeal Learning Hub &bull; Answer Key Included</p>
  </div>
  <div class="body">
    ${questions.map((q, qi) => {
      const labels = ["A", "B", "C", "D"];
      return `
      ${qi > 0 ? '<hr class="divider">' : ""}
      <div class="question">
        <div class="question-number">Question ${qi + 1} of ${questions.length}</div>
        <div class="question-text">${q.text}</div>
        <div class="options">
          ${q.options.map((opt, oi) => `
          <div class="option${oi === q.correctIndex ? " correct" : ""}">
            <span class="option-label">${labels[oi]}.</span>
            <span class="option-text">${opt}${oi === q.correctIndex ? " ✓" : ""}</span>
          </div>`).join("")}
        </div>
        <div class="explanation"><strong>Explanation:</strong> ${q.explanation}</div>
      </div>`;
    }).join("")}
  </div>
  <div class="footer">Generated by Snapdeal Learning Hub &bull; Escalation Department Training &bull; ${new Date().toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}</div>
</div>
</body>
</html>`;

  const blob = new Blob([html], { type: "text/html" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  const safeTitle = videoTitle.replace(/[^a-z0-9]+/gi, "_").replace(/^_|_$/g, "");
  a.download = `${safeTitle}_Quiz_${new Date().toISOString().split("T")[0]}.html`;
  a.click();
  URL.revokeObjectURL(url);
}

// --- Quiz Component ---
function VideoQuiz({ questions, videoTitle, onClose }: { questions: QuizQuestion[]; videoTitle: string; onClose: () => void }) {
  const [currentQ, setCurrentQ] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [answers, setAnswers] = useState<(number | null)[]>(questions.map(() => null));
  const [showResult, setShowResult] = useState(false);
  const labels = ["A", "B", "C", "D"];
  const q = questions[currentQ];
  const isAnswered = selected !== null;

  const handleSelect = (idx: number) => {
    if (isAnswered) return;
    setSelected(idx);
    const newAnswers = [...answers];
    newAnswers[currentQ] = idx;
    setAnswers(newAnswers);
  };

  const handleNext = () => {
    if (currentQ < questions.length - 1) {
      setCurrentQ(currentQ + 1);
      setSelected(answers[currentQ + 1]);
    } else {
      setShowResult(true);
    }
  };

  const score = answers.filter((a, i) => a === questions[i].correctIndex).length;

  if (showResult) {
    return (
      <div className="flex flex-col items-center justify-center gap-6 p-8 text-center">
        <div className={`w-20 h-20 rounded-full flex items-center justify-center text-3xl font-black text-white ${score === questions.length ? "bg-[var(--color-green)]" : score > 0 ? "bg-primary" : "bg-muted-foreground"}`}>
          {score}/{questions.length}
        </div>
        <div>
          <h3 className="text-xl font-bold text-foreground">
            {score === questions.length ? "Perfect Score!" : score > 0 ? "Good effort!" : "Keep learning!"}
          </h3>
          <p className="text-muted-foreground text-sm mt-1">
            You answered {score} of {questions.length} questions correctly.
          </p>
        </div>

        <div className="w-full flex flex-col gap-3 max-w-md">
          {questions.map((question, qi) => {
            const correct = answers[qi] === question.correctIndex;
            return (
              <div key={qi} className={`flex items-start gap-3 text-left p-4 rounded-xl border ${correct ? "border-[var(--color-green)] bg-[var(--color-green-50)]" : "border-red-200 bg-red-50"}`}>
                <div className={`mt-0.5 w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${correct ? "bg-[var(--color-green)]" : "bg-primary"}`}>
                  {correct ? <Check className="w-3 h-3 text-white" /> : <X className="w-3 h-3 text-white" />}
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">Q{qi + 1}: {question.text}</p>
                  {!correct && (
                    <p className="text-xs text-muted-foreground mt-1">
                      Correct: <span className="font-semibold text-[var(--color-green)]">{question.options[question.correctIndex]}</span>
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex gap-3 flex-wrap justify-center">
          <Button
            onClick={() => downloadQuizFile(questions, videoTitle)}
            variant="outline"
            className="gap-2"
            data-testid="button-download-quiz"
          >
            <Download className="w-4 h-4" />
            Download Quiz
          </Button>
          <Button onClick={onClose} className="bg-primary hover:bg-primary/90" data-testid="button-close-quiz">
            Done
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 p-8">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-bold text-primary uppercase tracking-widest mb-1">Knowledge Check</p>
          <p className="text-sm text-muted-foreground">Question {currentQ + 1} of {questions.length}</p>
        </div>
        <div className="flex gap-1.5">
          {questions.map((_, i) => (
            <div key={i} className={`h-1.5 rounded-full transition-all ${i === currentQ ? "w-6 bg-primary" : i < currentQ ? "w-3 bg-[var(--color-green)]" : "w-3 bg-border"}`} />
          ))}
        </div>
      </div>

      <h3 className="text-lg font-bold text-foreground leading-snug">{q.text}</h3>

      <div className="flex flex-col gap-3">
        {q.options.map((opt, oi) => {
          const isSelected = selected === oi;
          const isCorrect = oi === q.correctIndex;
          let style = "border-border hover:border-primary/40 hover:bg-muted/40 cursor-pointer";
          if (isAnswered) {
            if (isCorrect) style = "border-[var(--color-green)] bg-[var(--color-green-50)] cursor-default";
            else if (isSelected) style = "border-red-400 bg-red-50 cursor-default";
            else style = "border-border opacity-50 cursor-default";
          }
          return (
            <button
              key={oi}
              onClick={() => handleSelect(oi)}
              data-testid={`quiz-option-${oi}`}
              className={`flex items-center gap-4 w-full text-left px-4 py-3.5 rounded-xl border-2 transition-all duration-150 ${style}`}
            >
              <span className={`w-7 h-7 rounded-full border-2 flex items-center justify-center text-xs font-black shrink-0 transition-colors ${
                isAnswered && isCorrect ? "bg-[var(--color-green)] border-[var(--color-green)] text-white"
                : isAnswered && isSelected ? "bg-red-500 border-red-500 text-white"
                : isSelected ? "bg-primary border-primary text-white"
                : "border-muted-foreground/30 text-muted-foreground"
              }`}>
                {isAnswered && isCorrect ? <Check className="w-3.5 h-3.5" /> : isAnswered && isSelected && !isCorrect ? <X className="w-3.5 h-3.5" /> : labels[oi]}
              </span>
              <span className="text-sm font-medium text-foreground">{opt}</span>
            </button>
          );
        })}
      </div>

      {isAnswered && (
        <div className="bg-[var(--color-sd-red-50)] border border-[var(--color-sd-red-50)] rounded-xl px-4 py-3 text-sm text-[#4B505C] leading-relaxed border-l-4 border-l-primary">
          <span className="font-bold text-primary">Explanation: </span>{q.explanation}
        </div>
      )}

      <Button
        onClick={handleNext}
        disabled={!isAnswered}
        className="w-full bg-primary hover:bg-primary/90 gap-2"
        data-testid="button-next-question"
      >
        {currentQ < questions.length - 1 ? "Next Question" : "See Results"}
        <ChevronRight className="w-4 h-4" />
      </Button>
    </div>
  );
}

function EDFundamentalsQuiz({
  questions,
  quizTitle,
  initialQuestionIndex,
  replayCount,
  attempts,
  completedQuestionIds,
  onAttempt,
  onCorrect,
  onWrongAnswer,
  onComplete,
  onClose,
}: {
  questions: QuizQuestion[];
  quizTitle: string;
  initialQuestionIndex: number;
  replayCount: number;
  attempts: Record<number, number>;
  completedQuestionIds: number[];
  onAttempt: (questionId: number) => void;
  onCorrect: (questionId: number) => void;
  onWrongAnswer: (questionIndex: number) => void;
  onComplete: () => void;
  onClose: () => void;
}) {
  const [currentQ, setCurrentQ] = useState(initialQuestionIndex);
  const [selected, setSelected] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<"correct" | "incorrect" | null>(null);
  const [achievementUnlocked, setAchievementUnlocked] = useState(false);
  const q = questions[currentQ];
  const labels = ["A", "B", "C", "D"];

  useEffect(() => {
    if (feedback !== "incorrect") return;
    const replayTimer = window.setTimeout(() => onWrongAnswer(currentQ), 1400);
    return () => window.clearTimeout(replayTimer);
  }, [currentQ, feedback, onWrongAnswer]);

  const handleSubmit = () => {
    if (selected === null || feedback !== null) return;

    onAttempt(q.id);

    if (selected === q.correctIndex) {
      setFeedback("correct");
      onCorrect(q.id);
    } else {
      setFeedback("incorrect");
    }
  };

  const handleNext = () => {
    if (feedback !== "correct") return;
    if (currentQ === questions.length - 1) {
      setAchievementUnlocked(true);
      onComplete();
      return;
    }
    setCurrentQ((previous) => previous + 1);
    setSelected(null);
    setFeedback(null);
  };

  if (achievementUnlocked) {
    return (
      <div className="flex flex-col items-center justify-center gap-5 p-8 text-center">
        <div className="w-20 h-20 rounded-full bg-amber-400 flex items-center justify-center shadow-lg shadow-amber-200">
          <Trophy className="w-10 h-10 text-white" />
        </div>
        <div>
          <p className="text-xs font-black uppercase tracking-[0.18em] text-amber-600">Achievement Unlocked</p>
          <h3 className="text-2xl font-black text-foreground mt-2">ED Fundamentals</h3>
          <p className="text-sm text-muted-foreground mt-2">All 5 questions answered correctly.</p>
        </div>
        <div className="w-full max-w-md rounded-xl border border-amber-200 bg-amber-50 p-4 text-left">
          <p className="text-sm font-bold text-amber-900">Module completed</p>
          <p className="text-xs text-amber-800 mt-1">The next training module is now unlocked.</p>
          <p className="text-xs text-amber-800 mt-2">{replayCount} video replay{replayCount === 1 ? "" : "s"} required during this attempt.</p>
        </div>
        <Button onClick={onClose} className="bg-primary hover:bg-primary/90" data-testid="button-ed-achievement-done">
          Continue Learning
        </Button>
      </div>
    );
  }

  const isAnswered = selected !== null;
  const isCorrect = feedback === "correct";

  return (
    <div className="flex flex-col gap-5 p-8">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-xs font-black text-primary uppercase tracking-widest">{quizTitle}</p>
          <p className="text-sm text-muted-foreground mt-1">Question {currentQ + 1} of {questions.length}</p>
        </div>
        <div className="flex gap-1.5 shrink-0">
          {questions.map((question, index) => (
            <div
              key={question.id}
              className={`h-1.5 rounded-full transition-all ${index === currentQ ? "w-6 bg-primary" : completedQuestionIds.includes(question.id) ? "w-3 bg-[var(--color-green)]" : "w-3 bg-border"}`}
            />
          ))}
        </div>
      </div>

      <h3 className="text-lg font-bold text-foreground leading-snug">{q.text}</h3>

      <div className="flex flex-col gap-3">
        {q.options.map((option, optionIndex) => {
          const isSelected = selected === optionIndex;
          const isOptionCorrect = optionIndex === q.correctIndex;
          let style = "border-border hover:border-primary/40 hover:bg-muted/40 cursor-pointer";
          if (feedback !== null) {
            if (isOptionCorrect) style = "border-[var(--color-green)] bg-[var(--color-green-50)] cursor-default";
            else if (isSelected) style = "border-red-400 bg-red-50 cursor-default";
            else style = "border-border opacity-50 cursor-default";
          }

          return (
            <button
              key={optionIndex}
              type="button"
              onClick={() => feedback === null && setSelected(optionIndex)}
              className={`flex items-center gap-4 w-full text-left px-4 py-3.5 rounded-xl border-2 transition-all duration-150 ${style}`}
              data-testid={`ed-fundamentals-option-${optionIndex}`}
            >
              <span className={`w-7 h-7 rounded-full border-2 flex items-center justify-center text-xs font-black shrink-0 ${
                feedback !== null && isOptionCorrect ? "bg-[var(--color-green)] border-[var(--color-green)] text-white"
                : feedback !== null && isSelected ? "bg-red-500 border-red-500 text-white"
                : isSelected ? "bg-primary border-primary text-white"
                : "border-muted-foreground/30 text-muted-foreground"
              }`}>
                {feedback !== null && isOptionCorrect ? <Check className="w-3.5 h-3.5" /> : feedback !== null && isSelected ? <X className="w-3.5 h-3.5" /> : labels[optionIndex]}
              </span>
              <span className="text-sm font-medium text-foreground">{option}</span>
            </button>
          );
        })}
      </div>

      {feedback === "correct" && (
        <div className="rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
          <p className="font-bold">Correct! Well Done!</p>
          <p className="text-xs mt-1">Question completed. You can move to the next question.</p>
        </div>
      )}
      {feedback === "incorrect" && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <p className="font-bold">Incorrect. Please review the training video and try again.</p>
          <p className="text-xs mt-1">The video will replay from the beginning, then this same question will appear again.</p>
        </div>
      )}

      <Button
        onClick={isCorrect ? handleNext : handleSubmit}
        disabled={!isAnswered || feedback === "incorrect"}
        className="w-full bg-primary hover:bg-primary/90 gap-2"
        data-testid="button-ed-fundamentals-submit"
      >
        {isCorrect ? (currentQ === questions.length - 1 ? "Unlock Achievement" : "Next Question") : "Submit Answer"}
        <ChevronRight className="w-4 h-4" />
      </Button>

      <p className="text-center text-xs text-muted-foreground">
        Attempts for this question: {attempts[q.id] ?? 0}
      </p>
    </div>
  );
}

// --- Video Player Modal ---
function VideoPlayerModal({ video, onClose, onComplete }: { video: Video; onClose: () => void; onComplete?: () => void }) {
  const [quizStarted, setQuizStarted] = useState(false);
  const [videoCompleted, setVideoCompleted] = useState(false);
  const [quizQuestions] = useState(() => shuffleQuestions(video.quiz ?? []));
  const [quizQuestionIndex, setQuizQuestionIndex] = useState(0);
  const [replayCount, setReplayCount] = useState(0);
  const [questionAttempts, setQuestionAttempts] = useState<Record<number, number>>({});
  const [completedQuestionIds, setCompletedQuestionIds] = useState<number[]>([]);
  const lastAllowedTime = useRef(0);
  const requiresCompletion = video.requiresCompletion === true;
  const canClose = !requiresCompletion || (videoCompleted && !video.quizMode);

  // Resolve the actual playback source. A direct `videoUrl` (e.g. a local/static
  // file) is used as-is; otherwise we exchange the S3 object `videoKey` for a
  // short-lived presigned URL from the authenticated API before playing.
  const { token } = useAuth();
  const [playbackUrl, setPlaybackUrl] = useState<string | null>(video.videoUrl ?? null);
  const [videoError, setVideoError] = useState<string | null>(null);
  const [videoLoading, setVideoLoading] = useState<boolean>(!video.videoUrl && !!video.videoKey);

  useEffect(() => {
    if (video.videoUrl) {
      setPlaybackUrl(video.videoUrl);
      setVideoLoading(false);
      setVideoError(null);
      return;
    }
    if (!video.videoKey) {
      setPlaybackUrl(null);
      setVideoLoading(false);
      return;
    }

    let cancelled = false;
    setVideoLoading(true);
    setVideoError(null);
    setPlaybackUrl(null);

    fetch(`/api/videos/play-url?key=${encodeURIComponent(video.videoKey)}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    })
      .then(async (res) => {
        if (!res.ok) {
          const body = (await res.json().catch(() => ({}))) as { error?: string };
          throw new Error(body.error ?? `Request failed (${res.status})`);
        }
        return (await res.json()) as { url: string };
      })
      .then((data) => {
        if (!cancelled) {
          setPlaybackUrl(data.url);
          setVideoLoading(false);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setVideoError(err instanceof Error ? err.message : "Unable to load video.");
          setVideoLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [video.videoUrl, video.videoKey, token]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
      onClick={(e) => e.target === e.currentTarget && canClose && onClose()}
      data-testid="video-player-modal"
    >
      <div className="bg-card rounded-2xl overflow-hidden shadow-2xl w-full max-w-4xl flex flex-col max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-5 py-4 border-b border-border shrink-0">
          <div className="flex flex-col">
            <span className="text-[11px] font-bold text-primary uppercase tracking-wider">{video.courseName}</span>
            <h2 className="text-base font-bold text-foreground mt-0.5">{video.title}</h2>
          </div>
          {canClose && (
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-muted transition-colors"
              data-testid="button-close-player"
            >
              <X className="w-4 h-4 text-muted-foreground" />
            </button>
          )}
        </div>

        {!quizStarted ? (
          <>
            <div className="bg-black aspect-video w-full shrink-0">
              {playbackUrl ? (
                <video
                  src={playbackUrl}
                  controls={!requiresCompletion}
                  autoPlay
                  playsInline
                  muted={false}
                  disablePictureInPicture
                  onContextMenu={(event) => event.preventDefault()}
                  onLoadedMetadata={(event) => {
                    event.currentTarget.playbackRate = 1;
                    lastAllowedTime.current = 0;
                  }}
                  onTimeUpdate={(event) => {
                    if (!event.currentTarget.seeking) {
                      lastAllowedTime.current = event.currentTarget.currentTime;
                    }
                  }}
                  onSeeking={(event) => {
                    if (!requiresCompletion) return;
                    const player = event.currentTarget;
                    if (Math.abs(player.currentTime - lastAllowedTime.current) > 0.25) {
                      player.currentTime = lastAllowedTime.current;
                    }
                  }}
                  onRateChange={(event) => {
                    if (requiresCompletion && event.currentTarget.playbackRate !== 1) {
                      event.currentTarget.playbackRate = 1;
                    }
                  }}
                  onVolumeChange={(event) => {
                    if (requiresCompletion) {
                      const player = event.currentTarget;
                      if (player.muted) player.muted = false;
                      if (player.volume === 0) player.volume = 1;
                    }
                  }}
                  className="w-full h-full"
                  onEnded={() => {
                    setVideoCompleted(true);
                    if (video.quiz) setQuizStarted(true);
                  }}
                  data-testid="video-player"
                />
              ) : videoLoading ? (
                <div className="w-full h-full flex flex-col items-center justify-center text-white/60 gap-3">
                  <div className="w-8 h-8 border-2 border-white/30 border-t-white/80 rounded-full animate-spin" />
                  <p className="text-sm">Loading video…</p>
                </div>
              ) : videoError ? (
                <div className="w-full h-full flex flex-col items-center justify-center text-white/60 gap-3 px-6 text-center">
                  <X className="w-10 h-10 opacity-40" />
                  <p className="text-sm">{videoError}</p>
                </div>
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center text-white/60 gap-3">
                  <Play className="w-12 h-12 opacity-30" />
                  <p className="text-sm">Video content coming soon</p>
                </div>
              )}
            </div>

            <div className="px-5 py-4 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-1.5 text-muted-foreground text-sm">
                  <Clock className="w-4 h-4" />
                  <span>{video.duration} min</span>
                </div>
                <Badge variant="outline" className="text-xs">{video.category === "all" ? "General" : video.category}</Badge>
              </div>
              {video.quiz && (!requiresCompletion || videoCompleted) && !video.quizMode && (
                <Button
                  onClick={() => setQuizStarted(true)}
                  variant="outline"
                  className="gap-2 text-sm"
                  data-testid="button-take-quiz"
                >
                  Take Quiz <ChevronRight className="w-3.5 h-3.5" />
                </Button>
              )}
            </div>
            {requiresCompletion && !videoCompleted && (
              <p className="px-5 pb-4 text-xs text-muted-foreground">
                Watch from start to finish with sound on. Skipping, seeking, playback speed, and mute are disabled.
              </p>
            )}
          </>
        ) : (
          video.quizMode === "replay-on-wrong" ? (
            <EDFundamentalsQuiz
              questions={video.quiz!}
              quizTitle={video.quizTitle ?? "Module 1 – ED Fundamentals | Knowledge Check"}
              initialQuestionIndex={quizQuestionIndex}
              replayCount={replayCount}
              attempts={questionAttempts}
              completedQuestionIds={completedQuestionIds}
              onAttempt={(questionId) => {
                setQuestionAttempts((previous) => ({
                  ...previous,
                  [questionId]: (previous[questionId] ?? 0) + 1,
                }));
              }}
              onCorrect={(questionId) => {
                setCompletedQuestionIds((previous) => previous.includes(questionId) ? previous : [...previous, questionId]);
              }}
              onWrongAnswer={(questionIndex) => {
                setQuizQuestionIndex(questionIndex);
                setReplayCount((previous) => previous + 1);
                setQuizStarted(false);
                setVideoCompleted(false);
              }}
              onComplete={() => onComplete?.()}
              onClose={onClose}
            />
          ) : (
            <VideoQuiz
              questions={quizQuestions}
              videoTitle={video.title}
              onClose={onClose}
            />
          )
        )}
      </div>
    </div>
  );
}

// --- Video Card ---
function VideoCard({ video, onPlay }: { video: Video; onPlay: (v: Video) => void }) {
  return (
    <div
      data-testid={`video-card-${video.id}`}
      onClick={() => !video.isLocked && onPlay(video)}
      className={`group relative bg-card border border-border rounded-xl overflow-hidden hover:shadow-md transition-all duration-200 cursor-pointer ${video.isLocked ? "opacity-60 cursor-not-allowed" : ""}`}
    >
      <div className="aspect-video bg-gradient-to-br from-[var(--color-sd-red-50)] to-[var(--color-blue-50)] relative flex items-center justify-center">
        <div className={`w-12 h-12 rounded-full flex items-center justify-center transition-transform duration-200 group-hover:scale-110 ${video.isCompleted ? "bg-[var(--color-green)]" : video.isLocked ? "bg-border" : "bg-primary"}`}>
          {video.isCompleted ? (
            <CheckCircle2 className="w-6 h-6 text-white" />
          ) : video.isLocked ? (
            <Lock className="w-5 h-5 text-muted-foreground" />
          ) : (
            <Play className="w-6 h-6 text-white ml-0.5" />
          )}
        </div>
        {(video.videoUrl || video.videoKey) && !video.isLocked && (
          <div className="absolute bottom-2 right-2">
            <Badge className="bg-primary text-white text-[10px] py-0 px-2 border-0">Watch Now</Badge>
          </div>
        )}
        {video.quiz && (
          <div className="absolute top-2 left-2">
            <Badge className="bg-amber-500 text-white text-[10px] py-0 px-2 border-0">+ Quiz</Badge>
          </div>
        )}
        {video.isCompleted && (
          <div className="absolute top-2 right-2">
            <Badge className="bg-[var(--color-green)] text-white text-[10px] py-0 px-2 border-0">Completed</Badge>
          </div>
        )}
      </div>
      <div className="p-4 flex flex-col gap-1.5">
        <p className="text-[11px] font-semibold text-primary uppercase tracking-wide truncate">{video.courseName}</p>
        <h3 className="text-sm font-bold text-foreground leading-snug line-clamp-2">{video.title}</h3>
        <div className="flex items-center gap-1.5 mt-1 text-muted-foreground">
          <Clock className="w-3.5 h-3.5" />
          <span className="text-xs">{video.duration} min</span>
        </div>
      </div>
    </div>
  );
}

function VideoCardSkeleton() {
  return (
    <div className="bg-card border border-border rounded-xl overflow-hidden">
      <Skeleton className="aspect-video w-full" />
      <div className="p-4 flex flex-col gap-2">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-3 w-16 mt-1" />
      </div>
    </div>
  );
}

// Videos are available immediately. Completion is tracked separately so learners
// can continue from where they left off without blocking access to other videos.
const MOCK_VIDEOS_BASE: Omit<Video, "isLocked">[] = [
  { id: 1, title: "Welcome to Snapdeal CS", courseName: "Customer Service Fundamentals", duration: 12, isCompleted: false, category: "all" },
  { id: 2, title: "Tools & Systems Overview", courseName: "Customer Service Fundamentals", duration: 18, isCompleted: false, category: "all" },
  { id: 3, title: "Pre-Order Flow", courseName: "Pre-Order & Pre-Delivery", duration: 25, isCompleted: false, category: "Pre-Order" },
  { id: 4, title: "Pre-Delivery Handling", courseName: "Pre-Order & Pre-Delivery", duration: 20, isCompleted: false, category: "Pre-Delivery" },
  { id: 5, title: "Logistics & SLA Management", courseName: "Pre-Order & Pre-Delivery", duration: 30, isCompleted: false, category: "Pre-Delivery" },
  { id: 6, title: "Refund Initiation Process", courseName: "Returns & Refunds", duration: 20, isCompleted: false, category: "Post-Delivery" },
  { id: 7, title: "Refund Edge Cases", courseName: "Returns & Refunds", duration: 18, isCompleted: false, category: "Post-Delivery" },
  { id: 8, title: "Returns Management", courseName: "Returns & Refunds", duration: 22, isCompleted: false, category: "Post-Delivery" },
  {
    id: 9,
    title: "ED Introduction",
    courseName: "Escalation & Quality",
    duration: 5,
    isCompleted: false,
    category: "ED",
    videoKey: "ED_intro.mp4",
    quiz: ED_QUIZ,
  },
  {
    id: 13,
    title: "Escalating to Internal Team",
    courseName: "Escalation & Quality",
    duration: 15,
    isCompleted: false,
    category: "ED",
    videoKey: "Escalating_to_internal_team.mp4",
    quiz: INTERNAL_TEAM_QUIZ,
    requiresCompletion: true,
  },
  {
    id: 14,
    title: "Introduction to Escalation Desk",
    courseName: "Escalation & Quality",
    duration: 2,
    isCompleted: false,
    category: "ED",
    videoKey: "introduction_toEscalation_desk.mp4",
    quiz: ED_FUNDAMENTALS_QUIZ,
    quizMode: "replay-on-wrong",
    quizTitle: "Module 1 – ED Fundamentals | Knowledge Check",
    requiresCompletion: true,
  },
  { id: 10, title: "QC Standards & Fake QC Detection", courseName: "Escalation & Quality", duration: 25, isCompleted: false, category: "ED" },
  { id: 11, title: "Active Listening Techniques", courseName: "Soft Skills & Communication", duration: 22, isCompleted: false, category: "all" },
  { id: 12, title: "Empathy & Rapport Building", courseName: "Soft Skills & Communication", duration: 18, isCompleted: false, category: "all" },
];

// Local-storage key for completed video IDs (until full backend integration)
const LS_COMPLETED_KEY = "lms_completed_video_ids";

function loadCompletedIds(): Set<number> {
  try {
    const raw = localStorage.getItem(LS_COMPLETED_KEY);
    if (!raw) return new Set();
    return new Set(JSON.parse(raw) as number[]);
  } catch {
    return new Set();
  }
}

function saveCompletedIds(ids: Set<number>) {
  try {
    localStorage.setItem(LS_COMPLETED_KEY, JSON.stringify([...ids]));
  } catch { /* ignore */ }
}

function makeVideosAvailable(
  base: Omit<Video, "isLocked">[],
  completedIds: Set<number>,
): Video[] {
  return base.map((v) => {
    const isCompleted = completedIds.has(v.id);
    return { ...v, isCompleted, isLocked: false };
  });
}

// --- Main Page ---
export default function VideosPage() {
  const [activeCategory, setActiveCategory] = useState("all");
  const [playingVideo, setPlayingVideo] = useState<Video | null>(null);
  const [completedIds, setCompletedIds] = useState<Set<number>>(() => loadCompletedIds());
  const { token } = useAuth();
  const authRequest = token ? { headers: { Authorization: `Bearer ${token}` } } : undefined;
  const { data: courses, isLoading: coursesLoading } = useListCourses({
    request: authRequest,
  });
  const { data: myProgress } = useGetMyProgress({
    request: authRequest,
  });

  const completedLessonIds = new Set(
    (myProgress ?? [])
      .filter((p: { status: string }) => p.status === "completed")
      .map((p: { lessonId: number }) => p.lessonId)
  );

  // Merge API completions into our local set on first load
  useEffect(() => {
    if (completedLessonIds.size > 0) {
      setCompletedIds((prev) => {
        const merged = new Set([...prev, ...completedLessonIds]);
        saveCompletedIds(merged);
        return merged;
      });
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [myProgress]);

  const apiVideos = (courses ?? []).flatMap((course) => {
    const courseCategory = COURSE_CATEGORY_MAP[course.title] ?? "all";
    return (course as any).lessons
      ? (course as any).lessons
          .filter((l: any) => l.type === "video")
          .map((l: any): Omit<Video, "isLocked"> => ({
            id: l.id,
            title: l.title,
            courseName: course.title,
            duration: l.durationMins ?? 15,
            isCompleted: completedIds.has(l.id),
            category: courseCategory,
          }))
      : [];
  });

  const baseList = apiVideos.length > 0 ? apiVideos : MOCK_VIDEOS_BASE;
  const videosToShow = makeVideosAvailable(baseList, completedIds);
  const isLoading = coursesLoading;

  const markComplete = (videoId: number) => {
    setCompletedIds((prev) => {
      const next = new Set(prev);
      next.add(videoId);
      saveCompletedIds(next);
      return next;
    });
  };

  const filtered = activeCategory === "all"
    ? videosToShow
    : videosToShow.filter((v) => v.category === activeCategory);

  const completedCount = videosToShow.filter((v) => v.isCompleted).length;

  return (
    <AppLayout title="Videos">
      <div className="p-6 flex flex-col gap-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-foreground">Training Videos</h1>
            <p className="text-sm text-muted-foreground mt-0.5">{completedCount} of {videosToShow.length} completed</p>
          </div>
          <div className="text-right">
            <p className="text-2xl font-bold text-foreground">{Math.round((completedCount / videosToShow.length) * 100) || 0}%</p>
            <p className="text-xs text-muted-foreground">Overall progress</p>
          </div>
        </div>

        <div className="flex items-center gap-1 bg-muted/60 rounded-xl p-1 w-fit border border-border" data-testid="video-category-tabs">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.value}
              data-testid={`tab-${cat.value}`}
              onClick={() => setActiveCategory(cat.value)}
              className={`px-4 py-1.5 rounded-lg text-sm font-semibold transition-all duration-150 ${
                activeCategory === cat.value
                  ? "bg-card text-primary shadow-sm border border-border"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium bg-green-50 border border-green-200 text-green-800">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          All training videos are available. Complete each video to track your progress.
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {Array.from({ length: 8 }).map((_, i) => <VideoCardSkeleton key={i} />)}
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <div className="w-14 h-14 rounded-2xl bg-muted flex items-center justify-center mb-4">
              <Play className="w-7 h-7 text-muted-foreground" />
            </div>
            <h3 className="text-base font-semibold text-foreground mb-1">No videos in this category</h3>
            <p className="text-sm text-muted-foreground">Check back once new content is published.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filtered.map((v) => (
              <VideoCard key={v.id} video={v} onPlay={setPlayingVideo} />
            ))}
          </div>
        )}
      </div>

      {playingVideo && (
        <VideoPlayerModal
          video={playingVideo}
          onClose={() => setPlayingVideo(null)}
          onComplete={() => {
            markComplete(playingVideo.id);
            setPlayingVideo(null);
          }}
        />
      )}
    </AppLayout>
  );
}
