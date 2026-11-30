// Collection operations: filter, sort and group (spec §3).
// No function modifies the array it receives or its elements (R10).

import type { Appointment, AppointmentStatus, Claim } from "../types/models";

// Returns the claims that match ALL the given filters. Keys that are not
// provided are ignored; with no filters, every claim is returned (R5).
export function filterClaims(
  claims: Claim[],
  filters: Partial<Pick<Claim, "locationId" | "status" | "payerName" | "serviceType">>,
): Claim[] {
  const result: Claim[] = [];
  for (const claim of claims) {
    if (filters.locationId !== undefined && claim.locationId !== filters.locationId) {
      continue;
    }
    if (filters.status !== undefined && claim.status !== filters.status) {
      continue;
    }
    if (filters.payerName !== undefined && claim.payerName !== filters.payerName) {
      continue;
    }
    if (filters.serviceType !== undefined && claim.serviceType !== filters.serviceType) {
      continue;
    }
    result.push(claim);
  }
  return result;
}

// Returns the appointments whose status matches ANY of the given statuses (R6).
export function filterAppointmentsByStatus(
  appointments: Appointment[],
  status: AppointmentStatus[],
): Appointment[] {
  const result: Appointment[] = [];
  for (const appointment of appointments) {
    if (status.includes(appointment.status)) {
      result.push(appointment);
    }
  }
  return result;
}

// Returns a new array sorted alphanumerically by claimId (R7).
export function sortClaimsById(claims: Claim[], direction: "asc" | "desc"): Claim[] {
  const sign = direction === "asc" ? 1 : -1;
  const copy = [...claims];
  copy.sort((a, b) => sign * a.claimId.localeCompare(b.claimId));
  return copy;
}

// Returns a new array sorted by scheduledDate; ties are broken by
// scheduledTime (R8). "YYYY-MM-DD" and "HH:MM" strings sort correctly as text.
export function sortAppointmentsByDate(
  appointments: Appointment[],
  direction: "asc" | "desc",
): Appointment[] {
  const sign = direction === "asc" ? 1 : -1;
  const copy = [...appointments];
  copy.sort((a, b) => {
    const byDate = a.scheduledDate.localeCompare(b.scheduledDate);
    if (byDate !== 0) {
      return sign * byDate;
    }
    return sign * a.scheduledTime.localeCompare(b.scheduledTime);
  });
  return copy;
}

// Groups claims by the given key. Only keys with at least one claim appear (R9).
export function groupClaimsBy(
  claims: Claim[],
  key: "locationId" | "payerName" | "status" | "serviceType",
): Record<string, Claim[]> {
  const groups: Record<string, Claim[]> = {};
  for (const claim of claims) {
    const groupKey = claim[key];
    const group = groups[groupKey];
    if (group === undefined) {
      groups[groupKey] = [claim];
    } else {
      group.push(claim);
    }
  }
  return groups;
}
