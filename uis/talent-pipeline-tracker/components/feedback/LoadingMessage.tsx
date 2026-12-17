interface LoadingMessageProps {
  text?: string;
}

// Indicador de carga que se muestra dentro de la sección que lo usa (R15, R33, R34).
export default function LoadingMessage({ text = "Cargando…" }: LoadingMessageProps) {
  return (
    <p role="status" className="py-6 text-sm text-zinc-600">
      {text}
    </p>
  );
}
