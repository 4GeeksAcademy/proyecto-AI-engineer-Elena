# Plan 003: Modelos de dominio y utilidades de datos operativos

Basado en `spec.md` (R1–R37, criterios 1–27) y en `packages/healthcoreDomain/src/requirements.md`, incluida su sección "Aclaraciones de implementación". Únicas dependencias nuevas, ambas devDependencies: `tsx`, para ejecutar el script de demo, y `@types/node`, para que TypeScript reconozca `console` y `process` en ese script. Sin librerías de testing ni de fechas. Solo conceptos de fundamentos de TypeScript: interfaces, tipos literales, arrays, objetos, funciones, bucles `for`, `sort` sobre copias y búsqueda binaria.

Todas las rutas de este plan son relativas a `packages/healthcoreDomain/` salvo que se indique lo contrario.

## 0. Pendiente antes de empezar

- [x] **`console` y `process` en el script de demo.** `tsconfig.json` usa `lib: ["ES2022"]`, que no declara `console` ni `process`. Resuelto (Elena, 2026-11-30): añadir `@types/node` como devDependency y activarlo en `tsconfig.json` (pasos 2.1 y 2.3). No se declara `console` a mano ni se sale con `throw`: el demo termina con `process.exitCode = 1` si falla alguna comprobación (paso 8.7).
- [x] **Texto de los mensajes de error.** La spec solo fija `licence expired` (R25) y el formato general (R33: en inglés, identificado por `claimId` / `appointmentId` / `clinicianId` y campo, sin `patientId` ni `noShowReason`). Propuesta de formato: `"<id>: <campo> <problema>"`, por ejemplo `"CLM-000001: claimAmount must be greater than 0"`, `"CLM-000001: patientId has an invalid format"` (sin mostrar el valor) y `"CLN-000002: licence expired"`. Aprobado (Elena, 2026-11-30), con la condición de que los mensajes estén en inglés y no incluyan `patientId` ni `noShowReason` (R33).
- [x] **Archivos no listados en la spec.** §1 de la spec enumera `models.ts` y los cuatro archivos de `utils/`. Este plan añade `src/utils/helpers.ts`, `src/data/sampleData.ts` y `src/demo.ts` (ver §1). Aprobados (Elena, 2026-11-30): las funciones del briefing siguen en sus archivos (criterio 2); los helpers no son API del briefing.
- [x] **Tipos de resultado de validación.** Se definen `ValidationResult` (`{ valid, errors }`) y `AppointmentValidationResult` (`{ valid, errors, warnings }`) en `src/types/models.ts`, igual que `ClaimAmountSummary` (R36), para cumplir "los tipos, en `models.ts`" (criterio 2). Aprobado (Elena, 2026-11-30).
- [x] **Desfase en `memory-bank/progress.md`.** Decía "R1–R35" y "25 criterios"; corregido a R1–R37 y 27 criterios junto con la aprobación del plan.
- [x] **Cambios sin commit en `spec.md`.** Son cambios de Elena; se confirman en el mismo commit que este plan.

## 1. Estructura final de `src/`

```text
packages/healthcoreDomain/
├── package.json            # + tsx y @types/node (devDependencies) y script "demo"
├── tsconfig.json           # + "types": ["node"]
├── README.md               # API pública, comandos y resultado de la verificación
└── src/
    ├── requirements.md     # briefing (sin cambios)
    ├── types/
    │   └── models.ts       # interfaces, tipos, constantes de umbral y listas de valores
    ├── utils/
    │   ├── helpers.ts      # round() y helpers de fechas UTC (internos, no del briefing)
    │   ├── collections.ts
    │   ├── search.ts
    │   ├── validations.ts
    │   └── transformations.ts
    ├── data/
    │   └── sampleData.ts   # datos sintéticos copiados literalmente del briefing
    └── demo.ts             # script de verificación (npm run demo), no forma parte de la API
```

Decisiones:

- **Helpers en `src/utils/helpers.ts`:** un único `round(value, decimals)` (R31) y las funciones de fecha (R30) en un solo archivo, para que `transformations.ts` y `validations.ts` los compartan sin duplicar lógica. Son funciones puras.
- **Datos de ejemplo en `src/data/sampleData.ts`:** separados del demo para que puedan reutilizarse (R34). Solo los arrays del briefing, sin datos nuevos.
- **Demo en `src/demo.ts`:** dentro de `src/` para que `npm run typecheck` también lo compruebe. Es el único archivo que escribe en consola (R29).
- Sin `index.ts` de reexportación: no lo pide la spec. Los consumidores importan de cada archivo; el README lo documenta.

