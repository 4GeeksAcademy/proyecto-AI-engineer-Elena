"use client";

import type { Note } from "@/types/candidate";
import { formatDate } from "@/lib/dates";

interface NoteListProps {
  notes: Note[];
  removingId: string | null;
  onRemove: (noteId: string) => void;
}

// Notas con su fecha y botón "Eliminar" con confirmación previa (R23, R25).
export default function NoteList({ notes, removingId, onRemove }: NoteListProps) {
  if (notes.length === 0) {
    return <p className="text-sm text-zinc-600">Todavía no hay notas.</p>;
  }

  return (
    <ul className="flex flex-col gap-3">
      {notes.map((note) => {
        const removing = removingId === note.id;
        return (
          <li key={note.id} className="flex flex-col gap-2 rounded-md border border-zinc-200 p-3">
            <p className="whitespace-pre-wrap text-sm text-zinc-900">{note.content}</p>
            <div className="flex items-center justify-between gap-4 text-xs text-zinc-500">
              <span>{formatDate(note.created_at)}</span>
              <button
                type="button"
                disabled={removingId !== null}
                onClick={() => {
                  if (window.confirm("¿Eliminar esta nota? Esta acción no se puede deshacer.")) onRemove(note.id);
                }}
                className="rounded-md border border-zinc-300 bg-white px-2 py-1 font-medium text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {removing ? "Eliminando…" : "Eliminar"}
              </button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
