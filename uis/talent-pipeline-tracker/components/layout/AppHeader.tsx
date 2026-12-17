import Link from "next/link";

export default function AppHeader() {
  return (
    <header className="border-b border-zinc-200 bg-white">
      <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-4 px-6 py-4">
        <Link href="/" className="text-lg font-semibold text-zinc-900">
          HealthCore · People — Asistente de Dirección (Austin)
        </Link>
        <Link
          href="/candidates/new"
          className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700"
        >
          Nueva candidatura
        </Link>
      </div>
    </header>
  );
}