## 2. Configuración

| # | Paso | Archivos | Req. |
| --- | --- | --- | --- |
| 2.1 | Instalar `tsx` y `@types/node` como devDependencies (`npm install --save-dev tsx @types/node`, dentro del paquete) | `package.json`, `package-lock.json` | R35, R37 |
| 2.2 | Añadir el script `"demo": "tsx src/demo.ts"` junto a `typecheck` | `package.json` | R37 |
| 2.3 | Añadir `"types": ["node"]` a `compilerOptions`: desde TypeScript 6, `types` vale `[]` por defecto y `@types/node` no se carga solo. `lib` sigue en `ES2022` (sin `DOM`) | `tsconfig.json` | R35 |
| 2.4 | Comprobar con un `src/demo.ts` mínimo (`console.log` y `process.exitCode`) que `npm run typecheck` no da errores y `npm run demo` se ejecuta | — | R35, R37 |

## 3. Tipos (`src/types/models.ts`)

| # | Paso | Archivos | Req. |
| --- | --- | --- | --- |
| 3.1 | Copiar literalmente del briefing `ClaimStatus`, `DenialReason`, `ServiceType`, `AppointmentStatus`, `ClinicianRole` y `CMEStatus`, con `export` | `src/types/models.ts` | R1 |
| 3.2 | Copiar las interfaces `Claim`, `Appointment`, `Clinician`, `Location` y `CMEReport`, con `denialReason?`, `noShowReason?` y `confirmedAt?` opcionales | `src/types/models.ts` | R1, R2 |
| 3.3 | Añadir `ClaimAmountSummary`, `ValidationResult` (`{ valid, errors }`) y `AppointmentValidationResult` (`{ valid, errors, warnings }`) | `src/types/models.ts` | R23, R26, R36 |
| 3.4 | Constantes de umbral: `DENIAL_RATE_THRESHOLD = 8`, `NO_SHOW_RATE_THRESHOLD = 20`, `CME_AT_RISK_LAG_POINTS = 15`, `LICENCE_ALERT_DAYS = 90`, `LICENCE_URGENT_ALERT_DAYS = 30`, y de referencia `CME_HOURS_PHYSICIAN = 40`, `CME_HOURS_NURSE_PRACTITIONER = 30` | `src/types/models.ts` | R4 |
| 3.5 | Lista `CLINICIAN_ROLES: ClinicianRole[]` con los cuatro valores, para la validación en tiempo de ejecución de `role` | `src/types/models.ts` | R25 |
| 3.6 | `npm run typecheck` sin errores | — | R3, R35 |

## 4. Helpers (`src/utils/helpers.ts`)

| # | Paso | Archivos | Req. |
| --- | --- | --- | --- |
| 4.1 | `round(value, decimals)`: `Math.round((value + Number.EPSILON) * 10 ** decimals) / 10 ** decimals` | `src/utils/helpers.ts` | R31 |
| 4.2 | `toDateKey(iso)`: primeros 10 caracteres (`YYYY-MM-DD`), para comparar fechas y datetimes como texto | `src/utils/helpers.ts` | R30 |
| 4.3 | `isValidDate(iso)`: formato `YYYY-MM-DD` y fecha real (crear con `Date.UTC` y comprobar que año, mes y día coinciden; rechaza `2025-02-30`) | `src/utils/helpers.ts` | R25, R30 |
| 4.4 | `parseDateUTC(iso)` → milisegundos con `Date.UTC(año, mes − 1, día)`; `addDays(iso, n)` y `addYears(iso, n)` → `YYYY-MM-DD`; `daysBetween(from, to)` → días naturales (puede ser negativo) | `src/utils/helpers.ts` | R16, R19, R22, R30 |
| 4.5 | `todayUTC()`: única lectura del reloj, usada solo como valor por defecto de `asOfDate` | `src/utils/helpers.ts` | R28 |

## 5. Colecciones y búsqueda

| # | Paso | Archivos | Req. |
| --- | --- | --- | --- |
| 5.1 | `filterClaims`: bucle sobre los claims; descartar si alguna clave presente en `filters` no coincide. Devuelve un array nuevo | `src/utils/collections.ts` | R5, R10 |
| 5.2 | `filterAppointmentsByStatus`: incluir la cita si `status.includes(cita.status)` | `src/utils/collections.ts` | R6, R10 |
| 5.3 | `sortClaimsById`: copiar con `[...claims]` y `sort` con `localeCompare`; invertir el signo si `desc` | `src/utils/collections.ts` | R7, R10 |
| 5.4 | `sortAppointmentsByDate`: copia + `sort` por `scheduledDate` y, si empata, por `scheduledTime` | `src/utils/collections.ts` | R8, R10 |
| 5.5 | `groupClaimsBy`: objeto vacío; por cada claim, crear la clave si no existe y añadir el claim. Solo claves con claims | `src/utils/collections.ts` | R9 |
| 5.6 | `findClaimById` y `findClinicianById`: bucle `for`, devolver el elemento o `null` | `src/utils/search.ts` | R11 |
| 5.7 | `binarySearchClaimById`: `low`/`high`/`mid` con `while`, comparación de strings; `-1` si no está. No ordena el array | `src/utils/search.ts` | R12 |

