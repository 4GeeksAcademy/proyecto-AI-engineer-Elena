"use client";

import { useState } from "react";
import type { Candidate, CandidatePatch } from "@/types/candidate";
import { STAGE_OPTIONS, STATUS_OPTIONS, isCandidateStage, isCandidateStatus } from "@/lib/labels";
import { ApiError, MESSAGES } from "@/services/apiError";
import ErrorMessage from "@/components/feedback/ErrorMessage";
import SuccessMessage from "@/components/feedback/SuccessMessage";

interface StatusStageControlsProps {
  candidate: Candidate;
  onSave: (patch: CandidatePatch) => Promise<Candidate>;
}

const selectClass =
  "rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm disabled:cursor-wait disabled:opacity-60";

// Estado y etapa: PATCH al cambiar el desplegable, sin botón de guardar (R2, R20, R33–R35).
// Cualquier combinación es válida: no hay reglas entre estado y etapa.
export default function StatusStageControls({ candidate, onSave }: StatusStageControlsProps) {
  // Valor elegido mientras se guarda; al terminar se vuelve a mostrar el de la candidatura
  // (el nuevo si fue bien, el anterior si falló).
  const [pending, setPending] = useState<CandidatePatch | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const saving = pending !== null;

  async function save(patch: CandidatePatch) {
    setPending(patch);
    setError(null);
    setSaved(false);
    try {
      await onSave(patch);
      setSaved(true);
    } catch (caught: unknown) {
      setError(caught instanceof ApiError ? caught.message : MESSAGES.generic);
    } finally {
      setPending(null);
    }
  }

  return (
    <section aria-labelledby="status-stage-title" className="flex flex-col gap-3">
      <h2 id="status-stage-title" className="text-lg font-semibold">
        Estado y etapa
      </h2>
      <div className="flex flex-wrap gap-4">
        <label className="flex flex-col gap-1 text-sm font-medium text-zinc-700">
          Estado
          <select
            className={selectClass}
            value={pending?.status ?? candidate.status}
            disabled={saving}
            onChange={(event) => {
              const value = event.target.value;
              if (isCandidateStatus(value)) void save({ status: value });
            }}
          >
            {STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium text-zinc-700">
          Etapa
          <select
            className={selectClass}
            value={pending?.stage ?? candidate.stage}
            disabled={saving}
            onChange={(event) => {
              const value = event.target.value;
              if (isCandidateStage(value)) void save({ stage: value });
            }}
          >
            {STAGE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
      </div>
      {saving && (
        <p role="status" className="text-sm text-zinc-600">
          Guardando…
        </p>
      )}
      {saved && <SuccessMessage message="Cambios guardados" />}
      {error && <ErrorMessage message={error} />}
    </section>
  );
}
