// Verification script for the HealthCore domain package (npm run demo).
// Checks acceptance criteria 3–27 of specs/003-domain-models/spec.md with the
// synthetic sample data. Not part of the package API: it is the only file
// allowed to write to the console (R29).

import { LICENCE_URGENT_ALERT_DAYS } from "./types/models";
import {
  filterAppointmentsByStatus,
  filterClaims,
  groupClaimsBy,
  sortAppointmentsByDate,
  sortClaimsById,
} from "./utils/collections";
import { binarySearchClaimById, findClaimById, findClinicianById } from "./utils/search";
import {
  calculateDenialRate,
  calculateNoShowCost,
  denialRateByLocation,
  denialRateByPayer,
  flagHighDenialPayers,
  flagHighNoShowLocations,
  generateCMEReport,
  getCliniciansAtRisk,
  getCliniciansWithExpiringLicences,
  noShowRateByLocation,
  summarizeClaimAmounts,
} from "./utils/transformations";
import {
  isDenialRateAboveThreshold,
  isNoShowRateAboveThreshold,
  validateAppointment,
  validateClaim,
  validateClinician,
} from "./utils/validations";
import {
  sampleAppointments,
  sampleClaims,
  sampleClinicians,
  sampleLocations,
} from "./data/sampleData";

// ---------------------------------------------------------------------------
// Reference values ("Aclaraciones de implementación")
// ---------------------------------------------------------------------------

const AS_OF = "2025-05-14";
const WEEK_ENDING = "2025-03-16";
const OVERDUE_DATE = "2026-01-15";
const KNOWN_LOCATION_IDS: string[] = ["us-tx-001", "us-fl-001", "us-ga-001"];

// ---------------------------------------------------------------------------
// Check helpers
// ---------------------------------------------------------------------------

let passed = 0;
let failed = 0;

// Compares two values through JSON.stringify and prints ✅ or ❌.
function check(name: string, actual: unknown, expected: unknown): void {
  const actualText = JSON.stringify(actual);
  const expectedText = JSON.stringify(expected);
  if (actualText === expectedText) {
    passed++;
    console.log(`✅ ${name}`);
  } else {
    failed++;
    console.log(`❌ ${name}\n   expected: ${expectedText}\n   actual:   ${actualText}`);
  }
}

// Sensitive values from the sample data that must never appear in error
// messages or calculated results (R33, criterion 26).
const sensitiveValues: string[] = [];
for (const claim of sampleClaims) {
  sensitiveValues.push(claim.patientId);
}
for (const appointment of sampleAppointments) {
  sensitiveValues.push(appointment.patientId);
  if (appointment.noShowReason !== undefined) {
    sensitiveValues.push(appointment.noShowReason);
  }
}

// Checks that a value does not contain any patientId or noShowReason.
// Only prints true/false, never the sensitive value itself.
function checkNoPatientData(name: string, value: unknown): void {
  const text = JSON.stringify(value);
  let found = false;
  for (const sensitive of sensitiveValues) {
    if (text.includes(sensitive)) {
      found = true;
    }
  }
  check(`${name} has no patientId or noShowReason`, found, false);
}

// Snapshot of the sample data before any function runs (criterion 25).
const snapshotBefore = JSON.stringify({
  sampleLocations,
  sampleClaims,
  sampleAppointments,
  sampleClinicians,
});

console.log("HealthCore domain demo");
console.log(`asOfDate ${AS_OF}, weekEndingDate ${WEEK_ENDING}, overdue date ${OVERDUE_DATE}`);
console.log(`Known locations: ${KNOWN_LOCATION_IDS.join(", ")}`);

// ===========================================================================
// Checks, grouped with the titles of spec §11. New checks go above the
// final block.
// ===========================================================================

// ---------------------------------------------------------------------------
// Collections and search
// ---------------------------------------------------------------------------

console.log("\nCollections and search");

