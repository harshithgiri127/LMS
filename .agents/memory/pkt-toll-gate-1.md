---
name: PKT Toll Gate 1
description: Architecture decisions for the Snapdeal CX PKT Toll Gate 1 blind-submission assessment
---

## Rule
PKT Toll Gate 1 keeps its answers and pass/fail outcome blind. Advisors may view their own latest total percentage score and the name they entered on their latest submission in Achievements, but never answer correctness or pass/fail.

**Why:** Learners need a clear, personal completion record, while answer-level feedback and pass/fail remain reviewer-controlled to preserve assessment integrity.

**How to apply:**
- `/api/toll-gate/1/submit` returns only `{ ok: true, message }` — never returns `score`, `correct`, `isCorrect`, or `passed`.
- `/api/toll-gate/1/questions` returns shuffled questions with shuffled options — no `correctIndex` field.
- The learner's own status response may return only their latest submitted name and latest total score for the Achievements view; it must not reveal correct answers or pass/fail.
- `/api/toll-gate/1/results` is gated to trainer/admin roles only.
- Results stored in `toll_gate_submissions` table (created via raw SQL on first use; no drizzle migration needed).

## Question source
15 questions with answer key live in `artifacts/api-server/src/routes/toll-gate.ts` → `TOLL_GATE_1_QUESTIONS`. Edit there to update the question bank.

## Saarthi iframe
`/ai-coach` uses `AppLayout variant="full"` to give the iframe 100% of remaining screen height. The iframe loads Saarthi's login page (expected — first-time auth). A dismissable amber banner tells advisors to log in with their Snapdeal email; after that, cookies keep them logged in.
