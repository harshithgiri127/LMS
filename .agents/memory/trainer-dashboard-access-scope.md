---
name: Trainer dashboard access scope
description: Reviewer visibility rules for the trainer monitoring dashboard.
---

## Rule
Trainers may view only advisors explicitly assigned through `trainer_id`. Managers may view advisors in their own department; managers without a department see no advisor roster. Admin and super-admin roles may view all advisors.

**Why:** Training progress, blind PKT outcomes, and Voice Coach gaps are sensitive performance information. A reviewer role alone is insufficient unless it is also scoped to the reviewer’s responsible team.

**How to apply:** Any new trainer dashboard summary, advisor drill-down, export, or related analytics endpoint must apply the same reviewer scope before selecting an advisor and before returning their detailed learning data.