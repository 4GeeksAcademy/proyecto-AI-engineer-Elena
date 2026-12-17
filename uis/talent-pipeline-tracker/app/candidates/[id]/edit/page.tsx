import { Suspense } from "react";
import EditCandidate from "@/components/form/EditCandidate";
import LoadingMessage from "@/components/feedback/LoadingMessage";

// `params` es una Promise en Next 16: se resuelve dentro de <Suspense> (cacheComponents).
async function EditForParams({ params }: { params: PageProps<"/candidates/[id]/edit">["params"] }) {
  const { id } = await params;
  return <EditCandidate id={id} />;
}

export default function EditCandidatePage({ params }: PageProps<"/candidates/[id]/edit">) {
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-8">
      <Suspense fallback={<LoadingMessage text="Cargando candidatura…" />}>
        <EditForParams params={params} />
      </Suspense>
    </main>
  );
}
