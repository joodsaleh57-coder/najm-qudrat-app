# Najm Platform - System Architecture

## Overview

Najm is an adaptive learning platform for Qudrat & Tahsili test preparation. The core learning loop is:

```
Diagnostic Test → Personalized Plan → Adaptive Training → Simulation Exams → Analytics & Insights
```

This document defines the technical architecture for the MVP and outlines the path to scale.

---

## 1. Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────┐
│                         CLIENT (Browser)                            │
│                                                                     │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐              │
│  │  Landing /    │  │  Practice /  │  │  Dashboard / │              │
│  │  Auth Pages   │  │  Test Engine │  │  Analytics   │              │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘              │
│         │                 │                  │                       │
│         └─────────────────┼──────────────────┘                      │
│                           │                                         │
│                    React (Next.js App Router)                       │
│                    Tailwind CSS + RTL                                │
└───────────────────────────┬─────────────────────────────────────────┘
                            │ HTTPS
                            ▼
┌───────────────────────────────────────────────────────────────────────┐
│                      NEXT.JS API LAYER                                │
│                      (Route Handlers + Server Actions)                │
│                                                                       │
│  ┌─────────────┐  ┌──────────────┐  ┌──────────────┐  ┌───────────┐ │
│  │ Auth        │  │ Questions    │  │ Test         │  │ Analytics │ │
│  │ Service     │  │ Service      │  │ Service      │  │ Service   │ │
│  └──────┬──────┘  └──────┬───────┘  └──────┬───────┘  └─────┬─────┘ │
│         │                │                  │                │       │
│         │         ┌──────┴──────┐           │                │       │
│         │         │ Recommend.  │           │                │       │
│         │         │ Engine      │           │                │       │
│         │         └──────┬──────┘           │                │       │
│         │                │                  │                │       │
│  ┌──────┴────────────────┴──────────────────┴────────────────┴─────┐ │
│  │                    Data Access Layer (DAL)                       │ │
│  │                    Drizzle ORM + Type-safe queries               │ │
│  └─────────────────────────┬───────────────────────────────────────┘ │
└─────────────────────────────┬───────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────────┐
│                        DATA STORES                                   │
│                                                                      │
│  ┌──────────────────┐  ┌──────────────────┐  ┌───────────────────┐  │
│  │   PostgreSQL      │  │   Redis          │  │   Blob Storage   │  │
│  │   (Neon / Supabase│  │   (Upstash)      │  │   (Vercel Blob)  │  │
│  │    serverless)    │  │                  │  │                   │  │
│  │   - Users         │  │   - Sessions     │  │   - Question      │  │
│  │   - Questions     │  │   - Rate limits  │  │     images        │  │
│  │   - Tests         │  │   - Leaderboard  │  │   - User uploads  │  │
│  │   - Progress      │  │     cache        │  │                   │  │
│  │   - Plans         │  │                  │  │                   │  │
│  └──────────────────┘  └──────────────────┘  └───────────────────┘  │
└─────────────────────────────────────────────────────────────────────┘
```

---

## 2. Tech Stack Decisions

| Layer | Choice | Reasoning |
|-------|--------|-----------|
| **Framework** | Next.js 15 (App Router) | Full-stack in one repo. SSR for SEO, API routes for backend, Server Components for performance. Vercel-native deployment. |
| **Language** | TypeScript (strict) | End-to-end type safety. Shared types between client and server. Catches bugs at compile time. |
| **Styling** | Tailwind CSS | Utility-first works well with RTL (`dir="rtl"` auto-flips). Fast iteration. Small bundle with purging. |
| **Database** | PostgreSQL (Neon serverless) | Relational data fits our domain (users, questions, test sessions). Neon gives serverless scaling with zero cold-start. |
| **ORM** | Drizzle ORM | Type-safe, lightweight, SQL-like syntax. Better DX than Prisma for complex queries. Edge-compatible. |
| **Auth** | NextAuth.js v5 (Auth.js) | Built for Next.js. Supports email/password + OAuth. Session management built-in. |
| **Cache** | Upstash Redis | Serverless Redis for session caching, rate limiting, leaderboard. Pay-per-request. |
| **Deployment** | Vercel | Native Next.js support. Edge functions. Preview deployments. Analytics built-in. |
| **Testing** | Vitest + Testing Library | Fast, ESM-native testing. Compatible with React Server Components. |

### Why NOT a separate backend?

For MVP, Next.js API routes + Server Actions give us everything we need without the overhead of a separate Express/FastAPI service. When we need to scale specific services independently (e.g., the recommendation engine), we can extract them into microservices later.

---

## 3. Database Schema (High-Level)

### Entity Relationship Diagram

```
┌──────────────┐     ┌──────────────────┐     ┌──────────────────┐
│    users     │     │  study_plans     │     │   questions      │
├──────────────┤     ├──────────────────┤     ├──────────────────┤
│ id (PK)      │────<│ id (PK)          │     │ id (PK)          │
│ email        │     │ user_id (FK)     │     │ section          │
│ name         │     │ target_score     │     │ topic            │
│ password_hash│     │ current_level    │     │ subtopic         │
│ avatar_url   │     │ weekly_hours     │     │ difficulty (1-4) │
│ role         │     │ start_date       │     │ text             │
│ created_at   │     │ end_date         │     │ options (jsonb)  │
│ updated_at   │     │ status           │     │ correct_answer   │
└──────────────┘     └──────────────────┘     │ explanation      │
       │                                       │ image_url        │
       │                                       │ tags (text[])    │
       │                                       │ created_at       │
       │                                       └──────────────────┘
       │                                              │
       │         ┌──────────────────┐                 │
       │         │  test_sessions   │                 │
       │         ├──────────────────┤                 │
       └────────<│ id (PK)          │                 │
                 │ user_id (FK)     │                 │
                 │ type             │  (diagnostic/   │
                 │ section          │   practice/     │
                 │ time_limit_sec   │   simulation)   │
                 │ started_at       │                 │
                 │ completed_at     │                 │
                 │ score            │                 │
                 └────────┬─────────┘                 │
                          │                           │
                          │    ┌──────────────────┐   │
                          │    │  answers         │   │
                          │    ├──────────────────┤   │
                          └───<│ id (PK)          │>──┘
                               │ session_id (FK)  │
                               │ question_id (FK) │
                               │ selected_option  │
                               │ is_correct       │
                               │ time_spent_sec   │
                               │ answered_at      │
                               └──────────────────┘

       ┌──────────────────┐     ┌──────────────────────┐
       │  user_progress   │     │  topic_mastery       │
       ├──────────────────┤     ├──────────────────────┤
       │ id (PK)          │     │ id (PK)              │
       │ user_id (FK)     │     │ user_id (FK)         │
       │ total_questions  │     │ topic                │
       │ correct_answers  │     │ subtopic             │
       │ verbal_score     │     │ mastery_level (0-1)  │
       │ quant_score      │     │ questions_attempted  │
       │ streak_days      │     │ correct_rate         │
       │ last_active_at   │     │ last_practiced_at    │
       │ updated_at       │     │ updated_at           │
       └──────────────────┘     └──────────────────────┘
