import { Suspense } from "react";
import CandidateList from "@/components/candidates/CandidateList";
import LoadingMessage from "@/components/feedback/LoadingMessage";

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-8">
      <h1 className="mb-6 text-2xl font-semibold">Candidaturas</h1>
      <Suspense fallback={<LoadingMessage />}>
        <CandidateList />
      </Suspense>
    </main>
  );
}