// IDs of a list, to compare results without printing full records.
function claimIds(claims: { claimId: string }[]): string[] {
  const ids: string[] = [];
  for (const claim of claims) {
    ids.push(claim.claimId);
  }
  return ids;
}

function appointmentIds(appointments: { appointmentId: string }[]): string[] {
  const ids: string[] = [];
  for (const appointment of appointments) {
    ids.push(appointment.appointmentId);
  }
  return ids;
}

// Criterion 3
check(
  "C3 filterClaims us-tx-001 + denied",
  claimIds(filterClaims(sampleClaims, { locationId: "us-tx-001", status: "denied" })),
  ["CLM-000004"],
);
check(
  "C3 filterClaims with {} returns all 5",
  claimIds(filterClaims(sampleClaims, {})),
  ["CLM-000001", "CLM-000002", "CLM-000003", "CLM-000004", "CLM-000005"],
);

// Criterion 4
check(
  "C4 filterAppointmentsByStatus completed",
  appointmentIds(filterAppointmentsByStatus(sampleAppointments, ["completed"])),
  ["APT-000001", "APT-000004"],
);

// Criterion 5
const claimsBeforeSort = JSON.stringify(sampleClaims);
check(
  "C5 sortClaimsById desc",
  claimIds(sortClaimsById(sampleClaims, "desc")),
  ["CLM-000005", "CLM-000004", "CLM-000003", "CLM-000002", "CLM-000001"],
);
check("C5 sortClaimsById leaves the original unchanged", JSON.stringify(sampleClaims) === claimsBeforeSort, true);

// Criterion 6
const appointmentsBeforeSort = JSON.stringify(sampleAppointments);
check(
  "C6 sortAppointmentsByDate asc",
  appointmentIds(sortAppointmentsByDate(sampleAppointments, "asc")),
  ["APT-000001", "APT-000002", "APT-000003", "APT-000004", "APT-000005"],
);
check(
  "C6 sortAppointmentsByDate desc",
  appointmentIds(sortAppointmentsByDate(sampleAppointments, "desc")),
  ["APT-000005", "APT-000004", "APT-000003", "APT-000002", "APT-000001"],
);
check(
  "C6 sortAppointmentsByDate leaves the original unchanged",
  JSON.stringify(sampleAppointments) === appointmentsBeforeSort,
  true,
);
// Tie on date: a copy of APT-000001 on the same date at 08:00 goes first.
const firstAppointment = sampleAppointments[0];
if (firstAppointment !== undefined) {
  const earlyCopy = { ...firstAppointment, appointmentId: "APT-EARLY", scheduledTime: "08:00" };
  const withTie = [firstAppointment, earlyCopy];
  check(
    "C6 sortAppointmentsByDate breaks ties by scheduledTime",
    appointmentIds(sortAppointmentsByDate(withTie, "asc")),
    ["APT-EARLY", "APT-000001"],
  );
}

// Criterion 7
const groupsByStatus = groupClaimsBy(sampleClaims, "status");
const groupedIds: Record<string, string[]> = {};
for (const status in groupsByStatus) {
  groupedIds[status] = claimIds(groupsByStatus[status] ?? []);
}
check("C7 groupClaimsBy status", groupedIds, {
  approved: ["CLM-000001", "CLM-000003"],
  denied: ["CLM-000002", "CLM-000004"],
  pending: ["CLM-000005"],
});

// Criterion 8
check("C8 findClaimById CLM-000003", findClaimById(sampleClaims, "CLM-000003")?.claimId, "CLM-000003");
check("C8 findClaimById CLM-999999 is null", findClaimById(sampleClaims, "CLM-999999"), null);
check(
  "C8 findClinicianById CLN-000002",
  findClinicianById(sampleClinicians, "CLN-000002")?.clinicianId,
  "CLN-000002",
);
check("C8 findClinicianById CLN-999999 is null", findClinicianById(sampleClinicians, "CLN-999999"), null);

