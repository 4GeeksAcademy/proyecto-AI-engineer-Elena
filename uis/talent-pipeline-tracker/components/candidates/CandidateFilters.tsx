"use client";

import type { CandidateStage, CandidateStatus } from "@/types/candidate";
import { STAGE_OPTIONS, STATUS_OPTIONS } from "@/lib/labels";

interface CandidateFiltersProps {
  status?: CandidateStatus;
  stage?: CandidateStage;
  onStatusChange: (value: string) => void;
  onStageChange: (value: string) => void;
}

const selectClass = "rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm";

// Desplegables Estado y Etapa con "Todos" y las etiquetas del briefing (R1, R10).
export default function CandidateFilters({
  status,
  stage,
  onStatusChange,
  onStageChange,
}: CandidateFiltersProps) {
  return (
    <>
      <label className="flex flex-col gap-1 text-sm font-medium text-zinc-700">
        Estado
        <select
          className={selectClass}
          value={status ?? ""}
          onChange={(event) => onStatusChange(event.target.value)}
        >
          <option value="">Todos</option>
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
          value={stage ?? ""}
          onChange={(event) => onStageChange(event.target.value)}
        >
          <option value="">Todos</option>
          {STAGE_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
    </>
  );
}
