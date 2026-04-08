"use client";

import { useState, useEffect, useCallback } from "react";
import { auth, type User } from "@/lib/api-client";

interface AuthState {
  user: User | null;
  loading: boolean;
  error: string | null;
}

/**
 * Hook to manage authentication state on the client.
 */
export function useAuth() {
  const [state, setState] = useState<AuthState>({
    user: null,
    loading: true,
    error: null,
  });

  const refreshSession = useCallback(async () => {
    try {
      const { user } = await auth.getSession();
      setState({ user, loading: false, error: null });
    } catch {
      setState({ user: null, loading: false, error: null });
    }
  }, []);

  useEffect(() => {
    refreshSession();
  }, [refreshSession]);

  const signOut = useCallback(async () => {
    await auth.signOut();
    setState({ user: null, loading: false, error: null });
  }, []);

  return {
    ...state,
    signOut,
    refreshSession,
    isAuthenticated: !!state.user,
  };
}
