import {
  pgTable,
  uuid,
  varchar,
  text,
  integer,
  boolean,
  numeric,
  timestamp,
  jsonb,
  uniqueIndex,
  index,
  check,
} from "drizzle-orm/pg-core";
import { relations, sql } from "drizzle-orm";

// ============================================================================
// USERS
// ============================================================================

export const users = pgTable(
  "users",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    email: varchar("email", { length: 255 }).notNull(),
    name: varchar("name", { length: 100 }).notNull(),
    passwordHash: varchar("password_hash", { length: 255 }).notNull(),
    role: varchar("role", { length: 20 }).notNull().default("student"),
    hasCompletedDiagnostic: boolean("has_completed_diagnostic")
      .notNull()
      .default(false),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("users_email_idx").on(table.email),
  ]
);

export const usersRelations = relations(users, ({ one, many }) => ({
  progress: one(userProgress, {
    fields: [users.id],
    references: [userProgress.userId],
  }),
  testSessions: many(testSessions),
  topicMastery: many(topicMastery),
  studyPlans: many(studyPlans),
}));

// ============================================================================
// SKILLS (Topics)
// ============================================================================

export const skills = pgTable(
  "skills",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: varchar("name", { length: 100 }).notNull(),
    nameEn: varchar("name_en", { length: 100 }).notNull(),
    section: varchar("section", { length: 20 }).notNull(), // 'verbal' | 'quantitative'
    description: text("description"),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [
    index("skills_section_idx").on(table.section),
  ]
);

export const skillsRelations = relations(skills, ({ many }) => ({
  questions: many(questions),
  topicMastery: many(topicMastery),
}));

// ============================================================================
// QUESTIONS
// ============================================================================

export const questions = pgTable(
  "questions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    skillId: uuid("skill_id")
      .notNull()
      .references(() => skills.id),
    section: varchar("section", { length: 20 }).notNull(), // denormalized
    difficulty: integer("difficulty").notNull(), // 1-4
    text: text("text").notNull(),
    options: jsonb("options").notNull().$type<string[]>(), // array of 4 strings
    correctAnswer: integer("correct_answer").notNull(), // 0-3
    explanation: text("explanation"),
    imageUrl: varchar("image_url", { length: 500 }),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [
    index("questions_skill_id_idx").on(table.skillId),
    index("questions_section_difficulty_active_idx").on(
      table.section,
      table.difficulty,
      table.isActive
    ),
    index("questions_skill_difficulty_active_idx").on(
      table.skillId,
      table.difficulty,
      table.isActive
    ),
    check(
      "questions_difficulty_check",
      sql`${table.difficulty} >= 1 AND ${table.difficulty} <= 4`
    ),
    check(
      "questions_correct_answer_check",
      sql`${table.correctAnswer} >= 0 AND ${table.correctAnswer} <= 3`
    ),
  ]
);

export const questionsRelations = relations(questions, ({ one, many }) => ({
  skill: one(skills, {
    fields: [questions.skillId],
    references: [skills.id],
  }),
  answers: many(answers),
}));

// ============================================================================
// TEST SESSIONS
// ============================================================================

export const testSessions = pgTable(
  "test_sessions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id),
    type: varchar("type", { length: 20 }).notNull(), // 'diagnostic' | 'practice' | 'simulation'
    section: varchar("section", { length: 20 }), // 'verbal' | 'quantitative' | 'mixed'
    skillId: uuid("skill_id").references(() => skills.id), // for topic-specific practice
    totalQuestions: integer("total_questions").notNull().default(0),
    correctAnswers: integer("correct_answers").notNull().default(0),
    score: numeric("score", { precision: 5, scale: 2 }),
    startedAt: timestamp("started_at").notNull().defaultNow(),
    completedAt: timestamp("completed_at"),
  },
  (table) => [
    index("test_sessions_user_id_idx").on(table.userId),
    index("test_sessions_user_type_idx").on(table.userId, table.type),
    index("test_sessions_completed_at_idx").on(table.completedAt),
  ]
);