## 6. Validaciones (`src/utils/validations.ts`)

| # | Paso | Archivos | Req. |
| --- | --- | --- | --- |
| 6.1 | `validateClaim(claim, knownLocationIds, asOfDate = todayUTC())`: las 5 reglas, un mensaje por regla fallida; `valid = errors.length === 0`. Regex `/^HC-[A-Z0-9]{6}$/`. El mensaje del `patientId` no incluye su valor | `src/utils/validations.ts` | R23, R24, R28, R33 |
| 6.2 | `validateClinician(clinician, asOfDate = todayUTC())`: horas `>= 0`, `role` en `CLINICIAN_ROLES`, `isValidDate(licenceExpiryDate)` y `licence expired` si es anterior a `asOfDate` | `src/utils/validations.ts` | R23, R25, R28, R33 |
| 6.3 | `validateAppointment(appointment, knownLocationIds)`: `scheduledTime` con `/^([01]\d|2[0-3]):[0-5]\d$/`, sede conocida, y warning si `no_show` sin `noShowReason` (sin copiar el texto) | `src/utils/validations.ts` | R26, R33 |
| 6.4 | `isDenialRateAboveThreshold(rate, threshold = DENIAL_RATE_THRESHOLD)` e `isNoShowRateAboveThreshold(rate, threshold = NO_SHOW_RATE_THRESHOLD)` con `>` | `src/utils/validations.ts` | R4, R27 |

## 7. Transformaciones (`src/utils/transformations.ts`)

| # | Paso | Archivos | Req. |
| --- | --- | --- | --- |
| 7.1 | `calculateDenialRate`: `throw new Error` si el array está vacío; contar `denied` y `round(denied / total * 100, 2)` | `src/utils/transformations.ts` | R13, R31 |
| 7.2 | `denialRateByPayer` y `denialRateByLocation`: reutilizar `groupClaimsBy` y aplicar `calculateDenialRate` a cada grupo (nunca vacío) | `src/utils/transformations.ts` | R14 |
| 7.3 | `flagHighDenialPayers(claims, threshold = DENIAL_RATE_THRESHOLD)`: recorrer los claims en orden y añadir cada payer nuevo cuya tasa supere el umbral (`isDenialRateAboveThreshold`) | `src/utils/transformations.ts` | R15, R27 |
| 7.4 | `summarizeClaimAmounts`: si vacío → todo `0`; bucle para `count`, `total`, `min`, `max`; `total` y `average` con `round(…, 2)` | `src/utils/transformations.ts` | R32, R36 |
| 7.5 | `calculateNoShowCost`: rango `[addDays(weekEndingDate, −6), weekEndingDate]` comparando `toDateKey`; sumar la tarifa de cada `no_show` de la sede; `round(…, 2)` | `src/utils/transformations.ts` | R16, R30 |
| 7.6 | `noShowRateByLocation`: por sede, contar `completed` y `no_show`; tasa `0` si el divisor es 0. Las sedes con solo otros estados aparecen con `0` | `src/utils/transformations.ts` | R17, R32 |
| 7.7 | `flagHighNoShowLocations(appts, threshold = NO_SHOW_RATE_THRESHOLD)`: orden de primera aparición en las citas | `src/utils/transformations.ts` | R18, R27 |
| 7.8 | `generateCMEReport`: fin de ciclo `addDays(addYears(inicio, 1), −1)`, duración `daysBetween(inicio, fin) + 1`, % transcurrido, `hoursRemaining`, `percentComplete` (100 si `required = 0`, máx. 100, 1 decimal), días restantes y estado en el orden de R20 con `CME_AT_RISK_LAG_POINTS` | `src/utils/transformations.ts` | R4, R19, R20, R31 |
| 7.9 | `getCliniciansAtRisk`: generar el reporte y devolver los clínicos con `at_risk` u `overdue` | `src/utils/transformations.ts` | R21 |
| 7.10 | `getCliniciansWithExpiringLicences(clinicians, asOfDate, daysThreshold = LICENCE_ALERT_DAYS)`: `daysBetween(asOfDate, licenceExpiryDate) <= daysThreshold` (incluye vencidas) | `src/utils/transformations.ts` | R4, R22 |

