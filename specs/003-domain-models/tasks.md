# Tasks 003: Modelos de dominio y utilidades de datos operativos

Derivadas de `plan.md` (aprobado). Rutas relativas a `packages/healthcoreDomain/` salvo que se indique lo contrario; los comandos se ejecutan dentro de esa carpeta. Marcar `[x]` solo tras implementar y verificar la tarea.

Comprobación de cada tarea: `npm run typecheck` sin errores y, desde T3, `npm run demo` se ejecuta sin errores. Desde T10, el demo además muestra ✅ en todas las comprobaciones añadidas hasta ese momento y termina con código 0. Las tareas de funciones añaden al demo las comprobaciones de sus criterios de aceptación, antes del bloque final de T10.

## Configuración (plan §2)

- [x] T1 -- Instalar `tsx` y `@types/node` como devDependencies y añadir el script `"demo": "tsx src/demo.ts"` junto a `typecheck` en `package.json` (R35, R37). Comprueba: `npm ls tsx @types/node` lista ambos; `npm run typecheck` sigue dando `TS18003: No inputs were found` (aún no hay `.ts`).
- [x] T2 -- Añadir `"types": ["node"]` a `compilerOptions` en `tsconfig.json`, sin cambiar `lib` (`ES2022`, sin `DOM`) (R35). Comprueba: `npm run typecheck` sigue dando solo `TS18003`.
- [x] T3 -- Crear un `src/demo.ts` mínimo con `console.log` y `process.exitCode` (R35, R37). Comprueba: `npm run typecheck` sin errores y `npm run demo` imprime el mensaje y termina con código 0.

## Tipos (plan §3, `src/types/models.ts`)

- [x] T4 -- Copiar literalmente del briefing `ClaimStatus`, `DenialReason`, `ServiceType`, `AppointmentStatus`, `ClinicianRole` y `CMEStatus`, con `export` (R1). Comprueba: typecheck y demo.
- [x] T5 -- Copiar las interfaces `Claim`, `Appointment`, `Clinician`, `Location` y `CMEReport`, con `denialReason?`, `noShowReason?` y `confirmedAt?` opcionales (R1, R2). Comprueba: typecheck y demo.
- [x] T6 -- Añadir `ClaimAmountSummary` (`{ count, total, average, min, max }`), `ValidationResult` (`{ valid, errors }`) y `AppointmentValidationResult` (`{ valid, errors, warnings }`) (R23, R26, R36). Comprueba: typecheck y demo.
- [x] T7 -- Añadir las constantes `DENIAL_RATE_THRESHOLD = 8`, `NO_SHOW_RATE_THRESHOLD = 20`, `CME_AT_RISK_LAG_POINTS = 15`, `LICENCE_ALERT_DAYS = 90`, `LICENCE_URGENT_ALERT_DAYS = 30`, `CME_HOURS_PHYSICIAN = 40`, `CME_HOURS_NURSE_PRACTITIONER = 30` y la lista `CLINICIAN_ROLES` con los cuatro roles (R3, R4, R25). Comprueba: typecheck y demo.

## Datos de ejemplo y base del demo (plan §4)

- [x] T8 -- Crear `src/data/sampleData.ts` con `sampleLocations`, `sampleClaims`, `sampleAppointments` y `sampleClinicians` copiados literalmente del briefing, con `export` y tipos de `models.ts` (R34). Comprueba: typecheck y demo.
- [x] T9 -- Sustituir el demo mínimo por la base de `src/demo.ts`: constantes `AS_OF`, `WEEK_ENDING`, `OVERDUE_DATE` y `KNOWN_LOCATION_IDS`; `check(nombre, obtenido, esperado)` con `JSON.stringify`, ✅ / ❌ y contador de fallos; `checkNoPatientData(nombre, valor)`; y copia `JSON.stringify` de los arrays de ejemplo al inicio (R33, R34, R37). Comprueba: typecheck y demo.
- [x] T10 -- Bloque final de `src/demo.ts`: comparar los arrays de ejemplo con la copia inicial (criterio 25), resumen `N/M checks passed` y `process.exitCode = 1` si hay fallos, sin `throw` ni `process.exit()` (R10, R29, R37). Comprueba: typecheck y demo con ✅ y código de salida 0.

