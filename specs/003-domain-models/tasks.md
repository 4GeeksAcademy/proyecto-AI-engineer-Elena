# Tasks 003: Modelos de dominio y utilidades de datos operativos

Derivadas de `plan.md` (aprobado). Rutas relativas a `packages/healthcoreDomain/` salvo que se indique lo contrario; los comandos se ejecutan dentro de esa carpeta. Marcar `[x]` solo tras implementar y verificar la tarea.

Comprobación de cada tarea: `npm run typecheck` sin errores y, desde T3, `npm run demo` se ejecuta sin errores. Desde T29, el demo además muestra ✅ en todas las comprobaciones añadidas hasta ese momento.

## Configuración (plan §2)

- [ ] T1 -- Instalar `tsx` y `@types/node` como devDependencies y añadir el script `"demo": "tsx src/demo.ts"` junto a `typecheck` en `package.json` (R35, R37). Comprueba: `npm ls tsx @types/node` lista ambos; `npm run typecheck` sigue dando `TS18003: No inputs were found` (aún no hay `.ts`).
- [ ] T2 -- Añadir `"types": ["node"]` a `compilerOptions` en `tsconfig.json`, sin cambiar `lib` (`ES2022`, sin `DOM`) (R35). Comprueba: `npm run typecheck` sigue dando solo `TS18003`.
- [ ] T3 -- Crear un `src/demo.ts` mínimo con `console.log` y `process.exitCode` (R35, R37). Comprueba: `npm run typecheck` sin errores y `npm run demo` imprime el mensaje y termina con código 0.

## Tipos (plan §3, `src/types/models.ts`)

- [ ] T4 -- Copiar literalmente del briefing `ClaimStatus`, `DenialReason`, `ServiceType`, `AppointmentStatus`, `ClinicianRole` y `CMEStatus`, con `export` (R1). Comprueba: typecheck y demo.
- [ ] T5 -- Copiar las interfaces `Claim`, `Appointment`, `Clinician`, `Location` y `CMEReport`, con `denialReason?`, `noShowReason?` y `confirmedAt?` opcionales (R1, R2). Comprueba: typecheck y demo.
- [ ] T6 -- Añadir `ClaimAmountSummary` (`{ count, total, average, min, max }`), `ValidationResult` (`{ valid, errors }`) y `AppointmentValidationResult` (`{ valid, errors, warnings }`) (R23, R26, R36). Comprueba: typecheck y demo.
- [ ] T7 -- Añadir las constantes `DENIAL_RATE_THRESHOLD = 8`, `NO_SHOW_RATE_THRESHOLD = 20`, `CME_AT_RISK_LAG_POINTS = 15`, `LICENCE_ALERT_DAYS = 90`, `LICENCE_URGENT_ALERT_DAYS = 30`, `CME_HOURS_PHYSICIAN = 40`, `CME_HOURS_NURSE_PRACTITIONER = 30` y la lista `CLINICIAN_ROLES` con los cuatro roles (R3, R4, R25). Comprueba: typecheck y demo.

## Helpers (plan §4, `src/utils/helpers.ts`)

- [ ] T8 -- `round(value, decimals)` con `Number.EPSILON` (R31). Comprueba: typecheck y demo.
- [ ] T9 -- `toDateKey(iso)` (primeros 10 caracteres) e `isValidDate(iso)` (formato `YYYY-MM-DD` y fecha real con `Date.UTC`; rechaza `2025-02-30`) (R25, R30). Comprueba: typecheck y demo.
- [ ] T10 -- `parseDateUTC(iso)`, `addDays(iso, n)`, `addYears(iso, n)` y `daysBetween(from, to)` en días naturales, que puede ser negativo (R16, R19, R22, R30). Comprueba: typecheck y demo.
- [ ] T11 -- `todayUTC()`: única lectura del reloj del paquete, solo para el valor por defecto de `asOfDate` (R28). Comprueba: typecheck y demo.

## Colecciones (plan §5, `src/utils/collections.ts`)

