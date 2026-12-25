import type { ApiErrorBody, ApiSuccess } from "@/types";

export const TOKEN_KEY = "access-token";

type Query = Record<string, string | number | undefined>;

export class ApiError extends Error {
  constructor(
    message: string,
    readonly code: string,
    /** HTTP status, or 0 when the server could not be reached. */
    readonly status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function request<T>(
  method: string,
  path: string,
  { body, query }: { body?: unknown; query?: Query } = {},
): Promise<ApiSuccess<T>> {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined && value !== "") params.set(key, String(value));
  }
  const search = params.size > 0 ? `?${params}` : "";

  const headers: Record<string, string> = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  const token =
    typeof window === "undefined" ? null : localStorage.getItem(TOKEN_KEY);
  if (token) headers.Authorization = `Bearer ${token}`;

  let response: Response;
  try {
    response = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL}${path}${search}`,
      {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
      },
    );
  } catch {
    throw new ApiError(
      "Could not reach the server. Check your connection and try again.",
      "NETWORK_ERROR",
      0,
    );
  }

  // The host can answer with an HTML error page, so the body may not be JSON.
  const json = await response.json().catch(() => null);
  if (!response.ok || json === null) {
    const error = json as Partial<ApiErrorBody> | null;
    throw new ApiError(
      error?.message ?? "Something went wrong. Please try again.",
      error?.code ?? "UNKNOWN_ERROR",
      response.status,
    );
  }
  return json as ApiSuccess<T>;
}

/** Paths are relative to NEXT_PUBLIC_API_URL, for example `/campaigns`. */
export const api = {
  get: <T>(path: string, query?: Query) => request<T>("GET", path, { query }),
  post: <T>(path: string, body?: unknown) => request<T>("POST", path, { body }),
  patch: <T>(path: string, body?: unknown) =>
    request<T>("PATCH", path, { body }),
  delete: <T>(path: string) => request<T>("DELETE", path),
};
