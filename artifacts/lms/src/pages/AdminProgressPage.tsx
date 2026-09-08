import { useMemo, useState } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import useAuth from "@/hooks/use-auth";
import {
  useAdminOverview,
  useAdminAdvisorDetails,
  AdminAdvisorSummary,
  AttentionReason,
} from "@/hooks/use-admin-progress";
import {
  ShieldCheck, RefreshCw, Search, X, AlertTriangle, Users, Mic,
  CheckSquare, TrendingUp, Building2, ChevronRight, PlayCircle, Clock,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const ADMIN_ROLES = new Set(["admin", "super_admin"]);

const REASON_LABELS: Record<AttentionReason, string> = {
  needs_revision: "Needs revision",
  not_started: "Not started",
  stalled: "Stalled 7+ days",
  low_pkt_score: "Low PKT score",
  no_pkt_attempt: "No PKT attempt",
};

const STATUS_LABELS: Record<string, string> = {
  not_started: "Not started",
  in_progress: "In progress",
  completed: "Completed",
  needs_revision: "Needs revision",
};

function formatDate(value: string | null) {
  if (!value) return "—";
  const d = new Date(value);
  return isNaN(d.getTime()) ? "—" : d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

type SortKey = "name" | "videoPercent" | "pktScore" | "lastActivity";

export default function AdminProgressPage() {
  const { employee } = useAuth();

  if (!employee || !ADMIN_ROLES.has(employee.role)) {
    return (
      <AppLayout title="Admin Progress">
        <div className="max-w-xl mx-auto py-16 text-center flex flex-col items-center">
          <ShieldCheck className="w-10 h-10 text-muted-foreground mb-4" />
          <h2 className="text-xl font-bold text-foreground">Administrator access required</h2>
          <p className="text-sm text-muted-foreground mt-2">
            The Admin Progress panel is restricted to administrators. If you believe you need access, contact your system administrator.
          </p>
        </div>
      </AppLayout>
    );
  }

  return <AdminPanel />;
}

function AdminPanel() {
  const { data, loading, error, refetch } = useAdminOverview();
  const [search, setSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState("all");
  const [sortKey, setSortKey] = useState<SortKey>("videoPercent");
  const [selectedAdvisorId, setSelectedAdvisorId] = useState<number | null>(null);

  const advisors = useMemo(() => {
    if (!data) return [];
    const q = search.trim().toLowerCase();
    const filtered = data.advisors.filter((adv) => {
      const matchesSearch = !q || adv.name.toLowerCase().includes(q) || adv.employeeId.toLowerCase().includes(q);
      const matchesDept = deptFilter === "all" || (adv.departmentName ?? "Unassigned") === deptFilter;
      return matchesSearch && matchesDept;
    });
    const sorted = [...filtered];
    sorted.sort((a, b) => {
      if (sortKey === "name") return a.name.localeCompare(b.name);
      if (sortKey === "videoPercent") return a.videoProgress.percent - b.videoProgress.percent;
      if (sortKey === "pktScore") return (a.pkt.latestScore ?? -1) - (b.pkt.latestScore ?? -1);
      const at = a.lastActivityAt ? new Date(a.lastActivityAt).getTime() : 0;
      const bt = b.lastActivityAt ? new Date(b.lastActivityAt).getTime() : 0;
      return bt - at;
    });
    return sorted;
  }, [data, search, deptFilter, sortKey]);

  if (loading && !data) {
    return (
      <AppLayout title="Admin Progress" variant="full">
        <div className="p-8 text-center text-sm text-muted-foreground flex items-center justify-center h-full">
          Loading admin progress data...
        </div>
      </AppLayout>
    );
  }

  if (error && !data) {
    return (
      <AppLayout title="Admin Progress" variant="full">
        <div className="p-8 max-w-2xl mx-auto text-center mt-12">
          <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-red-700 flex flex-col items-center gap-4">
            <AlertTriangle className="w-8 h-8" />
            <div>
              <p className="font-semibold text-base">Unable to load admin panel</p>
              <p className="text-sm mt-1">{error}</p>
            </div>
            <Button variant="outline" onClick={refetch}>Try again</Button>
          </div>
        </div>
      </AppLayout>
    );
  }

  if (!data) return null;

  const maxBand = Math.max(1, ...data.completionBands.map((b) => b.count));

  return (
    <AppLayout title="Admin Progress" variant="full">
      <div className="flex-1 flex flex-col min-h-0 bg-background">
        <div className="p-4 md:p-8 flex-1 overflow-y-auto">
          <div className="max-w-[1400px] mx-auto flex flex-col gap-6">

            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-primary" />
                  <h1 className="text-2xl font-bold tracking-tight text-foreground">Admin Progress Panel</h1>
                </div>
                <p className="text-sm text-muted-foreground mt-1">
                  Operations view of advisor training health across the organization.
                </p>
              </div>
              <Button variant="outline" size="sm" onClick={refetch} className="gap-2 shrink-0" data-testid="button-admin-refresh">
                <RefreshCw className="w-4 h-4" /> Refresh
              </Button>
            </div>

            {error && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 flex items-center justify-between gap-3">
                <span>{error}</span>
                <Button variant="outline" size="sm" onClick={refetch}>Try again</Button>
              </div>
            )}

            {/* KPI strip */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <Kpi icon={<Users className="w-4 h-4" />} label="Advisors" value={String(data.summary.totalAdvisors)} sub={`${data.summary.completed} completed`} />
              <Kpi icon={<CheckSquare className="w-4 h-4" />} label="PKT attended" value={`${data.pkt.attended}/${data.summary.totalAdvisors}`} sub={data.pkt.averageScore !== null ? `Avg score ${data.pkt.averageScore}%` : "No scores yet"} />
              <Kpi icon={<Mic className="w-4 h-4" />} label="Voice Coach active" value={`${data.voiceCoach.active}/${data.summary.totalAdvisors}`} sub={`${data.voiceCoach.inactive} not practised`} />
              <Kpi icon={<AlertTriangle className="w-4 h-4" />} label="Needs attention" value={String(data.attention.length)} sub={`${data.summary.needsRevision} needing revision`} tone={data.attention.length > 0 ? "warn" : "ok"} />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {/* Completion bands */}
              <div className="bg-card border border-border rounded-2xl p-5 flex flex-col gap-3">
                <p className="text-sm font-bold text-foreground flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-primary" /> Video completion distribution
                </p>
                <div className="flex flex-col gap-2">
                  {data.completionBands.map((band) => (
                    <div key={band.key} className="flex items-center gap-3">
                      <span className="text-xs text-muted-foreground w-20 shrink-0">{band.label}</span>
                      <div className="flex-1 h-3 bg-muted rounded-full overflow-hidden">
                        <div
                          className="h-full bg-primary/70 rounded-full transition-all"
                          style={{ width: `${(band.count / maxBand) * 100}%` }}
                        />
                      </div>
                      <span className="text-xs font-bold text-foreground w-6 text-right">{band.count}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Attention queue */}
              <div className="bg-card border border-border rounded-2xl p-5 flex flex-col gap-3">
                <p className="text-sm font-bold text-foreground flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-500" /> Needs attention
                </p>
                {data.attention.length === 0 ? (
                  <p className="text-sm text-muted-foreground py-4 text-center">No advisors currently flagged. 🎉</p>
                ) : (
                  <div className="flex flex-col gap-2 max-h-64 overflow-y-auto pr-1">
                    {data.attention.map((item) => (
                      <button
                        key={item.advisorId}
                        onClick={() => setSelectedAdvisorId(item.advisorId)}
                        className="text-left rounded-xl border border-border hover:border-primary/40 hover:bg-muted/40 px-3 py-2.5 transition-colors"
                        data-testid={`attention-advisor-${item.advisorId}`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-foreground truncate">{item.name}</span>
                          <span className="text-xs text-muted-foreground shrink-0">{item.videoPercent}% videos</span>
                        </div>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {item.reasons.map((reason) => (
                            <Badge key={reason} variant="outline" className="text-[10px] text-amber-700 border-amber-300 bg-amber-50">
                              {REASON_LABELS[reason]}
                            </Badge>
                          ))}
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Departments */}
              <div className="bg-card border border-border rounded-2xl p-5 flex flex-col gap-3">
                <p className="text-sm font-bold text-foreground flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-primary" /> Departments
                </p>
                {data.departments.length === 0 ? (
                  <p className="text-sm text-muted-foreground py-4 text-center">No advisors yet.</p>
                ) : (
                  <div className="flex flex-col gap-2 max-h-64 overflow-y-auto pr-1">
                    {data.departments.map((dept) => (
                      <div key={dept.name} className="rounded-xl border border-border px-3 py-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-foreground truncate">{dept.name}</span>
                          <span className="text-xs text-muted-foreground">{dept.advisors} advisor{dept.advisors === 1 ? "" : "s"}</span>
                        </div>
                        <div className="flex items-center gap-3 mt-1.5">
                          <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                            <div className="h-full bg-green-500/70 rounded-full" style={{ width: `${dept.avgVideoPercent}%` }} />
                          </div>
                          <span className="text-[11px] text-muted-foreground shrink-0">
                            {dept.avgVideoPercent}% avg · PKT {dept.pktAttended}/{dept.advisors}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Advisor list */}
            <div className="bg-card border border-border rounded-2xl overflow-hidden">
              <div className="p-4 border-b border-border flex flex-col sm:flex-row gap-3 sm:items-center">
                <div className="relative flex-1 max-w-sm w-full">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <input
                    type="text"
                    placeholder="Search advisors..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full pl-9 pr-4 h-9 rounded-lg border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                    data-testid="input-admin-search"
                  />
                </div>
                <select
                  value={deptFilter}
                  onChange={(e) => setDeptFilter(e.target.value)}
                  className="h-9 rounded-lg border border-input bg-background text-sm px-3"
                  data-testid="select-admin-department"
                >
                  <option value="all">All departments</option>
                  {data.departments.map((dept) => (
                    <option key={dept.name} value={dept.name}>{dept.name}</option>
                  ))}
                </select>
                <select
                  value={sortKey}
                  onChange={(e) => setSortKey(e.target.value as SortKey)}
                  className="h-9 rounded-lg border border-input bg-background text-sm px-3"
                  data-testid="select-admin-sort"
                >
                  <option value="videoPercent">Sort: Lowest progress</option>
                  <option value="name">Sort: Name</option>
                  <option value="pktScore">Sort: Lowest PKT score</option>
                  <option value="lastActivity">Sort: Recent activity</option>
                </select>
              </div>

              {advisors.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-10">
                  {data.advisors.length === 0 ? "No advisors registered yet." : "No advisors match your filters."}
                </p>
              ) : (
                <div className="divide-y divide-border">
                  {advisors.map((adv) => (
                    <AdvisorRow key={adv.id} advisor={adv} onOpen={() => setSelectedAdvisorId(adv.id)} />
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {selectedAdvisorId !== null && (
        <AdvisorDetailPanel advisorId={selectedAdvisorId} onClose={() => setSelectedAdvisorId(null)} />
      )}
    </AppLayout>
  );
}

function Kpi({ icon, label, value, sub, tone }: { icon: React.ReactNode; label: string; value: string; sub: string; tone?: "warn" | "ok" }) {
  return (
    <div className="bg-card border border-border rounded-2xl p-4">
      <div className="flex items-center gap-2 text-muted-foreground">
        {icon}
        <span className="text-xs font-medium">{label}</span>
      </div>
      <p className={`text-2xl font-bold mt-1.5 ${tone === "warn" ? "text-amber-600" : "text-foreground"}`}>{value}</p>
      <p className="text-xs text-muted-foreground mt-0.5">{sub}</p>
    </div>
  );
}

function AdvisorRow({ advisor, onOpen }: { advisor: AdminAdvisorSummary; onOpen: () => void }) {
  return (
    <button
      onClick={onOpen}
      className="w-full flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 px-4 py-3 text-left hover:bg-muted/40 transition-colors"
      data-testid={`admin-advisor-row-${advisor.id}`}
    >
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-foreground truncate">{advisor.name}</p>
        <p className="text-xs text-muted-foreground truncate">
          {advisor.employeeId} · {advisor.departmentName ?? "Unassigned"}{advisor.batchName ? ` · ${advisor.batchName}` : ""}
        </p>
      </div>
      <div className="flex items-center gap-4 sm:gap-6 text-xs">
        <div className="flex items-center gap-2 w-32">
          <PlayCircle className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
          <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
            <div className="h-full bg-primary rounded-full" style={{ width: `${advisor.videoProgress.percent}%` }} />
          </div>
          <span className="font-bold text-foreground w-8 text-right">{advisor.videoProgress.percent}%</span>
        </div>
        <span className="w-16 text-muted-foreground">
          PKT {advisor.pkt.latestScore !== null ? `${advisor.pkt.latestScore}%` : "—"}
        </span>
        <span className="w-20 text-muted-foreground hidden md:flex items-center gap-1">
          <Clock className="w-3 h-3" /> {formatDate(advisor.lastActivityAt)}
        </span>
        <Badge variant="outline" className="text-[10px] hidden sm:inline-flex">
          {STATUS_LABELS[advisor.trainingStatus] ?? advisor.trainingStatus}
        </Badge>
        <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
      </div>
    </button>
  );
}

function AdvisorDetailPanel({ advisorId, onClose }: { advisorId: number; onClose: () => void }) {
  const { data, loading, error } = useAdminAdvisorDetails(advisorId);

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative w-full max-w-lg bg-background h-full overflow-y-auto shadow-2xl flex flex-col">
        <div className="sticky top-0 bg-background border-b border-border px-5 py-4 flex items-center justify-between gap-3 z-10">
          <p className="text-sm font-bold text-foreground">Advisor summary</p>
          <Button variant="ghost" size="icon" onClick={onClose} data-testid="button-close-advisor-detail">
            <X className="w-4 h-4" />
          </Button>
        </div>

        <div className="p-5 flex flex-col gap-5">
          {loading && <p className="text-sm text-muted-foreground text-center py-10">Loading advisor details...</p>}
          {error && !loading && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>
          )}
          {data && (
            <>
              <div>
                <h2 className="text-lg font-bold text-foreground">{data.advisor.name}</h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {data.advisor.employeeId} · {data.advisor.departmentName ?? "Unassigned"}
                  {data.advisor.batchName ? ` · ${data.advisor.batchName}` : ""}
                </p>
                <Badge variant="outline" className="mt-2 text-[10px]">
                  {STATUS_LABELS[data.advisor.trainingStatus] ?? data.advisor.trainingStatus}
                </Badge>
              </div>

              {/* Progress */}
              <div className="rounded-2xl border border-border p-4">
                <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">Video progress</p>
                <div className="flex items-center gap-3">
                  <div className="flex-1 h-2.5 bg-muted rounded-full overflow-hidden">
                    <div className="h-full bg-primary rounded-full" style={{ width: `${data.advisor.videoProgress.percent}%` }} />
                  </div>
                  <span className="text-sm font-bold text-foreground">
                    {data.advisor.videoProgress.completed}/{data.advisor.videoProgress.total}
                  </span>
                </div>
                {data.advisor.videoProgress.latestLesson && (
                  <p className="text-xs text-muted-foreground mt-2">Latest: {data.advisor.videoProgress.latestLesson}</p>
                )}
              </div>

              {/* PKT */}
              <div className="rounded-2xl border border-border p-4">
                <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">PKT — Toll Gate 1</p>
                {data.pktAttempts.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No attempts yet.</p>
                ) : (
                  <div className="flex flex-col gap-2">
                    {data.pktAttempts.slice(0, 5).map((attempt) => (
                      <div key={attempt.id} className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">{formatDate(attempt.submittedAt)}</span>
                        <span className="font-bold text-foreground">{attempt.score}% ({attempt.correct}/{attempt.total})</span>
                        <Badge variant="outline" className={`text-[10px] ${attempt.passed ? "text-green-700 border-green-300 bg-green-50" : "text-amber-700 border-amber-300 bg-amber-50"}`}>
                          {attempt.passed ? "Passed" : "Review"}
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Voice Coach */}
              <div className="rounded-2xl border border-border p-4">
                <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">Voice Coach</p>
                {data.voiceAttempts.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No practice sessions yet.</p>
                ) : (
                  <div className="flex flex-col gap-2">
                    {data.voiceAttempts.slice(0, 5).map((attempt) => (
                      <div key={attempt.id} className="flex items-center justify-between gap-2 text-sm">
                        <span className="text-foreground truncate flex-1">{attempt.scenarioTitle}</span>
                        <span className="font-bold shrink-0">
                          {attempt.totalSteps > 0 ? `${Math.round((attempt.score / attempt.totalSteps) * 100)}%` : "—"}
                        </span>
                        <span className="text-xs text-muted-foreground shrink-0">{formatDate(attempt.completedAt)}</span>
                      </div>
                    ))}
                    {data.advisor.voiceCoach.knowledgeGaps.length > 0 && (
                      <div className="mt-1">
                        <p className="text-xs font-semibold text-muted-foreground mb-1">Knowledge gaps</p>
                        <div className="flex flex-wrap gap-1">
                          {data.advisor.voiceCoach.knowledgeGaps.map((gap) => (
                            <Badge key={gap} variant="outline" className="text-[10px] text-amber-700 border-amber-300 bg-amber-50">{gap}</Badge>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Lessons */}
              <div className="rounded-2xl border border-border p-4">
                <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">Lesson activity</p>
                {data.lessons.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No published lessons.</p>
                ) : (
                  <div className="flex flex-col gap-1.5 max-h-56 overflow-y-auto pr-1">
                    {data.lessons.map((lesson) => (
                      <div key={lesson.id} className="flex items-center justify-between gap-2 text-sm">
                        <span className="text-foreground truncate flex-1">{lesson.title}</span>
                        <span className={`text-xs shrink-0 ${lesson.status === "completed" ? "text-green-600 font-semibold" : "text-muted-foreground"}`}>
                          {lesson.status === "completed" ? "Completed" : lesson.status === "in_progress" ? `${lesson.progressPct}%` : "Not started"}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