- [ ] T12 -- `filterClaims` (todos los filtros presentes, ignora los ausentes) y `filterAppointmentsByStatus` (cualquiera de los estados); devuelven arrays nuevos (R5, R6, R10). Comprueba: typecheck y demo.
- [ ] T13 -- `sortClaimsById` (`localeCompare`, `asc`/`desc`) y `sortAppointmentsByDate` (desempate por `scheduledTime`), ambos sobre una copia `[...array]` (R7, R8, R10). Comprueba: typecheck y demo.
- [ ] T14 -- `groupClaimsBy` por `locationId`, `payerName`, `status` o `serviceType`; solo claves con claims (R9). Comprueba: typecheck y demo.

## Búsqueda (plan §5, `src/utils/search.ts`)

- [ ] T15 -- `findClaimById` y `findClinicianById` con bucle `for`; devuelven el elemento o `null` (R11). Comprueba: typecheck y demo.
- [ ] T16 -- `binarySearchClaimById` con `low`/`high`/`mid` y `while`; `-1` si no está; no ordena el array (R12). Comprueba: typecheck y demo.

## Validaciones (plan §6, `src/utils/validations.ts`)

- [ ] T17 -- `validateClaim(claim, knownLocationIds, asOfDate = todayUTC())` con las 5 reglas, un mensaje por regla fallida en formato `"<claimId>: <campo> <problema>"`, en inglés y sin el valor de `patientId` (R23, R24, R28, R33). Comprueba: typecheck y demo.
- [ ] T18 -- `validateClinician(clinician, asOfDate = todayUTC())`: horas `>= 0`, `role` en `CLINICIAN_ROLES`, fecha de licencia válida y `licence expired` si es anterior a `asOfDate` (R23, R25, R28, R33). Comprueba: typecheck y demo.
- [ ] T19 -- `validateAppointment(appointment, knownLocationIds)`: `scheduledTime` con `/^([01]\d|2[0-3]):[0-5]\d$/`, sede conocida y warning si un `no_show` no tiene `noShowReason`, sin copiar el texto (R26, R33). Comprueba: typecheck y demo.
- [ ] T20 -- `isDenialRateAboveThreshold` e `isNoShowRateAboveThreshold` con `>` y umbrales por defecto `DENIAL_RATE_THRESHOLD` / `NO_SHOW_RATE_THRESHOLD` (R4, R27). Comprueba: typecheck y demo.

## Transformaciones (plan §7, `src/utils/transformations.ts`)

- [ ] T21 -- `calculateDenialRate` (error si el array está vacío; `round(denied / total * 100, 2)`), `denialRateByPayer` y `denialRateByLocation` reutilizando `groupClaimsBy` (R13, R14, R31). Comprueba: typecheck y demo.
- [ ] T22 -- `flagHighDenialPayers(claims, threshold = DENIAL_RATE_THRESHOLD)` en orden de primera aparición, con `isDenialRateAboveThreshold` (R15, R27). Comprueba: typecheck y demo.
- [ ] T23 -- `summarizeClaimAmounts`: todo a `0` si el array está vacío; `total` y `average` con `round(…, 2)` (R32, R36). Comprueba: typecheck y demo.
- [ ] T24 -- `calculateNoShowCost`: `no_show` de la sede entre `addDays(weekEndingDate, −6)` y `weekEndingDate`, ambos incluidos, comparando con `toDateKey`; `round(…, 2)` (R16, R30). Comprueba: typecheck y demo.
- [ ] T25 -- `noShowRateByLocation` (`no_show / (completed + no_show)`, `0` si el divisor es 0) y `flagHighNoShowLocations(appts, threshold = NO_SHOW_RATE_THRESHOLD)` en orden de primera aparición (R17, R18, R27, R32). Comprueba: typecheck y demo.
- [ ] T26 -- `generateCMEReport`: fin y duración del ciclo, % transcurrido, `hoursRemaining`, `percentComplete` (100 si `required = 0`, máx. 100, 1 decimal), días restantes y estado en el orden de R20 con `CME_AT_RISK_LAG_POINTS` (R4, R19, R20, R31). Comprueba: typecheck y demo.
- [ ] T27 -- `getCliniciansAtRisk` (`at_risk` u `overdue`) y `getCliniciansWithExpiringLicences(clinicians, asOfDate, daysThreshold = LICENCE_ALERT_DAYS)` con `<=`, incluidas las vencidas (R4, R21, R22). Comprueba: typecheck y demo.

