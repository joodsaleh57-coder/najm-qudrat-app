/**
 * Type-safe API client for frontend-to-backend communication.
 * Wraps fetch with error handling and JSON parsing.
 */

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public code: string,
    public details?: Record<string, string[]>
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function handleResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    const error = body.error || {};
    throw new ApiError(
      error.message || "Something went wrong",
      response.status,
      error.code || "UNKNOWN",
      error.details
    );
  }
  return response.json();
}

function request<T>(url: string, options?: RequestInit): Promise<T> {
  return fetch(url, {
    headers: { "Content-Type": "application/json", ...options?.headers },
    ...options,
  }).then(handleResponse<T>);
}

// ============================================================================
// AUTH
// ============================================================================

export interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  hasCompletedDiagnostic: boolean;
}

export const auth = {
  signUp(data: { name: string; email: string; password: string }) {
    return request<{ user: User }>("/api/auth/signup", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  signIn(data: { email: string; password: string }) {
    return request<{ user: User }>("/api/auth/signin", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  signOut() {
    return request<{ success: boolean }>("/api/auth/signout", {
      method: "POST",
    });
  },

  getSession() {
    return request<{ user: User | null }>("/api/auth/session");
  },
};

// ============================================================================
// DIAGNOSTIC
// ============================================================================

export interface DiagnosticQuestion {
  id: string;
  text: string;
  options: string[];
  section: string;
  difficulty: number;
  skillName: string;
  skillNameEn: string;
}

export interface DiagnosticStartResponse {
  sessionId: string;
  questions: DiagnosticQuestion[];
}

export interface TopicScore {
  skillId: string;
  skillName: string;
  skillNameEn: string;
  section: string;
  attempted: number;
  correct: number;
  mastery: number;
}

export interface DiagnosticResult {
  sessionId: string;
  score: number;
  verbalScore: number;
  quantScore: number;
  totalQuestions: number;
  correctAnswers: number;
  topicScores: TopicScore[];
}

export const diagnostic = {
  start() {
    return request<DiagnosticStartResponse>("/api/diagnostic/start", {
      method: "POST",
    });
  },

  submit(
    sessionId: string,
    answers: { questionId: string; selectedOption: number; timeSpentSec?: number }[]
  ) {
    return request<DiagnosticResult>(
      `/api/diagnostic/${sessionId}/submit`,
      {
        method: "POST",
        body: JSON.stringify({ answers }),
      }
    );
  },

  getResults() {
    return request<DiagnosticResult>("/api/diagnostic/results");
  },
};

// ============================================================================
// DASHBOARD
// ============================================================================

export interface DashboardData {
  user: { name: string };
  scores: { overall: number; verbal: number; quantitative: number };
  weakTopics: TopicScore[];
  stats: { totalQuestions: number; correctRate: number; streakDays: number };
  hasDiagnostic: boolean;
}
