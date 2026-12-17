"use client";

import { useState, type FormEvent } from "react";
import type { Candidate, CandidateInput } from "@/types/candidate";
import {
  toCandidateInput,
  validateCandidateForm,
  type CandidateFormErrors,
  type CandidateFormValues,
} from "@/lib/validation";
import { ApiError, MESSAGES } from "@/services/apiError";
import FormField from "@/components/form/FormField";
import ErrorMessage from "@/components/feedback/ErrorMessage";

interface CandidateFormProps {
  initialValues: CandidateFormValues;
  // Crea o edita; si resuelve, quien usa el formulario navega al detalle.
  onSubmit: (input: CandidateInput) => Promise<Candidate>;
}

const SAVE_FAILED = "No se ha podido guardar la candidatura";

const FORM_FIELDS: (keyof CandidateFormValues)[] = [
  "full_name",
  "email",
  "phone",
  "position",
  "experience_years",
  "linkedin_url",
  "cv_url",
];

function isFormField(value: string): value is keyof CandidateFormValues {
  return (FORM_FIELDS as string[]).includes(value);
}

// 422 → errores en sus campos; si no se pueden asociar, mensaje general (R30).
function toSubmitErrors(error: unknown): { fields: CandidateFormErrors; message: string | null } {
  if (!(error instanceof ApiError)) return { fields: {}, message: MESSAGES.generic };
  if (error.status !== 422) return { fields: {}, message: error.message };
  const fields: CandidateFormErrors = {};
  for (const [field, message] of Object.entries(error.fieldErrors ?? {})) {
    if (isFormField(field) && message) fields[field] = message;
  }
  return Object.keys(fields).length > 0 ? { fields, message: null } : { fields: {}, message: SAVE_FAILED };
}

// Formulario único de alta y edición (R28–R32). No incluye estado, etapa, id ni fechas.
export default function CandidateForm({ initialValues, onSubmit }: CandidateFormProps) {
  const [values, setValues] = useState<CandidateFormValues>(initialValues);
  const [errors, setErrors] = useState<CandidateFormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function update(field: keyof CandidateFormValues, value: string) {
    setValues((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    // Validación previa obligatoria: con errores no se envía nada (R29).
    const validationErrors = validateCandidateForm(values);
    setErrors(validationErrors);
    setSubmitError(null);
    if (Object.keys(validationErrors).length > 0) return;

    setSubmitting(true);
    try {
      await onSubmit(toCandidateInput(values));
      // Si va bien, la página navega al detalle; el botón sigue en "Guardando…" hasta entonces.
    } catch (error: unknown) {
      const { fields, message } = toSubmitErrors(error);
      setErrors(fields);
      setSubmitError(message);
      setSubmitting(false);
    }
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="flex max-w-xl flex-col gap-4">
      <FormField
        name="full_name"
        label="Nombre completo"
        type="text"
        required
        autoComplete="off"
        value={values.full_name}
        onChange={(event) => update("full_name", event.target.value)}
        error={errors.full_name}
      />
      <FormField
        name="email"
        label="Email"
        type="email"
        required
        autoComplete="off"
        value={values.email}
        onChange={(event) => update("email", event.target.value)}
        error={errors.email}
      />
      <FormField
        name="phone"
        label="Teléfono"
        type="tel"
        required
        autoComplete="off"
        value={values.phone}
        onChange={(event) => update("phone", event.target.value)}
        error={errors.phone}
      />
      <FormField
        name="position"
        label="Puesto"
        type="text"
        required
        value={values.position}
        onChange={(event) => update("position", event.target.value)}
        error={errors.position}
      />
      <FormField
        name="experience_years"
        label="Años de experiencia"
        type="number"
        step="0.5"
        min="0"
        required
        value={values.experience_years}
        onChange={(event) => update("experience_years", event.target.value)}
        error={errors.experience_years}
      />
      <FormField
        name="linkedin_url"
        label="LinkedIn"
        type="url"
        autoComplete="off"
        value={values.linkedin_url}
        onChange={(event) => update("linkedin_url", event.target.value)}
        error={errors.linkedin_url}
      />
      <FormField
        name="cv_url"
        label="Enlace al CV"
        type="url"
        autoComplete="off"
        value={values.cv_url}
        onChange={(event) => update("cv_url", event.target.value)}
        error={errors.cv_url}
      />

      {submitError && <ErrorMessage message={submitError} />}

      <button
        type="submit"
        disabled={submitting}
        className="self-start rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700 disabled:cursor-wait disabled:opacity-60"
      >
        {submitting ? "Guardando…" : "Guardar"}
      </button>
    </form>
  );
}
