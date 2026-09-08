import { useState, useCallback, useEffect, useRef } from 'react';
import useAuth from '@/hooks/use-auth';
import type { AdvisorSummary, AdvisorDetails } from '@/hooks/use-trainer-dashboard';

export interface AdminAdvisorSummary extends AdvisorSummary {
  departmentName: string | null;
  lastActivityAt: string | null;
}

export type AttentionReason = 'needs_revision' | 'not_started' | 'stalled' | 'low_pkt_score' | 'no_pkt_attempt';

export interface AdminOverview {
  summary: {
    totalAdvisors: number;
    notStarted: number;
    inProgress: number;
    completed: number;
    needsRevision: number;
  };
  completionBands: { key: string; label: string; count: number }[];
  pkt: { attended: number; notAttended: number; averageScore: number | null };
  voiceCoach: { active: number; inactive: number };
  attention: {
    advisorId: number;
    name: string;
    employeeId: string;
    departmentName: string | null;
    reasons: AttentionReason[];
    videoPercent: number;
    pktScore: number | null;
    lastActivityAt: string | null;
  }[];
  departments: { name: string; advisors: number; avgVideoPercent: number; pktAttended: number }[];
  advisors: AdminAdvisorSummary[];
}

export function useAdminOverview() {
  const { token } = useAuth();
  const [data, setData] = useState<AdminOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchOverview = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/admin-progress/overview', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || 'Failed to load admin progress data');
      }
      setData(await res.json());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load admin progress data.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  return { data, loading, error, refetch: fetchOverview };
}

export function useAdminAdvisorDetails(advisorId: number | null) {
  const { token } = useAuth();
  const [data, setData] = useState<AdvisorDetails | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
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
        const res = await fetch(`/api/admin-progress/advisors/${advisorId}`, {
          headers: { Authorization: `Bearer ${token}` },
          signal: controller.signal,
        });
        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData.error || 'Failed to load advisor details');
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
  }, [token, advisorId]);

  return { data, loading, error };
}
