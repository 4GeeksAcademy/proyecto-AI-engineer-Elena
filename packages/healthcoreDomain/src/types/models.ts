// HealthCore domain models (Milestone 2).
// Names, fields and literal values are copied from src/requirements.md.

// ---------------------------------------------------------------------------
// Literal types
// ---------------------------------------------------------------------------

export type ClaimStatus = "submitted" | "approved" | "denied" | "pending" | "appealed";

export type DenialReason =
  | "missing_authorisation"
  | "coding_error"
  | "duplicate_claim"
  | "patient_not_covered"
  | "service_not_covered"
  | "incomplete_documentation";

export type ServiceType =
  | "primary_care"
  | "chronic_disease"
  | "preventive"
  | "specialist"
  | "womens_health"
  | "paediatric"
  | "mental_health";

export type AppointmentStatus =
  | "scheduled"
  | "confirmed"
  | "completed"
  | "no_show"
  | "cancelled";

export type ClinicianRole =
  | "physician"
  | "nurse_practitioner"
  | "nurse"
  | "medical_assistant";

export type CMEStatus = "on_track" | "at_risk" | "overdue" | "complete";

// ---------------------------------------------------------------------------
// Entities
// ---------------------------------------------------------------------------

export interface Claim {
  claimId: string; // Format: "CLM-XXXXXX" (e.g., "CLM-000042")
  patientId: string; // Format: "HC-XXXXXX" (e.g., "HC-A3F291")
  locationId: string; // Clinic ID (e.g., "us-tx-001")
  serviceType: ServiceType; // Type of care delivered
  payerName: string; // Insurance provider name (e.g., "BlueCross")
  payerId: string; // Alphanumeric payer code
  submissionDate: string; // ISO 8601 date string
  claimAmount: number; // Amount billed in USD (must be > 0)
  status: ClaimStatus; // Current claim status
  denialReason?: DenialReason; // Only present when status === "denied"
  resubmitted: boolean; // Whether the claim was resubmitted after denial
}

export interface Appointment {
  appointmentId: string; // Format: "APT-XXXXXX"
  patientId: string; // Format: "HC-XXXXXX"
  locationId: string; // Clinic ID
  serviceType: ServiceType; // Type of care scheduled
  scheduledDate: string; // ISO 8601 date string
  scheduledTime: string; // "HH:MM" in 24-hour format
  status: AppointmentStatus; // Current appointment status
  noShowReason?: string; // Free text, only present when status === "no_show"
  confirmedAt?: string; // ISO 8601 datetime, absent if not yet confirmed
}

export interface Clinician {
  clinicianId: string; // Format: "CLN-XXXXXX"
  firstName: string;
  lastName: string;
  role: ClinicianRole; // Determines CME requirements
  locationId: string; // Assigned clinic
  licenceState: string; // US state code (e.g., "TX") or "UK"
  licenceExpiryDate: string; // ISO 8601 date string
  cmeHoursRequired: number; // Annual CME hours required for this role
  cmeHoursLogged: number; // Hours logged so far in the current cycle
  cmeYearStartDate: string; // ISO 8601 date — start of current CME cycle
}

export interface Location {
  locationId: string;
  name: string;
  city: string;
  stateOrCountry: string;
  country: "US" | "UK";
  phone: string;
  averageConsultationFee: Record<ServiceType, number>; // Average fee in USD per service type
}

export interface CMEReport {
  clinicianId: string;
  fullName: string; // "${firstName} ${lastName}"
  role: ClinicianRole;
  locationId: string;
  hoursRequired: number;
  hoursLogged: number;
  hoursRemaining: number; // Math.max(0, required - logged)
  percentComplete: number; // (logged / required) * 100, rounded to 1 decimal
  daysRemainingInCycle: number; // Calendar days from asOfDate to end of CME cycle
  complianceStatus: CMEStatus;
  licenceExpiryDate: string;
  licenceDaysRemaining: number; // Calendar days from asOfDate to licence expiry
}

// ---------------------------------------------------------------------------
// Result types
// ---------------------------------------------------------------------------

// Aggregations over claimAmount (R36). All values are 0 for an empty list.
export interface ClaimAmountSummary {
  count: number;
  total: number; // Rounded to 2 decimals
  average: number; // Rounded to 2 decimals
  min: number;
  max: number;
}

// Result of validateClaim and validateClinician (R23).
export interface ValidationResult {
  valid: boolean;
  errors: string[]; // One message per failed rule
}

// Result of validateAppointment (R26). Warnings do not make it invalid.
export interface AppointmentValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

// ---------------------------------------------------------------------------
// Business rules (src/requirements.md, "Referencia de reglas de negocio")
// ---------------------------------------------------------------------------

// Billing denial rate: industry benchmark, in percent (Tom Callahan).
export const DENIAL_RATE_THRESHOLD = 8;

// No-show rate: internal alert threshold, in percent (Dr. Marcus Reid).
export const NO_SHOW_RATE_THRESHOLD = 20;

// CME "at risk": percentage points behind the cycle pace (Diane Foster).
export const CME_AT_RISK_LAG_POINTS = 15;

// Licence alerts: days before expiry (Diane Foster).
export const LICENCE_ALERT_DAYS = 90;
export const LICENCE_URGENT_ALERT_DAYS = 30;

// Annual CME hours by role. Reference only: the clinician's own
// cmeHoursRequired field is what the calculations use (R19).
export const CME_HOURS_PHYSICIAN = 40;
export const CME_HOURS_NURSE_PRACTITIONER = 30;

// Valid clinician roles, for runtime validation (R25).
export const CLINICIAN_ROLES: ClinicianRole[] = [
  "physician",
  "nurse_practitioner",
  "nurse",
  "medical_assistant",
];
