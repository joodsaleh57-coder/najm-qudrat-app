/**
 * Core domain types for the Najm Qudrat platform.
 * These types model the learning domain and will grow as features are added.
 */

export type QudratSection = "verbal" | "quantitative";

export type DifficultyLevel = 1 | 2 | 3 | 4;

export interface Question {
  id: string;
  section: QudratSection;
  difficulty: DifficultyLevel;
  text: string;
  options: string[];
  correctAnswer: number; // index into options
  explanation?: string;
  tags: string[];
}

export interface UserProgress {
  userId: string;
  totalQuestions: number;
  correctAnswers: number;
  sectionScores: Record<QudratSection, number>;
  streakDays: number;
  lastActiveAt: string; // ISO date
}

export interface TestSession {
  id: string;
  userId: string;
  section: QudratSection | "mixed";
  questions: string[]; // question IDs
  answers: Record<string, number>; // questionId -> selected option index
  startedAt: string;
  completedAt?: string;
  score?: number;
}
