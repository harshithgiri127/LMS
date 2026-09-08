import { useState, useCallback, useEffect, useRef } from 'react';
import useAuth from '@/hooks/use-auth';

export type TrainingStatus = 'not_started' | 'in_progress' | 'completed' | 'needs_revision';

export interface AdvisorSummary {
  id: number;
  employeeId: string;
  name: string;
  batchName: string | null;
  departmentName: string | null;
  trainingStatus: TrainingStatus;
  videoProgress: {
    completed: number;
    total: number;
    percent: number;
    latestLesson: string | null;
    updatedAt: string | null;
  };
  pkt: {
    attempts: number;
    latestScore: number | null;
    latestPassed: boolean | null;
    latestAt: string | null;
  };
  voiceCoach: {
    attempts: number;
    latestScorePercent: number | null;
    latestAt: string | null;
    knowledgeGaps: string[];
  };
}

export interface DashboardOverview {
  summary: {
    totalAdvisors: number;
    notStarted: number;
    inProgress: number;
    completed: number;
    needsRevision: number;
  };
  advisors: AdvisorSummary[];
}

export interface AdvisorDetails {
  advisor: AdvisorSummary;
  lessons: {
    id: number;
    title: string;
    moduleTitle: string;
    status: 'completed' | 'in_progress' | 'not_started';
    progressPct: number;
    updatedAt: string | null;
  }[];
  pktAttempts: {
    id: number;
    score: number;
    correct: number;
    total: number;
    passed: boolean;
    submittedAt: string;
    answers: { questionId: number; selectedOption: string; isCorrect: boolean }[];
  }[];
  voiceAttempts: {
    id: number;
    scenarioTitle: string;
    score: number;
    totalSteps: number;
    completedAt: string;
    stepResults: { question: string; verdict: string; missing: string[] }[];
  }[];
}

export function useTrainerOverview() {
  const { token } = useAuth();
  const [data, setData] = useState<DashboardOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchOverview = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/trainer-dashboard/overview', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || 'Failed to fetch dashboard overview');
      }
      const json = await res.json();
      setData(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load dashboard data.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  return { data, loading, error, refetch: fetchOverview };
}

export function useAdvisorDetails(advisorId: number | null) {
  const { token } = useAuth();
  const [data, setData] = useState<AdvisorDetails | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const requestId = useRef(0);

  useEffect(() => {
    const currentRequest = ++requestId.current;
    if (!token || !advisorId) {
      setData(null);
      setLoading(false);
      setError(null);
      return;
    }
    const controller = new AbortController();
    setData(null);
    setLoading(true);
    setError(null);

    void (async () => {
      try {
        const res = await fetch(`/api/trainer-dashboard/advisors/${advisorId}`, {
          headers: { Authorization: `Bearer ${token}` },
          signal: controller.signal,
        });
        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData.error || 'Failed to fetch advisor details');
        }
        const json = await res.json();
        if (requestId.current === currentRequest) setData(json);
      } catch (err) {
        if (controller.signal.aborted || requestId.current !== currentRequest) return;
        setError(err instanceof Error ? err.message : 'Unable to load advisor details.');
      } finally {
        if (requestId.current === currentRequest) setLoading(false);
      }
    })();

    return () => controller.abort();
  }, [token, advisorId, refreshKey]);

  const refetch = useCallback(() => setRefreshKey((value) => value + 1), []);
  return { data, loading, error, refetch };
}
