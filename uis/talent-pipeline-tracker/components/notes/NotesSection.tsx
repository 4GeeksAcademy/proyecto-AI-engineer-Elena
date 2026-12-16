"use client";

import { useNotes } from "@/hooks/useNotes";
import LoadingMessage from "@/components/feedback/LoadingMessage";
import ErrorMessage from "@/components/feedback/ErrorMessage";
import SuccessMessage from "@/components/feedback/SuccessMessage";
import NoteForm from "@/components/notes/NoteForm";
import NoteList from "@/components/notes/NoteList";

interface NotesSectionProps {
  candidateId: string;
}

// Notas internas: carga y errores propios, sin afectar a la ficha (R22, R27, R34).
export default function NotesSection({ candidateId }: NotesSectionProps) {
  const {
    status,
    notes,
    error,
    retry,
    add,
    addStatus,
    addError,
    remove,
    removeStatus,
    removeError,
    removingId,
  } = useNotes(candidateId);

  return (
    <section aria-labelledby="notes-title" className="flex flex-col gap-4">
      <h2 id="notes-title" className="text-lg font-semibold">
        Notas internas
      </h2>

      {status === "loading" && <LoadingMessage text="Cargando notas…" />}

      {status === "error" && error && <ErrorMessage message={error.message} onRetry={retry} />}

      {status === "success" && (
        <>
          <NoteForm submitting={addStatus === "pending"} onAdd={add} />
          {addStatus === "success" && <SuccessMessage message="Nota añadida" />}
          {addStatus === "error" && addError && <ErrorMessage message={addError} />}
          {removeStatus === "success" && <SuccessMessage message="Nota eliminada" />}
          {removeStatus === "error" && removeError && <ErrorMessage message={removeError} />}
          <NoteList notes={notes} removingId={removingId} onRemove={(noteId) => void remove(noteId)} />
        </>
      )}
    </section>
  );
}
