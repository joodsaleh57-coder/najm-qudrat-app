# Najm MVP Specification

## Scope

This document defines the minimum viable product. Anything not listed here is deferred to post-MVP.

**Included**: Auth, Diagnostic Test, Dashboard, Practice Training, Score Report
**Excluded**: AI recommendations, subscriptions, admin panel, OAuth, dark mode, leaderboard

---

## 1. Feature List

### F1: Authentication
| ID | Feature | Description |
|----|---------|-------------|
| F1.1 | Sign Up | Email + password registration with basic validation |
| F1.2 | Sign In | Email + password login |
| F1.3 | Sign Out | Clear session, redirect to home |
| F1.4 | Protected Routes | Redirect unauthenticated users to sign-in |
| F1.5 | Session Persistence | Stay logged in across browser refreshes (JWT cookie) |

**Not included**: Email verification, password reset, OAuth, profile editing

### F2: Diagnostic Test
| ID | Feature | Description |
|----|---------|-------------|
| F2.1 | Start Diagnostic | Begin a 30-question mixed test (15 verbal + 15 quantitative) |
| F2.2 | Question Display | Show one question at a time with 4 options |
| F2.3 | Answer Selection | Select an answer, move to next question |
| F2.4 | Progress Bar | Show question X of 30 |
| F2.5 | Complete Test | Submit all answers, calculate scores |
| F2.6 | Results Screen | Show overall score, verbal score, quantitative score, per-topic breakdown |
| F2.7 | One-time Gate | New users must complete diagnostic before accessing practice/dashboard |

**Not included**: Timer, question review, retake diagnostic

### F3: Dashboard
| ID | Feature | Description |
|----|---------|-------------|
| F3.1 | Welcome Card | Greeting with user name |
| F3.2 | Score Summary | Overall score, verbal score, quantitative score from latest test |
| F3.3 | Weak Topics | List of 3-5 weakest topics with mastery percentage |
| F3.4 | Practice Stats | Total questions answered, correct rate, current streak |
| F3.5 | Quick Actions | Buttons: "Start Practice", "View Report" |

**Not included**: Charts, activity timeline, study plan

### F4: Practice Training
| ID | Feature | Description |
|----|---------|-------------|
| F4.1 | Topic Selection | Choose a section (verbal/quantitative) and optionally a topic |
| F4.2 | Question Flow | Receive one question at a time |
| F4.3 | Answer + Feedback | After answering, show if correct/wrong + explanation |
| F4.4 | Next Question | Load next question from same topic/section |
| F4.5 | Session Summary | After ending practice, show session stats (answered, correct, time) |
| F4.6 | Difficulty Matching | Serve questions at user's approximate level (based on topic mastery) |

**Not included**: Timed practice, bookmarking, question flagging

### F5: Score Report
| ID | Feature | Description |
|----|---------|-------------|
| F5.1 | Overall Score | Total score with verbal/quantitative split |
| F5.2 | Topic Breakdown | Table showing each topic, questions attempted, correct rate, mastery level |
| F5.3 | Weak Skills | Highlighted topics below 50% mastery |
| F5.4 | Test History | List of completed tests with date and score |
| F5.5 | Progress Indicator | Simple "improved / same / declined" compared to previous test |

**Not included**: Downloadable PDF, detailed analytics charts, peer comparison

---

## 2. User Flow (Step by Step)

### Flow A: New User (First Visit)

```
1. Land on homepage (/)
   └─> See hero section, features, CTA button

2. Click "ابدأ التدريب مجانا" (Start Training Free)
   └─> Redirect to /auth/signup

3. Sign Up (/auth/signup)
   ├─> Enter: name, email, password
   ├─> Validate: email format, password min 8 chars
   ├─> On success: create account, sign in automatically
   └─> Redirect to /diagnostic

4. Diagnostic Test (/diagnostic)
   ├─> See intro screen: "Let's assess your level" (30 questions, ~20 min)
   ├─> Click "Start"
   ├─> For each question (1-30):
   │   ├─> Read question + 4 options
   │   ├─> Select answer
   │   └─> Auto-advance to next question
   ├─> After question 30:
   │   └─> Click "Submit Test"
   └─> Redirect to /diagnostic/results

5. Diagnostic Results (/diagnostic/results)
   ├─> See: overall score, verbal score, quantitative score
   ├─> See: topic breakdown with mastery levels
   ├─> See: weak topics highlighted
   └─> CTA: "Go to Dashboard" → /dashboard

6. Dashboard (/dashboard)
   ├─> See: welcome card, scores, weak topics, quick actions
   └─> Choose: "Start Practice" or "View Report"
```

