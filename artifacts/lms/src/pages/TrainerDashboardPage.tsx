import React, { useMemo, useState, useEffect } from "react";
import { motion } from "framer-motion";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from "recharts";
import { AppLayout } from "@/components/layout/AppLayout";
import { useTrainerOverview, useAdvisorDetails, AdvisorDetails } from "@/hooks/use-trainer-dashboard";
import useAuth from "@/hooks/use-auth";
import { 
  Search, Filter, RefreshCw, X, UserRound, ChevronRight, 
  AlertTriangle, CheckCircle2, PlayCircle, Mic, Users, 
  XCircle, ChevronDown, Check, BookOpen, Award, Clock,
  Edit3, Trash2, Plus, Lock, Unlock, FileSpreadsheet, BarChart3, Download
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EngagementPanel } from "@/components/lms/EngagementPanel";

function useCountUp(target: number, durationMs = 900) {
  const [value, setValue] = React.useState(0);
  React.useEffect(() => {
    let raf: number;
    const start = performance.now();
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.round(target * eased));
      if (progress < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, durationMs]);
  return value;
}

// A colorful stat card with an animated progress ring -- percent is computed from real data
// (never fabricated). Pass percent={null} for a plain count card with no ring (e.g. totals).
function GamifiedStatCard({ label, value, percent, bg, ring, icon: Icon, delay = 0 }: {
  label: string; value: number; percent: number | null; bg: string; ring: string; icon: React.ElementType; delay?: number;
}) {
  const animatedValue = useCountUp(value);
  const radius = 22;
  const circ = 2 * Math.PI * radius;
  const dash = percent !== null ? circ * (percent / 100) : 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay, ease: "easeOut" }}
      className={`rounded-2xl p-5 flex flex-col gap-3 ${bg}`}
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-3xl font-bold text-white">{animatedValue}</p>
          <p className="text-xs font-medium text-white/80 mt-1">{label}</p>
        </div>
        {percent !== null ? (
          <div className="relative w-12 h-12 shrink-0">
            <svg width="48" height="48" viewBox="0 0 48 48" className="-rotate-90">
              <circle cx="24" cy="24" r={radius} fill="none" stroke="rgba(255,255,255,0.25)" strokeWidth="4" />
              <motion.circle
                cx="24" cy="24" r={radius} fill="none" stroke={ring} strokeWidth="4" strokeLinecap="round"
                strokeDasharray={`${circ} ${circ}`}
                initial={{ strokeDashoffset: circ }}
                animate={{ strokeDashoffset: circ - dash }}
                transition={{ duration: 1, delay: delay + 0.2, ease: "easeOut" }}
              />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-[10px] font-bold text-white">{percent}%</span>
            </div>
          </div>
        ) : (
          <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
            <Icon className="w-5 h-5 text-white" />
          </div>
        )}
      </div>
      {percent !== null && (
        <div className="h-1.5 rounded-full bg-white/20 overflow-hidden">
          <motion.div
            className="h-full rounded-full bg-white"
            initial={{ width: 0 }}
            animate={{ width: `${percent}%` }}
            transition={{ duration: 1, delay: delay + 0.2, ease: "easeOut" }}
          />
        </div>
      )}
    </motion.div>
  );
}

function TrainerWelcomeBanner({ name, activeAdvisors, avgVideoProgress }: { name: string; activeAdvisors: number; avgVideoProgress: number }) {
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const firstName = name?.split(" ")[0] ?? name;
  return (
    <div
      className="rounded-2xl p-6 flex items-center justify-between gap-6 relative overflow-hidden flex-wrap"
      style={{
        background: "linear-gradient(120deg, #E2231A 0%, #C81E16 60%, #A8170F 100%)",
        backgroundSize: "200% 200%",
        animation: "trainerBannerDrift 16s ease-in-out infinite",
      }}
    >
      <div className="absolute inset-0 opacity-5 pointer-events-none flex items-end justify-end p-4">
        <svg width="160" height="160" viewBox="0 0 48 48" fill="none">
          <path d="M16 4H30L42 16V32L30 44H16L4 32V16L16 4Z" fill="#fff" />
        </svg>
      </div>
      <motion.div
        className="relative z-10"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <p className="text-white/80 text-sm font-medium">{greeting},</p>
        <h2 className="text-2xl font-bold text-white leading-tight">{firstName} 👋</h2>
        <p className="text-white/70 text-sm mt-1">Here's how your cohort is progressing this week.</p>
      </motion.div>
      <motion.div
        className="flex gap-6 relative z-10"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.15 }}
      >
        <div className="text-center">
          <p className="text-white font-bold text-xl">{activeAdvisors}</p>
          <p className="text-white/70 text-xs font-medium">Active Advisors</p>
        </div>
        <div className="text-center">
          <p className="text-white font-bold text-xl">{avgVideoProgress}%</p>
          <p className="text-white/70 text-xs font-medium">Avg. Video Progress</p>
        </div>
      </motion.div>
      <style>{`
        @keyframes trainerBannerDrift {
          0%, 100% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
        }
      `}</style>
    </div>
  );
}

function StatusDistributionChart({ summary }: { summary: { notStarted: number; inProgress: number; completed: number; needsRevision: number } }) {
  const data = [
    { name: "Not Started", value: summary.notStarted, color: "#94a3b8" },
    { name: "In Progress", value: summary.inProgress, color: "#3b82f6" },
    { name: "Completed", value: summary.completed, color: "#22c55e" },
    { name: "Needs Revision", value: summary.needsRevision, color: "#f59e0b" },
  ];
  return (
    <div className="rounded-2xl border border-border bg-card p-5">
      <p className="text-sm font-bold text-foreground mb-1">Advisor Status Distribution</p>
      <p className="text-xs text-muted-foreground mb-4">Where your whole cohort currently stands</p>
      <ResponsiveContainer width="100%" height={220}>
        <BarChart data={data} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
          <XAxis dataKey="name" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fontSize: 11 }} axisLine={false} tickLine={false} allowDecimals={false} />
          <Tooltip cursor={{ fill: "rgba(0,0,0,0.03)" }} />
          <Bar dataKey="value" radius={[6, 6, 0, 0]}>
            {data.map((entry, i) => <Cell key={i} fill={entry.color} />)}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

const trainerRoles = new Set(["trainer", "manager", "admin", "super_admin"]);

function formatDate(dateString: string | null) {
  if (!dateString) return "Unknown date";
  const d = new Date(dateString);
  return isNaN(d.getTime()) ? dateString : d.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
}

// ═══════════════════════════════════════════════════════════════════════════════
// Toll Gate Management -- lets a trainer control PKT access and question banks
// directly, without needing a developer. Releasing a Toll Gate here immediately
// unlocks it for every advisor at once (it's a single global switch, not per-person).
// ═══════════════════════════════════════════════════════════════════════════════

interface TollGateAdminSummary {
  id: string;
  group: string;
  groupLabel: string;
  title: string;
  subtitle: string;
  questionCount: number;
  isReleased: boolean;
  available: boolean;
}

interface ManagedQuestion {
  id: number;
  text: string;
  options: string[];
  correctIndex: number;
}

function tgApiGet(path: string, token: string) {
  return fetch(`/api${path}`, { headers: { Authorization: `Bearer ${token}` } }).then((r) => (r.ok ? r.json() : Promise.reject(r)));
}
function tgApiSend(method: string, path: string, token: string, body?: unknown) {
  return fetch(`/api${path}`, {
    method,
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: body ? JSON.stringify(body) : undefined,
  }).then((r) => (r.ok ? r.json() : Promise.reject(r)));
}

