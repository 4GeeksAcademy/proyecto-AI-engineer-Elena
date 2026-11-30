# Plan 003: Modelos de dominio y utilidades de datos operativos

Basado en `spec.md` (R1–R37, criterios 1–28) y en `packages/healthcoreDomain/src/requirements.md`, incluida su sección "Aclaraciones de implementación". Únicas dependencias nuevas, ambas devDependencies: `tsx`, para ejecutar el script de demo, y `@types/node`, para que TypeScript reconozca `console` y `process` en ese script. Sin librerías de testing ni de fechas. Solo conceptos de fundamentos de TypeScript: interfaces, tipos literales, arrays, objetos, funciones, bucles `for`, `sort` sobre copias y búsqueda binaria.

Todas las rutas de este plan son relativas a `packages/healthcoreDomain/` salvo que se indique lo contrario.

## 0. Pendiente antes de empezar

- [x] **`console` y `process` en el script de demo.** `tsconfig.json` usa `lib: ["ES2022"]`, que no declara `console` ni `process`. Resuelto (Elena, 2026-11-30): añadir `@types/node` como devDependency y activarlo en `tsconfig.json` (pasos 2.1 y 2.3). No se declara `console` a mano ni se sale con `throw`: el demo termina con `process.exitCode = 1` si falla alguna comprobación (paso 4.3).
- [x] **Texto de los mensajes de error.** La spec solo fija `licence expired` (R25) y el formato general (R33: en inglés, identificado por `claimId` / `appointmentId` / `clinicianId` y campo, sin `patientId` ni `noShowReason`). Propuesta de formato: `"<id>: <campo> <problema>"`, por ejemplo `"CLM-000001: claimAmount must be greater than 0"`, `"CLM-000001: patientId has an invalid format"` (sin mostrar el valor) y `"CLN-000002: licence expired"`. Aprobado (Elena, 2026-11-30), con la condición de que los mensajes estén en inglés y no incluyan `patientId` ni `noShowReason` (R33).
- [x] **Archivos no listados en la spec.** §1 de la spec enumera `models.ts` y los cuatro archivos de `utils/`. Este plan añade `src/utils/helpers.ts`, `src/data/sampleData.ts` y `src/demo.ts` (ver §1). Aprobados (Elena, 2026-11-30): las funciones del briefing siguen en sus archivos (criterio 2); los helpers no son API del briefing.
- [x] **Tipos de resultado de validación.** Se definen `ValidationResult` (`{ valid, errors }`) y `AppointmentValidationResult` (`{ valid, errors, warnings }`) en `src/types/models.ts`, igual que `ClaimAmountSummary` (R36), para cumplir "los tipos, en `models.ts`" (criterio 2). Aprobado (Elena, 2026-11-30).
- [x] **Desfase en `memory-bank/progress.md`.** Decía "R1–R35" y "25 criterios"; corregido a R1–R37 y 27 criterios junto con la aprobación del plan (hoy 28, ver el punto siguiente).
- [x] **Cambios sin commit en `spec.md`.** Son cambios de Elena; se confirman en el mismo commit que este plan.
- [x] **Comprobaciones desde el principio.** Aprobado (Elena, 2026-11-30): los datos de ejemplo y la base del demo (`check`) se crean justo después de los tipos (§4), y cada paso de funciones añade al demo las comprobaciones de sus criterios de aceptación. La revisión final del demo (§9) solo confirma que están los criterios 3–27 y hace la prueba negativa.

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
- **Comprobaciones incrementales:** el demo existe desde §4 y cada paso de §6–§8 añade sus comprobaciones, de modo que un fallo aparece en el paso que lo introduce.
- Sin `index.ts` de reexportación: no lo pide la spec. Los consumidores importan de cada archivo; el README lo documenta.

Orden de implementación: configuración → tipos → datos de ejemplo y base del demo → helpers → colecciones → búsqueda → validaciones → transformaciones → revisión final del demo → documentación.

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

## 4. Datos de ejemplo y base del demo

