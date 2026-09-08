import { Router } from "express";
import { requireAuth, requireRole, type AuthRequest } from "../middlewares/auth";
import {
  getTeamOverview,
  getAdvisorJourney,
  type AdvisorSummary,
} from "./trainer-dashboard";

const router = Router();
const ADMIN_ROLES = ["admin", "super_admin"];

const STALE_DAYS = 7;

type CompletionBand = {
  key: string;
  label: string;
  count: number;
};

type AttentionReason = "needs_revision" | "not_started" | "stalled" | "low_pkt_score" | "no_pkt_attempt";

type AttentionItem = {
  advisorId: number;
  name: string;
  employeeId: string;
  departmentName: string | null;
  reasons: AttentionReason[];
  videoPercent: number;
  pktScore: number | null;
  lastActivityAt: string | null;
};

function lastActivity(advisor: AdvisorSummary): Date | null {
  const dates = [advisor.videoProgress.updatedAt, advisor.pkt.latestAt, advisor.voiceCoach.latestAt]
    .map((value) => (value ? new Date(value) : null))
    .filter((value): value is Date => value !== null && !Number.isNaN(value.getTime()));
  if (dates.length === 0) return null;
  return new Date(Math.max(...dates.map((d) => d.getTime())));
}

function bandKey(percent: number, hasAnyActivity: boolean): string {
  if (!hasAnyActivity && percent === 0) return "not_started";
  if (percent === 0) return "0";
  if (percent < 25) return "1-24";
  if (percent < 50) return "25-49";
  if (percent < 75) return "50-74";
  if (percent < 100) return "75-99";
  return "100";
}

router.get(
  "/admin-progress/overview",
  requireAuth,
  requireRole(...ADMIN_ROLES),
  async (req: AuthRequest, res): Promise<void> => {
    try {
      const { summary, advisors } = await getTeamOverview(req.employee!);
      const now = Date.now();
      const staleCutoff = now - STALE_DAYS * 24 * 60 * 60 * 1000;

      const bands: CompletionBand[] = [
        { key: "not_started", label: "Not started", count: 0 },
        { key: "0", label: "0% videos", count: 0 },
        { key: "1-24", label: "1–24%", count: 0 },
        { key: "25-49", label: "25–49%", count: 0 },
        { key: "50-74", label: "50–74%", count: 0 },
        { key: "75-99", label: "75–99%", count: 0 },
        { key: "100", label: "100%", count: 0 },
      ];
      const bandByKey = new Map(bands.map((band) => [band.key, band]));

      const attention: AttentionItem[] = [];
      const departments = new Map<string, { name: string; advisors: number; avgVideoPercent: number; pktAttended: number; totalVideoPercent: number }>();

      let pktAttended = 0;
      let pktScoreSum = 0;
      let pktScoreCount = 0;
      let voiceActive = 0;

      for (const advisor of advisors) {
        const activityAt = lastActivity(advisor);
        const hasAnyActivity =
          advisor.videoProgress.completed > 0 || advisor.pkt.attempts > 0 || advisor.voiceCoach.attempts > 0;

        bandByKey.get(bandKey(advisor.videoProgress.percent, hasAnyActivity))!.count += 1;

        if (advisor.pkt.attempts > 0) {
          pktAttended += 1;
          if (advisor.pkt.latestScore !== null) {
            pktScoreSum += advisor.pkt.latestScore;
            pktScoreCount += 1;
          }
        }
        if (advisor.voiceCoach.attempts > 0) voiceActive += 1;

        const deptName = advisor.departmentName ?? "Unassigned";
        const dept = departments.get(deptName) ?? { name: deptName, advisors: 0, avgVideoPercent: 0, pktAttended: 0, totalVideoPercent: 0 };
        dept.advisors += 1;
        dept.totalVideoPercent += advisor.videoProgress.percent;
        if (advisor.pkt.attempts > 0) dept.pktAttended += 1;
        departments.set(deptName, dept);

        const reasons: AttentionReason[] = [];
        if (advisor.trainingStatus === "needs_revision") reasons.push("needs_revision");
        if (advisor.trainingStatus === "not_started") reasons.push("not_started");
        if (hasAnyActivity && activityAt && activityAt.getTime() < staleCutoff && advisor.videoProgress.percent < 100) {
          reasons.push("stalled");
        }
        if (advisor.pkt.latestScore !== null && advisor.pkt.latestScore < 50) reasons.push("low_pkt_score");
        if (advisor.pkt.attempts === 0 && advisor.videoProgress.percent >= 50) reasons.push("no_pkt_attempt");

        if (reasons.length > 0) {
          attention.push({
            advisorId: advisor.id,
            name: advisor.name,
            employeeId: advisor.employeeId,
            departmentName: advisor.departmentName,
            reasons,
            videoPercent: advisor.videoProgress.percent,
            pktScore: advisor.pkt.latestScore,
            lastActivityAt: activityAt ? activityAt.toISOString() : null,
          });
        }
      }

      attention.sort((a, b) => b.reasons.length - a.reasons.length || a.videoPercent - b.videoPercent);

      res.json({
        summary,
        completionBands: bands,
        pkt: {
          attended: pktAttended,
          notAttended: advisors.length - pktAttended,
          averageScore: pktScoreCount > 0 ? Math.round(pktScoreSum / pktScoreCount) : null,
        },
        voiceCoach: {
          active: voiceActive,
          inactive: advisors.length - voiceActive,
        },
        attention: attention.slice(0, 50),
        departments: [...departments.values()]
          .map(({ totalVideoPercent, ...dept }) => ({
            ...dept,
            avgVideoPercent: dept.advisors > 0 ? Math.round(totalVideoPercent / dept.advisors) : 0,
          }))
          .sort((a, b) => b.advisors - a.advisors),
        advisors: advisors.map((advisor) => ({
          ...advisor,
          lastActivityAt: lastActivity(advisor)?.toISOString() ?? null,
        })),
      });
    } catch (err) {
      req.log.error({ err }, "admin progress overview error");
      res.status(500).json({ error: "Unable to load admin progress data." });
    }
  },
);

router.get(
  "/admin-progress/advisors/:advisorId",
  requireAuth,
  requireRole(...ADMIN_ROLES),
  async (req: AuthRequest, res): Promise<void> => {
    try {
      const advisorId = Number(req.params.advisorId);
      if (!Number.isInteger(advisorId) || advisorId <= 0) {
        res.status(400).json({ error: "Invalid advisor ID." });
        return;
      }
      const journey = await getAdvisorJourney(req.employee!, advisorId);
      if (!journey) {
        res.status(404).json({ error: "Advisor not found." });
        return;
      }
      res.json(journey);
    } catch (err) {
      req.log.error({ err }, "admin progress advisor detail error");
      res.status(500).json({ error: "Unable to load advisor details." });
    }
  },
);

export default router;