// Criterion 9
const claimsAsc = sortClaimsById(sampleClaims, "asc");
check("C9 binarySearchClaimById CLM-000003", binarySearchClaimById(claimsAsc, "CLM-000003"), 2);
check("C9 binarySearchClaimById CLM-999999", binarySearchClaimById(claimsAsc, "CLM-999999"), -1);
check("C9 binarySearchClaimById on []", binarySearchClaimById([], "CLM-000003"), -1);

// ---------------------------------------------------------------------------
// Validations
// ---------------------------------------------------------------------------

console.log("\nValidations");

// Criterion 20
const claimValidity: boolean[] = [];
for (const claim of sampleClaims) {
  claimValidity.push(validateClaim(claim, KNOWN_LOCATION_IDS, AS_OF).valid);
}
check("C20 the 5 sample claims are valid", claimValidity, [true, true, true, true, true]);

// Criterion 21: one claim that breaks all 5 rules, built from a sample claim.
const baseClaim = sampleClaims[0];
if (baseClaim !== undefined) {
  const invalidClaim = {
    ...baseClaim,
    claimAmount: 0,
    submissionDate: "2025-05-15",
    locationId: "us-xx-999",
    status: "denied" as const,
    patientId: "HC-12",
  };
  const invalidResult = validateClaim(invalidClaim, KNOWN_LOCATION_IDS, AS_OF);
  check("C21 invalid claim is not valid", invalidResult.valid, false);
  check("C21 invalid claim has exactly 5 errors", invalidResult.errors.length, 5);
  // Criterion 26 on the messages
  checkNoPatientData("C26 validateClaim errors", invalidResult.errors);
  check("C26 validateClaim errors do not include the invalid patientId", JSON.stringify(invalidResult.errors).includes("HC-12"), false);
}

// Criterion 22
const clinicianValidity: boolean[] = [];
for (const clinician of sampleClinicians) {
  clinicianValidity.push(validateClinician(clinician, AS_OF).valid);
}
check("C22 the 3 sample clinicians are valid on 2025-05-14", clinicianValidity, [true, true, true]);

const clinicianErrorsLater: string[][] = [];
for (const clinician of sampleClinicians) {
  clinicianErrorsLater.push(validateClinician(clinician, OVERDUE_DATE).errors);
}
check("C22 on 2026-01-15 only Sandra has licence expired", clinicianErrorsLater, [
  [],
  ["CLN-000002: licence expired"],
  [],
]);
// Criterion 26 on the messages
checkNoPatientData("C26 validateClinician errors", clinicianErrorsLater);

// Criterion 23
const appointmentResults: { valid: boolean; warnings: number }[] = [];
for (const appointment of sampleAppointments) {
  const result = validateAppointment(appointment, KNOWN_LOCATION_IDS);
  appointmentResults.push({ valid: result.valid, warnings: result.warnings.length });
}
const allValidNoWarnings: { valid: boolean; warnings: number }[] = [];
for (let i = 0; i < sampleAppointments.length; i++) {
  allValidNoWarnings.push({ valid: true, warnings: 0 });
}
check("C23 the 5 sample appointments are valid without warnings", appointmentResults, allValidNoWarnings);

const completedAppointment = sampleAppointments[0];
const noShowAppointment = sampleAppointments[1];
if (completedAppointment !== undefined && noShowAppointment !== undefined) {
  const badTime = validateAppointment({ ...completedAppointment, scheduledTime: "25:00" }, KNOWN_LOCATION_IDS);
  check("C23 scheduledTime 25:00 is an error", { valid: badTime.valid, errors: badTime.errors.length }, { valid: false, errors: 1 });

  // A no_show copy without noShowReason (the field is left out, not set to undefined).
  const noReason = {
    appointmentId: noShowAppointment.appointmentId,
    patientId: noShowAppointment.patientId,
    locationId: noShowAppointment.locationId,
    serviceType: noShowAppointment.serviceType,
    scheduledDate: noShowAppointment.scheduledDate,
    scheduledTime: noShowAppointment.scheduledTime,
    status: noShowAppointment.status,
  };
  const missingReason = validateAppointment(noReason, KNOWN_LOCATION_IDS);
  check(
    "C23 no_show without noShowReason is valid with 1 warning",
    { valid: missingReason.valid, warnings: missingReason.warnings.length },
    { valid: true, warnings: 1 },
  );
  // Criterion 26 on errors and warnings
  checkNoPatientData("C26 validateAppointment errors and warnings", [badTime, missingReason]);
}

