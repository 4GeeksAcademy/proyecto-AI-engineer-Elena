"use client";

import { useCallback, useEffect, useState } from "react";
import type { Note } from "@/types/candidate";
import { addNote, deleteNote, getNotes } from "@/services/notes";
import { ApiError, MESSAGES } from "@/services/apiError";
import type { LoadStatus } from "@/hooks/useCandidates";

export type OperationStatus = "idle" | "pending" | "success" | "error";

interface LoadResult {
  key: string;
  notes: Note[];
  error: ApiError | null;
}

function toMessage(error: unknown): string {
  return error instanceof ApiError ? error.message : MESSAGES.generic;
}

// De más reciente a más antigua, sobre una copia (R23).
function sortNewestFirst(notes: Note[]): Note[] {
  return [...notes].sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
}

// Notas internas de una candidatura, independientes de la ficha (R22–R25, R33, R35).
export function useNotes(id: string) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<LoadResult | null>(null);

  const [addStatus, setAddStatus] = useState<OperationStatus>("idle");
  const [addError, setAddError] = useState<string | null>(null);
  const [removeStatus, setRemoveStatus] = useState<OperationStatus>("idle");
  const [removeError, setRemoveError] = useState<string | null>(null);
  const [removingId, setRemovingId] = useState<string | null>(null);

  const key = JSON.stringify([id, attempt]);

  useEffect(() => {
    let cancelled = false;
    getNotes(id)
      .then((response) => {
        if (!cancelled) setResult({ key, notes: sortNewestFirst(response.data), error: null });
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setResult({
            key,
            notes: [],
            error: error instanceof ApiError ? error : new ApiError(0, MESSAGES.generic),
          });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [key, id]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);

  // Devuelve true si la nota se creó, para que el formulario se vacíe.
  const add = useCallback(
    async (content: string): Promise<boolean> => {
      setAddStatus("pending");
      setAddError(null);
      setRemoveStatus("idle");
      try {
        const note = await addNote(id, content);
        setResult((prev) => (prev && prev.key === key ? { ...prev, notes: [note, ...prev.notes] } : prev));
        setAddStatus("success");
        return true;
      } catch (error: unknown) {
        setAddError(toMessage(error));
        setAddStatus("error");
        return false;
      }
    },
    [id, key],
  );

  const remove = useCallback(
    async (noteId: string): Promise<void> => {
      setRemoveStatus("pending");
      setRemoveError(null);
      setRemovingId(noteId);
      setAddStatus("idle");
      try {
        await deleteNote(id, noteId);
        setResult((prev) =>
          prev && prev.key === key ? { ...prev, notes: prev.notes.filter((note) => note.id !== noteId) } : prev,
        );
        setRemoveStatus("success");
      } catch (error: unknown) {
        setRemoveError(toMessage(error));
        setRemoveStatus("error");
      } finally {
        setRemovingId(null);
      }
    },
    [id, key],
  );

  const current = result?.key === key ? result : null;
  const status: LoadStatus = !current ? "loading" : current.error ? "error" : "success";

  return {
    status,
    notes: current?.notes ?? [],
    error: current?.error ?? null,
    retry,
    add,
    addStatus,
    addError,
    remove,
    removeStatus,
    removeError,
    removingId,
  };
}
