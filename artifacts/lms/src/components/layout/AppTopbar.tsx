import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Bell, Search, Video, X, Radio, ExternalLink, Sparkles, Check, Trophy, Megaphone, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import useAuth from "@/hooks/use-auth";

interface LiveSession {
  id: number;
  trainerName: string;
  meetLink: string;
  note: string | null;
  startedAt: string;
}

function apiGet(path: string, token: string) {
  return fetch(`/api${path}`, { headers: { Authorization: `Bearer ${token}` } }).then((r) => (r.ok ? r.json() : null));
}
function apiPost(path: string, token: string, body?: unknown) {
  return fetch(`/api${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: body ? JSON.stringify(body) : undefined,
  }).then((r) => (r.ok ? r.json() : Promise.reject(r)));
}

// A small live-updating clock/date -- fills the previously-empty middle of the topbar with
// something genuinely useful rather than clutter.
function LiveClock() {
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000 * 30);
    return () => clearInterval(id);
  }, []);
  return (
    <div className="hidden xl:flex flex-col items-start leading-tight select-none">
      <span className="text-sm font-bold text-foreground tabular-nums">
        {now.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}
      </span>
      <span className="text-[11px] text-muted-foreground">
        {now.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })}
      </span>
    </div>
  );
}

// Popup shown to advisors the moment a trainer goes live -- a proper "wow" moment, not a
// generic toast. Dismissible, and doesn't reappear for the same session once closed.
function GoLivePopup({ session, onClose, onJoin }: { session: LiveSession; onClose: () => void; onJoin: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -16, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -10, scale: 0.96 }}
      transition={{ type: "spring", stiffness: 340, damping: 24 }}
      className="fixed top-20 right-8 z-50 w-80 rounded-2xl overflow-hidden shadow-2xl"
      style={{ background: "linear-gradient(135deg, #E2231A, #A8170F)" }}
    >
      <div className="absolute inset-0 opacity-10 pointer-events-none">
        <motion.div
          className="absolute inset-0"
          style={{ background: "radial-gradient(circle at 30% 20%, rgba(255,255,255,0.5), transparent 60%)" }}
          animate={{ opacity: [0.5, 1, 0.5] }}
          transition={{ duration: 2, repeat: Infinity }}
        />
      </div>
      <button onClick={onClose} className="absolute top-3 right-3 z-10 text-white/70 hover:text-white transition-colors">
        <X className="w-4 h-4" />
      </button>
      <div className="relative p-5 flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <motion.div
            className="w-7 h-7 rounded-full bg-white/20 flex items-center justify-center"
            animate={{ scale: [1, 1.15, 1] }}
            transition={{ duration: 1.2, repeat: Infinity }}
          >
            <Radio className="w-3.5 h-3.5 text-white" />
          </motion.div>
          <span className="text-[11px] font-bold text-white/90 uppercase tracking-widest">Live Now</span>
        </div>
        <p className="text-white font-bold text-base leading-snug">
          {session.trainerName} is waiting for you in a live session
        </p>
        {session.note && <p className="text-white/80 text-sm">{session.note}</p>}
        <Button onClick={onJoin} className="w-full bg-white text-[#A8170F] hover:bg-white/90 font-bold gap-2 mt-1">
          Join Now <ExternalLink className="w-4 h-4" />
        </Button>
      </div>
    </motion.div>
  );
}

// Advisor-facing control: shows a pulsing "Join" pill when a trainer is live, a subdued state
// otherwise, and pops the GoLivePopup the moment a session newly appears.
function AdvisorLiveSessionControl() {
  const { token } = useAuth();
  const [session, setSession] = useState<LiveSession | null>(null);
  const [showPopup, setShowPopup] = useState(false);
  const seenSessionId = useRef<number | null>(null);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    const poll = () => {
      apiGet("/live-session/current", token).then((data) => {
        if (cancelled || !data) return;
        const next: LiveSession | null = data.session;
        setSession(next);
        if (next && next.id !== seenSessionId.current) {
          seenSessionId.current = next.id;
          setShowPopup(true);
        }
        if (!next) seenSessionId.current = null;
      });
    };
    poll();
    const id = setInterval(poll, 20000);
    return () => { cancelled = true; clearInterval(id); };
  }, [token]);

  const join = () => {
    if (session) window.open(session.meetLink, "_blank", "noopener");
    setShowPopup(false);
  };

  return (
    <>
      <AnimatePresence>
        {showPopup && session && (
          <GoLivePopup session={session} onClose={() => setShowPopup(false)} onJoin={join} />
        )}
      </AnimatePresence>

      {session ? (
        <motion.button
          onClick={join}
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
          className="relative flex items-center gap-2 h-9 px-4 rounded-md font-semibold text-sm text-white shadow-sm overflow-hidden"
          style={{ background: "linear-gradient(135deg, #E2231A, #A8170F)" }}
        >
          <motion.span
            className="absolute left-3 w-2 h-2 rounded-full bg-white"
            animate={{ opacity: [1, 0.3, 1] }}
            transition={{ duration: 1, repeat: Infinity }}
          />
          <span className="ml-3">Join Live Session</span>
        </motion.button>
      ) : (
        <div className="hidden md:flex items-center gap-1.5 h-9 px-3 rounded-md text-xs text-muted-foreground bg-muted/50">
          <Video className="w-3.5 h-3.5" /> No live session
        </div>
      )}
    </>
  );
}

// Trainer/admin-facing control: a small popover to paste a Meet link and go live, or end the
// session that's already running.
function TrainerLiveSessionControl() {
  const { token } = useAuth();
  const [session, setSession] = useState<LiveSession | null>(null);
  const [open, setOpen] = useState(false);
  const [meetLink, setMeetLink] = useState("");
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const refresh = () => {
    if (!token) return;
    apiGet("/live-session/current", token).then((data) => { if (data) setSession(data.session); });
  };
  useEffect(refresh, [token]);

  const [goLiveError, setGoLiveError] = useState<string | null>(null);

  const goLive = async () => {
    if (!token || !meetLink.trim()) return;
    setSubmitting(true);
    setGoLiveError(null);
    try {
      await apiPost("/live-session/start", token, { meetLink: meetLink.trim(), note: note.trim() || undefined });
      setMeetLink("");
      setNote("");
      setOpen(false);
      refresh();
    } catch (err) {
      let message = "Something went wrong starting the session.";
      try {
        const body = await (err as Response).json();
        if (body?.error) message = body.error;
      } catch {
        // response wasn't JSON -- keep the generic message
      }
      setGoLiveError(message);
    } finally {
      setSubmitting(false);
    }
  };

  const endSession = async () => {
    if (!token) return;
    await apiPost("/live-session/end", token);
    refresh();
  };

  return (
    <div className="relative">
      {session ? (
        <div className="flex items-center gap-2">
          <span className="flex items-center gap-1.5 h-9 px-3 rounded-md text-xs font-bold text-white" style={{ background: "linear-gradient(135deg, #E2231A, #A8170F)" }}>
            <motion.span className="w-1.5 h-1.5 rounded-full bg-white" animate={{ opacity: [1, 0.3, 1] }} transition={{ duration: 1, repeat: Infinity }} />
            You're Live
          </span>
          <Button variant="outline" size="sm" onClick={endSession} className="h-9">End</Button>
        </div>
      ) : (
        <Button onClick={() => setOpen((o) => !o)} className="bg-primary hover:bg-primary/90 font-semibold h-9 px-4 gap-2">
          <Radio className="w-4 h-4" /> Go Live
        </Button>
      )}

      <AnimatePresence>
        {open && (
          <>
            <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
            <motion.div
              initial={{ opacity: 0, y: -8, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.97 }}
              transition={{ duration: 0.18 }}
              className="absolute right-0 top-full mt-2 w-80 bg-white border border-border rounded-2xl shadow-2xl p-4 flex flex-col gap-3 z-[60]"
              style={{ backgroundColor: "#ffffff" }}
            >
              <p className="text-sm font-bold text-foreground flex items-center gap-2"><Sparkles className="w-4 h-4 text-primary" /> Start a live session</p>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-muted-foreground">Google Meet link</label>
                <Input value={meetLink} onChange={(e) => setMeetLink(e.target.value)} placeholder="https://meet.google.com/xxx-xxxx-xxx" className="h-9 text-sm" />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-muted-foreground">Note (optional)</label>
                <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. ED batch review" className="h-9 text-sm" />
              </div>
              {goLiveError && (
                <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{goLiveError}</p>
              )}
              <Button onClick={goLive} disabled={submitting || !meetLink.trim()} className="bg-primary hover:bg-primary/90 font-bold gap-2">
                <Radio className="w-4 h-4" /> {submitting ? "Starting..." : "Go Live"}
              </Button>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

interface NotificationRow {
  id: number;
  title: string;
  body: string;
  type: string;
  isRead: boolean;
  createdAt: string;
}

function timeAgo(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

function notifIcon(type: string) {
  if (type === "achievement") return Trophy;
  if (type === "announcement") return Megaphone;
  return Info;
}

// Real notification dropdown, backed by the existing /notifications/my endpoint -- replaces
// the previous bell-with-a-static-red-dot with an actual usable panel.
function NotificationPanel() {
  const { token } = useAuth();
  const [notifications, setNotifications] = useState<NotificationRow[]>([]);
  const [open, setOpen] = useState(false);

  const refresh = () => {
    if (!token) return;
    apiGet("/notifications/my", token).then((data) => { if (data) setNotifications(data); });
  };

  useEffect(() => {
    refresh();
    const id = setInterval(refresh, 45000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const markRead = async (id: number) => {
    if (!token) return;
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
    await apiPost(`/notifications/${id}/read`, token);
  };

  return (
    <div className="relative">
      <Button
        variant="ghost"
        size="icon"
        onClick={() => setOpen((o) => !o)}
        className="relative text-muted-foreground hover:text-foreground rounded-full w-9 h-9"
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <motion.span
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            className="absolute top-1 right-1 min-w-[16px] h-4 px-1 rounded-full bg-primary text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-card"
          >
            {unreadCount > 9 ? "9+" : unreadCount}
          </motion.span>
        )}
      </Button>

      <AnimatePresence>
        {open && (
          <>
            <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
            <motion.div
              initial={{ opacity: 0, y: -8, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.97 }}
              transition={{ duration: 0.18 }}
              className="absolute right-0 top-full mt-2 w-96 bg-white border border-border rounded-2xl shadow-2xl flex flex-col z-[60] max-h-[420px]"
              style={{ backgroundColor: "#ffffff" }}
            >
              <div className="flex items-center justify-between px-4 py-3 border-b border-border shrink-0">
                <p className="text-sm font-bold text-foreground">Notifications</p>
                {unreadCount > 0 && <Badge className="bg-primary/10 text-primary border-0 text-[10px]">{unreadCount} new</Badge>}
              </div>
              <div className="overflow-y-auto flex-1">
                {notifications.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-10">You're all caught up.</p>
                ) : (
                  notifications.map((n) => {
                    const Icon = notifIcon(n.type);
                    return (
                      <div
                        key={n.id}
                        onClick={() => !n.isRead && markRead(n.id)}
                        className={`flex items-start gap-3 px-4 py-3 border-b border-border/60 last:border-0 cursor-pointer transition-colors ${n.isRead ? "bg-white hover:bg-muted/40" : "bg-primary/5 hover:bg-primary/10"}`}
                      >
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${n.isRead ? "bg-muted" : "bg-primary/15"}`}>
                          <Icon className={`w-4 h-4 ${n.isRead ? "text-muted-foreground" : "text-primary"}`} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className={`text-sm ${n.isRead ? "font-medium text-foreground" : "font-bold text-foreground"}`}>{n.title}</p>
                          <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{n.body}</p>
                          <p className="text-[10px] text-muted-foreground/70 mt-1">{timeAgo(n.createdAt)}</p>
                        </div>
                        {!n.isRead && <span className="w-2 h-2 rounded-full bg-primary shrink-0 mt-1.5" />}
                      </div>
                    );
                  })
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

