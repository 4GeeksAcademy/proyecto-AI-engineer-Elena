// Lectura y construcción de los query params del listado (R12, R13).
import type { CandidateFilters } from "@/types/candidate";
import { PAGE_SIZE } from "@/lib/constants";
import { isCandidateStage, isCandidateStatus } from "@/lib/labels";

interface ReadableParams {
  get(name: string): string | null;
}

// Descarta estados y etapas desconocidos; page = 1 si no es un entero ≥ 1.
export function parseListParams(searchParams: ReadableParams): CandidateFilters {
  const status = searchParams.get("status") ?? "";
  const stage = searchParams.get("stage") ?? "";
  const search = (searchParams.get("search") ?? "").trim();
  const rawPage = searchParams.get("page") ?? "";
  const page = /^\d+$/.test(rawPage) && Number(rawPage) >= 1 ? Number(rawPage) : 1;

  return {
    status: isCandidateStatus(status) ? status : undefined,
    stage: isCandidateStage(stage) ? stage : undefined,
    search: search || undefined,
    page,
  };
}

function toSearchParams(filters: CandidateFilters): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.status) params.set("status", filters.status);
  if (filters.stage) params.set("stage", filters.stage);
  if (filters.search) params.set("search", filters.search);
  if (filters.page > 1) params.set("page", String(filters.page));
  return params;
}

// Query de la URL del listado: omite los vacíos y page=1.
export function buildListQuery(filters: CandidateFilters): string {
  return toSearchParams(filters).toString();
}

// Query para GET /records: igual que la de la URL, con limit=20.
export function buildApiQuery(filters: CandidateFilters): string {
  const params = toSearchParams(filters);
  params.set("limit", String(PAGE_SIZE));
  return params.toString();
}
