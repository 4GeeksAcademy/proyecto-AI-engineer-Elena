"use client";

import { useEffect, useRef, useState } from "react";
import { DEBOUNCE_MS } from "@/lib/constants";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";

interface SearchInputProps {
  // Valor de `search` en la URL.
  value: string;
  onSearch: (search: string) => void;
}

// Búsqueda por nombre o email: estado local del texto y `search` en la URL con debounce (R11, R14).
export default function SearchInput({ value, onSearch }: SearchInputProps) {
  const [text, setText] = useState(value);
  const [syncedValue, setSyncedValue] = useState(value);

  // Si la URL cambia desde fuera (p. ej. "Limpiar filtros" o atrás/adelante), el campo la sigue.
  if (value !== syncedValue) {
    setSyncedValue(value);
    if (value !== text.trim()) setText(value);
  }

  const debounced = useDebouncedValue(text, DEBOUNCE_MS);
  const lastSent = useRef(value);

  useEffect(() => {
    const next = debounced.trim();
    if (next === lastSent.current) return;
    lastSent.current = next;
    onSearch(next);
  }, [debounced, onSearch]);

  return (
    <label className="flex min-w-60 flex-1 flex-col gap-1 text-sm font-medium text-zinc-700">
      Buscar
      <input
        type="search"
        value={text}
        onChange={(event) => setText(event.target.value)}
        placeholder="Nombre o email"
        className="rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm font-normal"
      />
    </label>
  );
}