| # | Paso | Archivos | Req. |
| --- | --- | --- | --- |
| 4.1 | Copiar literalmente `sampleLocations`, `sampleClaims`, `sampleAppointments` y `sampleClinicians` del briefing, con `export` y tipos de `models.ts` | `src/data/sampleData.ts` | R34 |
| 4.2 | Sustituir el demo mínimo (paso 2.4) por la base: constantes `AS_OF = "2025-05-14"`, `WEEK_ENDING = "2025-03-16"`, `OVERDUE_DATE = "2026-01-15"` y `KNOWN_LOCATION_IDS`; `check(nombre, obtenido, esperado)`, que compara con `JSON.stringify`, imprime ✅ / ❌ y cuenta fallos; `checkNoPatientData(nombre, valor)`, que serializa `valor` y comprueba que no contiene ningún `patientId` ni `noShowReason` de los datos de ejemplo; y una copia `JSON.stringify` de los arrays de ejemplo al inicio | `src/demo.ts` | R33, R34, R37 |
| 4.3 | Bloque final, siempre al terminar el demo: comparar los arrays de ejemplo con la copia inicial (criterio 25, cubre todas las funciones llamadas antes), resumen `N/M checks passed` y `process.exitCode = 1` si hay fallos (sin `throw` ni `process.exit()`). Los pasos siguientes añaden sus comprobaciones antes de este bloque, agrupadas con los títulos de la spec §11 | `src/demo.ts` | R10, R29, R37 |

## 5. Helpers (`src/utils/helpers.ts`)

Sin criterios de aceptación propios: se comprueban a través de los criterios de §7 y §8 que los usan.

| # | Paso | Archivos | Req. |
| --- | --- | --- | --- |
| 5.1 | `round(value, decimals)`: `Math.round((value + Number.EPSILON) * 10 ** decimals) / 10 ** decimals` | `src/utils/helpers.ts` | R31 |
| 5.2 | `toDateKey(iso)`: primeros 10 caracteres (`YYYY-MM-DD`), para comparar fechas y datetimes como texto | `src/utils/helpers.ts` | R30 |
| 5.3 | `isValidDate(iso)`: formato `YYYY-MM-DD` y fecha real (crear con `Date.UTC` y comprobar que año, mes y día coinciden; rechaza `2025-02-30`) | `src/utils/helpers.ts` | R25, R30 |
| 5.4 | `parseDateUTC(iso)` → milisegundos con `Date.UTC(año, mes − 1, día)`; `addDays(iso, n)` y `addYears(iso, n)` → `YYYY-MM-DD`; `daysBetween(from, to)` → días naturales (puede ser negativo) | `src/utils/helpers.ts` | R16, R19, R22, R30 |
| 5.5 | `todayUTC()`: única lectura del reloj, usada solo como valor por defecto de `asOfDate` | `src/utils/helpers.ts` | R28 |

## 6. Colecciones y búsqueda

Cada paso añade al demo las comprobaciones de la columna "Criterios". Estas funciones devuelven los propios registros de entrada (con `patientId`), así que el criterio 26 no se les aplica: cubre solo mensajes de error y resultados calculados (§7–§8, R33).

| # | Paso | Archivos | Req. | Criterios |
| --- | --- | --- | --- | --- |
| 6.1 | `filterClaims`: bucle sobre los claims; descartar si alguna clave presente en `filters` no coincide. Devuelve un array nuevo | `src/utils/collections.ts`, `src/demo.ts` | R5, R10 | 3 |
| 6.2 | `filterAppointmentsByStatus`: incluir la cita si `status.includes(cita.status)` | `src/utils/collections.ts`, `src/demo.ts` | R6, R10 | 4 |
| 6.3 | `sortClaimsById`: copiar con `[...claims]` y `sort` con `localeCompare`; invertir el signo si `desc` | `src/utils/collections.ts`, `src/demo.ts` | R7, R10 | 5 |
| 6.4 | `sortAppointmentsByDate`: copia + `sort` por `scheduledDate` y, si empata, por `scheduledTime`. Demo: copia de `APT-000001` con `scheduledTime: "08:00"` creada con spread | `src/utils/collections.ts`, `src/demo.ts` | R8, R10 | 6 |
| 6.5 | `groupClaimsBy`: objeto vacío; por cada claim, crear la clave si no existe y añadir el claim. Solo claves con claims | `src/utils/collections.ts`, `src/demo.ts` | R9 | 7 |
| 6.6 | `findClaimById` y `findClinicianById`: bucle `for`, devolver el elemento o `null` | `src/utils/search.ts`, `src/demo.ts` | R11 | 8 |
| 6.7 | `binarySearchClaimById`: `low`/`high`/`mid` con `while`, comparación de strings; `-1` si no está. No ordena el array | `src/utils/search.ts`, `src/demo.ts` | R12 | 9 |

