"use client";

interface ErrorMessageProps {
  message: string;
  onRetry?: () => void;
}

// Error dentro de la sección que lo provoca, con "Reintentar" opcional (R15, R33, R34).
export default function ErrorMessage({ message, onRetry }: ErrorMessageProps) {
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center gap-3 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
    >
      <span>{message}</span>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="rounded-md border border-red-300 bg-white px-3 py-1 font-medium hover:bg-red-100"
        >
          Reintentar
        </button>
      )}
    </div>
  );
}
