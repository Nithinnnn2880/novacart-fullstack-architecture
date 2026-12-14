import type { HttpLogEntry, HttpMethod } from "@/types/store";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "";

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

type LogListener = (entry: HttpLogEntry) => void;
const listeners = new Set<LogListener>();

export function subscribeApiLogs(listener: LogListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function emitLog(entry: HttpLogEntry) {
  listeners.forEach((listener) => listener(entry));
}

async function request<T>(
  method: HttpMethod,
  path: string,
  body?: unknown,
  summary?: string
): Promise<T> {
  const url = `${API_BASE_URL}${path}`;
  const start = performance.now();

  const headers: HeadersInit = {
    "Content-Type": "application/json",
  };

  const response = await fetch(url, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });

  const durationMs = Math.round(performance.now() - start);
  let payload: unknown = null;

  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  emitLog({
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    method,
    url: path,
    status: response.status,
    durationMs,
    timestamp: new Date().toLocaleTimeString(),
    summary: summary ?? `${method} ${path}`,
    edgeCache: response.headers.get("x-edge-cache") ?? undefined,
    edgeUpstream: response.headers.get("x-edge-upstream") ?? undefined,
  });

  if (!response.ok) {
    const errorMessage =
      typeof payload === "object" &&
      payload !== null &&
      "error" in payload &&
      typeof (payload as { error: unknown }).error === "string"
        ? (payload as { error: string }).error
        : `Request failed with status ${response.status}`;
    throw new ApiError(errorMessage, response.status);
  }

  return payload as T;
}

export const apiClient = {
  get: <T>(path: string, summary?: string) => request<T>("GET", path, undefined, summary),
  post: <T>(path: string, body: unknown, summary?: string) => request<T>("POST", path, body, summary),
  put: <T>(path: string, body: unknown, summary?: string) => request<T>("PUT", path, body, summary),
  del: <T>(path: string, summary?: string) => request<T>("DELETE", path, undefined, summary),
};