export function AppTopbar({ title }: { title: string }) {
  const { employee } = useAuth();
  const isTrainerOrAdmin = employee && ["admin", "trainer", "manager", "super_admin"].includes((employee as any).role);

  return (
    <header className="h-16 px-8 flex items-center justify-between bg-card border-b border-border sticky top-0 z-40 shrink-0">
      <div className="flex items-center gap-3">
        <motion.div
          className="w-1.5 h-6 rounded-full"
          style={{ background: "linear-gradient(180deg, #E2231A, #A8170F)" }}
          initial={{ scaleY: 0 }}
          animate={{ scaleY: 1 }}
          transition={{ duration: 0.4, ease: "easeOut" }}
        />
        <h1 className="text-xl font-bold text-foreground tracking-tight">{title}</h1>
      </div>

      <div className="flex items-center gap-5 flex-1 justify-end">
        <LiveClock />

        <div className="relative w-full max-w-md hidden md:block">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search modules, videos, SOPs..."
            className="w-full pl-9 bg-muted/50 border-transparent hover:bg-muted focus:bg-background focus:border-primary/50 transition-colors h-9"
          />
        </div>

        <div className="flex items-center gap-3">
          <NotificationPanel />
          {isTrainerOrAdmin ? <TrainerLiveSessionControl /> : <AdvisorLiveSessionControl />}
        </div>
      </div>
    </header>
  );
}
