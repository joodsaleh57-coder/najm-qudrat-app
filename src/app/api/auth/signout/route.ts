import { signOut } from "@/server/services/auth.service";
import { errorToResponse } from "@/lib/errors";

export async function POST() {
  try {
    await signOut();
    return Response.json({ success: true });
  } catch (error) {
    return errorToResponse(error);
  }
}
