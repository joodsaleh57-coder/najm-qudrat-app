import { requireAuth } from "@/server/auth/jwt";
import { startDiagnostic } from "@/server/services/diagnostic.service";
import { errorToResponse } from "@/lib/errors";

export async function POST() {
  try {
    const session = await requireAuth();

    const result = await startDiagnostic(session.userId);
    return Response.json(result, { status: 201 });
  } catch (error) {
    return errorToResponse(error);
  }
}