## Datos de ejemplo y demo (plan §8)

- [ ] T28 -- Crear `src/data/sampleData.ts` con `sampleLocations`, `sampleClaims`, `sampleAppointments` y `sampleClinicians` copiados literalmente del briefing, con `export` y tipos de `models.ts` (R34). Comprueba: typecheck y demo.
- [ ] T29 -- Sustituir el demo mínimo por la base de `src/demo.ts`: constantes `AS_OF`, `WEEK_ENDING`, `OVERDUE_DATE` y `KNOWN_LOCATION_IDS`, y `check(nombre, obtenido, esperado)` con `JSON.stringify`, ✅ / ❌ y contador de fallos (R37). Comprueba: typecheck y demo.
- [ ] T30 -- Comprobaciones de colecciones y búsqueda, criterios 3–8, comparando listas de IDs (R5–R12). Comprueba: typecheck y demo con ✅.
- [ ] T31 -- Comprobaciones de denegación, criterios 9–12, con `try/catch` para `calculateDenialRate([])` (R13–R15). Comprueba: typecheck y demo con ✅.
- [ ] T32 -- Comprobaciones de no-shows, criterios 13–15 (R16–R18). Comprueba: typecheck y demo con ✅.
- [ ] T33 -- Comprobaciones de CME, criterios 16–18, con `AS_OF` y `OVERDUE_DATE` (R19–R22). Comprueba: typecheck y demo con ✅.
- [ ] T34 -- Comprobaciones de validaciones, criterios 19–23, con el claim inválido del criterio 20 y las citas con `"25:00"` y `no_show` sin motivo creadas con spread sobre un ejemplo (R23–R27). Comprueba: typecheck y demo con ✅.
- [ ] T35 -- Comprobaciones de no mutación (criterio 24, `JSON.stringify` de los arrays antes y después) y privacidad (criterio 25, ningún `patientId` ni `noShowReason` en resultados ni errores) (R10, R29, R33). Comprueba: typecheck y demo con ✅.
- [ ] T36 -- Comprobación de agregaciones, criterio 26 (R36). Comprueba: typecheck y demo con ✅.
- [ ] T37 -- Resumen final `N/M checks passed` y `process.exitCode = 1` si hay fallos, sin `throw` ni `process.exit()` (R37). Comprueba: typecheck y demo con ✅ y código de salida 0.

## Verificación (plan §10)

- [ ] T38 -- Criterios 1–2: `npm run typecheck` sin errores, `grep -rnw "any" src --include=*.ts` sin resultados en código, y revisión manual de que cada función está en su archivo y los tipos en `src/types/models.ts` (R1, R3, R35).
- [ ] T39 -- Criterios 3–27: `npm run demo` muestra ✅ en todas las comprobaciones y `echo $?` devuelve `0` (R37).
- [ ] T40 -- Criterios 24–25 y cumplimiento: `grep -rn "console\|process" src --include=*.ts` confirma que solo `todayUTC()` lee el reloj y solo `demo.ts` usa `console` y `process`; solo datos sintéticos del briefing; ningún mensaje o resultado expone `patientId` ni `noShowReason` (HIPAA / UK GDPR) (R28, R29, R33, R34).
- [ ] T41 -- Prueba negativa: cambiar temporalmente un valor esperado en el demo, comprobar ❌ y código de salida distinto de 0, revertir y volver a ejecutar con todo ✅ (R37).

## Documentación y cierre (plan §9)

- [ ] T42 -- Actualizar `README.md` del paquete: estado, estructura de `src/`, API pública por archivo (firma y una línea), constantes, decisiones de fechas, redondeo y privacidad, comandos (`npm install`, `npm run typecheck`, `npm run demo`) y resultado de T38–T41.
- [ ] T43 -- Actualizar `memory-bank/progress.md` (raíz del repo) con el estado del Hito 2, los archivos creados, el resultado de typecheck y demo, y los próximos pasos.
