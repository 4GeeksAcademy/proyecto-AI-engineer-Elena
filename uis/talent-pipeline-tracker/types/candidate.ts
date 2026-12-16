// Tipos de la API del Talent Pipeline Tracker (spec 004, §2 y §3).

export type CandidateStatus = "received" | "in_progress" | "selected" | "discarded";

export type CandidateStage =
  | "pending"
  | "review"
  | "personal_interview"
  | "technical_interview"
  | "offer_presented";

// El listado de la API incluye además un array `notes`, que se ignora a propósito (R4).
export interface Candidate {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  position: string | null;
  linkedin_url: string | null;
  cv_url: string | null;
  status: CandidateStatus;
  stage: CandidateStage;
  experience_years: number;
  notes_count: number;
  applied_at: string;
  updated_at: string;
}

export interface Note {
  id: string;
  record_id: string;
  content: string;
  created_at: string;
}

export interface CandidatesResponse {
  total: number;
  page: number;
  limit: number;
  data: Candidate[];
}

export interface NotesResponse {
  data: Note[];
  meta: {
    total: number;
  };
}

// Cuerpo de POST y PUT /records.
export interface CandidateInput {
  full_name: string;
  email: string;
  phone: string;
  position: string;
  experience_years: number;
  linkedin_url: string | null;
  cv_url: string | null;
}

// Cuerpo de PATCH /records/:id.
export interface CandidatePatch {
  status?: CandidateStatus;
  stage?: CandidateStage;
}

export interface CandidateFilters {
  status?: CandidateStatus;
  stage?: CandidateStage;
  search?: string;
  page: number;
}
