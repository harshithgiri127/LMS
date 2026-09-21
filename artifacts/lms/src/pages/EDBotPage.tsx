import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import useAuth from "@/hooks/use-auth";
import { Send, Bot, User, AlertCircle, Sparkles } from "lucide-react";

function apiPost(path: string, token: string, body: unknown) {
  return fetch(`/api${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(body),
  }).then(async (r) => {
    const data = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(data?.error ?? "Something went wrong.");
    return data;
  });
}

interface ChatMessage {
  role: "user" | "model";
  text: string;
}

const SUGGESTED_QUESTIONS = [
  "What's the TAT for a PDWP case with COD payment?",
  "Who's the POC for Ekart delivery issues?",
  "Walk me through an APUC case step by step",
  "What do I do if a customer wants to cancel after print stage?",
];

export default function EDBotPage() {
  const { token } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([
    { role: "model", text: "Hi! I'm your Escalation Desk training assistant. Ask me about any ED scenario, TAT, disposition, or point of contact, and I'll explain it using the real ED training material." },
  ]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, sending]);

  const send = async (text: string) => {
    if (!text.trim() || sending || !token) return;
    setError(null);
    const newMessages: ChatMessage[] = [...messages, { role: "user", text: text.trim() }];
    setMessages(newMessages);
    setInput("");
    setSending(true);
    try {
      const historyForApi = messages
        .filter((m) => m.role === "user" || m.role === "model")
        .slice(1); // drop the initial greeting, it's not part of the real exchange
      const data = await apiPost("/ed-bot/chat", token, { message: text.trim(), history: historyForApi });
      setMessages((prev) => [...prev, { role: "model", text: data.reply }]);
    } catch (err: any) {
      setError(err?.message ?? "The bot couldn't respond right now.");
    } finally {
      setSending(false);
    }
  };

  return (
    <AppLayout title="ED Training Assistant">
      <div className="max-w-2xl mx-auto flex flex-col h-[calc(100vh-140px)]">
        <div
          className="rounded-2xl p-5 text-center mb-4 shrink-0"
          style={{ background: "linear-gradient(135deg, #7C3AED 0%, #4C1D95 100%)" }}
        >
          <p className="text-white/80 text-xs font-bold uppercase tracking-widest flex items-center justify-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" /> ED Training Assistant
          </p>
          <h2 className="text-white font-black text-xl mt-1">Ask anything about Escalation Desk work</h2>
          <p className="text-white/70 text-xs mt-1">Answers are grounded in your real ED training material — no guessing.</p>
        </div>

        <div ref={scrollRef} className="flex-1 overflow-y-auto flex flex-col gap-3 px-1 pb-3">
          {messages.map((msg, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className={`flex gap-2 ${msg.role === "user" ? "flex-row-reverse" : ""}`}
            >
              <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${msg.role === "user" ? "bg-primary" : "bg-purple-600"}`}>
                {msg.role === "user" ? <User className="w-4 h-4 text-white" /> : <Bot className="w-4 h-4 text-white" />}
              </div>
              <div
                className={`rounded-2xl px-4 py-2.5 max-w-[80%] text-sm whitespace-pre-wrap ${
                  msg.role === "user" ? "bg-primary text-white rounded-tr-sm" : "bg-card border border-border text-foreground rounded-tl-sm"
                }`}
              >
                {msg.text}
              </div>
            </motion.div>
          ))}

          {sending && (
            <div className="flex gap-2">
              <div className="w-8 h-8 rounded-full bg-purple-600 flex items-center justify-center shrink-0">
                <Bot className="w-4 h-4 text-white" />
              </div>
              <div className="bg-card border border-border rounded-2xl rounded-tl-sm px-4 py-3 flex items-center gap-1">
                {[0, 1, 2].map((i) => (
                  <motion.span
                    key={i}
                    className="w-1.5 h-1.5 rounded-full bg-muted-foreground"
                    animate={{ opacity: [0.3, 1, 0.3] }}
                    transition={{ duration: 1, repeat: Infinity, delay: i * 0.15 }}
                  />
                ))}
              </div>
            </div>
          )}

          {error && (
            <div className="flex items-center gap-2 text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
              <AlertCircle className="w-4 h-4 shrink-0" /> {error}
            </div>
          )}

          {messages.length === 1 && !sending && (
            <div className="flex flex-col gap-2 mt-2">
              <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Try asking</p>
              {SUGGESTED_QUESTIONS.map((q) => (
                <button
                  key={q}
                  onClick={() => send(q)}
                  className="text-left text-sm bg-muted/50 hover:bg-muted border border-border rounded-xl px-3 py-2 transition-colors"
                >
                  {q}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0 pt-2 border-t border-border">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(input); } }}
            placeholder="Ask about a scenario, TAT, disposition, or POC..."
            className="flex-1 text-sm border border-border rounded-full px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-primary/30"
          />
          <Button onClick={() => send(input)} disabled={sending || !input.trim()} size="icon" className="rounded-full bg-primary hover:bg-primary/90 shrink-0">
            <Send className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </AppLayout>
  );
}
