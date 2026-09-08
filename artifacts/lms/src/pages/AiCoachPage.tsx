import { useState, useEffect, useRef } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Bot, User, ChevronRight, RefreshCw, CheckCircle2, XCircle,
  Lightbulb, ExternalLink, BookOpen, ArrowUpRight, Mic, MicOff,
  Volume2, VolumeX, Play, RotateCcw, AlertCircle,
} from "lucide-react";
import {
  VOICE_SCENARIOS, evaluateAnswer,
  type VoiceScenario, type EvalResult, type VoicePracticeStepResult,
} from "@/lib/voiceTraining";
import useAuth from "@/hooks/use-auth";
import { MyVoicePracticeHistory } from "@/components/voice-practice-results";

// ─── Saarthi launcher tab ──────────────────────────────────────────────────────

const SAARTHI_URL = "https://saarthi-ext.snapdeal.com/";

function SaarthiBot() {
  const [launched, setLaunched] = useState(false);
  const [dots, setDots] = useState(1);

  const launch = () => {
    window.open(SAARTHI_URL, "_blank", "noopener,noreferrer");
    setLaunched(true);
  };

  // Animate the "Launching…" dots
  useEffect(() => {
    if (!launched) return;
    const id = setInterval(() => setDots((d) => (d % 3) + 1), 500);
    // Stop after 3s and show the "opened" state
    const done = setTimeout(() => clearInterval(id), 3000);
    return () => { clearInterval(id); clearTimeout(done); };
  }, [launched]);

  if (!launched) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 text-center gap-8">
        <div className="w-full max-w-md bg-card border border-border rounded-3xl shadow-sm overflow-hidden">
          <div
            className="h-2 w-full"
            style={{ background: "linear-gradient(90deg, #E2231A 0%, #ff6b35 100%)" }}
          />
          <div className="flex flex-col items-center gap-5 p-8">
            <div className="w-20 h-20 rounded-2xl bg-primary/10 flex items-center justify-center">
              <Bot className="w-10 h-10 text-primary" />
            </div>
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-center gap-2">
                <h3 className="text-xl font-bold text-foreground">Saarthi Trainer Bot</h3>
                <Badge className="bg-green-100 text-green-700 border-0 text-xs">Live</Badge>
              </div>
              <p className="text-sm text-muted-foreground max-w-xs">
                Open Saarthi only when you are ready to chat with your trainer bot.
              </p>
            </div>
            <div className="flex items-center gap-2 bg-muted/60 rounded-full px-4 py-2 text-xs text-muted-foreground border border-border w-full justify-center">
              <span className="w-1.5 h-1.5 rounded-full bg-green-500 shrink-0" />
              {SAARTHI_URL}
            </div>
            <Button
              onClick={launch}
              className="w-full h-12 bg-primary hover:bg-primary/90 font-bold gap-2 rounded-xl"
              data-testid="button-open-saarthi"
            >
              <ArrowUpRight className="w-4 h-4" />
              Open Saarthi
            </Button>
            <p className="text-xs text-muted-foreground">
              Saarthi will open in a new browser tab after you click the button.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col items-center justify-center p-8 text-center gap-8">
      {/* Card */}
      <div className="w-full max-w-md bg-card border border-border rounded-3xl shadow-sm overflow-hidden">
        {/* Top gradient strip */}
        <div
          className="h-2 w-full"
          style={{ background: "linear-gradient(90deg, #E2231A 0%, #ff6b35 100%)" }}
        />

        <div className="flex flex-col items-center gap-5 p-8">
          {/* Icon */}
          <div className="relative">
            <div className="w-20 h-20 rounded-2xl bg-primary/10 flex items-center justify-center">
              <Bot className="w-10 h-10 text-primary" />
            </div>
            <div className="absolute -top-1 -right-1 w-6 h-6 bg-green-500 rounded-full border-2 border-card flex items-center justify-center">
              <CheckCircle2 className="w-3.5 h-3.5 text-white" />
            </div>
          </div>

          {/* Text */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-center gap-2">
              <h3 className="text-xl font-bold text-foreground">Saarthi is opening</h3>
              <Badge className="bg-green-100 text-green-700 border-0 text-xs">Live</Badge>
            </div>
            <p className="text-sm text-muted-foreground max-w-xs">
              Saarthi has launched in a new tab. Keep this tab open — your LMS progress is saved here.
            </p>
          </div>

          {/* URL chip */}
          <div className="flex items-center gap-2 bg-muted/60 rounded-full px-4 py-2 text-xs text-muted-foreground border border-border w-full justify-center">
            <span className="w-1.5 h-1.5 rounded-full bg-green-500 shrink-0" />
            {SAARTHI_URL}
          </div>

          {/* Primary button */}
          <Button
            onClick={launch}
            className="w-full h-12 bg-primary hover:bg-primary/90 font-bold gap-2 rounded-xl"
          >
            <ArrowUpRight className="w-4 h-4" />
            Open Saarthi Again
          </Button>

          <p className="text-xs text-muted-foreground">
            Tip: Snap both browser windows side-by-side for the best experience.
          </p>
        </div>
      </div>

      {/* Quick tips */}
      <div className="w-full max-w-md grid grid-cols-3 gap-3">
        {[
          { icon: "🔑", title: "Sign in once", desc: "Saarthi remembers your session" },
          { icon: "💬", title: "Ask anything", desc: "SOPs, escalations, process queries" },
          { icon: "🔄", title: "Stay in LMS", desc: "Return here anytime for training" },
        ].map((tip) => (
          <div key={tip.title} className="bg-card border border-border rounded-2xl p-4 text-center flex flex-col gap-1.5">
            <span className="text-2xl">{tip.icon}</span>
            <p className="text-xs font-bold text-foreground">{tip.title}</p>
            <p className="text-[11px] text-muted-foreground leading-tight">{tip.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Practice Scenarios tab ────────────────────────────────────────────────────

interface Choice { label: string; isCorrect: boolean; feedback: string }
interface ScenarioStep {
  id: string;
  customerMessage: string;
  agentPrompt: string;
  choices: Choice[];
}
interface Scenario {
  id: string;
  title: string;
  category: string;
  difficulty: "Beginner" | "Intermediate" | "Advanced";
  intro: string;
  steps: ScenarioStep[];
}

const SCENARIOS: Scenario[] = [
  {
    id: "s1",
    title: "Customer Wants to Cancel Order",
    category: "Pre-Delivery",
    difficulty: "Beginner",
    intro: "A customer contacts you wanting to cancel their order. Guide them through the correct process.",
    steps: [
      {
        id: "s1-q1",
        customerMessage: "Hi, I placed an order yesterday and I want to cancel it immediately.",
        agentPrompt: "What is your first step as a CX agent?",
        choices: [
          { label: "Run the cancellation flow and check if sub-order cancels successfully.", isCorrect: true, feedback: "Correct! You should always run the cancellation flow first and check the result." },
          { label: "Tell the customer cancellation is not possible.", isCorrect: false, feedback: "Incorrect. You must first try the cancellation flow before giving any decision." },
          { label: "Ask the customer to email support.", isCorrect: false, feedback: "Incorrect. Handle this directly using the cancellation flow." },
          { label: "Transfer the call to a senior agent.", isCorrect: false, feedback: "Incorrect. This is a standard process you should handle yourself." },
        ],
      },
      {
        id: "s1-q2",
        customerMessage: "The system is showing the cancellation was successful.",
        agentPrompt: "The cancellation went through. It's a prepaid order. What do you do next?",
        choices: [
          { label: "Inform the customer about cancellation and share refund TAT. Update disposition as 'Awaiting refund confirmations'.", isCorrect: true, feedback: "Correct! For prepaid orders, always inform about cancellation and set 'Awaiting refund confirmations'." },
          { label: "Just tell them the order is cancelled and end the call.", isCorrect: false, feedback: "Incorrect. You must inform the customer about the refund timeline and update the disposition correctly." },
          { label: "Update disposition as 'Closed' and end the call.", isCorrect: false, feedback: "Incorrect. For prepaid orders, disposition should be 'Awaiting refund confirmations', not 'Closed'." },
          { label: "Ask the customer to wait for 7 days for refund automatically.", isCorrect: false, feedback: "Incorrect. You need to share the actual refund TAT and update the disposition properly." },
        ],
      },
      {
        id: "s1-q3",
        customerMessage: "And what if I'm calling again because the cancellation didn't go through earlier?",
        agentPrompt: "The sub-order did NOT cancel successfully. What is the correct next folder to select?",
        choices: [
          { label: "Order not cancelled (Guided DTSS Folder)", isCorrect: true, feedback: "Correct! When cancellation fails, select the 'Order not cancelled (Guided DTSS Folder)'." },
          { label: "Order Cancelled", isCorrect: false, feedback: "Incorrect. This folder is for successful cancellations only." },
          { label: "Refund Processing", isCorrect: false, feedback: "Incorrect. There's no refund yet since the order wasn't cancelled." },
          { label: "Escalation Desk", isCorrect: false, feedback: "Incorrect. Use the DTSS guided folder first before escalating." },
        ],
      },
    ],
  },
  {
    id: "s2",
    title: "Customer Wants to Change Delivery Address",
    category: "Pre-Delivery",
    difficulty: "Beginner",
    intro: "A customer wants to change their delivery address. Handle this correctly based on order status.",
    steps: [
      {
        id: "s2-q1",
        customerMessage: "I need to change my delivery address. My order is still being processed.",
        agentPrompt: "Where do you first check the order status?",
        choices: [
          { label: "Dispatch History > Dispatch detail section", isCorrect: true, feedback: "Correct! Always check the Dispatch History section to determine the current stage." },
          { label: "Customer profile page", isCorrect: false, feedback: "Incorrect. You need to check the dispatch/order status in the Dispatch History." },
          { label: "Call the logistics team directly.", isCorrect: false, feedback: "Incorrect. First verify the status via Dispatch History in the system." },
          { label: "Ask the customer what stage they think it's at.", isCorrect: false, feedback: "Incorrect. Verify yourself through the system rather than relying on customer input." },
        ],
      },
      {
        id: "s2-q2",
        customerMessage: "OK, checking now…",
        agentPrompt: "The order is at the POST PRINT stage. What do you tell the customer?",
        choices: [
          { label: "Inform address can't be changed as order is already on Shipped status.", isCorrect: true, feedback: "Correct! Once an order is at Post Print stage, the address cannot be changed." },
          { label: "Tell them it can be changed within 24 hours.", isCorrect: false, feedback: "Incorrect. Post Print stage means the address change is not possible." },
          { label: "Escalate to the warehouse team to make the change.", isCorrect: false, feedback: "Incorrect. The address cannot be changed at this stage — inform the customer clearly." },
          { label: "Cancel the order and create a new one with the correct address.", isCorrect: false, feedback: "Incorrect. That's not the correct SOP. Inform the customer and guide them on alternatives." },
        ],
      },
      {
        id: "s2-q3",
        customerMessage: "The change is very small — just the house number.",
        agentPrompt: "It's a minor address change. What is the correct guidance?",
        choices: [
          { label: "Guide the customer to coordinate with the courier boy directly for minor changes.", isCorrect: true, feedback: "Correct! For minor changes, advise the customer to coordinate with the delivery person." },
          { label: "Raise an escalation to the warehouse for the change.", isCorrect: false, feedback: "Incorrect. Minor changes should be handled by coordinating with the courier at delivery time." },
          { label: "Ask them to refuse delivery and re-order.", isCorrect: false, feedback: "Incorrect. Refusing delivery should only be suggested for major address changes." },
          { label: "Update the address in the system and inform the customer.", isCorrect: false, feedback: "Incorrect. The address cannot be changed once at Post Print stage." },
        ],
      },
    ],
  },
  {
    id: "s3",
    title: "Email/Software Product Not Received",
    category: "Pre-Delivery",
    difficulty: "Intermediate",
    intro: "A customer says they haven't received their email/software product. Handle this correctly.",
    steps: [
      {
        id: "s3-q1",
        customerMessage: "I purchased a software product 2 days ago and haven't received any email.",
        agentPrompt: "What is your immediate first step?",
        choices: [
          { label: "Ask customer to check their Spam/Junk folder for the product email.", isCorrect: true, feedback: "Correct! Always start by asking the customer to check Spam/Junk folders." },
          { label: "Immediately raise a complaint to the vendor.", isCorrect: false, feedback: "Incorrect. First check if the email is in Spam/Junk before escalating." },
          { label: "Tell them to wait 7 days and check again.", isCorrect: false, feedback: "Incorrect. You must first ask them to check Spam/Junk, not ask them to wait." },
          { label: "Ask them which email ID they used and update records.", isCorrect: false, feedback: "Incorrect. First check Spam/Junk; verification comes after confirming non-receipt." },
        ],
      },
      {
        id: "s3-q2",
        customerMessage: "I checked Spam and Junk — it's not there.",
        agentPrompt: "The customer hasn't received the product even in Spam/Junk. What do you do?",
        choices: [
          { label: "Ask customer to wait 24 hrs; inform to check email from services@snapdeal.com. Disposition: Pending with SD.", isCorrect: true, feedback: "Correct! Ask them to wait 24 hrs, inform them of the sender address, and set Pending with SD." },
          { label: "Immediately escalate to ED Desk.", isCorrect: false, feedback: "Incorrect. First ask them to wait 24 hours before escalating." },
          { label: "Initiate a refund immediately.", isCorrect: false, feedback: "Incorrect. Do not initiate a refund without following the proper process." },
          { label: "Tell them to place a new order.", isCorrect: false, feedback: "Incorrect. Do not suggest re-ordering; follow the correct resolution SOP." },
        ],
      },
      {
        id: "s3-q3",
        customerMessage: "Actually wait, I found it — it was in spam after all!",
        agentPrompt: "The customer confirmed they received the product in Junk/Spam. What do you do?",
        choices: [
          { label: "Update disposition type as 'Closed'.", isCorrect: true, feedback: "Correct! If the customer confirms they received the product, update disposition as Closed." },
          { label: "Still wait 24 hours before closing.", isCorrect: false, feedback: "Incorrect. Since the issue is resolved, close it immediately." },
          { label: "Update as 'Pending with SD' since it was in Spam.", isCorrect: false, feedback: "Incorrect. The product is received — mark it as Closed." },
          { label: "Escalate to verify if the product works correctly.", isCorrect: false, feedback: "Incorrect. The issue (non-receipt) is resolved. Mark as Closed." },
        ],
      },
    ],
  },
  {
    id: "s4",
    title: "Order Shipped — Customer Wants Cancellation",
    category: "Pre-Delivery",
    difficulty: "Intermediate",
    intro: "A customer wants to cancel their order, but it has already shipped. Handle the ED-aware scenario.",
    steps: [
      {
        id: "s4-q1",
        customerMessage: "I want to cancel my order urgently! Can you help?",
        agentPrompt: "You run the cancellation flow and the system shows the order is already shipped. What do you tell the customer?",
        choices: [
          { label: "Inform that cancellation is not possible as order has shipped; ask customer to refuse delivery when the courier contacts.", isCorrect: true, feedback: "Correct! When already shipped, inform the customer and ask them to refuse at delivery." },
          { label: "Tell them cancellation is possible within 24 hours.", isCorrect: false, feedback: "Incorrect. Once shipped, standard cancellation is not possible." },
          { label: "Escalate to ED Desk immediately.", isCorrect: false, feedback: "Incorrect. First inform the customer about the refusal process before escalating." },
          { label: "Raise a return request on the customer's behalf.", isCorrect: false, feedback: "Incorrect. Follow the SOP: ask to refuse delivery at the doorstep." },
        ],
      },
      {
        id: "s4-q2",
        customerMessage: "This is an escalated case and I'm on the ED Desk handling it.",
        agentPrompt: "You're handling this as an ED case. What should you NOT do per ED guidelines?",
        choices: [
          { label: "Ask the customer to wait for doorstep refusal.", isCorrect: true, feedback: "Correct! Per ED handling guidelines, do NOT ask the customer to wait for doorstep refusal." },
          { label: "Inform 48-hour TAT for RTO and refund.", isCorrect: false, feedback: "Incorrect — this IS what ED should do. The ED handles the 48-hr TAT communication." },
          { label: "Coordinate with the logistics team.", isCorrect: false, feedback: "Incorrect — coordination is part of ED handling." },
          { label: "Update the disposition as Pending with SD.", isCorrect: false, feedback: "Incorrect — updating disposition is expected in ED handling." },
        ],
      },
    ],
  },
];

type ChatMsg = { role: "system" | "ai" | "user"; text: string; isCorrect?: boolean };

function PracticeScenarios() {
  const [selected, setSelected] = useState<Scenario | null>(null);
  const [step, setStep] = useState(0);
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [answered, setAnswered] = useState(false);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages]);

  const startScenario = (s: Scenario) => {
    setSelected(s); setStep(0); setScore(0); setFinished(false); setAnswered(false);
    const first = s.steps[0];
    setMessages([
      { role: "system", text: `📋 Scenario: ${s.title}` },
      { role: "system", text: s.intro },
      { role: "ai", text: first.customerMessage },
      { role: "system", text: `💡 ${first.agentPrompt}` },
    ]);
  };

  const handleChoice = (choice: Choice) => {
    if (answered || !selected) return;
    setAnswered(true);
    const newScore = score + (choice.isCorrect ? 1 : 0);
    setScore(newScore);
    setMessages((prev) => [
      ...prev,
      { role: "user", text: choice.label },
      { role: "ai", text: choice.feedback, isCorrect: choice.isCorrect },
    ]);
    const isLast = step === selected.steps.length - 1;
    if (isLast) {
      setTimeout(() => {
        setMessages((prev) => [
          ...prev,
          { role: "system", text: `🏁 Scenario complete! You scored ${newScore} / ${selected.steps.length}. ${newScore === selected.steps.length ? "Perfect score! Excellent work!" : newScore >= selected.steps.length / 2 ? "Good effort! Review the incorrect answers." : "Keep practising — re-read the training material and try again."}` },
        ]);
        setFinished(true);
      }, 800);
    }
  };

  const handleNext = () => {
    if (!selected) return;
    const next = step + 1;
    setStep(next); setAnswered(false);
    const ns = selected.steps[next];
    setMessages((prev) => [
      ...prev,
      { role: "ai", text: ns.customerMessage },
      { role: "system", text: `💡 ${ns.agentPrompt}` },
    ]);
  };

  const reset = () => { setSelected(null); setMessages([]); setStep(0); setScore(0); setFinished(false); setAnswered(false); };
  const currentStep = selected?.steps[step];
  const diffColor = (d: string) => d === "Beginner" ? "bg-green-100 text-green-700" : d === "Intermediate" ? "bg-amber-100 text-amber-700" : "bg-red-100 text-red-700";

  if (!selected) {
    return (
      <div className="flex flex-col gap-4">
        <p className="text-sm text-muted-foreground">Simulate real CX scenarios. The AI plays the customer; you choose the correct response at each step.</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {SCENARIOS.map((s) => (
            <div key={s.id} onClick={() => startScenario(s)} className="bg-card border border-border rounded-2xl p-5 hover:shadow-md hover:border-primary/30 transition-all cursor-pointer group">
              <div className="flex items-start justify-between gap-2 mb-3">
                <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center group-hover:bg-primary/20 transition-colors shrink-0">
                  <BookOpen className="w-5 h-5 text-primary" />
                </div>
                <Badge className={`text-xs border-0 ${diffColor(s.difficulty)}`}>{s.difficulty}</Badge>
              </div>
              <h3 className="font-bold text-foreground text-sm leading-snug mb-1">{s.title}</h3>
              <p className="text-xs text-muted-foreground">{s.intro}</p>
              <div className="flex items-center gap-2 mt-3">
                <Badge className="bg-muted text-muted-foreground border-0 text-xs">{s.category}</Badge>
                <Badge className="bg-muted text-muted-foreground border-0 text-xs">{s.steps.length} questions</Badge>
              </div>
              <div className="flex items-center gap-1 mt-4 text-primary text-xs font-semibold">Start <ChevronRight className="w-3.5 h-3.5" /></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 h-[calc(100vh-200px)]">
      <div className="flex items-center justify-between gap-4 shrink-0">
        <div>
          <p className="text-sm font-bold text-foreground">{selected.title}</p>
          <p className="text-xs text-muted-foreground">Step {Math.min(step + 1, selected.steps.length)} of {selected.steps.length} · Score: {score}</p>
        </div>
        <button onClick={reset} className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground px-3 py-1.5 rounded-lg hover:bg-muted transition-colors">
          <RefreshCw className="w-3.5 h-3.5" /> Scenarios
        </button>
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto flex flex-col gap-3 pr-1">
        {messages.map((msg, i) => {
          if (msg.role === "system") return (
            <div key={i} className="flex justify-center">
              <div className="bg-muted text-muted-foreground text-xs rounded-xl px-4 py-2 max-w-md text-center">{msg.text}</div>
            </div>
          );
          if (msg.role === "ai") {
            const hasFb = msg.isCorrect !== undefined;
            return (
              <div key={i} className="flex gap-2.5">
                <div className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${hasFb ? (msg.isCorrect ? "bg-green-100" : "bg-red-100") : "bg-primary/10"}`}>
                  {hasFb ? (msg.isCorrect ? <CheckCircle2 className="w-3.5 h-3.5 text-green-600" /> : <XCircle className="w-3.5 h-3.5 text-red-500" />) : <Bot className="w-3.5 h-3.5 text-primary" />}
                </div>
                <div className={`rounded-2xl rounded-tl-sm px-4 py-3 text-sm max-w-lg ${hasFb ? (msg.isCorrect ? "bg-green-50 border border-green-200 text-green-800" : "bg-red-50 border border-red-200 text-red-800") : "bg-muted text-foreground"}`}>
                  {hasFb && <p className="font-bold mb-1">{msg.isCorrect ? "✅ Correct!" : "❌ Incorrect"}</p>}
                  {msg.text}
                </div>
              </div>
            );
          }
          return (
            <div key={i} className="flex gap-2.5 justify-end">
              <div className="bg-primary text-white rounded-2xl rounded-tr-sm px-4 py-3 text-sm max-w-lg">{msg.text}</div>
              <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center shrink-0 mt-0.5"><User className="w-3.5 h-3.5 text-primary" /></div>
            </div>
          );
        })}
      </div>

      {!finished && currentStep && (
        <div className="shrink-0 flex flex-col gap-2">
          {!answered ? (
            <>
              <p className="text-xs text-muted-foreground flex items-center gap-1.5"><Lightbulb className="w-3.5 h-3.5 text-amber-400" /> Choose the best response:</p>
              {currentStep.choices.map((c, idx) => (
                <button key={idx} onClick={() => handleChoice(c)} className="w-full text-left px-4 py-3 rounded-xl border-2 border-border hover:border-primary/40 hover:bg-muted/40 text-sm text-foreground font-medium transition-all">
                  {String.fromCharCode(65 + idx)}. {c.label}
                </button>
              ))}
            </>
          ) : !finished && step < selected.steps.length - 1 ? (
            <Button onClick={handleNext} className="w-full bg-primary hover:bg-primary/90 gap-2">Next Question <ChevronRight className="w-4 h-4" /></Button>
          ) : null}
        </div>
      )}

      {finished && (
        <div className="shrink-0 flex gap-3">
          <Button onClick={() => startScenario(selected)} variant="outline" className="flex-1 gap-2"><RefreshCw className="w-4 h-4" /> Retry</Button>
          <Button onClick={reset} className="flex-1 bg-primary hover:bg-primary/90 gap-2">All Scenarios <ChevronRight className="w-4 h-4" /></Button>
        </div>
      )}
    </div>
  );
}

// ─── Voice Coach ───────────────────────────────────────────────────────────────

type VoiceState = "idle" | "bot-speaking" | "listening" | "processing" | "feedback";

function VoiceCoach() {
  const { token } = useAuth();
  const [scenario, setScenario] = useState<VoiceScenario | null>(null);
  const [stepIdx, setStepIdx] = useState(0);
  const [voiceState, setVoiceState] = useState<VoiceState>("idle");
  const [transcript, setTranscript] = useState("");
  const [feedback, setFeedback] = useState<EvalResult | null>(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const [muted, setMuted] = useState(false);
  const [supported, setSupported] = useState(true);
  const [permDenied, setPermDenied] = useState(false);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const recogRef = useRef<any>(null);
  const pendingTranscript = useRef("");
  /** Session token — bumped on every step change/reset so stale TTS + recognition handlers become no-ops. */
  const sessionRef = useRef(0);
  /** True only when the user pressed the mic to finish — the only path that triggers evaluation. */
  const stopRequestedRef = useRef(false);
  /** Fatal recognition error (e.g. mic denied) — prevents auto-restart loops. */
  const fatalErrorRef = useRef(false);
  /** Points earned per step index — evaluation REPLACES a step's points (no double counting on retry). */
  const stepPointsRef = useRef<number[]>([]);
  /** Most recent evaluation for each step, saved once the scenario is completed. */
  const stepResultsRef = useRef<VoicePracticeStepResult[]>([]);
  const attemptSavedRef = useRef(false);
  const attemptSavingRef = useRef(false);
  /** Live copies for use inside long-lived recognition callbacks. */
  const scenarioRef = useRef<VoiceScenario | null>(null);
  const stepIdxRef = useRef(0);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [historyRefreshKey, setHistoryRefreshKey] = useState(0);

  useEffect(() => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const w = window as any;
    const SR = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SR) setSupported(false);
  }, []);

  // Cancel any ongoing TTS/recognition when component unmounts
  useEffect(() => () => {
    sessionRef.current++;
    window.speechSynthesis.cancel();
    try { recogRef.current?.abort?.(); } catch { /* noop */ }
  }, []);

  const speak = (text: string, onEnd?: () => void) => {
    const sid = sessionRef.current;
    window.speechSynthesis.cancel();
    if (muted) { onEnd?.(); return; }
    const utt = new SpeechSynthesisUtterance(text);
    utt.rate = 0.88;
    utt.pitch = 1.05;
    utt.lang = "en-IN";
    // Ignore callbacks from cancelled/stale utterances
    utt.onend = () => { if (sessionRef.current === sid) onEnd?.(); };
    window.speechSynthesis.speak(utt);
  };

  const botIntro = (sc: VoiceScenario) => {
    sessionRef.current++;
    scenarioRef.current = sc;
    stepIdxRef.current = 0;
    stepPointsRef.current = [];
    stepResultsRef.current = [];
    attemptSavedRef.current = false;
    attemptSavingRef.current = false;
    setSaveState("idle");
    setVoiceState("bot-speaking");
    speak(
      `Starting scenario: ${sc.title}. ${sc.intro}`,
      () => playStep(sc, 0),
    );
  };

  const playStep = (sc: VoiceScenario, idx: number) => {
    sessionRef.current++;
    scenarioRef.current = sc;
    stepIdxRef.current = idx;
    const step = sc.steps[idx];
    setVoiceState("bot-speaking");
    setFeedback(null);
    setTranscript("");
    pendingTranscript.current = "";
    speak(
      `${step.customerLine}. ${step.question}. Speak your answer now.`,
      () => startListening(),
    );
  };

  const startListening = () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const w = window as any;
    const SR = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SR) return;
    const sid = sessionRef.current;
    stopRequestedRef.current = false;
    fatalErrorRef.current = false;
    pendingTranscript.current = "";
    setTranscript("");
    const recog = new SR();
    recog.continuous = true;       // keep listening through pauses
    recog.interimResults = true;
    recog.lang = "en-IN";

    recog.onstart = () => { if (sessionRef.current === sid) setVoiceState("listening"); };

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    recog.onresult = (e: any) => {
      if (sessionRef.current !== sid) return;
      // Accumulate ALL results (final + interim) into one string
      const t = Array.from(e.results as any[])
        .map((r: any) => r[0].transcript)
        .join(" ")
        .trim();
      setTranscript(t);
      pendingTranscript.current = t;
    };

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    recog.onerror = (e: any) => {
      if (sessionRef.current !== sid) return;
      if (e.error === "no-speech") return;  // harmless — keep listening
      fatalErrorRef.current = true;
      if (e.error === "not-allowed") setPermDenied(true);
      setVoiceState("idle");
    };

    recog.onend = () => {
      if (sessionRef.current !== sid) return;      // stale session — ignore
      if (stopRequestedRef.current) {
        // User pressed the mic to finish — the only path that evaluates
        setVoiceState("processing");
        evaluate(pendingTranscript.current);
      } else if (!fatalErrorRef.current) {
        // Natural timeout — keep listening until the user stops
        try { recog.start(); } catch { setVoiceState("idle"); }
      }
    };

    recogRef.current = recog;
    try { recog.start(); } catch { /* already running */ }
  };

  // User presses mic button while listening → stop and evaluate
  const stopListening = () => {
    stopRequestedRef.current = true;
    setVoiceState("processing");
    recogRef.current?.stop();
  };

  const evaluate = (spoken: string) => {
    const sc = scenarioRef.current;
    if (!sc) return;
    const idx = stepIdxRef.current;
    const step = sc.steps[idx];
    const result = evaluateAnswer(spoken, step);
    // Replace (not add) this step's points so retries can't inflate the score
    stepPointsRef.current[idx] = result.points;
    stepResultsRef.current[idx] = {
      stepId: step.id,
      question: step.question,
      transcript: spoken,
      verdict: result.verdict,
      points: result.points,
      covered: result.covered,
      missing: result.missing,
      correction: result.correction,
      expectedAnswer: result.expectedAnswer,
      coachTip: result.coachTip,
    };
    setScore(stepPointsRef.current.reduce((a, b) => a + (b ?? 0), 0));
    setFeedback(result);
    setVoiceState("feedback");
    speak(result.spokenFeedback);
  };

  const saveAttempt = async (sc: VoiceScenario) => {
    if (!token || attemptSavedRef.current || attemptSavingRef.current) return;
    if (stepResultsRef.current.filter(Boolean).length !== sc.steps.length) return;

    attemptSavingRef.current = true;
    setSaveState("saving");
    try {
      const response = await fetch("/api/voice-practice/attempts", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          scenarioId: sc.id,
          answers: stepResultsRef.current.map((step) => ({
            stepId: step.stepId,
            transcript: step.transcript,
          })),
        }),
      });
      if (!response.ok) throw new Error("Unable to save this attempt.");
      attemptSavedRef.current = true;
      setSaveState("saved");
      setHistoryRefreshKey((key) => key + 1);
    } catch {
      setSaveState("error");
    } finally {
      attemptSavingRef.current = false;
    }
  };

  const next = () => {
    const sc = scenarioRef.current;
    if (!sc) return;
    const nextIdx = stepIdxRef.current + 1;
    if (nextIdx >= sc.steps.length) {
      sessionRef.current++;
      setFinished(true);
      const total = stepPointsRef.current.reduce((a, b) => a + (b ?? 0), 0);
      void saveAttempt(sc);
      speak(`Scenario complete! You scored ${total} out of ${sc.steps.length}. Well done!`);
    } else {
      setStepIdx(nextIdx);
      playStep(sc, nextIdx);
    }
  };

  const reset = () => {
    sessionRef.current++;              // invalidate all pending TTS/recognition handlers
    window.speechSynthesis.cancel();
    try { recogRef.current?.abort?.() ?? recogRef.current?.stop(); } catch { /* noop */ }
    scenarioRef.current = null;
    stepIdxRef.current = 0;
    stepPointsRef.current = [];
    stepResultsRef.current = [];
    attemptSavedRef.current = false;
    attemptSavingRef.current = false;
    stopRequestedRef.current = false;
    setScenario(null);
    setStepIdx(0);
    setFeedback(null);
    setTranscript("");
    setScore(0);
    setFinished(false);
    setSaveState("idle");
    setVoiceState("idle");
  };

  // ── Not supported ─────────────────────────────────────────────────────────
  if (!supported) {
    return (
      <div className="flex flex-col items-center justify-center gap-5 py-16 text-center px-8">
        <div className="w-16 h-16 rounded-2xl bg-amber-100 flex items-center justify-center">
          <AlertCircle className="w-8 h-8 text-amber-600" />
        </div>
        <div>
          <p className="font-bold text-foreground text-lg">Browser not supported</p>
          <p className="text-sm text-muted-foreground mt-2 max-w-sm">
            Voice Coach needs Chrome or Edge with microphone access. Please switch browsers to use this feature.
          </p>
        </div>
        <div className="w-full max-w-2xl text-left">
          <MyVoicePracticeHistory refreshKey={historyRefreshKey} />
        </div>
      </div>
    );
  }

  // ── Scenario picker ───────────────────────────────────────────────────────
  if (!scenario) {
    return (
      <div className="flex flex-col gap-5">
        <div className="bg-gradient-to-br from-primary/5 to-primary/10 border border-primary/20 rounded-2xl p-5 flex items-start gap-4">
          <div className="w-10 h-10 rounded-xl bg-primary/15 flex items-center justify-center shrink-0">
            <Mic className="w-5 h-5 text-primary" />
          </div>
          <div>
            <p className="font-bold text-foreground">Voice Practice Mode</p>
            <p className="text-sm text-muted-foreground mt-0.5">
              The bot speaks the customer's line aloud. You respond verbally. The bot scores your answer and gives instant feedback — all by voice.
            </p>
            <p className="text-xs text-muted-foreground mt-2 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-green-500 inline-block" />
              Microphone required · Works on Chrome & Edge
            </p>
          </div>
        </div>

        <p className="text-sm font-bold text-foreground">Choose a scenario to practise:</p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {VOICE_SCENARIOS.map((sc) => (
            <button
              key={sc.id}
              onClick={() => { setScenario(sc); setStepIdx(0); setScore(0); setFinished(false); botIntro(sc); }}
              className="flex flex-col gap-2 bg-card border-2 border-border hover:border-primary/40 rounded-2xl p-5 text-left transition-all hover:shadow-sm group"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="text-sm font-bold text-foreground group-hover:text-primary transition-colors">{sc.title}</span>
                <Badge className={`shrink-0 border-0 text-[10px] ${sc.difficulty === "Beginner" ? "bg-green-100 text-green-700" : sc.difficulty === "Intermediate" ? "bg-amber-100 text-amber-700" : "bg-red-100 text-red-700"}`}>
                  {sc.difficulty}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">{sc.intro}</p>
              <div className="flex items-center gap-3 text-xs text-muted-foreground">
                <span className="flex items-center gap-1"><Mic className="w-3 h-3" /> {sc.steps.length} steps</span>
                <span>{sc.category}</span>
              </div>
            </button>
          ))}
        </div>
          <MyVoicePracticeHistory refreshKey={historyRefreshKey} />
      </div>
    );
  }

  const currentStep = scenario.steps[stepIdx];
  const totalSteps = scenario.steps.length;

  // ── Active voice session ──────────────────────────────────────────────────
  return (
    <div className="flex flex-col gap-4">
      {/* Header bar */}
      <div className="flex items-center justify-between gap-3 bg-card border border-border rounded-2xl px-5 py-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
            <Mic className="w-4 h-4 text-primary" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold text-primary uppercase tracking-wider">Voice Coach</p>
            <p className="text-sm font-semibold text-foreground truncate">{scenario.title}</p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {/* Progress pips */}
          <div className="flex gap-1">
            {scenario.steps.map((_, i) => (
              <div key={i} className={`w-2 h-2 rounded-full transition-all ${i < stepIdx ? "bg-green-500" : i === stepIdx ? "bg-primary scale-125" : "bg-muted-foreground/20"}`} />
            ))}
          </div>
          <span className="text-xs text-muted-foreground ml-1">{stepIdx + 1}/{totalSteps}</span>
          <button onClick={() => setMuted((m) => !m)} className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors" title={muted ? "Unmute bot" : "Mute bot"}>
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button onClick={reset} className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors" title="Exit scenario">
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Score */}
      {score > 0 && (
        <div className="flex items-center gap-2 text-sm text-green-700 bg-green-50 border border-green-200 rounded-xl px-4 py-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" /> {score} point{score === 1 ? "" : "s"} so far
        </div>
      )}

      {/* Customer message card */}
      {!finished && (
        <div className="bg-muted/60 border border-border rounded-2xl p-5 flex flex-col gap-2">
          <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
            <User className="w-3.5 h-3.5" /> Customer says
          </p>
          <p className="text-base font-semibold text-foreground italic">"{currentStep.customerLine}"</p>
          <p className="text-xs text-primary font-semibold mt-1">→ {currentStep.question}</p>
        </div>
      )}

      {/* Mic control area */}
      {!finished && (
        <div className="flex flex-col items-center gap-4 py-6 bg-card border border-border rounded-2xl">
          {/* State label */}
          <p className="text-sm font-semibold text-muted-foreground">
            {voiceState === "bot-speaking" && "🔊 Listen to the bot…"}
            {voiceState === "listening" && "🎙️ Speak your answer now…"}
            {voiceState === "processing" && "⏳ Evaluating your response…"}
            {voiceState === "feedback" && (
              feedback?.verdict === "correct" ? "✅ Correct!" :
              feedback?.verdict === "partial" ? "🟡 Partially right" :
              feedback?.verdict === "irrelevant" ? "⚠️ Off-topic answer" : "❌ Not quite"
            )}
            {voiceState === "idle" && "Press the mic to answer"}
          </p>

          {/* Mic button */}
          <button
            onClick={voiceState === "listening" ? stopListening : voiceState === "idle" || voiceState === "feedback" ? startListening : undefined}
            disabled={voiceState === "bot-speaking" || voiceState === "processing"}
            className={`relative w-20 h-20 rounded-full flex items-center justify-center transition-all duration-200 shadow-lg
              ${voiceState === "listening" ? "bg-red-500 hover:bg-red-600 scale-110" : "bg-primary hover:bg-primary/90"}
              ${voiceState === "bot-speaking" || voiceState === "processing" ? "opacity-40 cursor-not-allowed" : "cursor-pointer"}
            `}
          >
            {/* Pulse ring when listening */}
            {voiceState === "listening" && (
              <>
                <span className="absolute inset-0 rounded-full bg-red-400 animate-ping opacity-50" />
                <span className="absolute inset-[-8px] rounded-full border-2 border-red-300 animate-pulse" />
              </>
            )}
            {voiceState === "listening"
              ? <MicOff className="w-8 h-8 text-white relative z-10" />
              : <Mic className="w-8 h-8 text-white relative z-10" />
            }
          </button>

          {/* Real-time transcript */}
          {(voiceState === "listening" || transcript) && (
            <div className="w-full max-w-md bg-muted/60 border border-border rounded-xl px-4 py-3 text-sm text-foreground min-h-[48px] text-center italic">
              {transcript || <span className="text-muted-foreground">Listening…</span>}
            </div>
          )}

          {permDenied && (
            <p className="text-xs text-red-600 flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5" /> Microphone access denied. Please allow mic access in your browser settings.
            </p>
          )}
        </div>
      )}

      {/* Feedback card */}
      {feedback && !finished && (() => {
        const v = feedback.verdict;
        const box =
          v === "correct" ? "bg-green-50 border-green-200" :
          v === "partial" ? "bg-amber-50 border-amber-200" :
          "bg-red-50 border-red-200";
        const heading =
          v === "correct" ? "✅ Correct!" :
          v === "partial" ? "🟡 Partially correct" :
          v === "irrelevant" ? "⚠️ That didn't address the question" : "❌ Incorrect";
        const headText =
          v === "correct" ? "text-green-800" :
          v === "partial" ? "text-amber-800" : "text-red-800";
        return (
          <div className={`rounded-2xl p-5 border flex flex-col gap-3 ${box}`}>
            <p className={`text-sm font-bold ${headText}`}>{heading}</p>

            {feedback.correction && (
              <p className="text-sm text-red-700 font-medium">⛔ {feedback.correction}</p>
            )}

            {feedback.covered.length > 0 && (
              <div className="flex flex-col gap-1">
                <p className="text-xs font-bold text-green-700 uppercase tracking-wider">You covered</p>
                <div className="flex flex-wrap gap-1.5">
                  {feedback.covered.map((c) => (
                    <Badge key={c} className="bg-green-100 text-green-700 border-0 text-xs">✓ {c}</Badge>
                  ))}
                </div>
              </div>
            )}

            {feedback.missing.length > 0 && (
              <div className="flex flex-col gap-1">
                <p className="text-xs font-bold text-red-700 uppercase tracking-wider">Missing steps</p>
                <div className="flex flex-wrap gap-1.5">
                  {feedback.missing.map((m) => (
                    <Badge key={m} className="bg-red-100 text-red-700 border-0 text-xs">• {m}</Badge>
                  ))}
                </div>
              </div>
            )}

            {v !== "correct" && (
              <div className="bg-card/70 border border-border rounded-xl px-4 py-3">
                <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-1">Expected process</p>
                <p className="text-sm text-foreground">{feedback.expectedAnswer}</p>
              </div>
            )}

            {feedback.coachTip && (
              <p className="text-xs text-muted-foreground flex items-start gap-1.5">
                <Lightbulb className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" /> {feedback.coachTip}
              </p>
            )}

            <Button
              onClick={next}
              className={`mt-1 w-full gap-2 ${v === "correct" ? "bg-green-600 hover:bg-green-700" : "bg-primary hover:bg-primary/90"}`}
            >
              {stepIdx < totalSteps - 1 ? <><Play className="w-4 h-4" /> Next Step</> : <><CheckCircle2 className="w-4 h-4" /> Finish Scenario</>}
            </Button>
          </div>
        );
      })()}

      {/* Finished screen */}
      {finished && (
        <div className="flex flex-col items-center gap-5 text-center py-8 bg-card border border-border rounded-2xl px-6">
          <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center">
            <CheckCircle2 className="w-8 h-8 text-green-600" />
          </div>
          <div>
            <h3 className="text-xl font-bold text-foreground">Scenario Complete!</h3>
            <p className="text-muted-foreground mt-1">
              You scored <strong className="text-foreground">{score}/{totalSteps}</strong> in <em>{scenario.title}</em>
            </p>
            <p className={`text-xs mt-2 ${saveState === "error" ? "text-red-600" : "text-muted-foreground"}`}>
              {saveState === "saving" && "Saving this attempt…"}
              {saveState === "saved" && "Saved to your practice history."}
              {saveState === "error" && "This attempt could not be saved. Please retry."}
            </p>
          </div>
          <div className="flex gap-3 w-full max-w-xs">
            <Button onClick={() => { setScenario(sc => sc); setStepIdx(0); setScore(0); setFinished(false); setFeedback(null); botIntro(scenario); }} variant="outline" className="flex-1 gap-2">
              <RotateCcw className="w-4 h-4" /> Retry
            </Button>
            <Button onClick={reset} className="flex-1 bg-primary hover:bg-primary/90 gap-2">
              <RefreshCw className="w-4 h-4" /> All Scenarios
            </Button>
          </div>
          {saveState === "error" && (
            <Button variant="outline" onClick={() => { void saveAttempt(scenario); }}>
              Save again
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Main page ─────────────────────────────────────────────────────────────────

type Tab = "saarthi" | "practice" | "voice";

function TabBar({ active, onChange }: { active: Tab; onChange: (t: Tab) => void }) {
  const tabs: { id: Tab; label: string; icon: React.ReactNode; badge?: React.ReactNode }[] = [
    { id: "saarthi", label: "Trainer Bot", icon: <Bot className="w-4 h-4" />, badge: <Badge className="bg-green-100 text-green-700 border-0 text-[10px] ml-1">Saarthi</Badge> },
    { id: "practice", label: "Practice Scenarios", icon: <BookOpen className="w-4 h-4" /> },
    { id: "voice", label: "Voice Coach", icon: <Mic className="w-4 h-4" />, badge: <Badge className="bg-purple-100 text-purple-700 border-0 text-[10px] ml-1">New</Badge> },
  ];
  return (
    <div className="flex items-center gap-1 bg-muted/60 rounded-xl p-1 border border-border w-fit">
      {tabs.map((t) => (
        <button
          key={t.id}
          onClick={() => onChange(t.id)}
          className={`flex items-center gap-2 px-4 py-1.5 rounded-lg text-sm font-semibold transition-all duration-150 ${active === t.id ? "bg-card text-primary shadow-sm border border-border" : "text-muted-foreground hover:text-foreground"}`}
        >
          {t.icon} {t.label} {t.badge}
        </button>
      ))}
    </div>
  );
}

export default function AiCoachPage() {
  const [activeTab, setActiveTab] = useState<Tab>("saarthi");

  return (
    <AppLayout title="Assistance" variant={activeTab === "saarthi" ? "full" : "default"}>
      {activeTab === "saarthi" ? (
        <div className="flex flex-col h-full">
          <div className="flex items-center gap-1 bg-muted/60 border-b border-border px-4 py-2 shrink-0">
            <TabBar active={activeTab} onChange={setActiveTab} />
          </div>
          <div className="flex-1 min-h-0 flex flex-col">
            <SaarthiBot />
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-5">
          <TabBar active={activeTab} onChange={setActiveTab} />
          {activeTab === "practice" && <PracticeScenarios />}
          {activeTab === "voice" && <VoiceCoach />}
        </div>
      )}
    </AppLayout>
  );
}