## Helpers (plan §5, `src/utils/helpers.ts`)

Sin criterios propios: se comprueban a través de las tareas de validaciones y transformaciones.

- [x] T11 -- `round(value, decimals)` con `Number.EPSILON` (R31). Comprueba: typecheck y demo.
- [x] T12 -- `toDateKey(iso)` (primeros 10 caracteres) e `isValidDate(iso)` (formato `YYYY-MM-DD` y fecha real con `Date.UTC`; rechaza `2025-02-30`) (R25, R30). Comprueba: typecheck y demo.
- [x] T13 -- `parseDateUTC(iso)`, `addDays(iso, n)`, `addYears(iso, n)` y `daysBetween(from, to)` en días naturales, que puede ser negativo (R16, R19, R22, R30). Comprueba: typecheck y demo.
- [x] T14 -- `todayUTC()`: única lectura del reloj del paquete, solo para el valor por defecto de `asOfDate` (R28). Comprueba: typecheck y demo.

## Colecciones (plan §6, `src/utils/collections.ts`)

- [x] T15 -- `filterClaims` (todos los filtros presentes, ignora los ausentes) y `filterAppointmentsByStatus` (cualquiera de los estados); devuelven arrays nuevos. Demo: criterios 3 y 4 (R5, R6, R10). Comprueba: typecheck y demo con ✅.
- [x] T16 -- `sortClaimsById` (`localeCompare`, `asc`/`desc`) y `sortAppointmentsByDate` (desempate por `scheduledTime`), ambos sobre una copia `[...array]`. Demo: criterios 5 y 6, con la copia de `APT-000001` con `scheduledTime: "08:00"` creada con spread (R7, R8, R10). Comprueba: typecheck y demo con ✅.
- [x] T17 -- `groupClaimsBy` por `locationId`, `payerName`, `status` o `serviceType`; solo claves con claims. Demo: criterio 7 (R9). Comprueba: typecheck y demo con ✅.

## Búsqueda (plan §6, `src/utils/search.ts`)

- [x] T18 -- `findClaimById` y `findClinicianById` con bucle `for`; devuelven el elemento o `null`. Demo: criterio 8 (R11). Comprueba: typecheck y demo con ✅.
- [x] T19 -- `binarySearchClaimById` con `low`/`high`/`mid` y `while`; `-1` si no está; no ordena el array. Demo: criterio 9, sobre `sortClaimsById(…, "asc")` (R12). Comprueba: typecheck y demo con ✅.

## Validaciones (plan §7, `src/utils/validations.ts`)

- [x] T20 -- `validateClaim(claim, knownLocationIds, asOfDate = todayUTC())` con las 5 reglas, un mensaje por regla fallida en formato `"<claimId>: <campo> <problema>"`, en inglés y sin el valor de `patientId`. Demo: criterios 20 y 21 (claim inválido creado con spread) y 26 sobre los errores (R23, R24, R28, R33). Comprueba: typecheck y demo con ✅.
- [x] T21 -- `validateClinician(clinician, asOfDate = todayUTC())`: horas `>= 0`, `role` en `CLINICIAN_ROLES`, fecha de licencia válida y `licence expired` si es anterior a `asOfDate`. Demo: criterio 22 y 26 sobre los errores (R23, R25, R28, R33). Comprueba: typecheck y demo con ✅.
- [x] T22 -- `validateAppointment(appointment, knownLocationIds)`: `scheduledTime` con `/^([01]\d|2[0-3]):[0-5]\d$/`, sede conocida y warning si un `no_show` no tiene `noShowReason`, sin copiar el texto. Demo: criterio 23 (citas con `"25:00"` y `no_show` sin motivo creadas con spread) y 26 sobre errores y warnings (R26, R33). Comprueba: typecheck y demo con ✅.
- [x] T23 -- `isDenialRateAboveThreshold` e `isNoShowRateAboveThreshold` con `>` y umbrales por defecto `DENIAL_RATE_THRESHOLD` / `NO_SHOW_RATE_THRESHOLD`. Demo: criterio 24 (R4, R27). Comprueba: typecheck y demo con ✅.

## Transformaciones (plan §8, `src/utils/transformations.ts`)

Cada tarea añade también `checkNoPatientData` sobre sus resultados calculados (criterio 26).

