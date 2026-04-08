# Najm Database Schema

## Overview

PostgreSQL database with 7 tables designed for the MVP. Optimized for:
- Fast question retrieval by section/topic/difficulty
- Efficient per-user analytics queries
- Future extensibility without migrations breaking changes

## Entity Relationship Diagram

```
                    ┌──────────────┐
                    │    users     │
                    ├──────────────┤
                    │ PK id        │
                    │    email     │
                    │    name      │
                    │    password  │
                    │    role      │
                    │    created_at│
                    │    updated_at│
                    └──────┬───────┘
                           │
           ┌───────────────┼───────────────┬──────────────────┐
           │               │               │                  │
           ▼               ▼               ▼                  ▼
  ┌──────────────┐ ┌──────────────┐ ┌──────────────┐ ┌──────────────┐
  │test_sessions │ │user_progress │ │topic_mastery │ │ study_plans  │
  ├──────────────┤ ├──────────────┤ ├──────────────┤ ├──────────────┤
  │ PK id        │ │ PK id        │ │ PK id        │ │ PK id        │
  │ FK user_id   │ │ FK user_id   │ │ FK user_id   │ │ FK user_id   │
  │    type      │ │    overall   │ │ FK skill_id  │ │    target    │
  │    section   │ │    verbal    │ │    mastery   │ │    status    │
  │    score     │ │    quant     │ │    attempted │ │    start_date│
  │    started_at│ │    streak    │ │    correct   │ │    end_date  │
  │    done_at   │ │    updated_at│ │    updated_at│ │    created_at│
  └──────┬───────┘ └──────────────┘ └──────┬───────┘ └──────────────┘
         │                                 │
         │                                 │
         ▼                                 │
  ┌──────────────┐                         │
  │   answers    │                         │
  ├──────────────┤     ┌──────────────┐    │
  │ PK id        │     │   skills     │    │
  │ FK session_id│     ├──────────────┤    │
  │ FK question_id────>│ PK id        │<───┘
  │    selected  │     │    name      │
  │    is_correct│     │    name_en   │
  │    time_spent│     │    section   │
  │    answered  │     │    sort_order│
  └──────────────┘     │    created_at│
         │             └──────────────┘
         │                    │
         ▼                    │
  ┌──────────────┐            │
  │  questions   │            │
  ├──────────────┤            │
  │ PK id        │            │
  │ FK skill_id  │────────────┘
  │    section   │
  │    difficulty│
  │    text      │
  │    options   │
  │    correct   │
  │    explain   │
  │    image_url │
  │    active    │
  │    created_at│
  └──────────────┘
```

## Tables

### 1. `users`

Stores registered accounts.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | `uuid` | PK, default gen_random_uuid() | Unique user ID |
| `email` | `varchar(255)` | UNIQUE, NOT NULL | Login email |
| `name` | `varchar(100)` | NOT NULL | Display name |
| `password_hash` | `varchar(255)` | NOT NULL | bcrypt hash |
| `role` | `varchar(20)` | NOT NULL, default 'student' | 'student' or 'admin' |
| `has_completed_diagnostic` | `boolean` | NOT NULL, default false | Gate for new users |
| `created_at` | `timestamp` | NOT NULL, default now() | Registration time |
| `updated_at` | `timestamp` | NOT NULL, default now() | Last profile update |

**Indexes**: `email` (unique)

### 2. `skills`

Lookup table for topics/skills within each Qudrat section. Separating skills into their own table (instead of free-text on questions) gives us referential integrity and makes analytics queries cleaner.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | `uuid` | PK, default gen_random_uuid() | Skill ID |
| `name` | `varchar(100)` | NOT NULL | Arabic name (e.g., "التناظر اللفظي") |
| `name_en` | `varchar(100)` | NOT NULL | English name (e.g., "Analogies") |
| `section` | `varchar(20)` | NOT NULL | 'verbal' or 'quantitative' |
| `description` | `text` | | Optional description |
| `sort_order` | `integer` | NOT NULL, default 0 | Display ordering |
| `created_at` | `timestamp` | NOT NULL, default now() | |

