import { NextRequest } from "next/server";
import { requireAuth } from "@/server/auth/jwt";
import { listQuestions } from "@/server/services/question.service";
import { questionQuerySchema } from "@/lib/validations";
import { errorToResponse, ValidationError } from "@/lib/errors";

export async function GET(request: NextRequest) {
  try {
    await requireAuth();

    // Parse query params
    const { searchParams } = new URL(request.url);
    const rawQuery = {
      section: searchParams.get("section") ?? undefined,
      skillId: searchParams.get("skillId") ?? undefined,
      difficulty: searchParams.get("difficulty") ?? undefined,
      page: searchParams.get("page") ?? undefined,
      limit: searchParams.get("limit") ?? undefined,
    };

    const parsed = questionQuerySchema.safeParse(rawQuery);
    if (!parsed.success) {
      const details: Record<string, string[]> = {};
      for (const issue of parsed.error.issues) {
        const field = issue.path.join(".");
        if (!details[field]) details[field] = [];
        details[field].push(issue.message);
      }
      throw new ValidationError("Invalid query parameters", details);
    }

    const result = await listQuestions(parsed.data);
    return Response.json(result);
  } catch (error) {
    return errorToResponse(error);
  }
}
