// Transformations: denial rates, claim amounts, no-shows and CME (spec §5–§7).
// All functions are pure: they only use their parameters (R29).

import type {
  Appointment,
  Claim,
  ClaimAmountSummary,
  Clinician,
  CMEReport,
  CMEStatus,
  Location,
} from "../types/models";
import {
  CME_AT_RISK_LAG_POINTS,
  DENIAL_RATE_THRESHOLD,
  LICENCE_ALERT_DAYS,
  NO_SHOW_RATE_THRESHOLD,
} from "../types/models";
import { groupClaimsBy } from "./collections";
import { addDays, addYears, daysBetween, round, toDateKey } from "./helpers";
import { isDenialRateAboveThreshold, isNoShowRateAboveThreshold } from "./validations";

// ---------------------------------------------------------------------------
// Denial rate (spec §5)
// ---------------------------------------------------------------------------

// denied / total × 100, rounded to 2 decimals. Only status "denied" counts
// ("appealed" does not). Throws if the array is empty (R13).
export function calculateDenialRate(claims: Claim[]): number {
  if (claims.length === 0) {
    throw new Error("calculateDenialRate: claims must not be empty");
  }
  let denied = 0;
  for (const claim of claims) {
    if (claim.status === "denied") {
      denied++;
    }
  }
  return round((denied / claims.length) * 100, 2);
}

// Applies calculateDenialRate to each group. Groups are never empty.
function denialRateByGroup(groups: Record<string, Claim[]>): Record<string, number> {
  const rates: Record<string, number> = {};
  for (const key in groups) {
    rates[key] = calculateDenialRate(groups[key] ?? []);
  }
  return rates;
}

// Denial rate per payerName. Only payers present in the claims appear (R14).
export function denialRateByPayer(claims: Claim[]): Record<string, number> {
  return denialRateByGroup(groupClaimsBy(claims, "payerName"));
}

// Denial rate per locationId. Only locations present in the claims appear (R14).
export function denialRateByLocation(claims: Claim[]): Record<string, number> {
  return denialRateByGroup(groupClaimsBy(claims, "locationId"));
}

// Payers whose denial rate is strictly greater than threshold (default 8 %),
// in the order they first appear in the claims. [] if none (R15).
export function flagHighDenialPayers(
  claims: Claim[],
  threshold: number = DENIAL_RATE_THRESHOLD,
): string[] {
  const rates = denialRateByPayer(claims);
  const flagged: string[] = [];
  for (const claim of claims) {
    const payer = claim.payerName;
    const rate = rates[payer] ?? 0;
    if (!flagged.includes(payer) && isDenialRateAboveThreshold(rate, threshold)) {
      flagged.push(payer);
    }
  }
  return flagged;
}

// ---------------------------------------------------------------------------
// Claim amounts (R36)
// ---------------------------------------------------------------------------

// count, total, average, min and max of claimAmount. total and average are
// rounded to 2 decimals. All values are 0 for an empty array (no error).
export function summarizeClaimAmounts(claims: Claim[]): ClaimAmountSummary {
  if (claims.length === 0) {
    return { count: 0, total: 0, average: 0, min: 0, max: 0 };
  }
  let total = 0;
  let min = Infinity;
  let max = -Infinity;
  for (const claim of claims) {
    total += claim.claimAmount;
    if (claim.claimAmount < min) {
      min = claim.claimAmount;
    }
    if (claim.claimAmount > max) {
      max = claim.claimAmount;
    }
  }
  return {
    count: claims.length,
    total: round(total, 2),
    average: round(total / claims.length, 2),
    min,
    max,
  };
}

// ---------------------------------------------------------------------------
// No-shows (spec §6)
// ---------------------------------------------------------------------------

// Estimated revenue lost to no-shows at one location during the 7 calendar
// days ending on weekEndingDate (both ends included), using the location's
// average fee per service type. USD rounded to 2 decimals; 0 if none (R16).
export function calculateNoShowCost(
  appointments: Appointment[],
  location: Location,
  weekEndingDate: string,
): number {
  const weekEnd = toDateKey(weekEndingDate);
  const weekStart = addDays(weekEnd, -6);
  let cost = 0;
  for (const appointment of appointments) {
    const date = toDateKey(appointment.scheduledDate);
    if (
      appointment.status === "no_show" &&
      appointment.locationId === location.locationId &&
      date >= weekStart &&
      date <= weekEnd
    ) {
      cost += location.averageConsultationFee[appointment.serviceType];
    }
  }
  return round(cost, 2);
}

