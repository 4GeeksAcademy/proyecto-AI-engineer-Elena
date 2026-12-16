# `healthcoreDomain`

Paquete `@repo/healthcore-domain`: modelos de dominio de HealthCore y funciones puras de procesamiento de datos para el dashboard de operaciones de los lunes (tasas de denegación, coste de no-shows y cumplimiento CME).

> **Estado:** Hito 2 implementado y verificado en local: `npm run typecheck` sin errores y `npm run demo` con 61/61 comprobaciones. Especificación en `specs/003-domain-models/` (`spec.md`, `plan.md`, `tasks.md`); briefing en `src/requirements.md`. Sin consumidores todavía.

## Restricciones

- HIPAA aplica a los datos de EE. UU. y UK GDPR a los del Reino Unido. Este hito solo cubre EE. UU.: tarifas en USD, sin claims del NHS ni créditos CPD.
- Los dos EHR actuales no se comunican: no asumir que sus datos están unificados.
- Solo tipos, funciones y datos sintéticos del briefing. No incluir datos reales de pacientes (PHI).
- Las funciones no leen archivos, red ni almacenamiento y no escriben en consola. Solo `src/demo.ts` escribe en consola.

## Estructura

```text
src/
├── requirements.md        # briefing del Hito 2 y "Aclaraciones de implementación"
├── types/models.ts        # interfaces, tipos, constantes de umbral y CLINICIAN_ROLES
├── utils/
│   ├── helpers.ts         # round() y fechas en UTC (internos, no son API del briefing)
│   ├── collections.ts     # filtrar, ordenar y agrupar
│   ├── search.ts          # búsqueda lineal y binaria
│   ├── validations.ts     # validaciones y comparación con umbrales
│   └── transformations.ts # tasas, importes, no-shows y CME
├── data/sampleData.ts     # datos sintéticos copiados del briefing
└── demo.ts                # script de verificación (npm run demo), no forma parte de la API
```

No hay `index.ts`: se importa desde cada archivo, por ejemplo `import { calculateDenialRate } from "./utils/transformations"`.

## API pública

### `types/models.ts`

- **Tipos:** `ClaimStatus`, `DenialReason`, `ServiceType`, `AppointmentStatus`, `ClinicianRole`, `CMEStatus`.
- **Entidades:** `Claim`, `Appointment`, `Clinician`, `Location`, `CMEReport`. Nombres y campos literales del briefing.
- **Resultados:** `ClaimAmountSummary` (`{ count, total, average, min, max }`), `ValidationResult` (`{ valid, errors }`), `AppointmentValidationResult` (`{ valid, errors, warnings }`).
- **Constantes:**

  | Constante | Valor | Uso |
  | --- | --- | --- |
  | `DENIAL_RATE_THRESHOLD` | 8 | Umbral por defecto de denegación (%) |
  | `NO_SHOW_RATE_THRESHOLD` | 20 | Umbral por defecto de no-shows (%) |
  | `CME_AT_RISK_LAG_POINTS` | 15 | Rezago CME para `at_risk` (puntos porcentuales) |
  | `LICENCE_ALERT_DAYS` / `LICENCE_URGENT_ALERT_DAYS` | 90 / 30 | Alertas de licencia (días) |
  | `CME_HOURS_PHYSICIAN` / `CME_HOURS_NURSE_PRACTITIONER` | 40 / 30 | Solo referencia: los cálculos usan `cmeHoursRequired` |
  | `CLINICIAN_ROLES` | 4 roles | Validación de `role` |

### `utils/collections.ts`

No modifican el array recibido ni sus elementos.

| Función | Descripción |
| --- | --- |
| `filterClaims(claims, filters)` | Claims que cumplen todos los filtros dados (`locationId`, `status`, `payerName`, `serviceType`). |
| `filterAppointmentsByStatus(appointments, status[])` | Citas con cualquiera de los estados. |
| `sortClaimsById(claims, "asc" \| "desc")` | Copia ordenada por `claimId`. |
| `sortAppointmentsByDate(appointments, "asc" \| "desc")` | Copia ordenada por `scheduledDate`, desempate por `scheduledTime`. |
| `groupClaimsBy(claims, key)` | `Record<string, Claim[]>` por `locationId`, `payerName`, `status` o `serviceType`. |

### `utils/search.ts`

| Función | Descripción |
| --- | --- |
| `findClaimById(claims, claimId)` | Búsqueda lineal; el claim o `null`. |
| `findClinicianById(clinicians, clinicianId)` | Búsqueda lineal; el clínico o `null`. |
| `binarySearchClaimById(sortedClaims, targetId)` | Búsqueda binaria sobre un array ordenado ascendentemente (no lo ordena); índice o `-1`. |

