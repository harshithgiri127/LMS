---
name: CX login deployment bootstrap
description: How fixed CX credentials remain available in production when deployment databases begin without development records.
---

Approved CX login accounts must be provisioned from one-way password hashes when the API starts if their employee IDs are absent. Provisioning must never overwrite an existing employee's name, role, or password hash.

**Why:** Production databases can begin without development account data even when the schema is present, leaving exported CX credentials unable to authenticate.

**How to apply:** Keep the bootstrap idempotent and limited to the approved credential list. Verify successful and failed sign-in paths after any authentication or deployment change, then publish for the production database to receive the fix.