```

### Key Design Decisions

- **`options` as JSONB**: Question options are stored as a JSON array. Flexible for different question formats (4-choice, 5-choice, true/false).
- **`tags` as text array**: PostgreSQL native array for efficient tag-based filtering.
- **`topic_mastery` table**: Separate from user_progress to enable fine-grained recommendation. Each row tracks mastery for a specific topic/subtopic combination.
- **`time_spent_sec` in answers**: Critical for the recommendation engine -- slow correct answers may indicate weak understanding.
- **Soft deletes not used in MVP**: Simplicity over completeness. Can add `deleted_at` columns later.

---

## 4. Auth System

### Architecture

```
┌──────────────┐    ┌──────────────────┐    ┌──────────────┐
│   Client     │───>│  NextAuth.js v5  │───>│  PostgreSQL  │
│   (Browser)  │<───│  (Auth.js)       │<───│  (users tbl) │
└──────────────┘    └────────┬─────────┘    └──────────────┘
                             │
                    ┌────────┴─────────┐
                    │  Session Store   │
                    │  (JWT / DB)      │
                    └──────────────────┘
```

### Strategy

| Feature | Approach |
|---------|----------|
| **Primary auth** | Email + password (most Saudi users prefer this) |
| **OAuth** | Google (Phase 2) - many students have Google accounts |
| **Session** | JWT stored in httpOnly cookie (stateless, Edge-compatible) |
| **Password** | bcrypt hashing, minimum 8 chars |
| **Email verification** | Required before first test (Resend for emails) |
| **Rate limiting** | Upstash Redis: 5 login attempts per 15 min per IP |
| **RBAC** | Two roles: `student` (default), `admin` (content management) |

### Auth Flow

```
1. Sign Up → validate email format → hash password → create user → send verification email
2. Verify Email → mark user as verified → redirect to diagnostic
3. Sign In → validate credentials → issue JWT → set cookie
4. Protected Routes → middleware checks JWT → redirect if invalid
5. Sign Out → clear cookie → redirect to home
```

### Middleware Pattern

```typescript
// middleware.ts - runs on Edge
const publicRoutes = ['/', '/auth/signin', '/auth/signup', '/auth/verify'];
const authRoutes = ['/auth/signin', '/auth/signup'];