**Indexes**: `section` (for filtering by section)

### 3. `questions`

Question bank. Each question belongs to exactly one skill.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | `uuid` | PK, default gen_random_uuid() | Question ID |
| `skill_id` | `uuid` | FK -> skills.id, NOT NULL | Topic this question tests |
| `section` | `varchar(20)` | NOT NULL | 'verbal' or 'quantitative' (denormalized for fast queries) |
| `difficulty` | `integer` | NOT NULL, CHECK 1-4 | 1=easy, 2=medium, 3=hard, 4=expert |
| `text` | `text` | NOT NULL | Question text (Arabic) |
| `options` | `jsonb` | NOT NULL | Array of 4 option strings |
| `correct_answer` | `integer` | NOT NULL, CHECK 0-3 | Index into options array |
| `explanation` | `text` | | Explanation shown after answering |
| `image_url` | `varchar(500)` | | Optional image (geometry diagrams, etc.) |
| `is_active` | `boolean` | NOT NULL, default true | Soft disable without deleting |
| `created_at` | `timestamp` | NOT NULL, default now() | |
| `updated_at` | `timestamp` | NOT NULL, default now() | |

**Indexes**:
- `skill_id` (FK lookup)
- `(section, difficulty, is_active)` composite (diagnostic question selection)
- `(skill_id, difficulty, is_active)` composite (practice question selection)

**Why `section` is denormalized**: We query questions by section constantly (diagnostic needs 15 verbal + 15 quant). Joining through skills every time adds latency for no benefit. `section` is immutable per question, so denormalization is safe.

### 4. `test_sessions`

Tracks each test or practice session a user takes.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | `uuid` | PK, default gen_random_uuid() | Session ID |
| `user_id` | `uuid` | FK -> users.id, NOT NULL | Who took this test |
| `type` | `varchar(20)` | NOT NULL | 'diagnostic', 'practice', or 'simulation' |
| `section` | `varchar(20)` | | 'verbal', 'quantitative', or 'mixed' |
| `skill_id` | `uuid` | FK -> skills.id | If practice is topic-specific |
| `total_questions` | `integer` | NOT NULL, default 0 | Question count |
| `correct_answers` | `integer` | NOT NULL, default 0 | Correct count |
| `score` | `numeric(5,2)` | | Percentage score (0-100) |
| `started_at` | `timestamp` | NOT NULL, default now() | When test began |
| `completed_at` | `timestamp` | | When test was submitted (null = in progress) |

