"use client";

import { useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { CandidateFilters as Filters } from "@/types/candidate";
import { buildListQuery, parseListParams } from "@/lib/queryParams";
import { isCandidateStage, isCandidateStatus } from "@/lib/labels";
import { useCandidates } from "@/hooks/useCandidates";
import CandidateFilters from "@/components/candidates/CandidateFilters";
import SearchInput from "@/components/candidates/SearchInput";
import CandidateTable from "@/components/candidates/CandidateTable";
import Pagination from "@/components/candidates/Pagination";
import LoadingMessage from "@/components/feedback/LoadingMessage";
import ErrorMessage from "@/components/feedback/ErrorMessage";

// Listado de candidaturas. Su estado (filtros, búsqueda y página) vive en la URL (R12, R39).
export default function CandidateList() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const filters = parseListParams(searchParams);
  const { status, stage, search } = filters;
  const listQuery = buildListQuery(filters);
  const { status: loadStatus, data, error, retry } = useCandidates(filters);

  const navigate = useCallback(
    (next: Filters) => {
      const query = buildListQuery(next);
      router.replace(query ? `/?${query}` : "/", { scroll: false });
    },
    [router],
  );

  // Cualquier cambio de filtro o búsqueda vuelve a la página 1 (R14).
  const handleSearch = useCallback(
    (nextSearch: string) => {
      if (nextSearch === (search ?? "")) return;
      navigate({ status, stage, search: nextSearch || undefined, page: 1 });
    },
    [navigate, status, stage, search],
  );

  const handleStatusChange = (value: string) =>
    navigate({ status: isCandidateStatus(value) ? value : undefined, stage, search, page: 1 });

  const handleStageChange = (value: string) =>
    navigate({ status, stage: isCandidateStage(value) ? value : undefined, search, page: 1 });

  const handlePageChange = (nextPage: number) => navigate({ status, stage, search, page: nextPage });

  return (
    <section aria-label="Candidaturas" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end gap-4">
        <SearchInput value={search ?? ""} onSearch={handleSearch} />
        <CandidateFilters
          status={status}
          stage={stage}
          onStatusChange={handleStatusChange}
          onStageChange={handleStageChange}
        />
        <button
          type="button"
          onClick={() => router.replace("/", { scroll: false })}
          className="rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm font-medium hover:bg-zinc-100"
        >
          Limpiar filtros
        </button>
      </div>

      {loadStatus === "loading" && <LoadingMessage text="Cargando candidaturas…" />}

      {loadStatus === "error" && error && <ErrorMessage message={error.message} onRetry={retry} />}

      {loadStatus === "success" && data && data.data.length === 0 && (
        <p className="py-6 text-sm text-zinc-600">No hay candidaturas que coincidan con los filtros</p>
      )}

      {loadStatus === "success" && data && data.data.length > 0 && (
        <>
          <CandidateTable candidates={data.data} listQuery={listQuery} />
          <Pagination page={data.page} total={data.total} limit={data.limit} onPageChange={handlePageChange} />
        </>
      )}
    </section>
  );
}
