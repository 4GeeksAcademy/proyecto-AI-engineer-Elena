interface SuccessMessageProps {
  message: string;
}

// Aviso de éxito dentro de la sección que lo provoca, sin toasts (R33, R34).
export default function SuccessMessage({ message }: SuccessMessageProps) {
  return (
    <p
      role="status"
      className="rounded-md border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800"
    >
      {message}
    </p>
  );
}
