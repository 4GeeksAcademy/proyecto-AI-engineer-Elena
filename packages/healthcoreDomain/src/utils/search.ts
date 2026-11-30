// Search operations (spec §4).

import type { Claim, Clinician } from "../types/models";

// Linear search by claimId. Returns the claim or null (R11).
export function findClaimById(claims: Claim[], claimId: string): Claim | null {
  for (const claim of claims) {
    if (claim.claimId === claimId) {
      return claim;
    }
  }
  return null;
}

// Linear search by clinicianId. Returns the clinician or null (R11).
export function findClinicianById(clinicians: Clinician[], clinicianId: string): Clinician | null {
  for (const clinician of clinicians) {
    if (clinician.clinicianId === clinicianId) {
      return clinician;
    }
  }
  return null;
}

// Binary search by claimId on an array already sorted ascending by claimId
// (use sortClaimsById first). Returns the index, or -1 if not found. With
// duplicate IDs any matching index is valid. It does not sort the array (R12).
export function binarySearchClaimById(sortedClaims: Claim[], targetId: string): number {
  let low = 0;
  let high = sortedClaims.length - 1;
  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    const claim = sortedClaims[mid];
    if (claim === undefined) {
      return -1;
    }
    const comparison = claim.claimId.localeCompare(targetId);
    if (comparison === 0) {
      return mid;
    }
    if (comparison < 0) {
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }
  return -1;
}
