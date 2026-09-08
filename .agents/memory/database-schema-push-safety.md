---
name: Database schema push safety
description: Safely applying schema changes when Drizzle detects analytics tables created outside the declarative schema.
---

When `drizzle-kit push` proposes dropping an analytics table that is not represented in the declarative schema, do not use the force option to apply an otherwise unrelated change.

**Why:** The analytics records are user data, and a force push would silently discard them just to reconcile schema drift.

**How to apply:** Review push prompts before confirming. Apply narrowly scoped, data-preserving DDL for the intended change, or add the analytics table to the schema before relying on a future full schema push.