// If authenticated user hits auth routes → redirect to /dashboard
// If unauthenticated user hits protected routes → redirect to /auth/signin
```

---

## 5. Recommendation Engine (V1 - Simple)

### Philosophy

Start with a rule-based system that works. ML can come later when we have data.

### Algorithm: Weighted Topic Selection

```
For each topic T the user has attempted:
  1. Calculate mastery_score = correct_rate * recency_weight * speed_factor
  2. Calculate priority = (1 - mastery_score) * topic_weight

  Where:
    - correct_rate = correct / attempted (0 to 1)
    - recency_weight = decay factor based on days since last practice (1.0 to 0.5)
    - speed_factor = penalty if avg time > expected time (0.7 to 1.0)
    - topic_weight = importance of topic in actual Qudrat exam (from config)

  3. Select next question:
     - 60% from highest-priority (weakest) topics
     - 25% from medium-priority topics
     - 15% from mastered topics (retention reinforcement)

  4. Difficulty selection:
     - If mastery < 0.3 → Easy (level 1)
     - If mastery 0.3-0.6 → Medium (level 2)
     - If mastery 0.6-0.8 → Hard (level 3)
     - If mastery > 0.8 → Expert (level 4)
```

### Data Flow

```
┌──────────┐    ┌───────────────┐    ┌──────────────┐    ┌─────────────┐
│  Answer   │───>│  Update       │───>│  Recalculate │───>│  Select     │
│  Submitted│    │  topic_mastery│    │  priorities  │    │  Next Q     │
└──────────┘    └───────────────┘    └──────────────┘    └─────────────┘
```

### Study Plan Generation

After the diagnostic test:

```
1. Score each topic from diagnostic results
2. Identify weak topics (mastery < 0.5)
3. Estimate hours needed per topic based on gap
4. Distribute across user's available weekly hours
5. Generate week-by-week plan with daily targets
6. Re-calibrate plan after every simulation exam
```

---

## 6. API Design

### Route Structure

```
/api/auth/
  POST   /signup          → Create account
  POST   /signin          → Authenticate
  POST   /signout         → Clear session
  GET    /session         → Current user info

/api/questions/
  GET    /                → List questions (filtered, paginated)
  GET    /:id             → Single question with explanation
  POST   /                → Create question (admin)
  PUT    /:id             → Update question (admin)
  DELETE /:id             → Delete question (admin)

/api/tests/
  POST   /start           → Begin a test session
  POST   /:id/answer      → Submit an answer
  POST   /:id/complete    → Finish test, calculate score
  GET    /:id/results     → Get test results with analysis
  GET    /history         → User's test history