## 7. Validaciones (`src/utils/validations.ts`)

| # | Paso | Archivos | Req. | Criterios |
| --- | --- | --- | --- | --- |
| 7.1 | `validateClaim(claim, knownLocationIds, asOfDate = todayUTC())`: las 5 reglas, un mensaje por regla fallida; `valid = errors.length === 0`. Regex `/^HC-[A-Z0-9]{6}$/`. El mensaje del `patientId` no incluye su valor. Demo: claim inválido del criterio 21 creado con spread sobre un ejemplo y `checkNoPatientData` sobre sus errores | `src/utils/validations.ts`, `src/demo.ts` | R23, R24, R28, R33 | 20, 21, 26 |
| 7.2 | `validateClinician(clinician, asOfDate = todayUTC())`: horas `>= 0`, `role` en `CLINICIAN_ROLES`, `isValidDate(licenceExpiryDate)` y `licence expired` si es anterior a `asOfDate`. Demo: `checkNoPatientData` sobre los errores | `src/utils/validations.ts`, `src/demo.ts` | R23, R25, R28, R33 | 22, 26 |
| 7.3 | `validateAppointment(appointment, knownLocationIds)`: `scheduledTime` con `/^([01]\d|2[0-3]):[0-5]\d$/`, sede conocida, y warning si `no_show` sin `noShowReason` (sin copiar el texto). Demo: citas con `"25:00"` y `no_show` sin motivo creadas con spread, y `checkNoPatientData` sobre errores y warnings | `src/utils/validations.ts`, `src/demo.ts` | R26, R33 | 23, 26 |
| 7.4 | `isDenialRateAboveThreshold(rate, threshold = DENIAL_RATE_THRESHOLD)` e `isNoShowRateAboveThreshold(rate, threshold = NO_SHOW_RATE_THRESHOLD)` con `>` | `src/utils/validations.ts`, `src/demo.ts` | R4, R27 | 24 |

## 8. Transformaciones (`src/utils/transformations.ts`)

Cada paso añade al demo sus comprobaciones y `checkNoPatientData` sobre sus resultados (criterio 26).

| # | Paso | Archivos | Req. | Criterios |
| --- | --- | --- | --- | --- |
| 8.1 | `calculateDenialRate`: `throw new Error` si el array está vacío; contar `denied` y `round(denied / total * 100, 2)`. Demo: el error de `[]` con `try/catch` | `src/utils/transformations.ts`, `src/demo.ts` | R13, R31 | 10, 26 |
| 8.2 | `denialRateByPayer` y `denialRateByLocation`: reutilizar `groupClaimsBy` y aplicar `calculateDenialRate` a cada grupo (nunca vacío) | `src/utils/transformations.ts`, `src/demo.ts` | R14 | 11, 12, 26 |
| 8.3 | `flagHighDenialPayers(claims, threshold = DENIAL_RATE_THRESHOLD)`: recorrer los claims en orden y añadir cada payer nuevo cuya tasa supere el umbral (`isDenialRateAboveThreshold`) | `src/utils/transformations.ts`, `src/demo.ts` | R15, R27 | 13, 26 |
| 8.4 | `summarizeClaimAmounts`: si vacío → todo `0`; bucle para `count`, `total`, `min`, `max`; `total` y `average` con `round(…, 2)` | `src/utils/transformations.ts`, `src/demo.ts` | R32, R36 | 26, 27 |
| 8.5 | `calculateNoShowCost`: rango `[addDays(weekEndingDate, −6), weekEndingDate]` comparando `toDateKey`; sumar la tarifa de cada `no_show` de la sede; `round(…, 2)` | `src/utils/transformations.ts`, `src/demo.ts` | R16, R30 | 14, 26 |
| 8.6 | `noShowRateByLocation`: por sede, contar `completed` y `no_show`; tasa `0` si el divisor es 0. Las sedes con solo otros estados aparecen con `0` | `src/utils/transformations.ts`, `src/demo.ts` | R17, R32 | 15, 26 |
| 8.7 | `flagHighNoShowLocations(appts, threshold = NO_SHOW_RATE_THRESHOLD)`: orden de primera aparición en las citas | `src/utils/transformations.ts`, `src/demo.ts` | R18, R27 | 16, 26 |
| 8.8 | `generateCMEReport`: fin de ciclo `addDays(addYears(inicio, 1), −1)`, duración `daysBetween(inicio, fin) + 1`, % transcurrido, `hoursRemaining`, `percentComplete` (100 si `required = 0`, máx. 100, 1 decimal), días restantes y estado en el orden de R20 con `CME_AT_RISK_LAG_POINTS` | `src/utils/transformations.ts`, `src/demo.ts` | R4, R19, R20, R31 | 17, 26 |
| 8.9 | `getCliniciansAtRisk`: generar el reporte y devolver los clínicos con `at_risk` u `overdue` | `src/utils/transformations.ts`, `src/demo.ts` | R21 | 18, 26 |
| 8.10 | `getCliniciansWithExpiringLicences(clinicians, asOfDate, daysThreshold = LICENCE_ALERT_DAYS)`: `daysBetween(asOfDate, licenceExpiryDate) <= daysThreshold` (incluye vencidas) | `src/utils/transformations.ts`, `src/demo.ts` | R4, R22 | 19, 26 |

