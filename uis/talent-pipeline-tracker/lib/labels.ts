// Único mapa de etiquetas visibles de estado y etapa (R1). Literales del briefing.
import type { CandidateStage, CandidateStatus } from "@/types/candidate";

export const STATUS_LABELS: Record<CandidateStatus, string> = {
  received: "Recibida",
  in_progress: "En proceso",
  selected: "Seleccionada",
  discarded: "Descartada",
};

export const STAGE_LABELS: Record<CandidateStage, string> = {
  pending: "Pendiente de revisión",
  review: "En revisión",
  personal_interview: "Entrevista personal",
  technical_interview: "Entrevista técnica",
  offer_presented: "Oferta presentada",
};

export interface LabelOption<T extends string> {
  value: T;
  label: string;
}

// Opciones de los desplegables, en el orden del briefing.
export const STATUS_OPTIONS: LabelOption<CandidateStatus>[] = (
  ["received", "in_progress", "selected", "discarded"] as const
).map((value) => ({ value, label: STATUS_LABELS[value] }));

export const STAGE_OPTIONS: LabelOption<CandidateStage>[] = (
  ["pending", "review", "personal_interview", "technical_interview", "offer_presented"] as const
).map((value) => ({ value, label: STAGE_LABELS[value] }));

export function isCandidateStatus(value: string): value is CandidateStatus {
  return Object.hasOwn(STATUS_LABELS, value);
}

export function isCandidateStage(value: string): value is CandidateStage {
  return Object.hasOwn(STAGE_LABELS, value);
}
