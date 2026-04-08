import { eq, and, inArray } from "drizzle-orm";
import { getDb } from "@/server/db";
import {
  testSessions,
  answers,
  questions,
  users,
  userProgress,
  topicMastery,
  skills,
} from "@/server/db/schema";
import { selectDiagnosticQuestions } from "./question.service";
import { NotFoundError, ConflictError, AppError } from "@/lib/errors";
import type { DiagnosticSubmitInput } from "@/lib/validations";

export interface DiagnosticResult {
  sessionId: string;
  score: number;
  verbalScore: number;
  quantScore: number;
  totalQuestions: number;
  correctAnswers: number;
  topicScores: {
    skillId: string;
    skillName: string;
    skillNameEn: string;
    section: string;
    attempted: number;
    correct: number;
    mastery: number;
  }[];
}

/**
 * Start a new diagnostic test session.
 * Returns the session ID and 30 questions (without answers).
 */
export async function startDiagnostic(userId: string) {
  const db = getDb();

  // Check if user already has a completed diagnostic
  const existing = await db
    .select({ id: testSessions.id })
    .from(testSessions)
    .where(
      and(
        eq(testSessions.userId, userId),
        eq(testSessions.type, "diagnostic")
      )
    )
    .limit(1);

  if (existing.length > 0) {
    throw new ConflictError(
      "You have already taken the diagnostic test. Use practice mode to continue learning."
    );
  }

  // Select questions
  const diagnosticQuestions = await selectDiagnosticQuestions();

  if (diagnosticQuestions.length < 30) {
    throw new AppError(
      "Not enough questions available for the diagnostic test. Please contact support.",
      503,
      "INSUFFICIENT_QUESTIONS"
    );
  }

  // Create session
  const [session] = await db
    .insert(testSessions)
    .values({
      userId,
      type: "diagnostic",
      section: "mixed",
      totalQuestions: 30,
    })
    .returning({ id: testSessions.id });

  return {
    sessionId: session.id,
    questions: diagnosticQuestions.map((q) => ({
      id: q.id,
      text: q.text,
      options: q.options,
      section: q.section,
      difficulty: q.difficulty,
      skillName: q.skillName,
      skillNameEn: q.skillNameEn,
    })),
  };
}

/**
 * Submit all answers for a diagnostic test and calculate scores.
 */
