import { eq, and, sql, count } from "drizzle-orm";
import { getDb } from "@/server/db";
import { questions, skills } from "@/server/db/schema";
import { NotFoundError } from "@/lib/errors";
import type { QuestionQuery } from "@/lib/validations";

export interface QuestionListItem {
  id: string;
  section: string;
  difficulty: number;
  text: string;
  options: string[];
  skillId: string;
  skillName: string;
  skillNameEn: string;
}

export interface QuestionDetail extends QuestionListItem {
  correctAnswer: number;
  explanation: string | null;
  imageUrl: string | null;
}

/**
 * List questions with filtering and pagination.
 * Does NOT include correctAnswer (used for test-taking).
 */
export async function listQuestions(query: QuestionQuery) {
  const db = getDb();
  const { section, skillId, difficulty, page, limit } = query;
  const offset = (page - 1) * limit;

  // Build WHERE conditions
  const conditions = [eq(questions.isActive, true)];
  if (section) conditions.push(eq(questions.section, section));
  if (skillId) conditions.push(eq(questions.skillId, skillId));
  if (difficulty) conditions.push(eq(questions.difficulty, difficulty));

  const where = and(...conditions);

  // Execute query with join to skills
  const [items, totalResult] = await Promise.all([
    db
      .select({
        id: questions.id,
        section: questions.section,
        difficulty: questions.difficulty,
        text: questions.text,
        options: questions.options,
        skillId: questions.skillId,
        skillName: skills.name,
        skillNameEn: skills.nameEn,
      })
      .from(questions)
      .innerJoin(skills, eq(questions.skillId, skills.id))
      .where(where)
      .limit(limit)
      .offset(offset)
      .orderBy(questions.createdAt),
    db
      .select({ total: count() })
      .from(questions)
      .where(where),
  ]);

  const total = totalResult[0]?.total ?? 0;

  return {
    questions: items,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

/**
 * Get a single question by ID (includes answer + explanation).
 * Used after answering to show feedback.
 */
export async function getQuestionById(id: string): Promise<QuestionDetail> {
  const db = getDb();

  const [question] = await db
    .select({
      id: questions.id,
      section: questions.section,
      difficulty: questions.difficulty,
      text: questions.text,
      options: questions.options,
      correctAnswer: questions.correctAnswer,
      explanation: questions.explanation,
      imageUrl: questions.imageUrl,
      skillId: questions.skillId,
      skillName: skills.name,
      skillNameEn: skills.nameEn,
    })
    .from(questions)
    .innerJoin(skills, eq(questions.skillId, skills.id))
    .where(eq(questions.id, id))
    .limit(1);

  if (!question) {
    throw new NotFoundError("Question");
  }

  return question;
}

/**
 * Select questions for a diagnostic test.
 * Returns 15 verbal + 15 quantitative, mixed difficulty.
 */
export async function selectDiagnosticQuestions() {
  const db = getDb();

  // Select 15 random questions per section using PostgreSQL's RANDOM()
  const verbalQuestions = await db
    .select({
      id: questions.id,
      section: questions.section,
      difficulty: questions.difficulty,
      text: questions.text,
      options: questions.options,
      skillId: questions.skillId,
      skillName: skills.name,
      skillNameEn: skills.nameEn,
    })
    .from(questions)
    .innerJoin(skills, eq(questions.skillId, skills.id))
    .where(
      and(eq(questions.section, "verbal"), eq(questions.isActive, true))
    )
    .orderBy(sql`RANDOM()`)
    .limit(15);

  const quantQuestions = await db
    .select({
      id: questions.id,
      section: questions.section,
      difficulty: questions.difficulty,
      text: questions.text,
      options: questions.options,
      skillId: questions.skillId,
      skillName: skills.name,
      skillNameEn: skills.nameEn,
    })
    .from(questions)
    .innerJoin(skills, eq(questions.skillId, skills.id))
    .where(
      and(
        eq(questions.section, "quantitative"),
        eq(questions.isActive, true)
      )
    )
    .orderBy(sql`RANDOM()`)
    .limit(15);

  return [...verbalQuestions, ...quantQuestions];
}

/**
 * Get all skills grouped by section.
 */
export async function getSkills() {
  const db = getDb();

  const allSkills = await db
    .select({
      id: skills.id,
      name: skills.name,
      nameEn: skills.nameEn,
      section: skills.section,
      description: skills.description,
      sortOrder: skills.sortOrder,
    })
    .from(skills)
    .orderBy(skills.section, skills.sortOrder);

  const verbal = allSkills.filter((s) => s.section === "verbal");
  const quantitative = allSkills.filter((s) => s.section === "quantitative");

  return { verbal, quantitative };
}
