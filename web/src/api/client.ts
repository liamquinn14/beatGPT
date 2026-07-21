const BASE_URL = import.meta.env.VITE_API_BASE_URL || "/api";
const TOKEN_KEY = "beatgpt.token";

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}
export function setToken(token: string) {
  localStorage.setItem(TOKEN_KEY, token);
}
export function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
}

export class ApiError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${BASE_URL}${path}`, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(data.error || `Request failed (${res.status})`, res.status);
  }
  return data as T;
}

export interface Answer {
  id: number;
  text: string;
}

export interface RevealedAnswer {
  id: number;
  text: string;
  rank: number;
  explanation: string | null;
}

export interface Question {
  id: number;
  category: string;
  prompt: string;
  answers: Answer[];
}

export interface RoundResult {
  points: number;
  perfectRound: boolean;
  championCorrect: boolean;
  breakdown: { id: number; rank: number; placement: "champion" | "runnerUp"; earned: number }[];
  answers: RevealedAnswer[];
}

export interface User {
  id: number;
  username: string;
}

export const api = {
  health: () => request<{ ok: boolean; aiProviders: string[] }>("/health"),

  randomQuestion: (opts: { category?: string; exclude?: number[] } = {}) => {
    const params = new URLSearchParams();
    if (opts.category) params.set("category", opts.category);
    if (opts.exclude?.length) params.set("exclude", opts.exclude.join(","));
    const qs = params.toString();
    return request<Question>(`/questions/random${qs ? `?${qs}` : ""}`);
  },

  categories: () => request<{ categories: string[] }>("/questions/categories"),

  submitRound: (questionId: number, championId: number, runnerUpIds: number[]) =>
    request<RoundResult>("/game/round", {
      method: "POST",
      body: JSON.stringify({ questionId, championId, runnerUpIds }),
    }),

  finishGame: (points: number, roundsPlayed: number, guestName?: string) =>
    request<{ won: number; points: number; roundsPlayed: number }>("/game/finish", {
      method: "POST",
      body: JSON.stringify({ points, roundsPlayed, guestName }),
    }),

  dailyChallenge: () => request<Question & { date: string }>("/daily"),

  submitDaily: (points: number, guestName?: string) =>
    request<{ ok: boolean; date: string; points: number }>("/daily/submit", {
      method: "POST",
      body: JSON.stringify({ points, guestName }),
    }),

  leaderboardAllTime: () =>
    request<{ leaderboard: { name: string; bestPoints: number; bestRounds: number; gamesPlayed: number }[] }>(
      "/leaderboard/all-time"
    ),

  leaderboardDaily: (date?: string) =>
    request<{ date: string; leaderboard: { name: string; points: number; playedAt: string }[] }>(
      `/leaderboard/daily${date ? `?date=${date}` : ""}`
    ),

  register: (username: string, password: string) =>
    request<{ token: string; user: User }>("/auth/register", {
      method: "POST",
      body: JSON.stringify({ username, password }),
    }),

  login: (username: string, password: string) =>
    request<{ token: string; user: User }>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ username, password }),
    }),
};
