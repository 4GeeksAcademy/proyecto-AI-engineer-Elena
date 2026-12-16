// Cliente HTTP de la app: único `fetch` (R7, R8).
import { ApiError, MESSAGES, networkError, toApiError } from "@/services/apiError";

const BASE_URL = process.env.NEXT_PUBLIC_API_URL;

interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  notFoundMessage?: string;
}

async function readJson(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return undefined;
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = "GET", body, notFoundMessage } = options;

  let response: Response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method,
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store",
    });
  } catch {
    // fetch solo rechaza si no hay respuesta (red caída, servidor inaccesible, CORS).
    throw networkError();
  }

  const data = await readJson(response);
  if (!response.ok) throw toApiError(response.status, data, notFoundMessage);

  // 204 sin cuerpo (DELETE): no hay nada que devolver.
  if (response.status === 204) return undefined as T;
  if (data === undefined) throw new ApiError(response.status, MESSAGES.generic);
  return data as T;
}