// A single question's add/edit form. Shared between "add new" and "edit existing".
function QuestionForm({
  initial, onSave, onCancel, showDifficulty,
}: {
  initial?: ManagedQuestion & { difficulty?: number };
  onSave: (data: { text: string; options: string[]; correctIndex: number; difficulty?: number }) => Promise<void>;
  onCancel: () => void;
  showDifficulty?: boolean;
}) {
  const [text, setText] = useState(initial?.text ?? "");
  const [options, setOptions] = useState<string[]>(initial?.options ?? ["", "", "", ""]);
  const [correctIndex, setCorrectIndex] = useState(initial?.correctIndex ?? 0);
  const [difficulty, setDifficulty] = useState(initial?.difficulty ?? 1);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const updateOption = (i: number, val: string) => {
    setOptions((prev) => prev.map((o, idx) => (idx === i ? val : o)));
  };

  const save = async () => {
    const trimmedOptions = options.map((o) => o.trim()).filter((o) => o.length > 0);
    if (!text.trim() || trimmedOptions.length < 2) {
      setError("Enter the question text and at least 2 answer options.");
      return;
    }
    if (correctIndex >= trimmedOptions.length) {
      setError("Select which option is correct.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await onSave({ text: text.trim(), options: trimmedOptions, correctIndex, ...(showDifficulty ? { difficulty } : {}) });
    } catch {
      setError("Failed to save. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-muted/40 border border-border rounded-xl p-4 flex flex-col gap-3">
      {showDifficulty && (
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-bold text-muted-foreground">Difficulty</label>
          <div className="flex gap-2">
            {[1, 2, 3].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDifficulty(d)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${
                  difficulty === d ? "bg-primary text-white border-primary" : "border-border text-muted-foreground hover:border-primary/40"
                }`}
              >
                {"★".repeat(d)} {d === 1 ? "Easy" : d === 2 ? "Medium" : "Hard"}
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="flex flex-col gap-1.5">
        <label className="text-xs font-bold text-muted-foreground">Question</label>
        <Input value={text} onChange={(e) => setText(e.target.value)} placeholder="Enter the question text" className="text-sm" />
      </div>
      <div className="flex flex-col gap-2">
        <label className="text-xs font-bold text-muted-foreground">Options (select the correct one)</label>
        {options.map((opt, i) => (
          <div key={i} className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCorrectIndex(i)}
              className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                correctIndex === i ? "bg-green-500 border-green-500" : "border-muted-foreground/30"
              }`}
              title="Mark as correct answer"
            >
              {correctIndex === i && <Check className="w-3 h-3 text-white" />}
            </button>
            <Input
              value={opt}
              onChange={(e) => updateOption(i, e.target.value)}
              placeholder={`Option ${i + 1}${i >= 2 ? " (optional)" : ""}`}
              className="text-sm h-9"
            />
          </div>
        ))}
      </div>
      {error && <p className="text-xs text-red-600">{error}</p>}
      <div className="flex gap-2">
        <Button onClick={save} disabled={saving} size="sm" className="bg-primary hover:bg-primary/90">
          {saving ? "Saving..." : "Save Question"}
        </Button>
        <Button onClick={onCancel} disabled={saving} size="sm" variant="outline">Cancel</Button>
      </div>
    </div>
  );
}

// Parses pasted spreadsheet-style rows: Question [Tab] Option A [Tab] Option B [Tab] ... [Tab] Correct Answer.
// This is exactly what a plain-text paste of a copied Excel range or Word table produces --
// tab-separated columns, newline-separated rows. The "correct answer" column accepts a letter
// (A/B/C/D), a number (1-4), or the exact text of one of the options, whichever is easiest.
interface ParsedRow {
  raw: string;
  text: string;
  options: string[];
  correctIndex: number;
  error?: string;
}

function parseBulkQuestions(raw: string): ParsedRow[] {
  const lines = raw.split(/\r?\n/).map((l) => l.trim()).filter((l) => l.length > 0);
  return lines.map((line) => {
    const cols = line.split("\t").map((c) => c.trim());
    if (cols.length < 4) {
      return { raw: line, text: cols[0] ?? line, options: [], correctIndex: -1, error: "Need at least: question + 2 options + correct answer (tab-separated)" };
    }
    const text = cols[0];
    const correctRaw = cols[cols.length - 1];
    const options = cols.slice(1, cols.length - 1).filter((o) => o.length > 0);
    if (options.length < 2) {
      return { raw: line, text, options, correctIndex: -1, error: "Need at least 2 non-empty options" };
    }
    let correctIndex = -1;
    if (/^[A-Da-d]$/.test(correctRaw)) {
      correctIndex = correctRaw.toUpperCase().charCodeAt(0) - 65;
    } else if (/^[1-4]$/.test(correctRaw)) {
      correctIndex = parseInt(correctRaw, 10) - 1;
    } else {
      correctIndex = options.findIndex((o) => o.toLowerCase() === correctRaw.toLowerCase());
    }
    if (correctIndex < 0 || correctIndex >= options.length) {
      return { raw: line, text, options, correctIndex: -1, error: `Can't match correct answer "${correctRaw}" to any option` };
    }
    return { raw: line, text, options, correctIndex };
  });
}

function BulkImportForm({ onImport, onCancel }: { onImport: (rows: ParsedRow[]) => Promise<void>; onCancel: () => void }) {
  const [raw, setRaw] = useState("");
  const [importing, setImporting] = useState(false);
  const parsed = raw.trim() ? parseBulkQuestions(raw) : [];
  const validRows = parsed.filter((r) => !r.error);
  const invalidRows = parsed.filter((r) => r.error);

  const doImport = async () => {
    setImporting(true);
    try {
      await onImport(validRows);
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="bg-muted/40 border border-border rounded-xl p-4 flex flex-col gap-3">
      <div>
        <label className="text-xs font-bold text-muted-foreground">Paste from Excel or a Word table</label>
        <p className="text-[11px] text-muted-foreground mt-0.5">
          One question per row: <span className="font-mono">Question | Option A | Option B | Option C | Option D | Correct Answer</span>.
          Correct Answer can be A/B/C/D, 1-4, or the exact option text. Just select your cells in Excel, copy, and paste below.
        </p>
      </div>
      <textarea
        value={raw}
        onChange={(e) => setRaw(e.target.value)}
        placeholder={"Paste your questions here (Ctrl+V after copying from Excel/Word)..."}
        rows={6}
        className="w-full text-xs font-mono border border-border rounded-lg p-3 bg-white focus:outline-none focus:ring-2 focus:ring-primary/30"
      />

      {parsed.length > 0 && (
        <div className="flex flex-col gap-2 max-h-52 overflow-y-auto">
          <p className="text-xs font-bold text-muted-foreground">
            Preview: {validRows.length} question{validRows.length === 1 ? "" : "s"} ready
            {invalidRows.length > 0 && `, ${invalidRows.length} with issues`}
          </p>
          {parsed.map((row, i) => (
            <div key={i} className={`text-xs rounded-lg px-3 py-2 border ${row.error ? "bg-red-50 border-red-200 text-red-700" : "bg-green-50 border-green-200 text-green-800"}`}>
              <p className="font-semibold truncate">{row.text || "(empty question)"}</p>
              {row.error ? (
                <p className="text-[11px] mt-0.5">{row.error}</p>
              ) : (
                <p className="text-[11px] mt-0.5">{row.options.length} options · correct: {row.options[row.correctIndex]}</p>
              )}
            </div>
          ))}
        </div>
      )}

      <div className="flex gap-2">
        <Button onClick={doImport} disabled={importing || validRows.length === 0} size="sm" className="bg-primary hover:bg-primary/90">
          {importing ? "Importing..." : `Import ${validRows.length || ""} Question${validRows.length === 1 ? "" : "s"}`}
        </Button>
        <Button onClick={onCancel} disabled={importing} size="sm" variant="outline">Cancel</Button>
      </div>
    </div>
  );
}

function QuestionManagerModal({ tollGate, onClose }: { tollGate: TollGateAdminSummary; onClose: () => void }) {
  const { token } = useAuth();
  const [questions, setQuestions] = useState<ManagedQuestion[] | null>(null);
  const [addingNew, setAddingNew] = useState(false);
  const [bulkImporting, setBulkImporting] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  const refresh = () => {
    if (!token) return;
    tgApiGet(`/toll-gate/${tollGate.id}/manage-questions`, token).then((data) => setQuestions(data.questions));
  };
  useEffect(refresh, [token, tollGate.id]);

  const addQuestion = async (data: { text: string; options: string[]; correctIndex: number }) => {
    if (!token) return;
    await tgApiSend("POST", `/toll-gate/${tollGate.id}/manage-questions`, token, data);
    setAddingNew(false);
    refresh();
  };
  const importQuestions = async (rows: { text: string; options: string[]; correctIndex: number }[]) => {
    if (!token) return;
    // Sent one at a time to the existing single-add endpoint -- simplest way to reuse the same
    // validation on the server without adding a whole separate bulk-add route.
    for (const row of rows) {
      await tgApiSend("POST", `/toll-gate/${tollGate.id}/manage-questions`, token, {
        text: row.text, options: row.options, correctIndex: row.correctIndex,
      });
    }
    setBulkImporting(false);
    refresh();
  };
  const editQuestion = async (id: number, data: { text: string; options: string[]; correctIndex: number }) => {
    if (!token) return;
    await tgApiSend("PUT", `/toll-gate/${tollGate.id}/manage-questions/${id}`, token, data);
    setEditingId(null);
    refresh();
  };
  const deleteQuestion = async (id: number) => {
    if (!token) return;
    if (!confirm("Delete this question? This can't be undone.")) return;
    await tgApiSend("DELETE", `/toll-gate/${tollGate.id}/manage-questions/${id}`, token);
    refresh();
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[85vh] flex flex-col"
        style={{ backgroundColor: "#ffffff" }}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-border shrink-0">
          <div>
            <p className="text-xs font-bold text-primary uppercase tracking-wider">{tollGate.groupLabel}</p>
            <h3 className="font-bold text-foreground">{tollGate.title} — Questions</h3>
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground"><X className="w-5 h-5" /></button>
        </div>

        <div className="overflow-y-auto flex-1 p-5 flex flex-col gap-3">
          {questions === null ? (
            <p className="text-sm text-muted-foreground text-center py-8">Loading...</p>
          ) : questions.length === 0 && !addingNew ? (
            <p className="text-sm text-muted-foreground text-center py-8">No questions yet. Add the first one below.</p>
          ) : (
            questions.map((q, idx) =>
              editingId === q.id ? (
                <QuestionForm
                  key={q.id}
                  initial={q}
                  onSave={(data) => editQuestion(q.id, data)}
                  onCancel={() => setEditingId(null)}
                />
              ) : (
                <div key={q.id} className="border border-border rounded-xl p-4 flex flex-col gap-2">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm font-semibold text-foreground">{idx + 1}. {q.text}</p>
                    <div className="flex gap-1 shrink-0">
                      <button onClick={() => setEditingId(q.id)} className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground">
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button onClick={() => deleteQuestion(q.id)} className="p-1.5 rounded-lg hover:bg-red-50 text-muted-foreground hover:text-red-600">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="flex flex-col gap-1">
                    {q.options.map((opt, i) => (
                      <p key={i} className={`text-xs pl-3 ${i === q.correctIndex ? "text-green-700 font-semibold" : "text-muted-foreground"}`}>
                        {i === q.correctIndex ? "✓ " : "· "}{opt}
                      </p>
                    ))}
                  </div>
                </div>
              ),
            )
          )}

          {addingNew && <QuestionForm onSave={addQuestion} onCancel={() => setAddingNew(false)} />}
          {bulkImporting && <BulkImportForm onImport={importQuestions} onCancel={() => setBulkImporting(false)} />}
        </div>

        <div className="px-5 py-4 border-t border-border shrink-0">
          {!addingNew && !bulkImporting && (
            <div className="flex gap-2">
              <Button onClick={() => setAddingNew(true)} variant="outline" className="gap-2 flex-1">
                <Plus className="w-4 h-4" /> Add One Question
              </Button>
              <Button onClick={() => setBulkImporting(true)} className="gap-2 flex-1 bg-primary hover:bg-primary/90">
                <FileSpreadsheet className="w-4 h-4" /> Paste from Excel/Word
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function TollGateResultsModal({ tollGate, onClose }: { tollGate: TollGateAdminSummary; onClose: () => void }) {
  const { token } = useAuth();
  const [results, setResults] = useState<any[] | null>(null);

  useEffect(() => {
    if (!token) return;
    tgApiGet(`/toll-gate/${tollGate.id}/results`, token).then((data) => setResults(data.results));
  }, [token, tollGate.id]);

  const downloadCsv = () => {
    if (!results || results.length === 0) return;
    const header = ["Employee ID", "Advisor Name", "Score (%)", "Correct", "Total", "Pass/Fail", "Submitted At"];
    const rows = results.map((r) => [
      r.cx_id, r.advisor_name, r.score, r.correct, r.total, r.passed ? "Pass" : "Fail", new Date(r.submitted_at).toLocaleString(),
    ]);
    const csv = [header, ...rows].map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${tollGate.title.replace(/\s+/g, "_")}_Results.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[85vh] flex flex-col" style={{ backgroundColor: "#ffffff" }}>
        <div className="flex items-center justify-between px-5 py-4 border-b border-border shrink-0">
          <div>
            <p className="text-xs font-bold text-primary uppercase tracking-wider">{tollGate.groupLabel}</p>
            <h3 className="font-bold text-foreground">{tollGate.title} — Attempts</h3>
          </div>
          <div className="flex items-center gap-2">
            {results && results.length > 0 && (
              <Button size="sm" variant="outline" onClick={downloadCsv} className="gap-1.5 text-xs h-8">
                <Download className="w-3.5 h-3.5" /> Download CSV
              </Button>
            )}
            <button onClick={onClose} className="text-muted-foreground hover:text-foreground"><X className="w-5 h-5" /></button>
          </div>
        </div>
        <div className="overflow-y-auto flex-1 p-5 flex flex-col gap-2">
          {results === null ? (
            <p className="text-sm text-muted-foreground text-center py-8">Loading...</p>
          ) : results.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">No attempts recorded yet for this Toll Gate.</p>
          ) : (
            results.map((r) => (
              <div key={r.id} className="flex items-center justify-between border border-border rounded-xl px-4 py-3">
                <div>
                  <p className="text-sm font-bold text-foreground">{r.advisor_name}</p>
                  <p className="text-xs text-muted-foreground">{r.cx_id} · {new Date(r.submitted_at).toLocaleString()}</p>
                </div>
                <div className="text-right">
                  <p className={`text-sm font-black ${r.passed ? "text-emerald-600" : "text-red-600"}`}>{r.score}%</p>
                  <p className="text-[11px] text-muted-foreground">{r.correct}/{r.total} correct · {r.passed ? "Passed" : "Failed"}</p>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

function TollGateManagementPanel() {
  const { token } = useAuth();
  const [tollGates, setTollGates] = useState<TollGateAdminSummary[] | null>(null);
  const [managing, setManaging] = useState<TollGateAdminSummary | null>(null);
  const [viewingResults, setViewingResults] = useState<TollGateAdminSummary | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const refresh = () => {
    if (!token) return;
    tgApiGet("/toll-gate-groups", token).then((data) => setTollGates(data.tollGates));
  };
  useEffect(refresh, [token]);

  const toggleRelease = async (tg: TollGateAdminSummary) => {
    if (!token) return;
    setBusyId(tg.id);
    try {
      if (tg.isReleased) {
        await tgApiSend("POST", `/toll-gate/${tg.id}/lock`, token);
      } else {
        await tgApiSend("POST", `/toll-gate/${tg.id}/release`, token);
      }
      refresh();
    } catch (err: any) {
      const body = await err?.json?.().catch(() => null);
      alert(body?.error ?? "Couldn't update this Toll Gate's release status.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="rounded-2xl border border-border bg-card p-5">
      <div className="flex items-center justify-between mb-1">
        <p className="text-sm font-bold text-foreground">PKT Toll Gate Management</p>
      </div>
      <p className="text-xs text-muted-foreground mb-4">
        Releasing a Toll Gate here unlocks it for every advisor immediately. Questions are shuffled fresh for each attempt.
      </p>

      {!tollGates ? (
        <p className="text-sm text-muted-foreground py-4 text-center">Loading...</p>
      ) : (
        <div className="flex flex-col gap-2">
          {tollGates.map((tg) => (
            <div key={tg.id} className="flex items-center justify-between gap-3 border border-border rounded-xl px-4 py-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="text-[10px] shrink-0">{tg.groupLabel}</Badge>
                  <p className="text-sm font-bold text-foreground truncate">{tg.title}</p>
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">{tg.subtitle} · {tg.questionCount} question{tg.questionCount === 1 ? "" : "s"}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Button size="sm" variant="outline" onClick={() => setManaging(tg)} className="gap-1.5 text-xs h-8">
                  <Edit3 className="w-3.5 h-3.5" /> Questions
                </Button>
                <Button size="sm" variant="outline" onClick={() => setViewingResults(tg)} className="gap-1.5 text-xs h-8">
                  <BarChart3 className="w-3.5 h-3.5" /> Results
                </Button>
                <Button
                  size="sm"
                  onClick={() => toggleRelease(tg)}
                  disabled={busyId === tg.id}
                  className={`gap-1.5 text-xs h-8 ${tg.isReleased ? "bg-green-600 hover:bg-green-700" : "bg-muted text-foreground hover:bg-muted/80"}`}
                >
                  {tg.isReleased ? <><Unlock className="w-3.5 h-3.5" /> Released</> : <><Lock className="w-3.5 h-3.5" /> Locked</>}
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {managing && <QuestionManagerModal tollGate={managing} onClose={() => { setManaging(null); refresh(); }} />}
      {viewingResults && <TollGateResultsModal tollGate={viewingResults} onClose={() => setViewingResults(null)} />}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// SnapLand Jump (arcade game) management -- same release-gating pattern as Toll
// Gates, reusing the same QuestionForm component (with difficulty enabled).
// ═══════════════════════════════════════════════════════════════════════════════

interface ArcadeManagedQuestion {
  id: number;
  text: string;
  options: string[];
  correctIndex: number;
  difficulty: number;
}

function ArcadeQuestionManagerModal({ onClose }: { onClose: () => void }) {
  const { token } = useAuth();
  const [questions, setQuestions] = useState<ArcadeManagedQuestion[] | null>(null);
  const [addingNew, setAddingNew] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  const refresh = () => {
    if (!token) return;
    tgApiGet("/arcade/manage-questions", token).then((data) => setQuestions(data.questions));
  };
  useEffect(refresh, [token]);

  const addQuestion = async (data: { text: string; options: string[]; correctIndex: number; difficulty?: number }) => {
    if (!token) return;
    await tgApiSend("POST", "/arcade/manage-questions", token, data);
    setAddingNew(false);
    refresh();
  };
  const editQuestion = async (id: number, data: { text: string; options: string[]; correctIndex: number; difficulty?: number }) => {
    if (!token) return;
    await tgApiSend("PUT", `/arcade/manage-questions/${id}`, token, data);
    setEditingId(null);
    refresh();
  };
  const deleteQuestion = async (id: number) => {
    if (!token) return;
    if (!confirm("Delete this question? This can't be undone.")) return;
    await tgApiSend("DELETE", `/arcade/manage-questions/${id}`, token);
    refresh();
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[85vh] flex flex-col" style={{ backgroundColor: "#ffffff" }}>
        <div className="flex items-center justify-between px-5 py-4 border-b border-border shrink-0">
          <h3 className="font-bold text-foreground">🐸 SnapLand Jump — Questions</h3>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground"><X className="w-5 h-5" /></button>
        </div>
        <div className="overflow-y-auto flex-1 p-5 flex flex-col gap-3">
          {questions === null ? (
            <p className="text-sm text-muted-foreground text-center py-8">Loading...</p>
          ) : questions.length === 0 && !addingNew ? (
            <p className="text-sm text-muted-foreground text-center py-8">No questions yet. Add the first one below.</p>
          ) : (
            questions.map((q, idx) =>
              editingId === q.id ? (
                <QuestionForm key={q.id} initial={q} showDifficulty onSave={(data) => editQuestion(q.id, data)} onCancel={() => setEditingId(null)} />
              ) : (
                <div key={q.id} className="border border-border rounded-xl p-4 flex flex-col gap-2">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[10px] font-bold text-primary uppercase">{"★".repeat(q.difficulty)} {q.difficulty === 1 ? "Easy" : q.difficulty === 2 ? "Medium" : "Hard"}</p>
                      <p className="text-sm font-semibold text-foreground">{idx + 1}. {q.text}</p>
                    </div>
                    <div className="flex gap-1 shrink-0">
                      <button onClick={() => setEditingId(q.id)} className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground"><Edit3 className="w-3.5 h-3.5" /></button>
                      <button onClick={() => deleteQuestion(q.id)} className="p-1.5 rounded-lg hover:bg-red-50 text-muted-foreground hover:text-red-600"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                  </div>
                  <div className="flex flex-col gap-1">
                    {q.options.map((opt, i) => (
                      <p key={i} className={`text-xs pl-3 ${i === q.correctIndex ? "text-green-700 font-semibold" : "text-muted-foreground"}`}>{i === q.correctIndex ? "✓ " : "· "}{opt}</p>
                    ))}
                  </div>
                </div>
              ),
            )
          )}
          {addingNew && <QuestionForm showDifficulty onSave={addQuestion} onCancel={() => setAddingNew(false)} />}
        </div>
        <div className="px-5 py-4 border-t border-border shrink-0">
          {!addingNew && (
            <Button onClick={() => setAddingNew(true)} variant="outline" className="gap-2 w-full">
              <Plus className="w-4 h-4" /> Add Question
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// Real video-watching activity, reported by advisors as they actually complete
// videos (not localStorage-only) -- so trainers can genuinely see who's watching
// what, not just PKT/arcade activity.
// ═══════════════════════════════════════════════════════════════════════════════

interface AdvisorVideoSummary {
  employee_id: number;
  cx_id: string;
  advisor_name: string;
  videos_completed: number;
  last_activity: string;
}

interface RecentVideoActivity {
  advisor_name: string;
  video_title: string | null;
  category: string | null;
  completed_at: string;
}

interface CurrentlyWatching {
  employee_id: number;
  cx_id: string;
  advisor_name: string;
  video_id: number;
  video_title: string | null;
  category: string | null;
  updated_at: string;
}

interface QuizAttemptSummary {
  employee_id: number;
  cx_id: string;
  advisor_name: string;
  video_id: number;
  video_title: string | null;
  attempt_count: number;
  passed_count: number;
  last_attempt: string;
}

// ═══════════════════════════════════════════════════════════════════════════════
// Batch creation -- gives each advisor in a new batch a real, named login account,
// tagged with the batch name. Since every advisor gets a brand new account, their
// progress always starts at zero automatically -- there's no old data to carry
// over, because there's no shared account being reused between batches.
// ═══════════════════════════════════════════════════════════════════════════════

interface CreatedCredential {
  employeeId: string;
  name: string;
  password: string;
}

interface SavedBatch {
  batchName: string;
  credentials: CreatedCredential[];
  createdAt: string;
}

// Batch credential history lives in this browser's local storage -- it's the only place these
// plaintext passwords can persist, since the server only ever stores irreversible hashes and
// can't hand them back out later. This survives creating new batches and page refreshes, but
// is specific to this browser -- the downloaded CSV is still the only truly permanent copy.
const BATCH_HISTORY_KEY = "lms_batch_credential_history";

function loadBatchHistory(): SavedBatch[] {
  try {
    const raw = localStorage.getItem(BATCH_HISTORY_KEY);
    return raw ? (JSON.parse(raw) as SavedBatch[]) : [];
  } catch {
    return [];
  }
}

function saveBatchHistory(history: SavedBatch[]) {
  try {
    localStorage.setItem(BATCH_HISTORY_KEY, JSON.stringify(history));
  } catch { /* ignore */ }
}

// The video sections an advisor batch can be given access to (the tabs on the Videos page).
const VIDEO_SECTIONS = ["Pre-Order", "Pre-Delivery", "Post-Delivery", "ED", "Win-back"];

function SectionPicker({ selected, onChange }: { selected: string[]; onChange: (next: string[]) => void }) {
  const toggle = (section: string) =>
    onChange(selected.includes(section) ? selected.filter((s) => s !== section) : [...selected, section]);
  return (
    <div className="flex flex-wrap gap-2">
      {VIDEO_SECTIONS.map((section) => {
        const on = selected.includes(section);
        return (
          <button
            key={section}
            type="button"
            onClick={() => toggle(section)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
              on ? "bg-primary text-white border-primary" : "bg-card text-muted-foreground border-border hover:text-foreground"
            }`}
          >
            {on ? "✓ " : ""}{section}
          </button>
        );
      })}
    </div>
  );
}

type AccessBatch = { batchName: string; advisorCount: number; allowedCategories: string[]; quizEnabled: boolean; createdAt: string | null };

const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

// Controls which video sections each batch can see, and whether the per-video quiz is on.
// Advisors only ever see the sections ticked here (and must finish videos one by one);
// trainers and admins always see everything. Batches are grouped Year > Month (newest first)
// so the list stays short -- only the latest month is open by default.
function BatchAccessPanel() {
  const { token } = useAuth();
  const [batches, setBatches] = useState<AccessBatch[] | null>(null);
  const [draft, setDraft] = useState<Record<string, { cats: string[]; quiz: boolean }>>({});
  const [savingBatch, setSavingBatch] = useState<string | null>(null);
  const [savedBatch, setSavedBatch] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});

  const load = () => {
    if (!token) return;
    tgApiGet("/admin/video-access", token)
      .then((data) => {
        setBatches(data.batches);
        setDraft(Object.fromEntries(data.batches.map((b: AccessBatch) => [b.batchName, { cats: b.allowedCategories, quiz: b.quizEnabled }])));
        setError(null);
      })
      .catch(() => setError("Couldn't load batch video access."));
  };
  useEffect(load, [token]);

  const save = async (batchName: string) => {
    if (!token) return;
    setSavingBatch(batchName);
    setError(null);
    try {
      const d = draft[batchName];
      await tgApiSend("PUT", "/admin/video-access", token, { batchName, allowedCategories: d?.cats ?? [], quizEnabled: d?.quiz ?? false });
      setSavedBatch(batchName);
      setTimeout(() => setSavedBatch((current) => (current === batchName ? null : current)), 2500);
      load();
    } catch {
      setError("Couldn't save. Please try again.");
    } finally {
      setSavingBatch(null);
    }
  };

  // Year -> Month -> batches, newest first. Batches with no date (the old "(no batch)" group) go last.
  const groups = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = (batches ?? []).filter((b) => !q || b.batchName.toLowerCase().includes(q));
    const years = new Map<string, Map<string, AccessBatch[]>>();
    for (const b of list) {
      const d = b.createdAt ? new Date(b.createdAt) : null;
      const year = d ? String(d.getFullYear()) : "Older";
      const month = d ? `${String(d.getMonth()).padStart(2, "0")}|${MONTH_NAMES[d.getMonth()]}` : "00|No date";
      if (!years.has(year)) years.set(year, new Map());
      const months = years.get(year)!;
      if (!months.has(month)) months.set(month, []);
      months.get(month)!.push(b);
    }
    return [...years.entries()]
      .sort((x, y) => (x[0] === "Older" ? 1 : y[0] === "Older" ? -1 : Number(y[0]) - Number(x[0])))
      .map(([year, months]) => ({
        year,
        months: [...months.entries()]
          .sort((x, y) => y[0].localeCompare(x[0]))
          .map(([key, items]) => ({
            key: `${year}-${key}`,
            label: key.split("|")[1],
            items: items.sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? "")),
          })),
      }));
  }, [batches, search]);

  const latestKey = groups[0]?.months[0]?.key;
  const isOpen = (key: string) => (search.trim() ? true : openGroups[key] ?? key === latestKey);
  const toggleGroup = (key: string) => setOpenGroups((o) => ({ ...o, [key]: !isOpen(key) }));

  return (
    <div className="rounded-2xl border border-border bg-card p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-1">
        <p className="text-sm font-bold text-foreground">Batch Video Access</p>
        <div className="relative w-full sm:w-60">
          <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search batch…" className="h-8 pl-8 text-xs" />
        </div>
      </div>
      <p className="text-xs text-muted-foreground mb-4">
        Tick the sections each batch can see. Advisors complete videos one by one. <b>Video quiz</b> switches on the question set after each Win-back video. Trainers and admins always see everything.
      </p>
      {error && <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2 mb-3">{error}</p>}
      {!batches ? (
        <p className="text-xs text-muted-foreground">Loading batches...</p>
      ) : batches.length === 0 ? (
        <p className="text-xs text-muted-foreground">No advisor batches yet. Create a batch below.</p>
      ) : groups.length === 0 ? (
        <p className="text-xs text-muted-foreground">No batch matches “{search}”.</p>
      ) : (
        <div className="flex flex-col gap-4 max-h-[560px] overflow-y-auto pr-1">
          {groups.map((y) => (
            <div key={y.year} className="flex flex-col gap-2">
              <p className="text-xs font-black text-foreground tracking-widest uppercase flex items-center gap-2">
                <span className="h-px flex-1 bg-border" /> {y.year} <span className="h-px flex-1 bg-border" />
              </p>
              {y.months.map((m) => {
                const open = isOpen(m.key);
                return (
                  <div key={m.key} className="border border-border rounded-xl overflow-hidden">
                    <button onClick={() => toggleGroup(m.key)} className="w-full flex items-center justify-between px-4 py-2.5 bg-muted/40 hover:bg-muted/70 transition-colors">
                      <span className="text-sm font-bold text-foreground">{m.label} <span className="text-xs font-medium text-muted-foreground">· {m.items.length} batch{m.items.length === 1 ? "" : "es"}</span></span>
                      <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`} />
                    </button>
                    {open && (
                      <div className="divide-y divide-border">
                        {m.items.map((b) => {
                          const d = draft[b.batchName] ?? { cats: b.allowedCategories, quiz: b.quizEnabled };
                          const changed = [...d.cats].sort().join(",") !== [...b.allowedCategories].sort().join(",") || d.quiz !== b.quizEnabled;
                          return (
                            <div key={b.batchName} className="p-4 flex flex-col gap-3">
                              <div className="flex items-center justify-between gap-3">
                                <div className="min-w-0">
                                  <p className="text-sm font-bold text-foreground truncate">{b.batchName}</p>
                                  <p className="text-xs text-muted-foreground">{b.advisorCount} advisor{b.advisorCount === 1 ? "" : "s"}{b.createdAt ? ` · created ${new Date(b.createdAt).toLocaleDateString()}` : ""}</p>
                                </div>
                                <div className="flex items-center gap-3 shrink-0">
                                  <label className="flex items-center gap-2 text-xs font-semibold text-foreground cursor-pointer select-none">
                                    <button
                                      type="button"
                                      role="switch"
                                      aria-checked={d.quiz}
                                      onClick={() => setDraft((x) => ({ ...x, [b.batchName]: { ...d, quiz: !d.quiz } }))}
                                      className={`relative w-9 h-5 rounded-full transition-colors ${d.quiz ? "bg-primary" : "bg-muted-foreground/30"}`}
                                    >
                                      <span className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${d.quiz ? "translate-x-4" : ""}`} />
                                    </button>
                                    Video quiz
                                  </label>
                                  <Button size="sm" disabled={!changed || savingBatch === b.batchName} onClick={() => save(b.batchName)} className="bg-primary hover:bg-primary/90">
                                    {savingBatch === b.batchName ? "Saving..." : savedBatch === b.batchName ? "Saved ✓" : "Save"}
                                  </Button>
                                </div>
                              </div>
                              <SectionPicker selected={d.cats} onChange={(next) => setDraft((x) => ({ ...x, [b.batchName]: { ...d, cats: next } }))} />
                              {d.cats.length === 0 && <p className="text-[11px] text-amber-700">No section selected — this batch will see no videos.</p>}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function BatchCreationPanel() {
  const { token } = useAuth();
  const [sections, setSections] = useState<string[]>([]);
  const [batchName, setBatchName] = useState("");
  const [namesText, setNamesText] = useState("");
  const [quizOn, setQuizOn] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<SavedBatch[]>(() => loadBatchHistory());
  const [expandedBatch, setExpandedBatch] = useState<string | null>(null);

  // One advisor per line: "Name", or "Name, UserID", or "Name, UserID, Password". Anything left
  // out is generated for you.
  const rows = namesText
    .split("\n")
    .map((line) => line.split(/[,\t]/).map((x) => x.trim()))
    .filter((parts) => parts[0])
    .map(([name, employeeId, password]) => ({ name, employeeId: employeeId || undefined, password: password || undefined }));
  const nameList = rows.map((r) => r.name);

  // Suggestion helper: fills in a readable user ID and a strong password for every line, which
  // you can still edit before creating.
  const suggestCredentials = () => {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
    const pw = () => Array.from({ length: 8 }, () => chars[Math.floor(Math.random() * chars.length)]).join("") + "@1";
    const used = new Set<string>();
    const next = rows.map((r) => {
      let id = r.employeeId;
      if (!id) {
        const base = (r.name.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 7)) || "ADVISOR";
        do { id = `CX-${base}${Math.floor(10 + Math.random() * 90)}`; } while (used.has(id));
      }
      used.add(id);
      return `${r.name}, ${id}, ${r.password ?? pw()}`;
    });
    setNamesText(next.join("\n"));
  };

  const downloadCsvFor = (batchNameToUse: string, credentials: CreatedCredential[]) => {
    const header = ["Employee ID", "Name", "Password", "Batch"];
    const rows = credentials.map((c) => [c.employeeId, c.name, c.password, batchNameToUse]);
    const csv = [header, ...rows].map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${batchNameToUse.replace(/\s+/g, "_")}_Credentials.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const createBatch = async () => {
    if (!token || !batchName.trim() || nameList.length === 0) return;
    setCreating(true);
    setError(null);
    try {
      const data = await tgApiSend("POST", "/admin/batches/create", token, { batchName: batchName.trim(), advisors: rows, allowedCategories: sections, quizEnabled: quizOn });
      const newBatch: SavedBatch = { batchName: data.batchName, credentials: data.credentials, createdAt: new Date().toISOString() };
      const updatedHistory = [newBatch, ...history];
      setHistory(updatedHistory);
      saveBatchHistory(updatedHistory);
      setExpandedBatch(newBatch.batchName + newBatch.createdAt);
      setBatchName("");
      setNamesText("");
      setSections([]);
      setQuizOn(true);
    } catch (err: any) {
      const body = await err?.json?.().catch(() => null);
      setError(body?.error ?? "Couldn't create the batch. Please try again.");
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="rounded-2xl border border-border bg-card p-5">
      <p className="text-sm font-bold text-foreground mb-1">Create New Batch</p>
      <p className="text-xs text-muted-foreground mb-4">
        Give each advisor in a new batch their own named login. Every account starts completely fresh -- no video or PKT history carries over, since it's a brand new account.
      </p>

      <div className="flex flex-col gap-3 mb-5">
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-bold text-muted-foreground">Batch Name</label>
          <Input value={batchName} onChange={(e) => setBatchName(e.target.value)} placeholder="e.g. Batch 3 - Sept 2026" className="text-sm" />
        </div>
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-bold text-muted-foreground">Advisors — one per line: Name, User ID, Password</label>
          <textarea
            value={namesText}
            onChange={(e) => setNamesText(e.target.value)}
            placeholder={"Ravi Kumar, RAVI01, Ravi@2026\nPriya Sharma, PRIYA02\nAmit Singh\n(User ID and password are optional — missing ones are generated)"}
            rows={6}
            className="w-full text-sm border border-border rounded-lg p-3 focus:outline-none focus:ring-2 focus:ring-primary/30"
          />
          <div className="flex items-center justify-between gap-3">
            {nameList.length > 0 ? <p className="text-xs text-muted-foreground">{nameList.length} advisor{nameList.length === 1 ? "" : "s"} ready to add</p> : <span />}
            <Button type="button" size="sm" variant="outline" disabled={nameList.length === 0} onClick={suggestCredentials} className="h-7 text-xs">Suggest IDs &amp; passwords</Button>
          </div>
        </div>
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-bold text-muted-foreground">Video sections this batch can see</label>
          <SectionPicker selected={sections} onChange={setSections} />
          <p className="text-xs text-muted-foreground">
            {sections.length === 0 ? "Nothing selected — advisors won't see any videos until you open a section (you can change this anytime in Batch Video Access above)." : "Advisors in this batch will only see the selected sections."}
          </p>
        </div>
        <label className="flex items-center gap-2 text-xs font-semibold text-foreground cursor-pointer select-none">
          <input type="checkbox" checked={quizOn} onChange={(e) => setQuizOn(e.target.checked)} className="accent-[var(--color-primary,#E2231A)]" />
          Show the quiz after each Win-back video for this batch
        </label>
        {error && <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</p>}
        <Button
          onClick={createBatch}
          disabled={creating || !batchName.trim() || nameList.length === 0}
          className="bg-primary hover:bg-primary/90"
        >
          {creating ? "Creating accounts..." : `Create ${nameList.length || ""} Account${nameList.length === 1 ? "" : "s"}`}
        </Button>
      </div>

      {history.length > 0 && (
        <div className="flex flex-col gap-2 pt-4 border-t border-border">
          <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
            Previously Created Batches ({history.length})
          </p>
          {history.map((batch) => {
            const key = batch.batchName + batch.createdAt;
            const isExpanded = expandedBatch === key;
            return (
              <div key={key} className="border border-border rounded-xl overflow-hidden">
                <button
                  onClick={() => setExpandedBatch(isExpanded ? null : key)}
                  className="w-full flex items-center justify-between px-4 py-2.5 hover:bg-muted/50 transition-colors"
                >
                  <div className="text-left">
                    <p className="text-sm font-bold text-foreground">{batch.batchName}</p>
                    <p className="text-xs text-muted-foreground">{batch.credentials.length} advisors · {new Date(batch.createdAt).toLocaleString()}</p>
                  </div>
                  <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${isExpanded ? "rotate-180" : ""}`} />
                </button>
                {isExpanded && (
                  <div className="px-4 pb-3 pt-1 border-t border-border bg-muted/20 flex flex-col gap-2">
                    <div className="max-h-40 overflow-y-auto flex flex-col gap-1.5">
                      {batch.credentials.map((c) => (
                        <div key={c.employeeId} className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-foreground">{c.name}</span>
                          <span className="text-muted-foreground font-mono">{c.employeeId} / {c.password}</span>
                        </div>
                      ))}
                    </div>
                    <Button size="sm" onClick={() => downloadCsvFor(batch.batchName, batch.credentials)} className="gap-2 bg-primary hover:bg-primary/90 w-fit">
                      <Download className="w-3.5 h-3.5" /> Download CSV
                    </Button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function ArcadeManagementPanel() {
  const { token } = useAuth();
  const [status, setStatus] = useState<{ isReleased: boolean; questionCount: number } | null>(null);
  const [managing, setManaging] = useState(false);
  const [busy, setBusy] = useState(false);

  const refresh = () => {
    if (!token) return;
    tgApiGet("/arcade/status", token).then(setStatus);
  };
  useEffect(refresh, [token]);

  const toggleRelease = async () => {
    if (!token || !status) return;
    setBusy(true);
    try {
      await tgApiSend("POST", status.isReleased ? "/arcade/lock" : "/arcade/release", token);
      refresh();
    } catch (err: any) {
      const body = await err?.json?.().catch(() => null);
      alert(body?.error ?? "Couldn't update the game's release status.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-2xl border border-border bg-card p-5">
      <p className="text-sm font-bold text-foreground mb-1">🐸 SnapLand Jump — Arcade Game</p>
      <p className="text-xs text-muted-foreground mb-4">
        A playable stepping-stone game built from your Pre-Delivery/Post-Delivery TAT sheet. Releasing it unlocks it for every advisor immediately.
      </p>
      {!status ? (
        <p className="text-sm text-muted-foreground py-4 text-center">Loading...</p>
      ) : (
        <div className="flex items-center justify-between gap-3 border border-border rounded-xl px-4 py-3">
          <div>
            <p className="text-sm font-bold text-foreground">{status.questionCount} question{status.questionCount === 1 ? "" : "s"} in the bank</p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button size="sm" variant="outline" onClick={() => setManaging(true)} className="gap-1.5 text-xs h-8">
              <Edit3 className="w-3.5 h-3.5" /> Questions
            </Button>
            <Button size="sm" onClick={toggleRelease} disabled={busy} className={`gap-1.5 text-xs h-8 ${status.isReleased ? "bg-green-600 hover:bg-green-700" : "bg-muted text-foreground hover:bg-muted/80"}`}>
              {status.isReleased ? <><Unlock className="w-3.5 h-3.5" /> Released</> : <><Lock className="w-3.5 h-3.5" /> Locked</>}
            </Button>
          </div>
        </div>
      )}
      {managing && <ArcadeQuestionManagerModal onClose={() => { setManaging(false); refresh(); }} />}
    </div>
  );
}

export default function TrainerDashboardPage() {
  const { employee } = useAuth();
  
  if (!employee || !trainerRoles.has(employee.role)) {
    return (
      <AppLayout title="Trainer Dashboard">
        <div className="max-w-xl mx-auto py-12 text-center flex flex-col items-center">
          <UserRound className="w-10 h-10 text-muted-foreground mb-4" />
          <h2 className="text-xl font-bold text-foreground">Trainer access required</h2>
          <p className="text-sm text-muted-foreground mt-2">The monitoring dashboard is restricted to trainers and administrators.</p>
        </div>
      </AppLayout>
    );
  }

  return <DashboardContent />;
}

function DashboardContent() {
  const { employee } = useAuth();
  const { data, loading, error, refetch } = useTrainerOverview();
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [batchFilter, setBatchFilter] = useState("all");
  const [selectedAdvisorId, setSelectedAdvisorId] = useState<number | null>(null);

  // Real list of batch names present in the actual advisor data -- not hardcoded, so it
  // automatically includes every batch you've ever created.
  const availableBatches = useMemo(() => {
    if (!data) return [];
    const names = new Set<string>();
    data.advisors.forEach((adv) => { if (adv.batchName) names.add(adv.batchName); });
    return [...names].sort();
  }, [data]);

  const filteredAdvisors = useMemo(() => {
    if (!data) return [];
    return data.advisors.filter(adv => {
      const matchesSearch = adv.name.toLowerCase().includes(searchQuery.toLowerCase()) || adv.employeeId.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesStatus = statusFilter === "all" || adv.trainingStatus === statusFilter;
      const matchesBatch = batchFilter === "all" || adv.batchName === batchFilter;
      return matchesSearch && matchesStatus && matchesBatch;
    });
  }, [data, searchQuery, statusFilter, batchFilter]);

  // Real, computed-from-data aggregate metrics -- nothing fabricated. Average video progress
  // and PKT pass rate are derived client-side from the same advisor list already fetched.
  // NOTE: this hook must run on every render (including while loading/erroring below), so it
  // lives here, above both early returns -- React requires every hook to run in the same order
  // every time, and a hook placed after a conditional return breaks that guarantee.
  const aggregates = useMemo(() => {
    if (!data || data.advisors.length === 0) return { avgVideoProgress: 0, pktPassRate: 0, advisorsWithPktAttempt: 0 };
    const scoped = batchFilter === "all" ? data.advisors : data.advisors.filter((a) => a.batchName === batchFilter);
    if (scoped.length === 0) return { avgVideoProgress: 0, pktPassRate: 0, advisorsWithPktAttempt: 0 };
    const totalVideoPct = scoped.reduce((sum, a) => sum + (a.videoProgress?.percent ?? 0), 0);
    const withPkt = scoped.filter(a => a.pkt.attempts > 0);
    const passed = withPkt.filter(a => a.pkt.latestPassed === true);
    return {
      avgVideoProgress: Math.round(totalVideoPct / scoped.length),
      pktPassRate: withPkt.length > 0 ? Math.round((passed.length / withPkt.length) * 100) : 0,
      advisorsWithPktAttempt: withPkt.length,
    };
  }, [data, batchFilter]);

  // Same "Total Advisors / Completed / Needs Revision" summary the server computes, but
  // recomputed client-side scoped to the selected batch -- so switching batches updates these
  // cards too, not just the advisor list below them.
  const scopedSummary = useMemo(() => {
    if (!data) return { totalAdvisors: 0, notStarted: 0, inProgress: 0, completed: 0, needsRevision: 0 };
    if (batchFilter === "all") return data.summary;
    const scoped = data.advisors.filter((a) => a.batchName === batchFilter);
    const summary = { totalAdvisors: scoped.length, notStarted: 0, inProgress: 0, completed: 0, needsRevision: 0 };
    for (const advisor of scoped) {
      if (advisor.trainingStatus === "not_started") summary.notStarted += 1;
      if (advisor.trainingStatus === "in_progress") summary.inProgress += 1;
      if (advisor.trainingStatus === "completed") summary.completed += 1;
      if (advisor.trainingStatus === "needs_revision") summary.needsRevision += 1;
    }
    return summary;
  }, [data, batchFilter]);

  if (loading && !data) {
    return (
      <AppLayout title="Trainer Dashboard" variant="full">
        <div className="p-8 text-center text-sm text-muted-foreground flex items-center justify-center h-full">Loading dashboard data...</div>
      </AppLayout>
    );
  }

  if (error && !data) {
    return (
      <AppLayout title="Trainer Dashboard" variant="full">
        <div className="p-8 max-w-2xl mx-auto text-center mt-12">
          <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-red-700 flex flex-col items-center gap-4">
            <AlertTriangle className="w-8 h-8" />
            <div>
              <p className="font-semibold text-base">Unable to load dashboard</p>
              <p className="text-sm mt-1">{error}</p>
            </div>
            <Button variant="outline" onClick={refetch}>Try again</Button>
          </div>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout title="Trainer Dashboard" variant="full">
      <div className="flex-1 flex flex-col min-h-0 bg-background">
        <div className="p-6 md:p-8 flex-1 overflow-y-auto">
          <div className="max-w-[1400px] mx-auto flex flex-col gap-6">

            {data && (
              <TrainerWelcomeBanner
                name={employee?.name ?? "Trainer"}
                activeAdvisors={scopedSummary.totalAdvisors}
                avgVideoProgress={aggregates.avgVideoProgress}
              />
            )}

            {/* Header / Stats */}
            <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-foreground">Cohort Overview</h1>
                <p className="text-sm text-muted-foreground mt-1">Monitor advisor learning progress, identify knowledge gaps, and review assessments.</p>
              </div>
              <Button variant="outline" size="sm" onClick={refetch} className="gap-2 shrink-0">
                <RefreshCw className="w-4 h-4" /> Refresh
              </Button>
            </div>

            {error && data && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 flex items-center justify-between gap-3">
                <span>{error}</span>
                <Button variant="outline" size="sm" onClick={refetch}>Try again</Button>
              </div>
            )}

            {data && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <GamifiedStatCard
                  label="Total Advisors" value={scopedSummary.totalAdvisors} percent={null}
                  bg="bg-gradient-to-br from-slate-700 to-slate-900" ring="#fff" icon={Users} delay={0}
                />
                <GamifiedStatCard
                  label="Completed Training" value={scopedSummary.completed}
                  percent={scopedSummary.totalAdvisors ? Math.round((scopedSummary.completed / scopedSummary.totalAdvisors) * 100) : 0}
                  bg="bg-gradient-to-br from-green-500 to-green-700" ring="#fff" icon={CheckCircle2} delay={0.08}
                />
                <GamifiedStatCard
                  label="Needs Revision" value={scopedSummary.needsRevision}
                  percent={scopedSummary.totalAdvisors ? Math.round((scopedSummary.needsRevision / scopedSummary.totalAdvisors) * 100) : 0}
                  bg="bg-gradient-to-br from-amber-500 to-amber-700" ring="#fff" icon={AlertTriangle} delay={0.16}
                />
                <GamifiedStatCard
                  label="PKT Pass Rate" value={aggregates.pktPassRate}
                  percent={aggregates.pktPassRate}
                  bg="bg-gradient-to-br from-primary to-red-800" ring="#fff" icon={Award} delay={0.24}
                />
              </div>
            )}

            {data && <StatusDistributionChart summary={scopedSummary} />}

            <TollGateManagementPanel />

            <ArcadeManagementPanel />

            <BatchAccessPanel />

            <BatchCreationPanel />

            <EngagementPanel />

            {/* Filters */}
            <div className="flex flex-col sm:flex-row items-center gap-3 mt-2">
              <div className="relative flex-1 max-w-sm w-full">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input 
                  type="text" 
                  placeholder="Search advisors by name or ID..." 
                  className="w-full pl-9 pr-4 h-10 rounded-lg border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-shadow"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                />
              </div>
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <Filter className="w-4 h-4 text-muted-foreground hidden sm:block" />
                <select 
                  className="h-10 w-full sm:w-auto rounded-lg border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                  value={statusFilter}
                  onChange={e => setStatusFilter(e.target.value)}
                >
                  <option value="all">All Statuses</option>
                  <option value="not_started">Not Started</option>
                  <option value="in_progress">In Progress</option>
                  <option value="completed">Completed</option>
                  <option value="needs_revision">Needs Revision</option>
                </select>
              </div>
              {availableBatches.length > 0 && (
                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <select
                    className="h-10 w-full sm:w-auto rounded-lg border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                    value={batchFilter}
                    onChange={e => setBatchFilter(e.target.value)}
                    data-testid="select-batch-filter"
                  >
                    <option value="all">All Batches</option>
                    {availableBatches.map((b) => (
                      <option key={b} value={b}>{b}</option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {/* Table */}
            <div className="rounded-xl border border-border bg-card overflow-hidden shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left whitespace-nowrap">
                  <thead>
                    <tr className="border-b border-border bg-muted/40 text-muted-foreground">
                      <th className="font-medium px-4 py-3">Advisor</th>
                      <th className="font-medium px-4 py-3">Batch</th>
                      <th className="font-medium px-4 py-3">Overall Status</th>
                      <th className="font-medium px-4 py-3">Videos</th>
                      <th className="font-medium px-4 py-3">PKT</th>
                      <th className="font-medium px-4 py-3">Voice Coach</th>
                      <th className="px-4 py-3"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {filteredAdvisors.map(adv => (
                      <tr 
                        key={adv.id} 
                        className="hover:bg-muted/30 transition-colors cursor-pointer group"
                        onClick={() => setSelectedAdvisorId(adv.id)}
                      >
                        <td className="px-4 py-3">
                          <p className="font-semibold text-foreground group-hover:text-primary transition-colors">{adv.name}</p>
                          <p className="text-xs text-muted-foreground">{adv.employeeId}</p>
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">
                          {adv.batchName}
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge status={adv.trainingStatus} />
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-col gap-1.5 w-32">
                            <div className="flex justify-between items-center text-xs">
                              <span className="text-muted-foreground">{adv.videoProgress.completed}/{adv.videoProgress.total}</span>
                              <span className="font-medium">{adv.videoProgress.percent}%</span>
                            </div>
                            <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                              <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${adv.videoProgress.percent}%` }} />
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-col gap-0.5">
                            {adv.pkt.attempts > 0 ? (
                              <>
                                <div className="flex items-center gap-1.5">
                                  <span className="font-semibold text-foreground">{adv.pkt.latestScore}%</span>
                                  {adv.pkt.latestPassed ? 
                                    <CheckCircle2 className="w-4 h-4 text-green-600" /> : 
                                    <XCircle className="w-4 h-4 text-red-500" />
                                  }
                                </div>
                                <span className="text-xs text-muted-foreground">{adv.pkt.attempts} attempt{adv.pkt.attempts !== 1 && 's'}</span>
                              </>
                            ) : (
                              <span className="text-muted-foreground">—</span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-col gap-0.5 max-w-[200px]">
                            {adv.voiceCoach.attempts > 0 ? (
                              <>
                                <span className="font-semibold text-foreground">{adv.voiceCoach.latestScorePercent}% latest</span>
                                {adv.voiceCoach.knowledgeGaps && adv.voiceCoach.knowledgeGaps.length > 0 ? (
                                  <span className="text-xs text-amber-600 truncate" title={adv.voiceCoach.knowledgeGaps.join(', ')}>
                                    Gaps: {adv.voiceCoach.knowledgeGaps.join(', ')}
                                  </span>
                                ) : (
                                  <span className="text-xs text-green-600">No major gaps</span>
                                )}
                              </>
                            ) : (
                              <span className="text-muted-foreground">—</span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <ChevronRight className="w-5 h-5 text-muted-foreground/50 group-hover:text-primary transition-colors ml-auto" />
                        </td>
                      </tr>
                    ))}
                    {filteredAdvisors.length === 0 && (
                      <tr>
                        <td colSpan={7} className="px-4 py-12 text-center text-muted-foreground">
                          No advisors found matching your filters.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      {/* SlideOver Detail View */}
      <AdvisorDetailPanel 
        advisorId={selectedAdvisorId} 
        onClose={() => setSelectedAdvisorId(null)} 
      />
    </AppLayout>
  );
}

function StatCard({ label, value, icon, color = "text-foreground" }: { label: string, value: number, icon?: React.ReactNode, color?: string }) {
  return (
    <div className="rounded-xl border border-border bg-card p-4 flex flex-col gap-1">
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        {icon}
        {label}
      </div>
      <p className={`text-2xl font-bold ${color}`}>{value}</p>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  switch (status) {
    case 'completed': return <Badge className="bg-green-100 text-green-800 border-0 hover:bg-green-100 shadow-none">Completed</Badge>;
    case 'needs_revision': return <Badge className="bg-amber-100 text-amber-800 border-0 hover:bg-amber-100 shadow-none">Needs Revision</Badge>;
    case 'in_progress': return <Badge className="bg-blue-100 text-blue-800 border-0 hover:bg-blue-100 shadow-none">In Progress</Badge>;
    default: return <Badge className="bg-slate-100 text-slate-700 border-0 hover:bg-slate-100 shadow-none">Not Started</Badge>;
  }
}

function AdvisorDetailPanel({ advisorId, onClose }: { advisorId: number | null, onClose: () => void }) {
  const { data, loading, error, refetch } = useAdvisorDetails(advisorId);
  const [activeTab, setActiveTab] = useState<'overview' | 'videos' | 'pkt' | 'voice'>('overview');

  useEffect(() => {
    setActiveTab('overview');
  }, [advisorId]);

  if (!advisorId) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div 
        className="fixed inset-0 bg-black/40 backdrop-blur-sm transition-opacity" 
        onClick={onClose} 
      />
      <div className="relative w-full max-w-2xl bg-background border-l border-border shadow-2xl h-full flex flex-col animate-in slide-in-from-right duration-300">
        <div className="flex items-center justify-between p-4 border-b border-border bg-card">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" onClick={onClose} className="md:hidden shrink-0">
              <X className="w-5 h-5" />
            </Button>
            {data ? (
              <div>
                <h2 className="font-bold text-lg text-foreground leading-tight">{data.advisor.name}</h2>
                <p className="text-xs text-muted-foreground">{data.advisor.employeeId} · {data.advisor.batchName}</p>
              </div>
            ) : (
              <div className="h-10 w-48 bg-muted animate-pulse rounded" />
            )}
          </div>
          <Button variant="ghost" size="icon" onClick={onClose} className="hidden md:flex shrink-0 text-muted-foreground hover:text-foreground">
            <X className="w-5 h-5" />
          </Button>
        </div>

        {loading && !data ? (
          <div className="flex-1 flex items-center justify-center text-sm text-muted-foreground p-8">
            Loading advisor details...
          </div>
        ) : error && !data ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 gap-4 text-center">
            <AlertTriangle className="w-8 h-8 text-red-500" />
            <p className="text-sm text-red-700">{error}</p>
            <Button variant="outline" onClick={refetch}>Try Again</Button>
          </div>
        ) : data ? (
          <div className="flex flex-col h-full min-h-0 bg-secondary/20">
            {/* Tabs */}
            <div className="flex px-4 border-b border-border gap-6 bg-card shrink-0 overflow-x-auto">
              <TabButton active={activeTab === 'overview'} onClick={() => setActiveTab('overview')} label="Overview" />
              <TabButton active={activeTab === 'videos'} onClick={() => setActiveTab('videos')} label={`Videos (${data.advisor.videoProgress.completed}/${data.advisor.videoProgress.total})`} />
              <TabButton active={activeTab === 'pkt'} onClick={() => setActiveTab('pkt')} label={`PKT (${data.pktAttempts.length})`} />
              <TabButton active={activeTab === 'voice'} onClick={() => setActiveTab('voice')} label={`Voice Coach (${data.voiceAttempts.length})`} />
            </div>

            {/* Scrollable Content */}
            <div className="flex-1 overflow-y-auto p-4 md:p-6">
              {activeTab === 'overview' && <OverviewTab data={data} />}
              {activeTab === 'videos' && <VideosTab data={data} />}
              {activeTab === 'pkt' && <PktTab data={data} />}
              {activeTab === 'voice' && <VoiceTab data={data} />}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function TabButton({ active, onClick, label }: { active: boolean, onClick: () => void, label: string }) {
  return (
    <button 
      onClick={onClick}
      className={`whitespace-nowrap py-3 text-sm font-medium border-b-2 transition-colors ${active ? 'border-primary text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground'}`}
    >
      {label}
    </button>
  );
}

function OverviewTab({ data }: { data: AdvisorDetails }) {
  const { advisor } = data;
  return (
    <div className="flex flex-col gap-6">
      <div className="bg-card border border-border p-5 rounded-xl shadow-sm">
        <div className="flex items-start justify-between">
          <div>
            <h3 className="text-sm font-semibold text-foreground">Current Status</h3>
            <p className="text-xs text-muted-foreground mt-1">Overall progression in the learning path.</p>
          </div>
          <StatusBadge status={advisor.trainingStatus} />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-card border border-border p-4 rounded-xl shadow-sm">
          <PlayCircle className="w-5 h-5 text-primary mb-3" />
          <h4 className="text-xs font-semibold text-muted-foreground">Video Progress</h4>
          <p className="text-2xl font-bold text-foreground mt-1">{advisor.videoProgress.percent}%</p>
          <p className="text-xs text-muted-foreground mt-1">{advisor.videoProgress.completed} of {advisor.videoProgress.total} completed</p>
        </div>
        <div className="bg-card border border-border p-4 rounded-xl shadow-sm">
          <BookOpen className="w-5 h-5 text-amber-500 mb-3" />
          <h4 className="text-xs font-semibold text-muted-foreground">PKT Performance</h4>
          {advisor.pkt.attempts > 0 ? (
            <>
              <p className="text-2xl font-bold text-foreground mt-1">{advisor.pkt.latestScore}%</p>
              <p className="text-xs text-muted-foreground mt-1">{advisor.pkt.latestPassed ? 'Passed' : 'Failed'} latest attempt</p>
            </>
          ) : (
            <p className="text-sm text-muted-foreground mt-2 py-1">No attempts yet</p>
          )}
        </div>
        <div className="bg-card border border-border p-4 rounded-xl shadow-sm">
          <Mic className="w-5 h-5 text-purple-500 mb-3" />
          <h4 className="text-xs font-semibold text-muted-foreground">Voice Practice</h4>
          {advisor.voiceCoach.attempts > 0 ? (
            <>
              <p className="text-2xl font-bold text-foreground mt-1">{advisor.voiceCoach.latestScorePercent}%</p>
              <p className="text-xs text-muted-foreground mt-1">{advisor.voiceCoach.attempts} total scenarios</p>
            </>
          ) : (
            <p className="text-sm text-muted-foreground mt-2 py-1">No practice yet</p>
          )}
        </div>
      </div>

      {advisor.voiceCoach.knowledgeGaps && advisor.voiceCoach.knowledgeGaps.length > 0 && (
        <div className="bg-amber-50/50 border border-amber-200/50 p-5 rounded-xl shadow-sm">
          <div className="flex items-center gap-2 text-amber-800 font-semibold mb-3 text-sm">
            <AlertTriangle className="w-4 h-4" /> Identified Knowledge Gaps
          </div>
          <ul className="list-disc list-inside text-sm text-amber-900/80 space-y-1.5">
            {advisor.voiceCoach.knowledgeGaps.map((gap, i) => (
              <li key={i}>{gap}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function VideosTab({ data }: { data: AdvisorDetails }) {
  return (
    <div className="flex flex-col gap-3">
      {data.videos.map((video) => (
        <div key={video.videoId} className="bg-card border border-border p-4 rounded-xl flex items-center gap-4 shadow-sm">
          <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5 text-green-600" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-foreground truncate">{video.title ?? `Video #${video.videoId}`}</p>
            <p className="text-xs text-muted-foreground truncate">{video.category ?? ""}</p>
          </div>
          <div className="text-right shrink-0">
            <span className="text-xs font-medium text-green-700 bg-green-100 px-2.5 py-1 rounded-full">Completed</span>
            {video.completedAt && (
              <p className="text-[10px] text-muted-foreground mt-1">{new Date(video.completedAt).toLocaleDateString()}</p>
            )}
          </div>
        </div>
      ))}
      {data.videos.length === 0 && (
        <div className="text-center p-8 text-sm text-muted-foreground bg-card rounded-xl border border-dashed border-border">
          No videos completed yet.
        </div>
      )}
    </div>
  );
}

function PktTab({ data }: { data: AdvisorDetails }) {
  return (
    <div className="flex flex-col gap-4">
      {data.pktAttempts.map((attempt, index) => (
        <details key={attempt.id} className="bg-card border border-border rounded-xl group overflow-hidden shadow-sm">
          <summary className="list-none cursor-pointer p-4 flex items-center gap-4 hover:bg-muted/30 transition-colors">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${attempt.passed ? 'bg-green-100' : 'bg-red-100'}`}>
              {attempt.passed ? <CheckCircle2 className="w-5 h-5 text-green-700" /> : <XCircle className="w-5 h-5 text-red-700" />}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-foreground">Attempt {data.pktAttempts.length - index}</p>
              <p className="text-xs text-muted-foreground mt-0.5">{formatDate(attempt.submittedAt)}</p>
            </div>
            <div className="text-right shrink-0">
              <p className="font-bold text-foreground">{attempt.score}%</p>
              <p className="text-xs text-muted-foreground">{attempt.correct} / {attempt.total} correct</p>
            </div>
            <ChevronDown className="w-4 h-4 text-muted-foreground transition-transform group-open:rotate-180" />
          </summary>
          <div className="border-t border-border p-4 flex flex-col gap-3 bg-muted/20">
            {attempt.answers.map((ans, i) => (
              <div key={i} className="flex items-start gap-3 bg-background border border-border p-3 rounded-lg">
                {ans.isCorrect ? <Check className="w-4 h-4 text-green-600 mt-0.5 shrink-0" /> : <X className="w-4 h-4 text-red-500 mt-0.5 shrink-0" />}
                <div>
                  <p className="text-sm font-medium text-foreground">Question {ans.questionId}</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Selected: <span className={ans.isCorrect ? 'text-green-700 font-medium' : 'text-red-700 font-medium'}>{ans.selectedOption}</span>
                  </p>
                </div>
              </div>
            ))}
          </div>
        </details>
      ))}
      {data.pktAttempts.length === 0 && (
        <div className="text-center p-8 text-sm text-muted-foreground bg-card rounded-xl border border-dashed border-border">
          No PKT attempts yet.
        </div>
      )}
    </div>
  );
}

function VoiceTab({ data }: { data: AdvisorDetails }) {
  return (
    <div className="flex flex-col gap-4">
      {data.voiceAttempts.map((attempt) => (
        <details key={attempt.id} className="bg-card border border-border rounded-xl group overflow-hidden shadow-sm">
          <summary className="list-none cursor-pointer p-4 flex items-center gap-4 hover:bg-muted/30 transition-colors">
            <div className="w-10 h-10 rounded-xl bg-purple-100 flex items-center justify-center shrink-0">
              <Mic className="w-5 h-5 text-purple-700" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-foreground truncate">{attempt.scenarioTitle}</p>
              <p className="text-xs text-muted-foreground mt-0.5">{formatDate(attempt.completedAt)}</p>
            </div>
            <div className="text-right shrink-0">
              <p className="font-bold text-foreground">{attempt.totalSteps ? Math.round((attempt.score / attempt.totalSteps) * 100) : 0}%</p>
              <p className="text-xs text-muted-foreground">{attempt.score} / {attempt.totalSteps} steps</p>
            </div>
            <ChevronDown className="w-4 h-4 text-muted-foreground transition-transform group-open:rotate-180" />
          </summary>
          <div className="border-t border-border p-4 flex flex-col gap-3 bg-muted/20">
            {attempt.stepResults.map((step, i) => {
              const vClass = step.verdict === 'correct' ? 'bg-green-100 text-green-700' :
                             step.verdict === 'partial' ? 'bg-amber-100 text-amber-700' :
                             step.verdict === 'irrelevant' ? 'bg-slate-100 text-slate-700' : 'bg-red-100 text-red-700';
              return (
                <div key={i} className="rounded-xl border border-border bg-background p-4 shadow-sm">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm font-medium text-foreground leading-relaxed">Step {i + 1}: {step.question}</p>
                    <Badge className={`${vClass} border-0 capitalize shrink-0 shadow-none`}>{step.verdict}</Badge>
                  </div>
                  {step.missing && step.missing.length > 0 && (
                    <div className="mt-3 bg-red-50/50 p-2.5 rounded-lg border border-red-100">
                      <p className="text-xs font-semibold text-red-800 mb-1">Missed Concepts:</p>
                      <ul className="list-disc list-inside text-xs text-red-700/90">
                        {step.missing.map((m, mIdx) => <li key={mIdx}>{m}</li>)}
                      </ul>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </details>
      ))}
      {data.voiceAttempts.length === 0 && (
        <div className="text-center p-8 text-sm text-muted-foreground bg-card rounded-xl border border-dashed border-border">
          No Voice Coach attempts yet.
        </div>
      )}
    </div>
  );
}