Ninguna función usa `console`, estado global ni muta sus argumentos (R10, R29).

## 9. Revisión final del demo

| # | Paso | Archivos | Req. |
| --- | --- | --- | --- |
| 9.1 | Revisar que el demo tiene al menos una comprobación de cada criterio 3–27 (también el 25, en el bloque final, y el 26 en §7–§8) y que `npm run demo` muestra ✅ en todas | `src/demo.ts` | R37 |
| 9.2 | Prueba negativa: cambiar temporalmente un valor esperado, comprobar ❌ y código de salida distinto de 0, revertir y volver a ejecutar con todo ✅ | `src/demo.ts` | R37 |

## 10. Documentación y estado

| # | Paso | Archivos |
| --- | --- | --- |
| 10.1 | README del paquete: estado, estructura de `src/`, API pública por archivo (firma y una línea), constantes, decisiones de fechas/redondeo/privacidad, comandos (`npm install`, `npm run typecheck`, `npm run demo`) y resultado de la verificación | `packages/healthcoreDomain/README.md` |
| 10.2 | Actualizar el Hito 2 (estado, R1–R37, 28 criterios, archivos creados, resultado de typecheck y demo) y los próximos pasos (exigido por `agents.md` antes de cada commit) | `memory-bank/progress.md` (raíz del repo) |

## 11. Verificación

Comandos, dentro de `packages/healthcoreDomain/`:

```bash
npm run typecheck   # R35: sin salida = sin errores
npm run demo        # R37: ✅ en todas las comprobaciones y código de salida 0
```

Durante la implementación, cada paso termina con `npm run typecheck` y, desde el paso 2.4, `npm run demo`. Al final:

- [ ] Criterio 1: `npm run typecheck` sin errores y `grep -rnw "any" src --include=*.ts` sin resultados en código.
- [ ] Criterio 2: revisión manual de que cada función está en el archivo del briefing y los tipos en `src/types/models.ts`.
- [ ] Criterios 3–27: ✅ en el demo (cobertura revisada en el paso 9.1).
- [ ] Criterios 25–26, revisión manual: `grep -rn "console\|process" src --include=*.ts` confirma que solo `todayUTC()` lee el reloj y solo `demo.ts` usa `console` y `process`, ya que `@types/node` los expone a todo el paquete.
- [ ] Criterio 28: `npm run demo` termina con código 0 (`echo $?` → `0`) y la prueba negativa (paso 9.2) da ❌ y código distinto de 0.
- [ ] Cumplimiento: solo datos sintéticos del briefing; ningún mensaje o resultado expone `patientId` ni `noShowReason` (HIPAA / UK GDPR, R33–R34).
