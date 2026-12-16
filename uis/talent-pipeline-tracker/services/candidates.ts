// Endpoints de /records (spec §5). Una función por endpoint.
import type {
  Candidate,
  CandidateFilters,
  CandidateInput,
  CandidatePatch,
  CandidatesResponse,
} from "@/types/candidate";
import { buildApiQuery } from "@/lib/queryParams";
import { request } from "@/services/apiClient";

export async function getCandidates(filters: CandidateFilters): Promise<CandidatesResponse> {
  return request<CandidatesResponse>(`/records?${buildApiQuery(filters)}`);
}

export async function getCandidate(id: string): Promise<Candidate> {
  return request<Candidate>(`/records/${encodeURIComponent(id)}`);
}

export async function createCandidate(input: CandidateInput): Promise<Candidate> {
  return request<Candidate>("/records", { method: "POST", body: input });
}

export async function updateCandidate(id: string, input: CandidateInput): Promise<Candidate> {
  return request<Candidate>(`/records/${encodeURIComponent(id)}`, { method: "PUT", body: input });
}

export async function patchCandidate(id: string, patch: CandidatePatch): Promise<Candidate> {
  return request<Candidate>(`/records/${encodeURIComponent(id)}`, { method: "PATCH", body: patch });
}
