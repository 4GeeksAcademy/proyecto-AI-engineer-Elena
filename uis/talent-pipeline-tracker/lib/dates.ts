const dateFormatter = new Intl.DateTimeFormat("es-ES", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

// "2026-12-15T10:00:00Z" → "15 dic 2026" (sin el punto final del mes abreviado).
export function formatDate(iso: string): string {
  return dateFormatter
    .formatToParts(new Date(iso))
    .map((part) => (part.type === "month" ? part.value.replace(/\.$/, "") : part.value))
    .join("");
}
