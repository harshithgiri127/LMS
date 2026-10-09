import { useEffect, useMemo, useRef, useState } from "react";
import { RefreshCw, Search, ChevronDown, Eye, Pause, Rewind, FastForward, EyeOff, Repeat, ClipboardCheck, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import useAuth from "@/hooks/use-auth";

type Row = {
  employee_id: number; cx_id: string; name: string; batch_name: string | null;
  videos_completed: number; watch_secs: number; pauses: number; back_seeks: number; blocked_skips: number;
  tab_leaves: number; rewatches: number; quiz_attempts: number; quiz_correct: number; quiz_questions: number;
  last_activity: string | null; watching_now: boolean | null; watching_title: string | null;
};
type VideoDetail = {
  videoId: number; title: string; category: string; completedAt: string | null;
  stats: { watch_secs: number; opens: number; rewatches: number; pauses: number; back_seeks: number; blocked_skips: number; tab_leaves: number; duration_secs: number | null; last_event: string } | null;
  backSeeks: { from_pos: number | null; to_pos: number; created_at: string }[];
  pauses: { pos: number; created_at: string }[];
  attempts: { passed: boolean; score: number | null; total: number | null; attempted_at: string }[];
  wrongQuestions: { question: string; times_wrong: number }[];
};
type Detail = { advisor: { name: string; employee_id: string; batch_name: string | null } | null; videos: VideoDetail[]; recentEvents: { title: string; event_type: string; position_secs: number | null; extra: any; created_at: string }[] };

const api = (path: string, token: string) => fetch(`/api${path}`, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" }).then((r) => (r.ok ? r.json() : Promise.reject(r)));

const mmss = (secs: number | null | undefined) => {
  if (secs == null || Number.isNaN(secs)) return "–";
  const s = Math.max(0, Math.round(secs));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};
const hm = (secs: number) => {
  const m = Math.round(secs / 60);
  return m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m`;
};
const ago = (iso: string | null) => {
  if (!iso) return "–";
  const sec = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (sec < 60) return "just now";
  if (sec < 3600) return `${Math.floor(sec / 60)} min ago`;
  if (sec < 86400) return `${Math.floor(sec / 3600)} h ago`;
  return new Date(iso).toLocaleDateString();
};
const EVENT_LABEL: Record<string, string> = {
  open: "Opened video", play: "Played", pause: "Paused", seek_back: "Went back", seek_forward_blocked: "Tried to skip ahead (blocked)",
  tab_hidden: "Left the tab (video reset)", ended: "Finished video", close: "Closed video", quiz_start: "Started quiz", quiz_answer: "Answered", quiz_submit: "Submitted quiz",
};

function Chip({ icon: Icon, value, label, tone = "muted" }: { icon: any; value: number | string; label: string; tone?: "muted" | "warn" | "good" }) {
  const cls = tone === "warn" ? "bg-amber-50 text-amber-800 border-amber-200" : tone === "good" ? "bg-emerald-50 text-emerald-800 border-emerald-200" : "bg-muted/60 text-foreground border-border";
  return (
    <span className={`inline-flex items-center gap-1.5 text-[11px] font-semibold px-2 py-1 rounded-lg border ${cls}`} title={label}>
      <Icon className="w-3 h-3" /> {value} <span className="font-medium opacity-70">{label}</span>
    </span>
  );
}

function AdvisorDetail({ employeeId }: { employeeId: number }) {
  const { token } = useAuth();
  const [data, setData] = useState<Detail | null>(null);
  const [err, setErr] = useState(false);
  useEffect(() => {
    if (!token) return;
    let stop = false;
    const load = () => api(`/video-progress/engagement/${employeeId}`, token).then((d) => { if (!stop) { setData(d); setErr(false); } }).catch(() => !stop && setErr(true));
    load();
    const t = setInterval(() => { if (!document.hidden) load(); }, 8000);
    return () => { stop = true; clearInterval(t); };
  }, [employeeId, token]);

  if (err && !data) return <p className="text-xs text-red-600 p-4">Couldn't load details.</p>;
  if (!data) return <p className="text-xs text-muted-foreground p-4">Loading details…</p>;
  if (data.videos.length === 0) return <p className="text-xs text-muted-foreground p-4">No video activity recorded for this advisor yet.</p>;

  return (
    <div className="p-4 flex flex-col gap-4 bg-muted/20 border-t border-border">
      {data.videos.map((v) => {
        const st = v.stats;
        const lastAttempt = v.attempts[v.attempts.length - 1];
        const watchedPct = st?.duration_secs ? Math.min(100, Math.round((st.watch_secs / st.duration_secs) * 100)) : null;
        return (
          <div key={v.videoId} className="bg-card border border-border rounded-xl p-4 flex flex-col gap-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-bold text-foreground leading-snug">{v.title}</p>
                <p className="text-[11px] text-muted-foreground">{v.category}{st?.last_event ? ` · last activity ${ago(st.last_event)}` : ""}</p>
              </div>
              <span className={`text-[10px] font-bold px-2 py-1 rounded-full shrink-0 ${v.completedAt ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`}>
                {v.completedAt ? "Completed" : "In progress"}
              </span>
            </div>
            {st && (
              <div className="flex flex-wrap gap-1.5">
                <Chip icon={Clock} value={`${mmss(st.watch_secs)}${st.duration_secs ? ` / ${mmss(st.duration_secs)}` : ""}`} label={watchedPct != null ? `watched (${watchedPct}%)` : "watched"} />
                <Chip icon={Eye} value={st.opens} label="opens" />
                <Chip icon={Repeat} value={st.rewatches} label="rewatches" />
                <Chip icon={Pause} value={st.pauses} label="pauses" />
                <Chip icon={Rewind} value={st.back_seeks} label="back-seeks" tone={st.back_seeks > 0 ? "warn" : "muted"} />
                <Chip icon={FastForward} value={st.blocked_skips} label="skip attempts" tone={st.blocked_skips > 0 ? "warn" : "muted"} />
                <Chip icon={EyeOff} value={st.tab_leaves} label="tab leaves" tone={st.tab_leaves > 0 ? "warn" : "muted"} />
              </div>
            )}
            {v.backSeeks.length > 0 && (
              <div>
                <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wide mb-1">Went back (where)</p>
                <div className="flex flex-wrap gap-1.5">
                  {v.backSeeks.slice(0, 20).map((b, i) => (
                    <span key={i} className="text-[11px] bg-amber-50 border border-amber-200 text-amber-900 rounded-md px-2 py-0.5">{mmss(b.from_pos)} → {mmss(b.to_pos)}</span>
                  ))}
                </div>
              </div>
            )}
            {v.pauses.length > 0 && (
              <div>
                <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wide mb-1">Paused at</p>
                <div className="flex flex-wrap gap-1.5">
                  {v.pauses.slice(0, 24).map((p, i) => (
                    <span key={i} className="text-[11px] bg-muted border border-border rounded-md px-2 py-0.5">{mmss(p.pos)}</span>
                  ))}
                </div>
              </div>
            )}
            {v.attempts.length > 0 && (
              <div>
                <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wide mb-1 flex items-center gap-1"><ClipboardCheck className="w-3 h-3" /> Quiz — {v.attempts.length} attempt{v.attempts.length === 1 ? "" : "s"}{lastAttempt?.passed ? " · passed" : ""}</p>
                <div className="flex flex-col gap-1">
                  {v.attempts.map((a, i) => (
                    <div key={i} className="flex items-center justify-between text-xs">
                      <span>Attempt {i + 1}: <b>{a.score ?? "?"}/{a.total ?? "?"}</b> correct{a.total ? ` · ${(a.total - (a.score ?? 0))} wrong` : ""}</span>
                      <span className={`font-semibold ${a.passed ? "text-emerald-600" : "text-red-600"}`}>{a.passed ? "Passed" : "Not passed"} · {new Date(a.attempted_at).toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {v.wrongQuestions.length > 0 && (
              <div>
                <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wide mb-1">Questions answered wrong</p>
                <ul className="flex flex-col gap-1">
                  {v.wrongQuestions.map((w, i) => (
                    <li key={i} className="text-xs flex items-start justify-between gap-3"><span className="text-foreground">{w.question}</span><span className="text-red-600 font-semibold shrink-0">×{w.times_wrong}</span></li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        );
      })}

      {data.recentEvents.length > 0 && (
        <details className="bg-card border border-border rounded-xl p-4">
          <summary className="text-xs font-bold text-foreground cursor-pointer">Recent activity timeline ({data.recentEvents.length})</summary>
          <div className="mt-3 flex flex-col gap-1 max-h-64 overflow-y-auto">
            {data.recentEvents.map((e, i) => (
              <div key={i} className="flex items-center justify-between text-[11px] gap-3">
                <span className="text-foreground min-w-0 truncate">
                  <b>{EVENT_LABEL[e.event_type] ?? e.event_type}</b>
                  {e.event_type === "quiz_answer" ? (e.extra?.correct ? " ✓" : " ✗") : ""}
                  {e.event_type === "quiz_submit" ? ` ${e.extra?.score}/${e.extra?.total}` : ""}
                  {e.position_secs != null && ["pause", "seek_back", "seek_forward_blocked", "tab_hidden", "play"].includes(e.event_type) ? ` @ ${mmss(e.position_secs)}` : ""}
                  <span className="text-muted-foreground"> — {e.title}</span>
                </span>
                <span className="text-muted-foreground shrink-0">{new Date(e.created_at).toLocaleTimeString()}</span>
              </div>
            ))}
          </div>
        </details>
      )}
    </div>
  );
}

export function EngagementPanel() {
  const { token } = useAuth();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [batches, setBatches] = useState<string[]>([]);
  const [batch, setBatch] = useState("all");
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState<number | null>(null);
  const [error, setError] = useState(false);
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);
  const batchRef = useRef(batch);
  batchRef.current = batch;

  const load = () => {
    if (!token) return;
    api(`/video-progress/engagement?batch=${encodeURIComponent(batchRef.current)}`, token)
      .then((d) => { setRows(d.advisors); setError(false); setUpdatedAt(new Date()); })
      .catch(() => setError(true));
  };

  useEffect(() => {
    if (!token) return;
    api("/admin/batches", token).then((d) => setBatches((d.batches ?? []).map((b: { batchName: string }) => b.batchName))).catch(() => {});
  }, [token]);

  useEffect(() => {
    setRows(null);
    load();
    // Real-time view: refresh every 5s while this tab is on screen.
    const t = setInterval(() => { if (!document.hidden) load(); }, 5000);
    return () => clearInterval(t);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, batch]);

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (rows ?? []).filter((r) => !q || r.name.toLowerCase().includes(q) || r.cx_id.toLowerCase().includes(q));
  }, [rows, search]);
  const liveCount = shown.filter((r) => r.watching_now).length;

  return (
    <div className="rounded-2xl border border-border bg-card p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-1">
        <div className="flex items-center gap-2">
          <p className="text-sm font-bold text-foreground">Live Learner Tracking</p>
          <span className={`inline-flex items-center gap-1.5 text-[11px] font-bold px-2 py-0.5 rounded-full ${error ? "bg-red-100 text-red-700" : "bg-emerald-100 text-emerald-700"}`}>
            <span className={`w-1.5 h-1.5 rounded-full ${error ? "bg-red-500" : "bg-emerald-500 animate-pulse"}`} />
            {error ? "Connection problem" : `Live · ${liveCount} watching now`}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <select value={batch} onChange={(e) => setBatch(e.target.value)} className="h-8 text-xs border border-border rounded-lg px-2 bg-card">
            <option value="all">All batches</option>
            {batches.map((b) => <option key={b} value={b}>{b}</option>)}
          </select>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2" />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search advisor…" className="h-8 pl-8 text-xs w-44" />
          </div>
          <Button size="sm" variant="outline" onClick={load} className="h-8 text-xs gap-1"><RefreshCw className="w-3 h-3" /> Refresh</Button>
        </div>
      </div>
      <p className="text-xs text-muted-foreground mb-4">
        Updates every 5 seconds{updatedAt ? ` (last ${updatedAt.toLocaleTimeString()})` : ""}. Click an advisor to see each video: watch time, pauses, where they went back, quiz attempts and the questions they got wrong.
      </p>

      {!rows ? (
        <p className="text-sm text-muted-foreground py-6 text-center">{error ? "Couldn't load tracking data." : "Loading…"}</p>
      ) : shown.length === 0 ? (
        <p className="text-sm text-muted-foreground py-6 text-center">No advisors found.</p>
      ) : (
        <div className="flex flex-col gap-2 max-h-[640px] overflow-y-auto pr-1">
          {shown.map((r) => {
            const isOpen = open === r.employee_id;
            const acc = r.quiz_questions > 0 ? Math.round((r.quiz_correct / r.quiz_questions) * 100) : null;
            return (
              <div key={r.employee_id} className="border border-border rounded-xl overflow-hidden">
                <button onClick={() => setOpen(isOpen ? null : r.employee_id)} className="w-full flex flex-wrap items-center justify-between gap-3 px-4 py-3 hover:bg-muted/40 transition-colors text-left">
                  <div className="min-w-[160px]">
                    <p className="text-sm font-bold text-foreground flex items-center gap-2">
                      {r.name}
                      {r.watching_now && <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded-full"><span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" /> LIVE</span>}
                    </p>
                    <p className="text-[11px] text-muted-foreground">{r.cx_id}{r.batch_name ? ` · ${r.batch_name}` : ""}</p>
                    {r.watching_now && r.watching_title && <p className="text-[11px] text-emerald-700 font-medium truncate max-w-[260px]">▶ {r.watching_title}</p>}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Chip icon={ClipboardCheck} value={r.videos_completed} label="videos done" tone={r.videos_completed > 0 ? "good" : "muted"} />
                    <Chip icon={Clock} value={hm(r.watch_secs)} label="watch time" />
                    <Chip icon={Pause} value={r.pauses} label="pauses" />
                    <Chip icon={Rewind} value={r.back_seeks} label="back" tone={r.back_seeks > 0 ? "warn" : "muted"} />
                    <Chip icon={EyeOff} value={r.tab_leaves} label="tab leaves" tone={r.tab_leaves > 0 ? "warn" : "muted"} />
                    <Chip icon={Repeat} value={r.rewatches} label="rewatch" />
                    <Chip icon={ClipboardCheck} value={`${r.quiz_attempts} · ${acc != null ? acc + "%" : "–"}`} label="quiz tries · accuracy" />
                  </div>
                  <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                    {ago(r.last_activity)}
                    <ChevronDown className={`w-4 h-4 transition-transform ${isOpen ? "rotate-180" : ""}`} />
                  </div>
                </button>
                {isOpen && <AdvisorDetail employeeId={r.employee_id} />}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
