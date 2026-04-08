import { NextRequest } from "next/server";
import { signUp } from "@/server/services/auth.service";
import { signUpSchema } from "@/lib/validations";
import { errorToResponse, ValidationError } from "@/lib/errors";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // Validate input
    const parsed = signUpSchema.safeParse(body);
    if (!parsed.success) {
      const details: Record<string, string[]> = {};
      for (const issue of parsed.error.issues) {
        const field = issue.path.join(".");
        if (!details[field]) details[field] = [];
        details[field].push(issue.message);
      }
      throw new ValidationError("Invalid input", details);
    }

    const result = await signUp(parsed.data);

    return Response.json(result, { status: 201 });
  } catch (error) {
    return errorToResponse(error);
  }
}