### Flow B: Returning User

```
1. Visit any page
   └─> Middleware checks JWT cookie

2. If signed in:
   └─> Redirect to /dashboard (if hitting / or /auth/*)

3. If not signed in:
   └─> Redirect to /auth/signin (if hitting protected routes)

4. Sign In (/auth/signin)
   ├─> Enter: email, password
   ├─> On success: redirect to /dashboard
   └─> On failure: show error message

5. Dashboard (/dashboard)
   └─> See updated stats from last session
```

### Flow C: Practice Session

```
1. From dashboard, click "Start Practice"
   └─> Go to /practice

2. Topic Selection (/practice)
   ├─> Choose section: Verbal or Quantitative
   ├─> Optionally choose specific topic (e.g., "Analogies", "Geometry")
   └─> Click "Start"

3. Practice Session (/practice/session/[id])
   ├─> See question + 4 options
   ├─> Select answer
   ├─> See feedback: correct/wrong + explanation
   ├─> Click "Next Question"
   ├─> Repeat...
   ├─> At any point: click "End Session"
   └─> Redirect to session summary

4. Session Summary
   ├─> See: questions answered, correct count, accuracy %
   └─> CTA: "Practice More" or "Back to Dashboard"
```

### Flow D: View Report

```
1. From dashboard, click "View Report"
   └─> Go to /progress

2. Progress Report (/progress)
   ├─> See: overall score card
   ├─> See: topic breakdown table
   ├─> See: weak skills highlighted in red/orange
   ├─> See: test history list
   └─> See: improvement indicator vs. previous
```

---

## 3. API Endpoints

### Auth Endpoints

```
POST /api/auth/signup
  Body: { name: string, email: string, password: string }
  Response: { user: { id, name, email }, token: string }
  Errors: 400 (validation), 409 (email exists)

POST /api/auth/signin
  Body: { email: string, password: string }
  Response: { user: { id, name, email }, token: string }
  Errors: 401 (invalid credentials)

POST /api/auth/signout
  Response: { success: true }
  Side effect: clear session cookie

GET /api/auth/session
  Response: { user: { id, name, email } } | { user: null }
  Note: reads JWT from cookie, returns current user
```

### Diagnostic Endpoints

```
POST /api/diagnostic/start
  Auth: required
  Response: {
    sessionId: string,
    questions: [{ id, text, options, section, topic }]  // 30 questions
  }
  Note: questions are pre-selected (15 verbal + 15 quant, mixed difficulty)

POST /api/diagnostic/:sessionId/submit
  Auth: required
  Body: {
    answers: [{ questionId: string, selectedOption: number }]
  }
  Response: {
    score: number,           // 0-100
    verbalScore: number,     // 0-100
    quantScore: number,      // 0-100
    topicScores: [{
      topic: string,
      section: string,
      attempted: number,
      correct: number,
      mastery: number        // 0-1
    }]
  }
  Side effects: create test_session, answers, update user_progress, update topic_mastery

GET /api/diagnostic/results
  Auth: required
  Response: same shape as submit response (cached from latest diagnostic)
  Note: used when returning user views their diagnostic results
```

### Practice Endpoints

```
GET /api/practice/topics
  Auth: required
  Response: {
    verbal: [{ topic: string, questionCount: number, mastery: number }],
    quantitative: [{ topic: string, questionCount: number, mastery: number }]
  }

POST /api/practice/start
  Auth: required
  Body: { section: "verbal" | "quantitative", topic?: string }
  Response: { sessionId: string }

GET /api/practice/:sessionId/next-question
  Auth: required
  Response: {
    question: { id, text, options, section, topic, difficulty }
  } | { complete: true }
  Note: selects question based on topic mastery (simple: weak topics get easier questions)

POST /api/practice/:sessionId/answer
  Auth: required
  Body: { questionId: string, selectedOption: number }
  Response: {
    correct: boolean,
    correctAnswer: number,
    explanation: string
  }
  Side effects: create answer record, update topic_mastery

POST /api/practice/:sessionId/end
  Auth: required
  Response: {
    totalQuestions: number,
    correctAnswers: number,
    accuracy: number,        // 0-1
    topicBreakdown: [{ topic, attempted, correct }]
  }
  Side effects: mark session complete, update user_progress
```

