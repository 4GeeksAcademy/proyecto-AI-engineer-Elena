// Endpoints de /records/:id/notes (spec §5).
import type { Note, NotesResponse } from "@/types/candidate";
import { request } from "@/services/apiClient";
import { MESSAGES } from "@/services/apiError";

function notesPath(id: string): string {
  return `/records/${encodeURIComponent(id)}/notes`;
}

export async function getNotes(id: string): Promise<NotesResponse> {
  return request<NotesResponse>(notesPath(id), { notFoundMessage: MESSAGES.noteNotFound });
}

// La API devuelve la nota creada sin envolver.
export async function addNote(id: string, content: string): Promise<Note> {
  return request<Note>(notesPath(id), {
    method: "POST",
    body: { content },
    notFoundMessage: MESSAGES.noteNotFound,
  });
}

// 204 sin cuerpo.
export async function deleteNote(id: string, noteId: string): Promise<void> {
  await request<void>(`${notesPath(id)}/${encodeURIComponent(noteId)}`, {
    method: "DELETE",
    notFoundMessage: MESSAGES.noteNotFound,
  });
}
