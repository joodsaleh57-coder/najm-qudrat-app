import { NextRequest } from "next/server";
import { requireAuth } from "@/server/auth/jwt";
import { getQuestionById } from "@/server/services/question.service";
import { errorToResponse, ValidationError } from "@/lib/errors";
import { z } from "zod";

const paramSchema = z.object({
  id: z.string().uuid("Invalid question ID"),
});

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAuth();

    const { id } = await params;
    const parsed = paramSchema.safeParse({ id });
    if (!parsed.success) {
      throw new ValidationError("Invalid question ID");
    }

    const question = await getQuestionById(parsed.data.id);
    return Response.json({ question });
  } catch (error) {
    return errorToResponse(error);
  }
}
