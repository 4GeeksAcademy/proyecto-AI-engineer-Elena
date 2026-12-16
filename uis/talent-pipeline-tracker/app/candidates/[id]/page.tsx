import { Suspense } from "react";
import CandidateDetail from "@/components/candidate/CandidateDetail";
import LoadingMessage from "@/components/feedback/LoadingMessage";

// `params` es una Promise en Next 16: se resuelve dentro de <Suspense> (cacheComponents).
async function DetailForParams({ params }: { params: PageProps<"/candidates/[id]">["params"] }) {
  const { id } = await params;
  return <CandidateDetail id={id} />;
}

export default function CandidatePage({ params }: PageProps<"/candidates/[id]">) {
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-8">
      <Suspense fallback={<LoadingMessage text="Cargando candidatura…" />}>
        <DetailForParams params={params} />
      </Suspense>
    </main>
  );
}