// Criterion 24
check("C24 isDenialRateAboveThreshold(8) is false", isDenialRateAboveThreshold(8), false);
check("C24 isDenialRateAboveThreshold(8.01) is true", isDenialRateAboveThreshold(8.01), true);
check("C24 isNoShowRateAboveThreshold(20) is false", isNoShowRateAboveThreshold(20), false);
check("C24 isNoShowRateAboveThreshold(20.01) is true", isNoShowRateAboveThreshold(20.01), true);

// ---------------------------------------------------------------------------
// Denial
// ---------------------------------------------------------------------------

console.log("\nDenial");

// Criterion 10
check("C10 calculateDenialRate is 40", calculateDenialRate(sampleClaims), 40);
let emptyThrows = false;
try {
  calculateDenialRate([]);
} catch {
  emptyThrows = true;
}
check("C10 calculateDenialRate([]) throws", emptyThrows, true);

// Criterion 11
const ratesByPayer = denialRateByPayer(sampleClaims);
check("C11 denialRateByPayer", ratesByPayer, { BlueCross: 50, Aetna: 100, Medicare: 0, Cigna: 0 });

// Criterion 12
const ratesByLocation = denialRateByLocation(sampleClaims);
check("C12 denialRateByLocation", ratesByLocation, { "us-tx-001": 50, "us-fl-001": 50, "us-ga-001": 0 });

// Criterion 26 on the results
checkNoPatientData("C26 denial rates", [ratesByPayer, ratesByLocation]);

// Criterion 13
const highDenialPayers = flagHighDenialPayers(sampleClaims);
check("C13 flagHighDenialPayers default threshold", highDenialPayers, ["BlueCross", "Aetna"]);
check("C13 flagHighDenialPayers threshold 100", flagHighDenialPayers(sampleClaims, 100), []);
checkNoPatientData("C26 flagHighDenialPayers", highDenialPayers);

// ---------------------------------------------------------------------------
// Aggregations
// ---------------------------------------------------------------------------

console.log("\nAggregations");

// Criterion 27
const amountSummary = summarizeClaimAmounts(sampleClaims);
check("C27 summarizeClaimAmounts", amountSummary, { count: 5, total: 1095, average: 219, min: 150, max: 340 });
check("C27 summarizeClaimAmounts([])", summarizeClaimAmounts([]), { count: 0, total: 0, average: 0, min: 0, max: 0 });
checkNoPatientData("C26 summarizeClaimAmounts", amountSummary);

// ---------------------------------------------------------------------------
// No-shows
// ---------------------------------------------------------------------------

console.log("\nNo-shows");

// Criterion 14
const noShowCosts: Record<string, number> = {};
for (const location of sampleLocations) {
  noShowCosts[location.locationId] = calculateNoShowCost(sampleAppointments, location, WEEK_ENDING);
}
check("C14 calculateNoShowCost week ending 2025-03-16", noShowCosts, {
  "us-tx-001": 220,
  "us-fl-001": 555,
  "us-ga-001": 0,
});
checkNoPatientData("C26 calculateNoShowCost", noShowCosts);

// Criterion 15
const noShowRates = noShowRateByLocation(sampleAppointments);
check("C15 noShowRateByLocation", noShowRates, { "us-tx-001": 50, "us-fl-001": 100, "us-ga-001": 0 });
check("C15 noShowRateByLocation([])", noShowRateByLocation([]), {});

