"use client";

import { useState, type FormEvent } from "react";

interface NoteFormProps {
  submitting: boolean;
  onAdd: (content: string) => Promise<boolean>;
}

// Campo y botón "Añadir nota" (R24, R32).
export default function NoteForm({ submitting, onAdd }: NoteFormProps) {
  const [content, setContent] = useState("");
  const trimmed = content.trim();

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!trimmed || submitting) return;
    const created = await onAdd(trimmed);
    if (created) setContent("");
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-2">
      <label htmlFor="new-note" className="text-sm font-medium text-zinc-700">
        Nueva nota
      </label>
      <textarea
        id="new-note"
        value={content}
        onChange={(event) => setContent(event.target.value)}
        rows={3}
        className="rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm"
      />
      <button
        type="submit"
        disabled={!trimmed || submitting}
        className="self-start rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {submitting ? "Añadiendo…" : "Añadir nota"}
      </button>
    </form>
  );
}
