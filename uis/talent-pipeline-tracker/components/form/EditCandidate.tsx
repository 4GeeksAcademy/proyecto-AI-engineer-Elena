"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import type { CandidateInput } from "@/types/candidate";
import { toFormValues } from "@/lib/validation";
import { updateCandidate } from "@/services/candidates";
import { useCandidate } from "@/hooks/useCandidate";
import LoadingMessage from "@/components/feedback/LoadingMessage";
import ErrorMessage from "@/components/feedback/ErrorMessage";
import CandidateForm from "@/components/form/CandidateForm";

interface EditCandidateProps {
  id: string;
}

const linkClass = "text-blue-700 underline hover:text-blue-900";

// Edición: carga la candidatura y rellena el formulario (R31, R35).
export default function EditCandidate({ id }: EditCandidateProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { status, candidate, error, notFound, retry } = useCandidate(id);

  // La query del listado sigue viajando para que "Volver al listado" funcione tras guardar (R19).
  const listParams = new URLSearchParams(searchParams.toString());
  listParams.delete("saved");
  const listQuery = listParams.toString();
  const detailHref = `/candidates/${encodeURIComponent(id)}${listQuery ? `?${listQuery}` : ""}`;

  async function handleSubmit(input: CandidateInput) {
    const updated = await updateCandidate(id, input);
    const params = new URLSearchParams(listParams);
    params.set("saved", "updated");
    router.push(`/candidates/${encodeURIComponent(id)}?${params.toString()}`);
    return updated;
  }

  if (status === "loading") return <LoadingMessage text="Cargando candidatura…" />;

  if (notFound) {
    return (
      <div className="flex flex-col gap-4">
        <h1 className="text-2xl font-semibold">Candidatura no encontrada</h1>
        <Link href={listQuery ? `/?${listQuery}` : "/"} className={linkClass}>
          Volver al listado
        </Link>
      </div>
    );
  }

  if (status === "error" || !candidate) {
    return <ErrorMessage message={error?.message ?? ""} onRetry={retry} />;
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">Editar candidatura</h1>
        <Link href={detailHref} className={linkClass}>
          Cancelar
        </Link>
      </div>
      <CandidateForm initialValues={toFormValues(candidate)} onSubmit={handleSubmit} />
    </div>
  );
}
