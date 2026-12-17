"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import type { ReactNode } from "react";
import { STAGE_LABELS, STATUS_LABELS } from "@/lib/labels";
import { formatDate } from "@/lib/dates";
import { useCandidate } from "@/hooks/useCandidate";
import LoadingMessage from "@/components/feedback/LoadingMessage";
import ErrorMessage from "@/components/feedback/ErrorMessage";
import SuccessMessage from "@/components/feedback/SuccessMessage";
import StatusStageControls from "@/components/candidate/StatusStageControls";
import NotesSection from "@/components/notes/NotesSection";

interface CandidateDetailProps {
  id: string;
}

const NOT_PROVIDED = "No indicado";

const SAVED_MESSAGES: Record<string, string> = {
  created: "Candidatura registrada",
  updated: "Cambios guardados",
};

const linkClass = "text-blue-700 underline hover:text-blue-900";

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-sm text-zinc-500">{label}</dt>
      <dd className="text-zinc-900">{children}</dd>
    </div>
  );
}

// La API compartida no valida las URL: solo se enlazan las http(s); el resto se muestra como texto
// para no convertir en enlace esquemas peligrosos (javascript:, data:…).
function safeHttpUrl(value: string): string | null {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:" ? url.href : null;
  } catch {
    return null;
  }
}

function ExternalLink({ href }: { href: string | null }) {
  if (!href) return <>{NOT_PROVIDED}</>;
  const safe = safeHttpUrl(href);
  if (!safe) return <span className="break-all">{href}</span>;
  return (
    <a href={safe} target="_blank" rel="noopener noreferrer" className={`${linkClass} break-all`}>
      {href}
    </a>
  );
}

// Detalle de una candidatura (R17–R21).
export default function CandidateDetail({ id }: CandidateDetailProps) {
  const searchParams = useSearchParams();
  const { status, candidate, error, notFound, retry, updateStatusStage } = useCandidate(id);

  // La query del listado viaja con el detalle para volver al mismo sitio (R19), sin `saved`.
  const listParams = new URLSearchParams(searchParams.toString());
  const saved = listParams.get("saved");
  listParams.delete("saved");
  const listQuery = listParams.toString();
  const backHref = listQuery ? `/?${listQuery}` : "/";
  const editHref = `/candidates/${encodeURIComponent(id)}/edit${listQuery ? `?${listQuery}` : ""}`;
  const savedMessage = saved ? SAVED_MESSAGES[saved] : undefined;

  const backLink = (
    <Link href={backHref} className={linkClass}>
      ← Volver al listado
    </Link>
  );

  if (status === "loading") {
    return (
      <div className="flex flex-col gap-4">
        {backLink}
        <LoadingMessage text="Cargando candidatura…" />
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="flex flex-col gap-4">
        <h1 className="text-2xl font-semibold">Candidatura no encontrada</h1>
        <Link href={backHref} className={linkClass}>
          Volver al listado
        </Link>
      </div>
    );
  }

  if (status === "error" || !candidate) {
    return (
      <div className="flex flex-col gap-4">
        {backLink}
        <ErrorMessage message={error?.message ?? ""} onRetry={retry} />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {backLink}

      <header className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-2xl font-semibold">{candidate.full_name}</h1>
          <Link
            href={editHref}
            className="rounded-md border border-zinc-300 bg-white px-4 py-2 text-sm font-medium hover:bg-zinc-100"
          >
            Editar datos
          </Link>
        </div>
        {savedMessage && <SuccessMessage message={savedMessage} />}
      </header>

      <section aria-labelledby="data-title" className="flex flex-col gap-3">
        <h2 id="data-title" className="text-lg font-semibold">
          Datos de la candidatura
        </h2>
        <dl className="grid gap-4 sm:grid-cols-2">
          <Field label="Email">
            <a href={`mailto:${candidate.email}`} className={linkClass}>
              {candidate.email}
            </a>
          </Field>
          <Field label="Teléfono">
            {candidate.phone ? (
              <a href={`tel:${candidate.phone}`} className={linkClass}>
                {candidate.phone}
              </a>
            ) : (
              NOT_PROVIDED
            )}
          </Field>
          <Field label="Puesto">{candidate.position ?? NOT_PROVIDED}</Field>
          <Field label="Años de experiencia">{candidate.experience_years}</Field>
          <Field label="LinkedIn">
            <ExternalLink href={candidate.linkedin_url} />
          </Field>
          <Field label="CV">
            <ExternalLink href={candidate.cv_url} />
          </Field>
          <Field label="Estado">{STATUS_LABELS[candidate.status]}</Field>
          <Field label="Etapa">{STAGE_LABELS[candidate.stage]}</Field>
          <Field label="Fecha de aplicación">{formatDate(candidate.applied_at)}</Field>
          <Field label="Última actualización">{formatDate(candidate.updated_at)}</Field>
        </dl>
      </section>

      <StatusStageControls candidate={candidate} onSave={updateStatusStage} />

      <NotesSection candidateId={candidate.id} />
    </div>
  );
}
