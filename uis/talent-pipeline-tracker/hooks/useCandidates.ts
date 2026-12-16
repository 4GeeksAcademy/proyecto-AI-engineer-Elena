"use client";

import { useCallback, useEffect, useState } from "react";
import type { CandidateFilters, CandidatesResponse } from "@/types/candidate";
import { getCandidates } from "@/services/candidates";
import { ApiError, MESSAGES } from "@/services/apiError";

export type LoadStatus = "loading" | "success" | "error";

interface LoadResult {
  key: string;
  data: CandidatesResponse | null;
  error: ApiError | null;
}

function toApiError(error: unknown): ApiError {
  return error instanceof ApiError ? error : new ApiError(0, MESSAGES.generic);
}

// Carga el listado cuando cambian los filtros (R12, R15, R33).
// El resultado se guarda con la clave de la petición que lo produjo: si llega una respuesta
// de unos filtros anteriores, se descarta, y mientras no hay resultado para la clave actual
// el estado es "loading".
export function useCandidates(filters: CandidateFilters) {
  const { status: statusFilter, stage, search, page } = filters;
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<LoadResult | null>(null);

  const key = JSON.stringify([statusFilter, stage, search, page, attempt]);

  useEffect(() => {
    let cancelled = false;
    getCandidates({ status: statusFilter, stage, search, page })
      .then((data) => {
        if (!cancelled) setResult({ key, data, error: null });
      })
      .catch((error: unknown) => {
        if (!cancelled) setResult({ key, data: null, error: toApiError(error) });
      });
    return () => {
      cancelled = true;
    };
  }, [key, statusFilter, stage, search, page]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);

  const current = result?.key === key ? result : null;
  const status: LoadStatus = !current ? "loading" : current.error ? "error" : "success";

  return {
    status,
    data: current?.data ?? null,
    error: current?.error ?? null,
    retry,
  };
}
