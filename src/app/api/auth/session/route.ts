import { getSession } from "@/server/auth/jwt";
import { getUserById } from "@/server/services/auth.service";
import { errorToResponse } from "@/lib/errors";

export async function GET() {
  try {
    const session = await getSession();

    if (!session) {
      return Response.json({ user: null });
    }

    const user = await getUserById(session.userId);
    return Response.json({ user });
  } catch (error) {
    return errorToResponse(error);
  }
}
