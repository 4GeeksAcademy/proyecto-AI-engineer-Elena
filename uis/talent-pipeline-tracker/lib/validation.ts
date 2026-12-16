// Validación y normalización del formulario de alta y edición (R29, R32).
import type { Candidate, CandidateInput } from "@/types/candidate";

// Valores tal como los tiene el formulario: todos los controles devuelven texto.
export interface CandidateFormValues {
  full_name: string;
  email: string;
  phone: string;
  position: string;
  experience_years: string;
  linkedin_url: string;
  cv_url: string;
}

export type CandidateFormErrors = Partial<Record<keyof CandidateFormValues, string>>;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isValidUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

// Número ≥ 0 en pasos de medio año (0, 0.5, 1, 1.5…), como el step="0.5" del control.
function isValidExperience(value: string): boolean {
  if (value === "") return false;
  const years = Number(value);
  return Number.isFinite(years) && years >= 0 && Number.isInteger(years * 2);
}

export function validateCandidateForm(values: CandidateFormValues): CandidateFormErrors {
  const errors: CandidateFormErrors = {};
  const fullName = values.full_name.trim();
  const email = values.email.trim();
  const phone = values.phone.trim();
  const position = values.position.trim();
  const experience = values.experience_years.trim();
  const linkedin = values.linkedin_url.trim();
  const cv = values.cv_url.trim();

  if (!fullName) errors.full_name = "Indica el nombre completo.";

  if (!email) errors.email = "Indica el email.";
  else if (!EMAIL_PATTERN.test(email)) errors.email = "Introduce un email válido (p. ej. nombre@dominio.com).";

  if (!phone) errors.phone = "Indica el teléfono.";

  if (!position) errors.position = "Indica el puesto.";

  if (!experience) errors.experience_years = "Indica los años de experiencia.";
  else if (!isValidExperience(experience))
    errors.experience_years = "Introduce un número igual o mayor que 0, en años o medios años (p. ej. 2,5).";

  if (linkedin && !isValidUrl(linkedin))
    errors.linkedin_url = "Introduce una URL válida que empiece por http:// o https://.";

  if (cv && !isValidUrl(cv)) errors.cv_url = "Introduce una URL válida que empiece por http:// o https://.";

  return errors;
}

// Normaliza para POST/PUT: trim en todos los textos, años a número y URL vacías a null.
export function toCandidateInput(values: CandidateFormValues): CandidateInput {
  const linkedin = values.linkedin_url.trim();
  const cv = values.cv_url.trim();
  return {
    full_name: values.full_name.trim(),
    email: values.email.trim(),
    phone: values.phone.trim(),
    position: values.position.trim(),
    experience_years: Number(values.experience_years.trim()),
    linkedin_url: linkedin || null,
    cv_url: cv || null,
  };
}

// Valores iniciales del formulario de edición a partir de la candidatura (null → campo vacío).
export function toFormValues(candidate: Candidate): CandidateFormValues {
  return {
    full_name: candidate.full_name,
    email: candidate.email,
    phone: candidate.phone ?? "",
    position: candidate.position ?? "",
    experience_years: String(candidate.experience_years),
    linkedin_url: candidate.linkedin_url ?? "",
    cv_url: candidate.cv_url ?? "",
  };
}