// Criterion 16
const highNoShowLocations = flagHighNoShowLocations(sampleAppointments);
check("C16 flagHighNoShowLocations", highNoShowLocations, ["us-tx-001", "us-fl-001"]);
checkNoPatientData("C26 no-show rates and flags", [noShowRates, highNoShowLocations]);

// ---------------------------------------------------------------------------
// CME (asOfDate = 2025-05-14)
// ---------------------------------------------------------------------------

console.log("\nCME");

// Criterion 17
const cmeReport = generateCMEReport(sampleClinicians, AS_OF);
const cmeSummary: (string | number)[][] = [];
for (const entry of cmeReport) {
  cmeSummary.push([
    entry.clinicianId,
    entry.hoursRemaining,
    entry.percentComplete,
    entry.complianceStatus,
    entry.daysRemainingInCycle,
    entry.licenceDaysRemaining,
  ]);
}
check("C17 generateCMEReport", cmeSummary, [
  ["CLN-000001", 12, 70, "on_track", 231, 412],
  ["CLN-000002", 24, 20, "at_risk", 231, 1],
  ["CLN-000003", 0, 100, "complete", 231, 597],
]);
check(
  "C17 generateCMEReport fullName",
  [cmeReport[0]?.fullName, cmeReport[1]?.fullName, cmeReport[2]?.fullName],
  ["Marcus Reid", "Sandra Flores", "David Okafor"],
);
checkNoPatientData("C26 generateCMEReport", cmeReport);

function clinicianIds(clinicians: { clinicianId: string }[]): string[] {
  const ids: string[] = [];
  for (const clinician of clinicians) {
    ids.push(clinician.clinicianId);
  }
  return ids;
}

// Criterion 18
const atRiskNow = getCliniciansAtRisk(sampleClinicians, AS_OF);
const atRiskLater = getCliniciansAtRisk(sampleClinicians, OVERDUE_DATE);
check("C18 getCliniciansAtRisk on 2025-05-14", clinicianIds(atRiskNow), ["CLN-000002"]);
check("C18 getCliniciansAtRisk on 2026-01-15", clinicianIds(atRiskLater), ["CLN-000001", "CLN-000002"]);
const statusesLater: string[] = [];
for (const entry of generateCMEReport(sampleClinicians, OVERDUE_DATE)) {
  statusesLater.push(entry.complianceStatus);
}
check("C18 statuses on 2026-01-15", statusesLater, ["overdue", "overdue", "complete"]);

// Criterion 19
const expiring90 = getCliniciansWithExpiringLicences(sampleClinicians, AS_OF);
const expiring30 = getCliniciansWithExpiringLicences(sampleClinicians, AS_OF, LICENCE_URGENT_ALERT_DAYS);
const expiredLater = getCliniciansWithExpiringLicences(sampleClinicians, OVERDUE_DATE);
check("C19 expiring licences, 90 days", clinicianIds(expiring90), ["CLN-000002"]);
check("C19 expiring licences, 30 days", clinicianIds(expiring30), ["CLN-000002"]);
check("C19 expiring licences on 2026-01-15 includes expired", clinicianIds(expiredLater), ["CLN-000002"]);
checkNoPatientData("C26 CME alert lists", [atRiskNow, atRiskLater, expiring90, expiring30, expiredLater]);

// ===========================================================================
// Final block (always last)
// ===========================================================================

console.log("\nQuality");

// Criterion 25: no function modified the sample data.
const snapshotAfter = JSON.stringify({
  sampleLocations,
  sampleClaims,
  sampleAppointments,
  sampleClinicians,
});
check("C25 sample data unchanged after all calls", snapshotAfter === snapshotBefore, true);

const total = passed + failed;
console.log(`\n${passed}/${total} checks passed`);

if (failed > 0) {
  process.exitCode = 1;
}