Ninguna función usa `console`, estado global ni muta sus argumentos (R10, R29).

## 8. Datos de ejemplo y demo

| # | Paso | Archivos | Req. |
| --- | --- | --- | --- |
| 8.1 | Copiar literalmente `sampleLocations`, `sampleClaims`, `sampleAppointments` y `sampleClinicians` del briefing, con `export` y tipos de `models.ts` | `src/data/sampleData.ts` | R34 |
| 8.2 | Demo: constantes `AS_OF = "2025-05-14"`, `WEEK_ENDING = "2025-03-16"`, `OVERDUE_DATE = "2026-01-15"` y `KNOWN_LOCATION_IDS`; función `check(nombre, obtenido, esperado)` que compara con `JSON.stringify`, imprime ✅ / ❌ y cuenta fallos | `src/demo.ts` | R37 |
| 8.3 | Una o varias llamadas a `check` por cada criterio 3–26, agrupadas con los mismos títulos que la spec §11. Para los IDs, comparar listas de `claimId` / `appointmentId` / `clinicianId` | `src/demo.ts` | R5–R27, R36 |
| 8.4 | Casos especiales: error de `calculateDenialRate([])` con `try/catch` (criterio 9); claim inválido del criterio 20 y cita con `"25:00"` / `no_show` sin motivo (criterio 22) creados con spread sobre un ejemplo | `src/demo.ts` | R13, R24, R26 |
| 8.5 | No mutación (criterio 24): `JSON.stringify` de los arrays de ejemplo antes y después de llamar a todas las funciones | `src/demo.ts` | R10, R29 |
| 8.6 | Privacidad (criterio 25): serializar todos los resultados y errores generados y comprobar que no contienen ningún `patientId` ni `noShowReason` de los datos de ejemplo | `src/demo.ts` | R33 |
| 8.7 | Resumen final `N/M checks passed`; si hay fallos, `process.exitCode = 1` (sin `throw` ni `process.exit()`, para que termine de imprimir) | `src/demo.ts` | R37 |

## 9. Documentación y estado

| # | Paso | Archivos |
| --- | --- | --- |
| 9.1 | README del paquete: estado, estructura de `src/`, API pública por archivo (firma y una línea), constantes, decisiones de fechas/redondeo/privacidad, comandos (`npm install`, `npm run typecheck`, `npm run demo`) y resultado de la verificación | `packages/healthcoreDomain/README.md` |
| 9.2 | Actualizar el Hito 2 (estado, R1–R37, 27 criterios, archivos creados, resultado de typecheck y demo) y los próximos pasos (exigido por `agents.md` antes de cada commit) | `memory-bank/progress.md` (raíz del repo) |

## 10. Verificación

Comandos, dentro de `packages/healthcoreDomain/`:

```bash
npm run typecheck   # R35: sin salida = sin errores
npm run demo        # R37: ✅ en todas las comprobaciones y código de salida 0
```

- [ ] Criterio 1: `npm run typecheck` sin errores y `grep -rnw "any" src --include=*.ts` sin resultados en código.
- [ ] Criterio 2: revisión manual de que cada función está en el archivo del briefing y los tipos en `src/types/models.ts`.
- [ ] Criterios 3–8 (colecciones y búsqueda): ✅ en el demo.
- [ ] Criterios 9–12 (denegación): ✅ en el demo.
- [ ] Criterios 13–15 (no-shows): ✅ en el demo.
- [ ] Criterios 16–18 (CME con `2025-05-14` y `2026-01-15`): ✅ en el demo.
- [ ] Criterios 19–23 (validaciones): ✅ en el demo.
- [ ] Criterios 24–25 (no mutación, privacidad): ✅ en el demo; revisión manual (`grep -rn "console\|process" src --include=*.ts`) de que solo `todayUTC()` lee el reloj y solo `demo.ts` usa `console` y `process`, ya que `@types/node` los expone a todo el paquete.
- [ ] Criterio 26 (agregaciones): ✅ en el demo.
- [ ] Criterio 27: `npm run demo` termina con código 0 (`echo $?` → `0`). Prueba negativa: cambiar temporalmente un valor esperado, comprobar ❌ y código distinto de 0, y revertir.
- [ ] Cumplimiento: solo datos sintéticos del briefing; ningún mensaje o resultado expone `patientId` ni `noShowReason` (HIPAA / UK GDPR, R33–R34).