// No-show rate per location: no_show / (completed + no_show) × 100, rounded
// to 2 decimals. scheduled, confirmed and cancelled are left out. A location
// with no completed or no_show appointments gets 0 (R17).
export function noShowRateByLocation(appointments: Appointment[]): Record<string, number> {
  const noShows: Record<string, number> = {};
  const counted: Record<string, number> = {};
  for (const appointment of appointments) {
    const id = appointment.locationId;
    if (counted[id] === undefined) {
      counted[id] = 0;
      noShows[id] = 0;
    }
    if (appointment.status === "completed" || appointment.status === "no_show") {
      counted[id] = (counted[id] ?? 0) + 1;
    }
    if (appointment.status === "no_show") {
      noShows[id] = (noShows[id] ?? 0) + 1;
    }
  }
  const rates: Record<string, number> = {};
  for (const id in counted) {
    const total = counted[id] ?? 0;
    rates[id] = total === 0 ? 0 : round(((noShows[id] ?? 0) / total) * 100, 2);
  }
  return rates;
}

// Locations whose no-show rate is strictly greater than threshold (default
// 20 %), in the order they first appear in the appointments (R18).
export function flagHighNoShowLocations(
  appointments: Appointment[],
  threshold: number = NO_SHOW_RATE_THRESHOLD,
): string[] {
  const rates = noShowRateByLocation(appointments);
  const flagged: string[] = [];
  for (const appointment of appointments) {
    const id = appointment.locationId;
    if (!flagged.includes(id) && isNoShowRateAboveThreshold(rates[id] ?? 0, threshold)) {
      flagged.push(id);
    }
  }
  return flagged;
}

// ---------------------------------------------------------------------------
// CME compliance (spec §7)
// ---------------------------------------------------------------------------

// One report entry per clinician (R19). The cycle ends one year minus one day
// after cmeYearStartDate. Status is evaluated in this order (R20):
// complete → overdue → at_risk → on_track.
export function generateCMEReport(clinicians: Clinician[], asOfDate: string): CMEReport[] {
  const asOf = toDateKey(asOfDate);
  const report: CMEReport[] = [];

  for (const clinician of clinicians) {
    const required = clinician.cmeHoursRequired;
    const logged = clinician.cmeHoursLogged;

    const cycleStart = toDateKey(clinician.cmeYearStartDate);
    const cycleEnd = addDays(addYears(cycleStart, 1), -1);
    const cycleDays = daysBetween(cycleStart, cycleEnd) + 1; // 365 or 366
    const percentElapsed = (daysBetween(cycleStart, asOf) / cycleDays) * 100;

    let percentComplete = 100;
    if (required > 0) {
      percentComplete = Math.min(100, round((logged / required) * 100, 1));
    }

    let complianceStatus: CMEStatus = "on_track";
    if (logged >= required) {
      complianceStatus = "complete";
    } else if (asOf > cycleEnd) {
      complianceStatus = "overdue";
    } else if (percentElapsed - percentComplete > CME_AT_RISK_LAG_POINTS) {
      complianceStatus = "at_risk";
    }

    report.push({
      clinicianId: clinician.clinicianId,
      fullName: `${clinician.firstName} ${clinician.lastName}`,
      role: clinician.role,
      locationId: clinician.locationId,
      hoursRequired: required,
      hoursLogged: logged,
      hoursRemaining: Math.max(0, required - logged),
      percentComplete,
      daysRemainingInCycle: daysBetween(asOf, cycleEnd),
      complianceStatus,
      licenceExpiryDate: clinician.licenceExpiryDate,
      licenceDaysRemaining: daysBetween(asOf, clinician.licenceExpiryDate),
    });
  }

  return report;
}

// Clinicians whose CME status is "at_risk" or "overdue" (R21).
export function getCliniciansAtRisk(clinicians: Clinician[], asOfDate: string): Clinician[] {
  const report = generateCMEReport(clinicians, asOfDate);
  const result: Clinician[] = [];
  for (let i = 0; i < clinicians.length; i++) {
    const clinician = clinicians[i];
    const status = report[i]?.complianceStatus;
    if (clinician !== undefined && (status === "at_risk" || status === "overdue")) {
      result.push(clinician);
    }
  }
  return result;
}

// Clinicians whose licence expires within daysThreshold calendar days of
// asOfDate (default 90; 30 for urgent alerts). Licences that have already
// expired are included (R22).
export function getCliniciansWithExpiringLicences(
  clinicians: Clinician[],
  asOfDate: string,
  daysThreshold: number = LICENCE_ALERT_DAYS,
): Clinician[] {
  const result: Clinician[] = [];
  for (const clinician of clinicians) {
    if (daysBetween(asOfDate, clinician.licenceExpiryDate) <= daysThreshold) {
      result.push(clinician);
    }
  }
  return result;
}
