// Error tipado de la API con mensajes en español para la UI (R7, R8, R30).
// Los `msg` en inglés de la API no se copian nunca.
import type { CandidateInput } from "@/types/candidate";

export type ApiFieldName = keyof CandidateInput | "content";

export type ApiFieldErrors = Partial<Record<ApiFieldName, string>>;

export const NETWORK_ERROR_STATUS = 0;

export const MESSAGES = {
  notFound: "Candidatura no encontrada",
  noteNotFound: "Esta nota ya no existe",
  validation: "Los datos enviados no son válidos. Revísalos e inténtalo de nuevo.",
  network: "No se ha podido conectar con el servidor. Inténtalo de nuevo.",
  generic: "Se ha producido un error inesperado. Inténtalo de nuevo.",
} as const;

const FIELD_MESSAGES: Record<ApiFieldName, string> = {
  full_name: "El servidor no ha aceptado el nombre completo. Revísalo.",
  email: "El servidor no ha aceptado el email. Revisa que tenga un formato válido.",
  phone: "El servidor no ha aceptado el teléfono. Revísalo.",
  position: "El servidor no ha aceptado el puesto. Revísalo.",
  experience_years: "El servidor no ha aceptado los años de experiencia. Revísalos.",
  linkedin_url: "El servidor no ha aceptado el enlace de LinkedIn. Revísalo.",
  cv_url: "El servidor no ha aceptado el enlace al CV. Revísalo.",
  content: "El servidor no ha aceptado la nota. Revisa que no esté vacía.",
};

export class ApiError extends Error {
  readonly status: number;
  readonly fieldErrors?: ApiFieldErrors;

  constructor(status: number, message: string, fieldErrors?: ApiFieldErrors) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isApiFieldName(value: unknown): value is ApiFieldName {
  return typeof value === "string" && Object.hasOwn(FIELD_MESSAGES, value);
}

// 422: { detail: [{ loc: ["body", "<campo>"], msg, ... }] } → errores por campo conocido.
function toFieldErrors(body: unknown): ApiFieldErrors | undefined {
  if (!isRecord(body) || !Array.isArray(body.detail)) return undefined;
  const fieldErrors: ApiFieldErrors = {};
  for (const item of body.detail) {
    if (!isRecord(item) || !Array.isArray(item.loc)) continue;
    const field: unknown = item.loc[1];
    if (item.loc[0] === "body" && isApiFieldName(field)) fieldErrors[field] = FIELD_MESSAGES[field];
  }
  return Object.keys(fieldErrors).length > 0 ? fieldErrors : undefined;
}

// Convierte una respuesta no exitosa (ya leída) en ApiError. Entiende 404 { error } y 422 { detail }.
// `notFoundMessage` permite que cada endpoint dé su propio texto de 404 (p. ej. las notas).
export function toApiError(
  status: number,
  body: unknown,
  notFoundMessage: string = MESSAGES.notFound,
): ApiError {
  if (status === 404) return new ApiError(status, notFoundMessage);
  if (status === 422) return new ApiError(status, MESSAGES.validation, toFieldErrors(body));
  return new ApiError(status, MESSAGES.generic);
}

export function networkError(): ApiError {
  return new ApiError(NETWORK_ERROR_STATUS, MESSAGES.network);
}
