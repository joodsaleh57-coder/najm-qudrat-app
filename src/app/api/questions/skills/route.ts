import { requireAuth } from "@/server/auth/jwt";
import { getSkills } from "@/server/services/question.service";
import { errorToResponse } from "@/lib/errors";

export async function GET() {
  try {
    await requireAuth();

    const skills = await getSkills();
    return Response.json(skills);
  } catch (error) {
    return errorToResponse(error);
  }
}
