import { requireAuth } from "@/server/auth/jwt";
import { getDiagnosticResults } from "@/server/services/diagnostic.service";
import { errorToResponse } from "@/lib/errors";

export async function GET() {
  try {
    const session = await requireAuth();

    const results = await getDiagnosticResults(session.userId);

    if (!results) {
      return Response.json(
        { error: { code: "NO_DIAGNOSTIC", message: "No diagnostic test found" } },
        { status: 404 }
      );
    }

    return Response.json(results);
  } catch (error) {
    return errorToResponse(error);
  }
}
