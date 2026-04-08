import { NextRequest } from "next/server";
import { requireAuth } from "@/server/auth/jwt";
import { submitDiagnostic } from "@/server/services/diagnostic.service";
import { diagnosticSubmitSchema } from "@/lib/validations";
import { errorToResponse, ValidationError } from "@/lib/errors";
import { z } from "zod";

const paramSchema = z.object({
  sessionId: z.string().uuid("Invalid session ID"),
});

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ sessionId: string }> }
) {
  try {
    const session = await requireAuth();

    const { sessionId } = await params;
    const parsedParams = paramSchema.safeParse({ sessionId });
    if (!parsedParams.success) {
      throw new ValidationError("Invalid session ID");
    }

    const body = await request.json();
    const parsed = diagnosticSubmitSchema.safeParse(body);
    if (!parsed.success) {
      const details: Record<string, string[]> = {};
      for (const issue of parsed.error.issues) {
        const field = issue.path.join(".");
        if (!details[field]) details[field] = [];
        details[field].push(issue.message);
      }
      throw new ValidationError("Invalid input", details);
    }

    const result = await submitDiagnostic(
      session.userId,
      parsedParams.data.sessionId,
      parsed.data
    );

    return Response.json(result);
  } catch (error) {
    return errorToResponse(error);
  }
}
