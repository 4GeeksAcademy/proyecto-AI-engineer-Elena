"use client";

import { useCallback, useEffect, useState } from "react";
import type { Candidate, CandidatePatch } from "@/types/candidate";
import { getCandidate, patchCandidate } from "@/services/candidates";
import { ApiError, MESSAGES } from "@/services/apiError";
import type { LoadStatus } from "@/hooks/useCandidates";

interface LoadResult {
  key: string;
  candidate: Candidate | null;
  error: ApiError | null;
}

function toApiError(error: unknown): ApiError {
  return error instanceof ApiError ? error : new ApiError(0, MESSAGES.generic);
}

// Carga una candidatura y permite cambiar su estado y etapa (R17, R20, R33, R35).
export function useCandidate(id: string) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<LoadResult | null>(null);

  const key = JSON.stringify([id, attempt]);

  useEffect(() => {
    let cancelled = false;
    getCandidate(id)
      .then((candidate) => {
        if (!cancelled) setResult({ key, candidate, error: null });
      })
      .catch((error: unknown) => {
        if (!cancelled) setResult({ key, candidate: null, error: toApiError(error) });
      });
    return () => {
      cancelled = true;
    };
  }, [key, id]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);

  // PATCH y sustitución por la candidatura devuelta. Si falla, lanza el ApiError
  // para que el control que lo pidió vuelva a su valor y muestre el error.
  const updateStatusStage = useCallback(
    async (patch: CandidatePatch): Promise<Candidate> => {
      try {
        const updated = await patchCandidate(id, patch);
        setResult({ key, candidate: updated, error: null });
        return updated;
      } catch (error: unknown) {
        throw toApiError(error);
      }
    },
    [id, key],
  );

  const current = result?.key === key ? result : null;
  const status: LoadStatus = !current ? "loading" : current.error ? "error" : "success";

  return {
    status,
    candidate: current?.candidate ?? null,
    error: current?.error ?? null,
    notFound: current?.error?.status === 404,
    retry,
    updateStatusStage,
  };
}
