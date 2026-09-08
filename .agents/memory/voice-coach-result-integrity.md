---
name: Voice Coach result integrity
description: Rule for keeping trainer-visible Voice Coach practice results trustworthy.
---

## Rule
Persisted Voice Coach scores and per-step verdicts must be derived by the API from the canonical scenario and evaluator. The browser may submit only the selected scenario identifier and its spoken-answer transcripts.

**Why:** Trainers use the history to identify knowledge gaps. Accepting client-calculated points or verdicts would let an advisor fabricate a practice result and make the report unreliable.

**How to apply:** Validate that the submitted answer set exactly matches the selected canonical scenario, recompute every evaluation on the server, and save the server-derived scenario title, score, and step detail. Refresh advisor history after a successful save so the persisted result is immediately visible.