### Progress Endpoints

```
GET /api/progress/summary
  Auth: required
  Response: {
    overallScore: number,
    verbalScore: number,
    quantScore: number,
    totalQuestions: number,
    correctAnswers: number,
    streakDays: number,
    lastActiveAt: string
  }

GET /api/progress/topics
  Auth: required
  Response: {
    topics: [{
      topic: string,
      section: string,
      mastery: number,       // 0-1
      attempted: number,
      correctRate: number,   // 0-1
      lastPracticedAt: string
    }]
  }

GET /api/progress/history
  Auth: required
  Response: {
    tests: [{
      id: string,
      type: "diagnostic" | "practice",
      section: string,
      score: number,
      totalQuestions: number,
      correctAnswers: number,
      completedAt: string
    }]
  }
  Note: ordered by completedAt descending, limit 20
```

### Dashboard Endpoint

```
GET /api/dashboard
  Auth: required
  Response: {
    user: { name: string },
    scores: { overall, verbal, quantitative },
    weakTopics: [{ topic, section, mastery }],   // bottom 5 by mastery
    stats: {
      totalQuestions: number,
      correctRate: number,
      streakDays: number
    },
    hasDiagnostic: boolean    // false if user hasn't taken diagnostic yet
  }
  Note: aggregated endpoint to avoid multiple requests from dashboard page
```

---

## 4. Data Requirements

### Seed Questions (MVP)

| Section | Topic | Question Count |
|---------|-------|----------------|
| Verbal | Analogies (التناظر اللفظي) | 20 |
| Verbal | Sentence Completion (إكمال الجمل) | 15 |
| Verbal | Reading Comprehension (استيعاب المقروء) | 15 |
| Verbal | Contextual Error (الخطأ السياقي) | 10 |
| Quantitative | Arithmetic (الحساب) | 15 |
| Quantitative | Algebra (الجبر) | 15 |
| Quantitative | Geometry (الهندسة) | 15 |
| Quantitative | Statistics (الإحصاء) | 10 |
| Quantitative | Comparison (المقارنة) | 10 |
| **Total** | | **125** |

Each question needs: text (Arabic), 4 options, correct answer index, explanation, difficulty (1-4), topic, section.

### Difficulty Distribution per Topic

- Level 1 (Easy): 30%
- Level 2 (Medium): 40%
- Level 3 (Hard): 20%
- Level 4 (Expert): 10%

---

## 5. Pages Summary

| Route | Auth | Description |
|-------|------|-------------|
| `/` | No | Landing page |
| `/auth/signup` | No | Registration form |
| `/auth/signin` | No | Login form |
| `/diagnostic` | Yes | Diagnostic test intro + test flow |
| `/diagnostic/results` | Yes | Diagnostic results |
| `/dashboard` | Yes | Main dashboard |
| `/practice` | Yes | Topic selection |
| `/practice/session/[id]` | Yes | Active practice session |
| `/progress` | Yes | Score report + test history |

**Total: 9 pages** for the MVP.

---

## 6. Implementation Order

Build in this sequence to get value to users incrementally:

```
Sprint 1: Auth + Database Setup
  - Set up PostgreSQL + Drizzle schema
  - Implement signup/signin/signout
  - Protected route middleware
  - Basic app layout (sidebar for authenticated pages)

Sprint 2: Question Bank + Diagnostic
  - Seed 125 questions into database
  - Diagnostic test flow (start, answer, submit)
  - Results page with topic breakdown
  - Diagnostic gate for new users

Sprint 3: Practice Mode
  - Topic selection page
  - Practice session (question -> answer -> feedback -> next)
  - Simple difficulty matching (mastery-based)
  - Session summary

Sprint 4: Dashboard + Report
  - Dashboard with scores, weak topics, stats
  - Progress report page
  - Test history
  - Improvement indicator

Sprint 5: Polish
  - Error handling and loading states
  - Mobile responsiveness testing
  - Performance optimization
  - Bug fixes
```