- [x] T24 -- `calculateDenialRate` (error si el array está vacío; `round(denied / total * 100, 2)`), `denialRateByPayer` y `denialRateByLocation` reutilizando `groupClaimsBy`. Demo: criterios 10 (con `try/catch` para `[]`), 11, 12 y 26 (R13, R14, R31). Comprueba: typecheck y demo con ✅.
- [x] T25 -- `flagHighDenialPayers(claims, threshold = DENIAL_RATE_THRESHOLD)` en orden de primera aparición, con `isDenialRateAboveThreshold`. Demo: criterios 13 y 26 (R15, R27). Comprueba: typecheck y demo con ✅.
- [x] T26 -- `summarizeClaimAmounts`: todo a `0` si el array está vacío; `total` y `average` con `round(…, 2)`. Demo: criterios 26 y 27 (R32, R36). Comprueba: typecheck y demo con ✅.
- [x] T27 -- `calculateNoShowCost`: `no_show` de la sede entre `addDays(weekEndingDate, −6)` y `weekEndingDate`, ambos incluidos, comparando con `toDateKey`; `round(…, 2)`. Demo: criterios 14 y 26 (R16, R30). Comprueba: typecheck y demo con ✅.
- [x] T28 -- `noShowRateByLocation` (`no_show / (completed + no_show)`, `0` si el divisor es 0) y `flagHighNoShowLocations(appts, threshold = NO_SHOW_RATE_THRESHOLD)` en orden de primera aparición. Demo: criterios 15, 16 y 26 (R17, R18, R27, R32). Comprueba: typecheck y demo con ✅.
- [x] T29 -- `generateCMEReport`: fin y duración del ciclo, % transcurrido, `hoursRemaining`, `percentComplete` (100 si `required = 0`, máx. 100, 1 decimal), días restantes y estado en el orden de R20 con `CME_AT_RISK_LAG_POINTS`. Demo: criterios 17 y 26 (R4, R19, R20, R31). Comprueba: typecheck y demo con ✅.
- [x] T30 -- `getCliniciansAtRisk` (`at_risk` u `overdue`) y `getCliniciansWithExpiringLicences(clinicians, asOfDate, daysThreshold = LICENCE_ALERT_DAYS)` con `<=`, incluidas las vencidas. Demo: criterios 18, 19 y 26, con `AS_OF` y `OVERDUE_DATE` (R4, R21, R22). Comprueba: typecheck y demo con ✅.

## Revisión final del demo (plan §9)

- [x] T31 -- Revisar que `src/demo.ts` tiene al menos una comprobación de cada criterio 3–27 (el 25 en el bloque final de T10, el 26 en T20–T30) y que `npm run demo` muestra ✅ en todas (R37).
- [x] T32 -- Prueba negativa: cambiar temporalmente un valor esperado en el demo, comprobar ❌ y código de salida distinto de 0, revertir y volver a ejecutar con todo ✅ (R37).

## Verificación (plan §11)

- [x] T33 -- Criterios 1–2: `npm run typecheck` sin errores, `grep -rnw "any" src --include=*.ts` sin resultados en código, y revisión manual de que cada función está en su archivo y los tipos en `src/types/models.ts` (R1, R3, R35).
- [x] T34 -- Criterio 28: `npm run demo` muestra ✅ en todas las comprobaciones y `echo $?` devuelve `0` (R37).
- [x] T35 -- Criterios 25–26 y cumplimiento: `grep -rn "console\|process" src --include=*.ts` confirma que solo `todayUTC()` lee el reloj y solo `demo.ts` usa `console` y `process`; solo datos sintéticos del briefing; ningún mensaje o resultado expone `patientId` ni `noShowReason` (HIPAA / UK GDPR) (R28, R29, R33, R34).

## Documentación y cierre (plan §10)

- [x] T36 -- Actualizar `README.md` del paquete: estado, estructura de `src/`, API pública por archivo (firma y una línea), constantes, decisiones de fechas, redondeo y privacidad, comandos (`npm install`, `npm run typecheck`, `npm run demo`) y resultado de T31–T35.
- [x] T37 -- Actualizar `memory-bank/progress.md` (raíz del repo) con el estado del Hito 2, los archivos creados, el resultado de typecheck y demo, y los próximos pasos.
