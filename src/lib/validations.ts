import { z } from "zod";

// ============================================================================
// AUTH SCHEMAS
// ============================================================================

export const signUpSchema = z.object({
  name: z
    .string()
    .min(2, "Name must be at least 2 characters")
    .max(100, "Name must be at most 100 characters")
    .trim(),
  email: z
    .string()
    .email("Invalid email address")
    .max(255, "Email must be at most 255 characters")
    .toLowerCase()
    .trim(),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128, "Password must be at most 128 characters"),
});

export const signInSchema = z.object({
  email: z
    .string()
    .email("Invalid email address")
    .toLowerCase()
    .trim(),
  password: z.string().min(1, "Password is required"),
});

// ============================================================================
// QUESTION SCHEMAS
// ============================================================================

export const questionQuerySchema = z.object({
  section: z.enum(["verbal", "quantitative"]).optional(),
  skillId: z.string().uuid().optional(),
  difficulty: z.coerce.number().int().min(1).max(4).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

// ============================================================================
// DIAGNOSTIC SCHEMAS
// ============================================================================

export const diagnosticSubmitSchema = z.object({
  answers: z
    .array(
      z.object({
        questionId: z.string().uuid("Invalid question ID"),
        selectedOption: z.number().int().min(0).max(3),
        timeSpentSec: z.number().int().min(0).optional(),
      })
    )
    .min(1, "At least one answer is required")
    .max(30, "Maximum 30 answers allowed"),
});

// ============================================================================
// TYPE EXPORTS
// ============================================================================

export type SignUpInput = z.infer<typeof signUpSchema>;
export type SignInInput = z.infer<typeof signInSchema>;
export type QuestionQuery = z.infer<typeof questionQuerySchema>;
export type DiagnosticSubmitInput = z.infer<typeof diagnosticSubmitSchema>;
