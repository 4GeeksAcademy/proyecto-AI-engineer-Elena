import Link from "next/link";
import type { Candidate } from "@/types/candidate";
import { STAGE_LABELS, STATUS_LABELS } from "@/lib/labels";
import { formatDate } from "@/lib/dates";

interface CandidateTableProps {
  candidates: Candidate[];
  // Query actual del listado, que viaja al detalle para poder volver (R19).
  listQuery: string;
}

// Tabla del listado: nombre, puesto, estado, etapa y fecha de aplicación (R1, R9, R16, R27).
// Toda la fila lleva al detalle; solo la primera celda entra en el orden de tabulación.
export default function CandidateTable({ candidates, listQuery }: CandidateTableProps) {
  return (
    <div className="overflow-x-auto rounded-md border border-zinc-200">
      <table className="w-full text-left text-sm">
        <thead className="bg-zinc-50 text-zinc-700">
          <tr>
            <th scope="col" className="px-3 py-2 font-medium">Nombre completo</th>
            <th scope="col" className="px-3 py-2 font-medium">Puesto</th>
            <th scope="col" className="px-3 py-2 font-medium">Estado</th>
            <th scope="col" className="px-3 py-2 font-medium">Etapa</th>
            <th scope="col" className="px-3 py-2 font-medium">Fecha de aplicación</th>
          </tr>
        </thead>
        <tbody>
          {candidates.map((candidate) => {
            const href = `/candidates/${encodeURIComponent(candidate.id)}${listQuery ? `?${listQuery}` : ""}`;
            const cells = [
              candidate.full_name,
              candidate.position ?? "No indicado",
              STATUS_LABELS[candidate.status],
              STAGE_LABELS[candidate.stage],
              formatDate(candidate.applied_at),
            ];
            return (
              <tr key={candidate.id} className="border-t border-zinc-200 hover:bg-zinc-50">
                {cells.map((cell, index) => (
                  <td key={index} className="p-0">
                    <Link
                      href={href}
                      tabIndex={index === 0 ? undefined : -1}
                      className={`block px-3 py-2 ${index === 0 ? "font-medium text-zinc-900" : "text-zinc-700"}`}
                    >
                      {cell}
                    </Link>
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
