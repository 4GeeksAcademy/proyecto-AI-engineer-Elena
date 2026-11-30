// Validations (spec §8).
// Messages are in English, identify the record by its own ID and the field
// that fails, and never include patientId or noShowReason values (R33).

import type {
  Appointment,
  AppointmentValidationResult,
  Claim,
  Clinician,
  ValidationResult,
} from "../types/models";
import { CLINICIAN_ROLES, DENIAL_RATE_THRESHOLD, NO_SHOW_RATE_THRESHOLD } from "../types/models";
import { isValidDate, todayUTC, toDateKey } from "./helpers";

const PATIENT_ID_PATTERN = /^HC-[A-Z0-9]{6}$/;
const TIME_24H_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

// Applies the 5 claim rules of the briefing, one message per failed rule (R24).
// asOfDate defaults to today (R28); tests always pass it.
export function validateClaim(
  claim: Claim,
  knownLocationIds: string[],
  asOfDate: string = todayUTC(),
): ValidationResult {
  const errors: string[] = [];
  const id = claim.claimId;

  if (!(claim.claimAmount > 0)) {
    errors.push(`${id}: claimAmount must be greater than 0`);
  }
  if (toDateKey(claim.submissionDate) > toDateKey(asOfDate)) {
    errors.push(`${id}: submissionDate must not be in the future`);
  }
  if (!knownLocationIds.includes(claim.locationId)) {
    errors.push(`${id}: locationId is not a known location`);
  }
  if (claim.status === "denied" && claim.denialReason === undefined) {
    errors.push(`${id}: denialReason is required when status is denied`);
  }
  if (!PATIENT_ID_PATTERN.test(claim.patientId)) {
    errors.push(`${id}: patientId has an invalid format`);
  }

  return { valid: errors.length === 0, errors };
}

// Applies the clinician rules of the briefing (R25). A licence that expired
// before asOfDate is an error ("licence expired"). asOfDate defaults to today (R28).
export function validateClinician(
  clinician: Clinician,
  asOfDate: string = todayUTC(),
): ValidationResult {
  const errors: string[] = [];
  const id = clinician.clinicianId;

  if (!(clinician.cmeHoursRequired >= 0)) {
    errors.push(`${id}: cmeHoursRequired must be 0 or greater`);
  }
  if (!(clinician.cmeHoursLogged >= 0)) {
    errors.push(`${id}: cmeHoursLogged must be 0 or greater`);
  }
  if (!CLINICIAN_ROLES.includes(clinician.role)) {
    errors.push(`${id}: role is not a valid clinician role`);
  }
  if (!isValidDate(clinician.licenceExpiryDate)) {
    errors.push(`${id}: licenceExpiryDate is not a valid date`);
  } else if (clinician.licenceExpiryDate < toDateKey(asOfDate)) {
    errors.push(`${id}: licence expired`);
  }

  return { valid: errors.length === 0, errors };
}

// Applies the appointment rules of the briefing (R26). A no_show without
// noShowReason is a warning and does not make the appointment invalid.
export function validateAppointment(
  appointment: Appointment,
  knownLocationIds: string[],
): AppointmentValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const id = appointment.appointmentId;

  if (!TIME_24H_PATTERN.test(appointment.scheduledTime)) {
    errors.push(`${id}: scheduledTime must be a valid 24-hour time (HH:MM)`);
  }
  if (!knownLocationIds.includes(appointment.locationId)) {
    errors.push(`${id}: locationId is not a known location`);
  }
  if (appointment.status === "no_show" && appointment.noShowReason === undefined) {
    warnings.push(`${id}: noShowReason is missing for a no_show appointment`);
  }

  return { valid: errors.length === 0, errors, warnings };
}

// True if rate is strictly greater than threshold (default 8 %) (R27).
export function isDenialRateAboveThreshold(
  rate: number,
  threshold: number = DENIAL_RATE_THRESHOLD,
): boolean {
  return rate > threshold;
}

// True if rate is strictly greater than threshold (default 20 %) (R27).
export function isNoShowRateAboveThreshold(
  rate: number,
  threshold: number = NO_SHOW_RATE_THRESHOLD,
): boolean {
  return rate > threshold;
}
