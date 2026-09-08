import { AppLayout } from "@/components/layout/AppLayout";
import useAuth from "@/hooks/use-auth";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { CheckCircle2, Lock, Play, Trophy } from "lucide-react";
import { useEffect, useState } from "react";

type PktStatus = {
  hasAttended: boolean;
  learnerName: string | null;
  score: number | null;
  submittedAt: string | null;
};

export default function AchievementsPage() {
  const { token } = useAuth();
  const [pktStatus, setPktStatus] = useState<PktStatus | null>(null);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    if (!token) return;

    setHasError(false);
    fetch("/api/toll-gate/1/status", {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((response) => (response.ok ? response.json() : Promise.reject(response)))
      .then((status: PktStatus) => setPktStatus(status))
      .catch(() => {
        setHasError(true);
        setPktStatus({
          hasAttended: false,
          learnerName: null,
          score: null,
          submittedAt: null,
        });
      });
  }, [token]);

  return (
    <AppLayout title="Achievements">
      <div className="max-w-3xl mx-auto flex flex-col gap-6 mt-8">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-primary">Your progress</p>
          <h2 className="text-2xl font-bold tracking-tight text-foreground mt-1">Achievements</h2>
          <p className="text-sm text-muted-foreground mt-2">Milestones earned during your Snapdeal CX learning journey.</p>
        </div>

        {pktStatus === null ? (
          <div className="bg-card border border-border rounded-2xl p-8 text-center text-sm text-muted-foreground">
            Loading your achievements…
          </div>
        ) : pktStatus.hasAttended ? (
          <div className="bg-card border border-amber-200 rounded-2xl p-8 flex flex-col items-center text-center shadow-sm">
            <div className="w-20 h-20 rounded-2xl bg-amber-400 flex items-center justify-center shadow-lg shadow-amber-200">
              <Trophy className="w-10 h-10 text-white" />
            </div>
            <div className="flex items-center gap-2 mt-5 text-green-700">
              <CheckCircle2 className="w-4 h-4" />
              <span className="text-xs font-black uppercase tracking-widest">Earned</span>
            </div>
            <h3 className="text-2xl font-black text-foreground mt-2">PKT Toll Gate 1 Attended</h3>
            <p className="text-sm text-muted-foreground max-w-md mt-2">
              You completed your Process Knowledge Test attendance. All training videos are now unlocked.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full max-w-md mt-6 text-left">
              <div className="rounded-xl border border-border bg-muted/30 px-4 py-3">
                <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Advisor Name</p>
                <p className="text-sm font-bold text-foreground mt-1">{pktStatus.learnerName ?? "Learner"}</p>
              </div>
              <div className="rounded-xl border border-border bg-muted/30 px-4 py-3">
                <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">PKT Score</p>
                <p className="text-sm font-bold text-foreground mt-1">
                  {pktStatus.score === null ? "Not available" : `${pktStatus.score}%`}
                </p>
              </div>
            </div>
            <Link href="/videos" className="mt-6">
              <Button className="bg-primary hover:bg-primary/90 gap-2">
                <Play className="w-4 h-4" /> Continue Learning
              </Button>
            </Link>
          </div>
        ) : (
          <div className="bg-card border border-border rounded-2xl p-8 flex flex-col items-center text-center shadow-sm">
            <div className="w-20 h-20 rounded-2xl bg-muted flex items-center justify-center">
              <Lock className="w-9 h-9 text-muted-foreground" />
            </div>
            <h3 className="text-xl font-bold text-foreground mt-5">PKT Toll Gate 1</h3>
            <p className="text-sm text-muted-foreground max-w-md mt-2">
              Attend the PKT once to earn this achievement and unlock all training videos.
            </p>
            {hasError && <p className="text-xs text-red-600 mt-3">We couldn’t load the latest status. Please refresh and try again.</p>}
            <Link href="/pkt" className="mt-6">
              <Button className="bg-primary hover:bg-primary/90 gap-2">
                <Trophy className="w-4 h-4" /> Attend PKT
              </Button>
            </Link>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