export async function submitDiagnostic(
  userId: string,
  sessionId: string,
  input: DiagnosticSubmitInput
): Promise<DiagnosticResult> {
  const db = getDb();

  // Verify session belongs to user and is not already completed
  const [session] = await db
    .select({
      id: testSessions.id,
      userId: testSessions.userId,
      completedAt: testSessions.completedAt,
    })
    .from(testSessions)
    .where(
      and(
        eq(testSessions.id, sessionId),
        eq(testSessions.userId, userId),
        eq(testSessions.type, "diagnostic")
      )
    )
    .limit(1);

  if (!session) {
    throw new NotFoundError("Diagnostic session");
  }

  if (session.completedAt) {
    throw new ConflictError("This diagnostic test has already been submitted");
  }

  // Fetch the correct answers for all submitted questions
  const questionIds = input.answers.map((a) => a.questionId);
  const questionData = await db
    .select({
      id: questions.id,
      correctAnswer: questions.correctAnswer,
      section: questions.section,
      skillId: questions.skillId,
    })
    .from(questions)
    .where(inArray(questions.id, questionIds));

  const questionMap = new Map(questionData.map((q) => [q.id, q]));

  // Process answers and calculate scores
  let totalCorrect = 0;
  let verbalCorrect = 0;
  let verbalTotal = 0;
  let quantCorrect = 0;
  let quantTotal = 0;

  // Track per-skill results
  const skillResults = new Map<
    string,
    { attempted: number; correct: number }
  >();

  const answerRecords = input.answers.map((answer) => {
    const question = questionMap.get(answer.questionId);
    if (!question) {
      throw new NotFoundError(`Question ${answer.questionId}`);
    }

    const isCorrect = answer.selectedOption === question.correctAnswer;
    if (isCorrect) totalCorrect++;

    // Section scores
    if (question.section === "verbal") {
      verbalTotal++;
      if (isCorrect) verbalCorrect++;
    } else {
      quantTotal++;
      if (isCorrect) quantCorrect++;
    }

    // Skill tracking
    const skillStat = skillResults.get(question.skillId) || {
      attempted: 0,
      correct: 0,
    };
    skillStat.attempted++;
    if (isCorrect) skillStat.correct++;
    skillResults.set(question.skillId, skillStat);

    return {
      sessionId,
      questionId: answer.questionId,
      selectedOption: answer.selectedOption,
      isCorrect,
      timeSpentSec: answer.timeSpentSec ?? null,
    };
  });

  // Calculate percentage scores
  const totalQuestions = input.answers.length;
  const overallScore =
    totalQuestions > 0
      ? Math.round((totalCorrect / totalQuestions) * 100)
      : 0;
  const verbalScore =
    verbalTotal > 0
      ? Math.round((verbalCorrect / verbalTotal) * 100)
      : 0;
  const quantScore =
    quantTotal > 0 ? Math.round((quantCorrect / quantTotal) * 100) : 0;

  // Insert all answer records
  await db.insert(answers).values(answerRecords);

  // Update session with scores
  await db
    .update(testSessions)
    .set({
      correctAnswers: totalCorrect,
      score: overallScore.toString(),
      completedAt: new Date(),
    })
    .where(eq(testSessions.id, sessionId));

  // Mark user as having completed diagnostic
  await db
    .update(users)
    .set({
      hasCompletedDiagnostic: true,
      updatedAt: new Date(),
    })
    .where(eq(users.id, userId));

  // Update user progress
  await db
    .update(userProgress)
    .set({
      overallScore: overallScore.toString(),
      verbalScore: verbalScore.toString(),
      quantScore: quantScore.toString(),
      totalQuestions,
      totalCorrect,
      lastActiveAt: new Date(),
      updatedAt: new Date(),
    })
    .where(eq(userProgress.userId, userId));

  // Update topic mastery for each skill
  const allSkills = await db
    .select({ id: skills.id, name: skills.name, nameEn: skills.nameEn, section: skills.section })
    .from(skills);
  const skillMap = new Map(allSkills.map((s) => [s.id, s]));

  const topicScores: DiagnosticResult["topicScores"] = [];

  for (const [skillId, stat] of skillResults) {
    const mastery =
      stat.attempted > 0 ? stat.correct / stat.attempted : 0;
    const skill = skillMap.get(skillId);

    // Upsert topic mastery
    const existing = await db
      .select({ id: topicMastery.id })
      .from(topicMastery)
      .where(
        and(
          eq(topicMastery.userId, userId),
          eq(topicMastery.skillId, skillId)
        )
      )
      .limit(1);

    if (existing.length > 0) {
      await db
        .update(topicMastery)
        .set({
          masteryLevel: mastery.toFixed(3),
          questionsAttempted: stat.attempted,
          questionsCorrect: stat.correct,
          lastPracticedAt: new Date(),
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(topicMastery.userId, userId),
            eq(topicMastery.skillId, skillId)
          )
        );
    } else {
      await db.insert(topicMastery).values({
        userId,
        skillId,
        masteryLevel: mastery.toFixed(3),
        questionsAttempted: stat.attempted,
        questionsCorrect: stat.correct,
        lastPracticedAt: new Date(),
      });
    }

    if (skill) {
      topicScores.push({
        skillId,
        skillName: skill.name,
        skillNameEn: skill.nameEn,
        section: skill.section,
        attempted: stat.attempted,
        correct: stat.correct,
        mastery: Math.round(mastery * 100) / 100,
      });
    }
  }

  return {
    sessionId,
    score: overallScore,
    verbalScore,
    quantScore,
    totalQuestions,
    correctAnswers: totalCorrect,
    topicScores,
  };
}

/**
 * Get the latest diagnostic results for a user.
 */
export async function getDiagnosticResults(
  userId: string
): Promise<DiagnosticResult | null> {
  const db = getDb();

  // Find the user's diagnostic session
  const [session] = await db
    .select({
      id: testSessions.id,
      score: testSessions.score,
      totalQuestions: testSessions.totalQuestions,
      correctAnswers: testSessions.correctAnswers,
      completedAt: testSessions.completedAt,
    })
    .from(testSessions)
    .where(
      and(
        eq(testSessions.userId, userId),
        eq(testSessions.type, "diagnostic")
      )
    )
    .limit(1);

  if (!session || !session.completedAt) {
    return null;
  }

  // Get progress scores
  const [progress] = await db
    .select({
      verbalScore: userProgress.verbalScore,
      quantScore: userProgress.quantScore,
    })
    .from(userProgress)
    .where(eq(userProgress.userId, userId))
    .limit(1);

  // Get topic mastery
  const masteryData = await db
    .select({
      skillId: topicMastery.skillId,
      skillName: skills.name,
      skillNameEn: skills.nameEn,
      section: skills.section,
      mastery: topicMastery.masteryLevel,
      attempted: topicMastery.questionsAttempted,
      correct: topicMastery.questionsCorrect,
    })
    .from(topicMastery)
    .innerJoin(skills, eq(topicMastery.skillId, skills.id))
    .where(eq(topicMastery.userId, userId));

  return {
    sessionId: session.id,
    score: Number(session.score) || 0,
    verbalScore: Number(progress?.verbalScore) || 0,
    quantScore: Number(progress?.quantScore) || 0,
    totalQuestions: session.totalQuestions,
    correctAnswers: session.correctAnswers,
    topicScores: masteryData.map((m) => ({
      skillId: m.skillId,
      skillName: m.skillName,
      skillNameEn: m.skillNameEn,
      section: m.section,
      attempted: m.attempted,
      correct: m.correct,
      mastery: Number(m.mastery),
    })),
  };
}