/api/recommendations/
  GET    /next-question   → Get next recommended question
  GET    /study-plan      → Get/generate study plan
  PUT    /study-plan      → Update plan preferences

/api/progress/
  GET    /summary         → Overall progress summary
  GET    /topics          → Per-topic mastery breakdown
  GET    /streak          → Current streak info
  GET    /analytics       → Detailed analytics (charts data)
```

### Server Actions (for forms/mutations)

```
actions/
  auth.ts        → signUp(), signIn(), signOut()
  tests.ts       → startTest(), submitAnswer(), completeTest()
  questions.ts   → createQuestion(), updateQuestion()
  plans.ts       → updateStudyPlan()
```

---

## 7. Frontend Architecture

### Page Structure

```
app/
├── (marketing)/              # Public pages (no auth required)
│   ├── page.tsx              # Landing page
│   ├── about/page.tsx        # About
│   └── layout.tsx            # Marketing layout (different nav)
│
├── (auth)/                   # Auth pages
│   ├── signin/page.tsx
│   ├── signup/page.tsx
│   └── verify/page.tsx
│
├── (app)/                    # Protected app (requires auth)
│   ├── layout.tsx            # App layout (sidebar + topbar)
│   ├── dashboard/page.tsx    # Main dashboard after login
│   ├── diagnostic/           # Diagnostic test flow
│   │   ├── page.tsx          # Start diagnostic
│   │   └── [id]/page.tsx     # Active diagnostic
│   ├── practice/
│   │   ├── page.tsx          # Topic selection
│   │   └── session/[id]/     # Active practice session
│   ├── tests/
│   │   ├── page.tsx          # Available simulation tests
│   │   └── [id]/
│   │       ├── page.tsx      # Active test
│   │       └── results/      # Test results
│   ├── progress/
│   │   └── page.tsx          # Analytics dashboard
│   └── plan/
│       └── page.tsx          # Study plan view
│
├── admin/                    # Admin panel (role-gated)
│   ├── layout.tsx
│   ├── questions/page.tsx    # Question CRUD
│   └── analytics/page.tsx    # Platform analytics
│
└── api/                      # API route handlers
    ├── auth/[...nextauth]/
    ├── questions/
    ├── tests/
    ├── recommendations/
    └── progress/
```

### Component Architecture

```
components/
├── ui/                       # Design system primitives
│   ├── button.tsx
│   ├── card.tsx
│   ├── input.tsx
│   ├── select.tsx
│   ├── dialog.tsx
│   ├── progress-bar.tsx
│   ├── badge.tsx
│   └── skeleton.tsx
│
├── layout/                   # Layout components
│   ├── header.tsx
│   ├── footer.tsx
│   ├── sidebar.tsx
│   └── app-shell.tsx
│
├── test/                     # Test-taking components
│   ├── question-card.tsx
│   ├── option-list.tsx
│   ├── timer.tsx
│   ├── progress-indicator.tsx
│   └── results-summary.tsx
│
├── dashboard/                # Dashboard widgets
│   ├── stats-cards.tsx
│   ├── mastery-chart.tsx
│   ├── streak-tracker.tsx
│   └── recent-activity.tsx
│
└── shared/                   # Cross-cutting components
    ├── loading-state.tsx
    ├── error-boundary.tsx
    ├── rtl-provider.tsx
    └── theme-provider.tsx