### `utils/validations.ts`

| Función | Descripción |
| --- | --- |
| `validateClaim(claim, knownLocationIds, asOfDate?)` | Las 5 reglas del briefing; un mensaje por regla fallida. |
| `validateClinician(clinician, asOfDate?)` | Horas `>= 0`, rol válido, fecha de licencia válida; `licence expired` si vence antes de `asOfDate`. |
| `validateAppointment(appointment, knownLocationIds)` | Hora `HH:MM` de 24 h y sede conocida; un `no_show` sin motivo es un warning, no un error. |
| `isDenialRateAboveThreshold(rate, threshold = 8)` | `rate > threshold`. |
| `isNoShowRateAboveThreshold(rate, threshold = 20)` | `rate > threshold`. |

Si no se pasa `asOfDate`, se usa la fecha actual en UTC. Es la única lectura del reloj del paquete.

### `utils/transformations.ts`

| Función | Descripción |
| --- | --- |
| `calculateDenialRate(claims)` | `denied / total × 100`, 2 decimales. Lanza error con un array vacío. |
| `denialRateByPayer(claims)` / `denialRateByLocation(claims)` | Tasa por payer o por sede. |
| `flagHighDenialPayers(claims, threshold = 8)` | Payers por encima del umbral, en orden de primera aparición. |
| `summarizeClaimAmounts(claims)` | `{ count, total, average, min, max }` de `claimAmount`; todo `0` si está vacío. |
| `calculateNoShowCost(appointments, location, weekEndingDate)` | Suma de tarifas de los `no_show` de la sede en los 7 días que terminan en `weekEndingDate`. USD, 2 decimales. |
| `noShowRateByLocation(appointments)` | `no_show / (completed + no_show) × 100` por sede; `0` sin citas que cuenten. |
| `flagHighNoShowLocations(appointments, threshold = 20)` | Sedes por encima del umbral, en orden de primera aparición. |
| `generateCMEReport(clinicians, asOfDate)` | Un `CMEReport` por clínico. Estado en orden `complete` → `overdue` → `at_risk` → `on_track`. |
| `getCliniciansAtRisk(clinicians, asOfDate)` | Clínicos `at_risk` u `overdue`. |
| `getCliniciansWithExpiringLicences(clinicians, asOfDate, daysThreshold = 90)` | Licencias que vencen en `daysThreshold` días o menos, incluidas las ya vencidas. |

## Decisiones

- **Fechas:** en UTC y comparadas como `YYYY-MM-DD`, sin hora ni zona local. El ciclo CME termina `cmeYearStartDate + 1 año − 1 día`. Los días restantes pueden ser negativos.
- **Umbrales:** "supera" significa estrictamente mayor (`>`).
- **Redondeo:** un único `round(value, decimals)` con `Number.EPSILON` (`round(1.005, 2)` → `1.01`).
- **Privacidad:** los mensajes de error y los resultados calculados no incluyen `patientId` ni `noShowReason`. Identifican el registro por `claimId`, `appointmentId` o `clinicianId` y el campo que falla, en inglés (p. ej. `CLM-000001: patientId has an invalid format`). Las funciones de colecciones y búsqueda devuelven los propios registros recibidos.

## Comandos

Ejecutar dentro de `packages/healthcoreDomain/`:

```bash
npm install          # instala TypeScript, tsx y @types/node (solo la primera vez)
npm run typecheck    # tsc --noEmit en modo strict; sin salida = sin errores
npm run demo         # tsx src/demo.ts: comprueba los criterios 3–27 de la spec
```

`npm run demo` imprime ✅ o ❌ por comprobación y un resumen `N/M checks passed`. Si alguna falla, termina con código de salida 1.

## Pruebas

Verificación del 2026-11-30 (tareas T31–T35 de `specs/003-domain-models/tasks.md`):

- `npm run typecheck`: sin errores. `any` no se usa como tipo en ningún archivo.
- `npm run demo`: 61/61 ✅ y código de salida 0. Cubre todos los criterios del 3 al 27, con al menos una comprobación por criterio.
- Prueba negativa: con un valor esperado cambiado a propósito, el demo muestra ❌, `60/61` y código de salida 1. Revertido después.
- Revisión manual: cada función está en el archivo que indica el briefing y los tipos en `models.ts`. Solo `demo.ts` usa `console` y `process`, solo `todayUTC()` lee el reloj y los umbrales no se repiten como números en las funciones.
- No hay framework de testing. El demo usa una función propia `check(nombre, obtenido, esperado)`.
