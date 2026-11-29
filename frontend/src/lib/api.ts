import {
  Profile,
  JobDescription,
  Analysis,
  AnalysisSummary,
  SimulatorOut,
  ResumeParseOut,
  HealthResponse,
  TaxonomySkill,
} from "./types";

// In browser environments, always use relative URLs so requests proxy through Next.js rewrite
// regardless of whether accessed via localhost, LAN IP, or Cloudflare Tunnel.
const API_BASE =
  typeof window !== "undefined"
    ? ""
    : process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8002";

async function request<T>(
  endpoint: string,
  options?: RequestInit & { timeoutMs?: number },
): Promise<T> {
  const url = `${API_BASE}${endpoint}`;
  try {
    const controller = new AbortController();
    const timeoutMs = options?.timeoutMs ?? 30000;
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    const res = await fetch(url, {
      ...options,
      credentials: "same-origin",
      signal: options?.signal || controller.signal,
      headers: {
        ...(options?.headers || {}),
      },
    });

    clearTimeout(timeoutId);

    if (!res.ok) {
      let errorMsg = `Request failed with status ${res.status}`;
      try {
        const errorData = await res.json();
        if (errorData?.detail) {
          if (typeof errorData.detail === "string") {
            errorMsg = errorData.detail;
          } else if (Array.isArray(errorData.detail)) {
            errorMsg = errorData.detail
              .map((d: { loc?: unknown[]; msg?: string }) => {
                const field = Array.isArray(d.loc)
                  ? String(d.loc[d.loc.length - 1] ?? "")
                  : "";
                return field
                  ? `${field}: ${d.msg || "Invalid value"}`
                  : d.msg || "Validation error";
              })
              .join("; ");
          } else {
            errorMsg = JSON.stringify(errorData.detail);
          }
        }
      } catch {
        // Fallback to generic message
      }
      throw new Error(errorMsg);
    }

    return (await res.json()) as T;
  } catch (err: unknown) {
    if (err instanceof Error) {
      throw err;
    }
    throw new Error("Network request failed");
  }
}

export interface JdInputPayload {
  raw_text: string;
  title: string;
  company?: string;
  level?: string;
}

export interface AuthSessionStatus {
  authenticated: boolean;
  email?: string | null;
}

export interface DemoUser {
  id: string;
  name: string;
  email: string;
  role: string;
  headline: string;
  description: string;
  is_evaluator: boolean;
  profile_id?: string | null;
}

export const api = {
  getHealth: () => request<HealthResponse>("/api/health"),

  getAuthSession: () => request<AuthSessionStatus>("/api/auth/session"),

  getDemoUsers: () => request<DemoUser[]>("/api/auth/demo-users"),

  demoLogin: (email: string) =>
    request<AuthSessionStatus>("/api/auth/demo-login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    }),

  requestEmailOtp: (email: string) =>
    request<{ message: string }>("/api/auth/request-otp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    }),

  verifyEmailOtp: (email: string, code: string) =>
    request<AuthSessionStatus>("/api/auth/verify-otp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, code }),
    }),

  logout: () =>
    request<AuthSessionStatus>("/api/auth/logout", {
      method: "POST",
    }),

  getTaxonomySkills: async (): Promise<TaxonomySkill[]> => {
    const res = await request<{ skills: TaxonomySkill[] }>(
      "/api/taxonomy/skills",
    );
    return res.skills || [];
  },

  getProfiles: () => request<Profile[]>("/api/profiles"),

  getProfile: (id: string) => request<Profile>(`/api/profiles/${id}`),

  createProfile: (data: Partial<Profile>) =>
    request<Profile>("/api/profiles", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    }),

  updateProfile: (id: string, data: Partial<Profile>) =>
    request<Profile>(`/api/profiles/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    }),

  cloneProfile: (id: string) =>
    request<Profile>(`/api/profiles/${id}/clone`, {
      method: "POST",
    }),

  resetPresets: () =>
    request<{ status: string; message: string }>(
      "/api/profiles/reset-presets",
      {
        method: "POST",
      },
    ),

  deleteProfile: (id: string) =>
    request<{ deleted: boolean }>(`/api/profiles/${id}`, {
      method: "DELETE",
    }),

  getJds: () => request<JobDescription[]>("/api/jds"),

  getJd: (id: string) => request<JobDescription>(`/api/jds/${id}`),

  createJd: (data: {
    title: string;
    company?: string;
    level: string;
    raw_text: string;
  }) =>
    request<JobDescription>("/api/jds", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    }),

  createAnalysis: (data: {
    profile_id: string;
    jd_id?: string;
    jd_input?: JdInputPayload;
  }) =>
    request<Analysis>("/api/analyses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    }),

  getAnalyses: (profileId?: string) => {
    const q = profileId ? `?profile_id=${encodeURIComponent(profileId)}` : "";
    return request<AnalysisSummary[]>(`/api/analyses${q}`);
  },

  getAnalysis: (id: string) => request<Analysis>(`/api/analyses/${id}`),

  patchSimulator: (analysisId: string, completedRoadmapIds: string[]) =>
    request<SimulatorOut>(`/api/analyses/${analysisId}/simulator`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ completed_roadmap_ids: completedRoadmapIds }),
    }),

  coachAnalysis: (analysisId: string) =>
    request<Analysis>(`/api/analyses/${analysisId}/coach`, {
      method: "POST",
      timeoutMs: 45000,
    }),

  parseResumeText: (rawText: string) =>
    request<ResumeParseOut>("/api/resume/parse-text", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ raw_text: rawText }),
    }),

  parseResumeFile: async (file: File): Promise<ResumeParseOut> => {
    const formData = new FormData();
    formData.append("file", file);
    return request<ResumeParseOut>("/api/resume/parse", {
      method: "POST",
      body: formData,
    });
  },
};
