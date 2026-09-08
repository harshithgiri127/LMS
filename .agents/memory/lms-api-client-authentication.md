---
name: LMS API client authentication
description: Supplying browser JWTs to generated LMS API queries.
---

When a generated React API hook calls a protected LMS endpoint, pass the current LMS JWT as an `Authorization: Bearer …` header through that hook's request option.

**Why:** The LMS uses a browser-local JWT session, while the generated client does not automatically derive that session for protected requests. Missing headers can leave pages in an error or loading state even after a successful login.

**How to apply:** For a protected generated query, obtain the token from the LMS auth provider and pass its bearer header in the generated hook's request configuration. Keep route-level protection as a separate safeguard.