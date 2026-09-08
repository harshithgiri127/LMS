---
name: Snapdeal LMS Architecture
description: Phase 1+2 complete — auth, DB schema, all API routes, design system, and UI shell built. Dashboard, attendance, streak, leaderboard, progressive video locking, and Practice with AI all added.
---

## Auth
- Custom JWT (no Clerk/Replit Auth)
- POST /auth/login: scrypt hashed passwords, 15 CX seeded users
- Login records attendance for today automatically (onConflictDoNothing)
- /auth/me returns employee object with name, role, batchName, joiningDate

## DB Schema Tables
- employees: id, employeeId (CX-XXXXX), name, role, email, phone, passwordHash, departmentId, batchName, joiningDate
- attendance: id, employee_id, date (YYYY-MM-DD) — unique(employee_id, date)
- lesson_progress, pkt_sessions, ai_chats, notifications, certificates, etc.

## API Routes
- POST /auth/login — login + auto attendance checkin
- GET /auth/me — current employee
- POST /attendance/checkin — mark today attended (idempotent)
- GET /attendance/streak — { currentStreak, lastSeven: [{date, label, present}] }
- GET /attendance/batch — { percentage, daysPresent, totalDays, batchName }
- GET /leaderboard — ranked list by overallScore
- PATCH /profile/name — update employee display name

## Frontend Pages
- /login: CX User ID + password login, no OTP
- /dashboard: Welcome banner (shows name), streak card, batch attendance circular, leaderboard, quick actions
- /videos: Progressive locking (each video unlocks after previous completed), localStorage for completion state
- /ai-coach: Practice with AI — 4 scenario-based customer simulations from training data
- /profile: Shows user details, editable display name (pencil icon)
- /pkt, /achievements, /certifications, /notifications: shells

## Key Decisions
- Progressive video locking stored in localStorage (lms_completed_video_ids)
- Video completion: when VideoPlayerModal closes via onComplete prop
- Names assigned in DB employees.name field; users can self-edit via /profile
- Attendance tracked on every login (server-side, idempotent)
- Practice with AI is client-side only (no LLM API needed) — scenario-based MCQ
- DB dist must be rebuilt (tsc in lib/db) when schema changes

**Why:** Keeping auth simple, no external auth provider. Progressive locking motivates learners. Client-side practice avoids AI API cost.
