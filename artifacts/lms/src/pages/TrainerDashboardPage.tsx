import React, { useMemo, useState, useEffect } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { useTrainerOverview, useAdvisorDetails, AdvisorDetails } from "@/hooks/use-trainer-dashboard";
import useAuth from "@/hooks/use-auth";
import { 
  Search, Filter, RefreshCw, X, UserRound, ChevronRight, 
  AlertTriangle, CheckCircle2, PlayCircle, Mic, Users, 
  XCircle, ChevronDown, Check, BookOpen 
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const trainerRoles = new Set(["trainer", "manager", "admin", "super_admin"]);

function formatDate(dateString: string | null) {
  if (!dateString) return "Unknown date";
  const d = new Date(dateString);
  return isNaN(d.getTime()) ? dateString : d.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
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
  const { data, loading, error, refetch } = useTrainerOverview();
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedAdvisorId, setSelectedAdvisorId] = useState<number | null>(null);

  const filteredAdvisors = useMemo(() => {
    if (!data) return [];
    return data.advisors.filter(adv => {
      const matchesSearch = adv.name.toLowerCase().includes(searchQuery.toLowerCase()) || adv.employeeId.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesStatus = statusFilter === "all" || adv.trainingStatus === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [data, searchQuery, statusFilter]);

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
              <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                <StatCard label="Total Advisors" value={data.summary.totalAdvisors} icon={<Users className="w-4 h-4" />} />
                <StatCard label="Not Started" value={data.summary.notStarted} color="text-slate-500" />
                <StatCard label="In Progress" value={data.summary.inProgress} color="text-blue-600" />
                <StatCard label="Completed" value={data.summary.completed} color="text-green-600" />
                <StatCard label="Needs Revision" value={data.summary.needsRevision} color="text-amber-600" />
              </div>
            )}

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
      {data.lessons.map(lesson => (
        <div key={lesson.id} className="bg-card border border-border p-4 rounded-xl flex items-center gap-4 shadow-sm">
          <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center shrink-0">
            {lesson.status === 'completed' ? <CheckCircle2 className="w-5 h-5 text-green-600" /> : <PlayCircle className="w-5 h-5 text-muted-foreground" />}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-foreground truncate">{lesson.title}</p>
            <p className="text-xs text-muted-foreground truncate">{lesson.moduleTitle}</p>
          </div>
          <div className="text-right shrink-0">
            {lesson.status === 'completed' ? (
              <span className="text-xs font-medium text-green-700 bg-green-100 px-2.5 py-1 rounded-full">Completed</span>
            ) : lesson.status === 'in_progress' ? (
              <div className="flex flex-col items-end gap-1.5 w-20">
                <span className="text-xs text-blue-700 font-medium">{lesson.progressPct}%</span>
                <div className="w-full h-1.5 bg-muted rounded-full overflow-hidden">
                  <div className="h-full bg-blue-500" style={{ width: `${lesson.progressPct}%` }} />
                </div>
              </div>
            ) : (
              <span className="text-xs text-muted-foreground bg-muted px-2.5 py-1 rounded-full">Not started</span>
            )}
          </div>
        </div>
      ))}
      {data.lessons.length === 0 && (
        <div className="text-center p-8 text-sm text-muted-foreground bg-card rounded-xl border border-dashed border-border">
          No lessons assigned.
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
