// Небольшой типизированный клиент к API Recall.

const BASE: string =
  (import.meta.env.VITE_API_BASE as string | undefined) ??
  "http://localhost:8080";

export interface Note {
  id: string;
  title: string;
  body: string;
  tags: string[];
  links: string[];
  created_at: string;
  updated_at: string;
}

export interface Card {
  id: string;
  note_id: string;
  front: string;
  back: string;
  ease: number;
  interval: number;
  due: string;
  created_at: string;
}

export interface Stats {
  due_today: number;
  due_week: number;
  streak: number;
}

// Публичный прогресс: только числа, без содержания заметок.
export interface PublicProgress {
  cards_total: number;
  cards_learned: number;
  reviews_total: number;
  streak: number;
}

export type Grade = "again" | "hard" | "good" | "easy";

// Результат оценки: через сколько дней и когда карточка вернётся.
export interface Review {
  grade: Grade;
  interval: number;
  next_due: string;
}

// Токен доступа к личным данным хранится в браузере владельца.
const TOKEN_KEY = "recall-token";

export function savedToken(): string {
  try {
    return localStorage.getItem(TOKEN_KEY) ?? "";
  } catch {
    return "";
  }
}

export function saveToken(token: string): void {
  try {
    localStorage.setItem(TOKEN_KEY, token);
  } catch {
    // Хранилище недоступно (например, приватный режим) — просто не запоминаем.
  }
}

// Ошибка обращения к API с понятным пользователю текстом.
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

function messageFrom(body: unknown, fallback: string): string {
  if (typeof body === "object" && body !== null && "error" in body) {
    const error: unknown = (body as Record<string, unknown>).error;
    if (typeof error === "string" && error !== "") {
      return error;
    }
  }
  return fallback;
}

async function http<T = unknown>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  const headers = new Headers(init?.headers);
  if (!headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  const token = savedToken();
  if (token !== "") {
    headers.set("Authorization", `Bearer ${token}`);
  }
  try {
    response = await fetch(`${BASE}${path}`, { ...init, headers });
  } catch {
    throw new ApiError("Сервер недоступен", 0);
  }

  if (!response.ok) {
    const fallback = `${response.status} ${response.statusText}`;
    const body: unknown = await response.json().catch(() => null);
    throw new ApiError(messageFrom(body, fallback), response.status);
  }

  return response.status === 204
    ? (undefined as T)
    : ((await response.json()) as T);
}

export const api = {
  listNotes: (tag?: string) =>
    http<Note[]>(`/notes${tag ? `?tag=${encodeURIComponent(tag)}` : ""}`),
  createNote: (input: { title: string; body: string; tags: string[] }) =>
    http<Note>("/notes", { method: "POST", body: JSON.stringify(input) }),
  deleteNote: async (id: string): Promise<void> => {
    await http(`/notes/${id}`, { method: "DELETE" });
  },

  createCard: (input: { note_id: string; front: string; back: string }) =>
    http<Card>("/cards", { method: "POST", body: JSON.stringify(input) }),

  queue: () => http<Card[]>("/reviews/queue"),
  grade: (cardId: string, grade: Grade) =>
    http<Review>(`/reviews/${cardId}`, {
      method: "POST",
      body: JSON.stringify({ grade }),
    }),

  stats: () => http<Stats>("/stats"),
  publicProgress: () => http<PublicProgress>("/public/progress"),
};
