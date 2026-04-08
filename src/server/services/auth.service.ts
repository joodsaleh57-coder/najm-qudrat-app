import { eq } from "drizzle-orm";
import { getDb } from "@/server/db";
import { users, userProgress } from "@/server/db/schema";
import { hashPassword, verifyPassword } from "@/server/auth/password";
import {
  createToken,
  setSessionCookie,
  clearSessionCookie,
} from "@/server/auth/jwt";
import {
  ConflictError,
  AuthenticationError,
  NotFoundError,
} from "@/lib/errors";
import type { SignUpInput, SignInInput } from "@/lib/validations";

export interface AuthResult {
  user: {
    id: string;
    name: string;
    email: string;
    role: string;
    hasCompletedDiagnostic: boolean;
  };
}

/**
 * Register a new user account.
 */
export async function signUp(input: SignUpInput): Promise<AuthResult> {
  const db = getDb();

  // Check if email already exists
  const existing = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, input.email))
    .limit(1);

  if (existing.length > 0) {
    throw new ConflictError("An account with this email already exists");
  }

  // Hash password and create user
  const passwordHash = await hashPassword(input.password);

  const [newUser] = await db
    .insert(users)
    .values({
      name: input.name,
      email: input.email,
      passwordHash,
    })
    .returning({
      id: users.id,
      name: users.name,
      email: users.email,
      role: users.role,
      hasCompletedDiagnostic: users.hasCompletedDiagnostic,
    });

  // Create empty progress record
  await db.insert(userProgress).values({
    userId: newUser.id,
  });

  // Create session
  const token = await createToken({
    userId: newUser.id,
    email: newUser.email,
    role: newUser.role,
  });
  await setSessionCookie(token);

  return { user: newUser };
}

/**
 * Authenticate an existing user.
 */
export async function signIn(input: SignInInput): Promise<AuthResult> {
  const db = getDb();

  // Find user by email
  const [user] = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      role: users.role,
      passwordHash: users.passwordHash,
      hasCompletedDiagnostic: users.hasCompletedDiagnostic,
    })
    .from(users)
    .where(eq(users.email, input.email))
    .limit(1);

  if (!user) {
    // Use generic message to prevent email enumeration
    throw new AuthenticationError("Invalid email or password");
  }

  // Verify password
  const valid = await verifyPassword(input.password, user.passwordHash);
  if (!valid) {
    throw new AuthenticationError("Invalid email or password");
  }

  // Create session
  const token = await createToken({
    userId: user.id,
    email: user.email,
    role: user.role,
  });
  await setSessionCookie(token);

  return {
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      hasCompletedDiagnostic: user.hasCompletedDiagnostic,
    },
  };
}

/**
 * Sign out the current user.
 */
export async function signOut(): Promise<void> {
  await clearSessionCookie();
}

/**
 * Get user profile by ID.
 */
export async function getUserById(
  userId: string
): Promise<AuthResult["user"]> {
  const db = getDb();

  const [user] = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      role: users.role,
      hasCompletedDiagnostic: users.hasCompletedDiagnostic,
    })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  if (!user) {
    throw new NotFoundError("User");
  }

  return user;
}
