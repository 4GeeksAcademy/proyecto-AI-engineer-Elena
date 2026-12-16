"use client";

import { useRouter } from "next/navigation";
import type { CandidateInput } from "@/types/candidate";
import { DEFAULT_POSITION } from "@/lib/constants";
import type { CandidateFormValues } from "@/lib/validation";
import { createCandidate } from "@/services/candidates";
import CandidateForm from "@/components/form/CandidateForm";

const INITIAL_VALUES: CandidateFormValues = {
  full_name: "",
  email: "",
  phone: "",
  position: DEFAULT_POSITION,
  experience_years: "",
  linkedin_url: "",
  cv_url: "",
};

// Alta de candidatura: formulario vacío con el puesto por defecto (R31, R35).
export default function NewCandidatePage() {
  const router = useRouter();

  async function handleSubmit(input: CandidateInput) {
    const created = await createCandidate(input);
    router.push(`/candidates/${encodeURIComponent(created.id)}?saved=created`);
    return created;
  }

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-8">
      <h1 className="mb-6 text-2xl font-semibold">Nueva candidatura</h1>
      <CandidateForm initialValues={INITIAL_VALUES} onSubmit={handleSubmit} />
    </main>
  );
}