**Indexes**:
- `user_id` (user's test history)
- `(user_id, type)` composite (find user's diagnostic)
- `completed_at` (ordering)

### 5. `answers`

Individual answer records. One row per question per session. This is the core analytics table.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | `uuid` | PK, default gen_random_uuid() | Answer ID |
| `session_id` | `uuid` | FK -> test_sessions.id, NOT NULL | Which session |
| `question_id` | `uuid` | FK -> questions.id, NOT NULL | Which question |
| `selected_option` | `integer` | NOT NULL, CHECK 0-3 | User's chosen option index |
| `is_correct` | `boolean` | NOT NULL | Pre-computed for fast analytics |
| `time_spent_sec` | `integer` | | Seconds spent on this question |
| `answered_at` | `timestamp` | NOT NULL, default now() | When answered |

**Indexes**:
- `session_id` (load all answers for a session)
- `(question_id, is_correct)` (question difficulty analytics)
- `answered_at` (time-series analytics)

**Why `is_correct` is stored**: Computing correctness requires joining to questions and comparing. Storing it as a boolean makes all analytics queries (correct rate, mastery calculation, etc.) simple aggregations without joins.

### 6. `user_progress`

Aggregated progress snapshot per user. Updated after each session completes. One row per user.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | `uuid` | PK, default gen_random_uuid() | |
| `user_id` | `uuid` | FK -> users.id, UNIQUE, NOT NULL | One row per user |
| `overall_score` | `numeric(5,2)` | | Latest overall score |
| `verbal_score` | `numeric(5,2)` | | Latest verbal score |
| `quant_score` | `numeric(5,2)` | | Latest quantitative score |
| `total_questions` | `integer` | NOT NULL, default 0 | Lifetime total |
| `total_correct` | `integer` | NOT NULL, default 0 | Lifetime correct |
| `streak_days` | `integer` | NOT NULL, default 0 | Consecutive days active |
| `last_active_at` | `timestamp` | | Last activity time |
| `updated_at` | `timestamp` | NOT NULL, default now() | |

**Indexes**: `user_id` (unique)

**Why a separate table**: Dashboard loads this one row instead of aggregating across thousands of answer rows. Keeps dashboard queries O(1).

### 7. `topic_mastery`

Per-user, per-skill mastery tracking. This powers the recommendation engine and the topic breakdown report.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | `uuid` | PK, default gen_random_uuid() | |
| `user_id` | `uuid` | FK -> users.id, NOT NULL | |
| `skill_id` | `uuid` | FK -> skills.id, NOT NULL | |
| `mastery_level` | `numeric(4,3)` | NOT NULL, default 0 | 0.000 to 1.000 |
| `questions_attempted` | `integer` | NOT NULL, default 0 | Total attempts for this skill |
| `questions_correct` | `integer` | NOT NULL, default 0 | Correct for this skill |
| `avg_time_sec` | `numeric(6,1)` | | Average time per question |
| `last_practiced_at` | `timestamp` | | Last time user practiced this skill |
| `updated_at` | `timestamp` | NOT NULL, default now() | |

**Indexes**:
- `(user_id, skill_id)` UNIQUE composite (one row per user per skill)
- `(user_id, mastery_level)` (find weakest topics for a user)

**Mastery calculation**:
```
mastery_level = (questions_correct / questions_attempted) * recency_factor
where recency_factor = max(0.5, 1.0 - (days_since_last_practice * 0.02))
```

---

## Relationships Summary

```
users (1) ──── (N) test_sessions
users (1) ──── (1) user_progress
users (1) ──── (N) topic_mastery
users (1) ──── (N) study_plans

skills (1) ──── (N) questions
skills (1) ──── (N) topic_mastery
skills (1) ──── (N) test_sessions (optional, for topic-specific practice)

test_sessions (1) ──── (N) answers
questions (1) ──── (N) answers
```

## Analytics-Ready Design

The schema is designed so future analytics can be built without schema changes:

| Analytics Need | Query Pattern |
|---------------|---------------|
| User's weakest topics | `SELECT * FROM topic_mastery WHERE user_id = ? ORDER BY mastery_level ASC LIMIT 5` |
| Question difficulty calibration | `SELECT question_id, AVG(is_correct::int) FROM answers GROUP BY question_id` |
| User retention (streak) | `SELECT streak_days FROM user_progress WHERE user_id = ?` |
| Time-series progress | `SELECT date_trunc('week', completed_at), AVG(score) FROM test_sessions WHERE user_id = ? GROUP BY 1` |
| Topic-level trends | `SELECT answered_at::date, AVG(is_correct::int) FROM answers JOIN questions ON ... WHERE skill_id = ? GROUP BY 1` |
| Platform-wide stats | `SELECT AVG(overall_score), COUNT(*) FROM user_progress` |

## Migration Strategy

Using Drizzle ORM with `drizzle-kit` for migrations:
- Schema defined in TypeScript (`src/server/db/schema.ts`)
- Migrations auto-generated via `drizzle-kit generate`
- Applied via `drizzle-kit migrate`
- All migrations stored in `src/server/db/migrations/`