```

---

## 8. Full Folder Structure

```
najm-qudrat-app/
├── docs/
│   └── architecture/
│       └── SYSTEM_ARCHITECTURE.md    # This file
│
├── src/
│   ├── app/                          # Next.js App Router
│   │   ├── (marketing)/
│   │   ├── (auth)/
│   │   ├── (app)/
│   │   ├── admin/
│   │   ├── api/
│   │   ├── layout.tsx
│   │   ├── globals.css
│   │   └── not-found.tsx
│   │
│   ├── components/                   # React components
│   │   ├── ui/
│   │   ├── layout/
│   │   ├── test/
│   │   ├── dashboard/
│   │   └── shared/
│   │
│   ├── lib/                          # Core library code
│   │   ├── utils.ts                  # Utility functions
│   │   ├── constants.ts              # App constants
│   │   ├── validations.ts            # Zod schemas
│   │   └── errors.ts                 # Error classes
│   │
│   ├── server/                       # Server-only code
│   │   ├── db/
│   │   │   ├── index.ts              # DB connection
│   │   │   ├── schema.ts             # Drizzle schema
│   │   │   └── migrations/           # SQL migrations
│   │   ├── services/
│   │   │   ├── auth.service.ts
│   │   │   ├── question.service.ts
│   │   │   ├── test.service.ts
│   │   │   ├── progress.service.ts
│   │   │   └── recommendation.service.ts
│   │   ├── actions/                  # Server Actions
│   │   │   ├── auth.ts
│   │   │   ├── tests.ts
│   │   │   └── questions.ts
│   │   └── auth/
│   │       ├── config.ts             # NextAuth config
│   │       └── middleware.ts          # Auth middleware
│   │
│   ├── hooks/                        # Custom React hooks
│   │   ├── use-timer.ts
│   │   ├── use-test-session.ts
│   │   └── use-progress.ts
│   │
│   └── types/                        # TypeScript types
│       ├── index.ts                  # Domain types
│       ├── api.ts                    # API request/response types
│       └── database.ts               # DB model types (generated)
│
├── tests/                            # Test files
│   ├── unit/
│   ├── integration/
│   └── e2e/
│
├── public/                           # Static assets
│   ├── icons/
│   └── images/
│
├── drizzle.config.ts                 # Drizzle ORM config
├── middleware.ts                      # Next.js Edge middleware
├── next.config.ts
├── tailwind.config.ts
├── tsconfig.json
├── package.json
└── README.md
```

---

## 9. Scalability Considerations

### Phase 1 (MVP) - Current Architecture
- Monolithic Next.js app on Vercel
- Neon serverless PostgreSQL (auto-scales reads)
- Upstash Redis for caching
- Good for: 0 to ~10,000 users

### Phase 2 - Growth
- Add connection pooling (Neon built-in)
- CDN caching for static question content
- Background jobs via Vercel Cron or Inngest for:
  - Study plan recalculation
  - Analytics aggregation
  - Email notifications
- Good for: 10,000 to ~100,000 users

### Phase 3 - Scale
- Extract recommendation engine into separate service (Python/FastAPI if ML needed)
- Read replicas for analytics queries
- Question content served from edge cache
- WebSocket support for real-time test collaboration
- Good for: 100,000+ users

### Performance Targets (MVP)
| Metric | Target |
|--------|--------|
| Landing page LCP | < 1.5s |
| API response (p95) | < 200ms |
| Test question load | < 100ms |
| Build time | < 60s |
| Bundle size (shared) | < 120 kB |

### Caching Strategy
```
Static pages     → ISR (revalidate: 3600)      # Landing, about
Question bank    → Redis (TTL: 1 hour)          # Rarely changes
User progress    → Redis (TTL: 5 min)           # Frequently read
Test sessions    → No cache (real-time)          # Must be fresh
Recommendations  → Redis (TTL: 30 sec)          # Per-user, short TTL
```

---

## 10. MVP Scope (Phase 1 Implementation)

### In Scope
- [x] Project foundation (Next.js, TypeScript, Tailwind, RTL)
- [ ] Auth (email/password signup + signin)
- [ ] Diagnostic test (30 questions, mixed verbal + quantitative)
- [ ] Practice mode (select topic, answer questions, see explanations)
- [ ] Basic recommendation (weak-topic-first selection)
- [ ] Progress dashboard (scores, streak, topic mastery chart)
- [ ] Question bank (50-100 seed questions per section)
- [ ] Mobile-responsive design

### Out of Scope (Phase 2+)
- OAuth providers
- Full simulation exams with timing
- Study plan generation
- Admin panel
- Leaderboard
- Push notifications
- Dark mode
- Multi-language (English UI)