export const testSessionsRelations = relations(
  testSessions,
  ({ one, many }) => ({
    user: one(users, {
      fields: [testSessions.userId],
      references: [users.id],
    }),
    skill: one(skills, {
      fields: [testSessions.skillId],
      references: [skills.id],
    }),
    answers: many(answers),
  })
);

// ============================================================================
// ANSWERS
// ============================================================================

export const answers = pgTable(
  "answers",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    sessionId: uuid("session_id")
      .notNull()
      .references(() => testSessions.id),
    questionId: uuid("question_id")
      .notNull()
      .references(() => questions.id),
    selectedOption: integer("selected_option").notNull(), // 0-3
    isCorrect: boolean("is_correct").notNull(),
    timeSpentSec: integer("time_spent_sec"),
    answeredAt: timestamp("answered_at").notNull().defaultNow(),
  },
  (table) => [
    index("answers_session_id_idx").on(table.sessionId),
    index("answers_question_correct_idx").on(
      table.questionId,
      table.isCorrect
    ),
    index("answers_answered_at_idx").on(table.answeredAt),
    check(
      "answers_selected_option_check",
      sql`${table.selectedOption} >= 0 AND ${table.selectedOption} <= 3`
    ),
  ]
);

export const answersRelations = relations(answers, ({ one }) => ({
  session: one(testSessions, {
    fields: [answers.sessionId],
    references: [testSessions.id],
  }),
  question: one(questions, {
    fields: [answers.questionId],
    references: [questions.id],
  }),
}));

// ============================================================================
// USER PROGRESS (Aggregated snapshot, one row per user)
// ============================================================================

export const userProgress = pgTable(
  "user_progress",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id),
    overallScore: numeric("overall_score", { precision: 5, scale: 2 }),
    verbalScore: numeric("verbal_score", { precision: 5, scale: 2 }),
    quantScore: numeric("quant_score", { precision: 5, scale: 2 }),
    totalQuestions: integer("total_questions").notNull().default(0),
    totalCorrect: integer("total_correct").notNull().default(0),
    streakDays: integer("streak_days").notNull().default(0),
    lastActiveAt: timestamp("last_active_at"),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("user_progress_user_id_idx").on(table.userId),
  ]
);

export const userProgressRelations = relations(userProgress, ({ one }) => ({
  user: one(users, {
    fields: [userProgress.userId],
    references: [users.id],
  }),
}));

// ============================================================================
// TOPIC MASTERY (Per-user, per-skill mastery tracking)
// ============================================================================

export const topicMastery = pgTable(
  "topic_mastery",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id),
    skillId: uuid("skill_id")
      .notNull()
      .references(() => skills.id),
    masteryLevel: numeric("mastery_level", { precision: 4, scale: 3 })
      .notNull()
      .default("0"),
    questionsAttempted: integer("questions_attempted").notNull().default(0),
    questionsCorrect: integer("questions_correct").notNull().default(0),
    avgTimeSec: numeric("avg_time_sec", { precision: 6, scale: 1 }),
    lastPracticedAt: timestamp("last_practiced_at"),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("topic_mastery_user_skill_idx").on(
      table.userId,
      table.skillId
    ),
    index("topic_mastery_user_mastery_idx").on(
      table.userId,
      table.masteryLevel
    ),
  ]
);

export const topicMasteryRelations = relations(topicMastery, ({ one }) => ({
  user: one(users, {
    fields: [topicMastery.userId],
    references: [users.id],
  }),
  skill: one(skills, {
    fields: [topicMastery.skillId],
    references: [skills.id],
  }),
}));

// ============================================================================
// STUDY PLANS (Future use, included for schema completeness)
// ============================================================================

export const studyPlans = pgTable(
  "study_plans",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id),
    targetScore: integer("target_score"),
    currentLevel: varchar("current_level", { length: 20 }),
    weeklyHours: integer("weekly_hours"),
    status: varchar("status", { length: 20 }).notNull().default("active"),
    startDate: timestamp("start_date"),
    endDate: timestamp("end_date"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [
    index("study_plans_user_id_idx").on(table.userId),
  ]
);

export const studyPlansRelations = relations(studyPlans, ({ one }) => ({
  user: one(users, {
    fields: [studyPlans.userId],
    references: [users.id],
  }),
}));
