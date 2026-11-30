# Spec 003: Modelos de dominio y utilidades de datos operativos

Fuente única: `packages/healthcoreDomain/src/requirements.md` (briefing del Hito 2), incluida su sección **"Aclaraciones de implementación"**, que resuelve las ambigüedades del briefing. Esta spec no repite las interfaces, firmas ni datos de ejemplo: SHALL copiarse literalmente de esa fuente.

## 1. Objetivo y alcance

Construir la lógica de procesamiento de datos que alimentará el dashboard de operaciones de los lunes: tasas de denegación de facturación (Tom Callahan), coste de no-shows (Marcus Reid) y cumplimiento CME (Diane Foster). Programación pura en TypeScript: sin IA ni prompting.

- **Dentro:** paquete `packages/healthcoreDomain/` con:
  - `src/types/models.ts`: interfaces, tipos y constantes de umbral.
  - `src/utils/collections.ts`, `search.ts`, `transformations.ts` y `validations.ts`: las funciones listadas en el briefing, más `validateAppointment` (R26) y `summarizeClaimAmounts` (R36).
  - Un script de verificación que se ejecuta con `npm run demo` (R37).
- **Fuera:** dashboard o UI, lectura de CSV o fuentes reales, persistencia, red, IA, Reino Unido (moneda, claims del NHS, créditos CPD), lista fija de las 12 clínicas y cualquier otra función no listada en `requirements.md` o en esta spec.

## 2. Modelo de datos (`src/types/models.ts`)

- **R1 (nombres exactos):** El archivo SHALL exportar `Claim`, `Appointment`, `Clinician`, `Location` y `CMEReport`, y los tipos `ClaimStatus`, `DenialReason`, `ServiceType`, `AppointmentStatus`, `ClinicianRole` y `CMEStatus`, con los nombres de campo, tipos y valores literales del briefing.
- **R2 (campos opcionales):** `denialReason`, `noShowReason` y `confirmedAt` SHALL ser opcionales (`?`), como en el briefing.
- **R3 (sin `any`):** Ningún archivo del paquete SHALL usar `any`, explícito ni implícito.
- **R4 (umbrales):** Los umbrales de la tabla de reglas de negocio (§10) SHALL definirse como constantes con nombre en este archivo y usarse como valores por defecto. Ninguna función SHALL repetir el número directamente.

## 3. Colecciones (`src/utils/collections.ts`)

- **R5 `filterClaims`:** SHALL devolver los claims que cumplan **todos** los filtros proporcionados (`locationId`, `status`, `payerName`, `serviceType`). Las claves no proporcionadas se ignoran; sin filtros, se devuelven todos.
- **R6 `filterAppointmentsByStatus`:** SHALL devolver las citas cuyo estado coincida con **cualquiera** de los estados recibidos.
- **R7 `sortClaimsById`:** SHALL ordenar por `claimId` de forma alfanumérica, ascendente o descendente.
- **R8 `sortAppointmentsByDate`:** SHALL ordenar por `scheduledDate`. WHEN dos citas tienen la misma fecha, THE función SHALL desempatar por `scheduledTime`.
- **R9 `groupClaimsBy`:** SHALL agrupar por `locationId`, `payerName`, `status` o `serviceType` y devolver `Record<string, Claim[]>`. Solo aparecen claves con al menos un claim.
- **R10 (sin mutación):** Las funciones de filtrado y orden SHALL NOT modificar el arreglo recibido ni sus elementos.

## 4. Búsqueda (`src/utils/search.ts`)

- **R11 `findClaimById` / `findClinicianById`:** SHALL hacer búsqueda lineal y devolver el elemento o `null`.
- **R12 `binarySearchClaimById`:** SHALL hacer búsqueda binaria sobre un arreglo ordenado ascendentemente por `claimId` y devolver el índice o `-1`. Con IDs duplicados, cualquier índice válido es correcto. La función SHALL NOT ordenar el arreglo: el orden previo es responsabilidad de quien la llama.

## 5. Tasa de denegación y agregaciones (`src/utils/transformations.ts`)

- **R13 `calculateDenialRate`:** SHALL devolver `denied / total de claims × 100`, redondeado a 2 decimales. Solo cuenta `status === "denied"`; `appealed` no cuenta. IF el arreglo está vacío, THEN SHALL lanzar un error.
- **R14 `denialRateByPayer` / `denialRateByLocation`:** SHALL aplicar R13 a cada grupo por `payerName` o `locationId`. Solo aparecen payers o sedes presentes en los claims.
- **R15 `flagHighDenialPayers`:** SHALL devolver los payers cuya tasa sea **estrictamente mayor** que el umbral (por defecto 8), en el orden en que aparecen por primera vez en los claims. IF ninguno lo supera, THEN devuelve `[]`.
- **R36 `summarizeClaimAmounts(claims)`:** SHALL devolver un `ClaimAmountSummary` `{ count, total, average, min, max }` calculado sobre `claimAmount`, con `total` y `average` redondeados a 2 decimales. El tipo `ClaimAmountSummary` SHALL definirse en `src/types/models.ts`. IF el arreglo está vacío, THEN SHALL devolver todos los valores a `0`, sin lanzar error. Cubre las agregaciones que pide el ejercicio (conteo, total, promedio, máximo y mínimo).

## 6. No-shows (`src/utils/transformations.ts`)

- **R16 `calculateNoShowCost`:** SHALL sumar `location.averageConsultationFee[serviceType]` de las citas `no_show` de esa sede con `scheduledDate` entre `weekEndingDate − 6 días` y `weekEndingDate`, ambos incluidos. Resultado en USD redondeado a 2 decimales; `0` si no hay no-shows.
- **R17 `noShowRateByLocation`:** SHALL devolver por sede `no_show / (completed + no_show) × 100`, redondeado a 2 decimales. Se excluyen `scheduled`, `confirmed` y `cancelled`. Sin citas que cuenten → `0`.
- **R18 `flagHighNoShowLocations`:** SHALL devolver las sedes con tasa **estrictamente mayor** que el umbral (por defecto 20), en el orden en que aparecen por primera vez en las citas.

## 7. Cumplimiento CME (`src/utils/transformations.ts`)

- **R19 `generateCMEReport`:** SHALL devolver una entrada `CMEReport` por clínico, con los campos y fórmulas del briefing y estas aclaraciones:
  - Fin del ciclo = `cmeYearStartDate + 1 año − 1 día`.
  - `% de ciclo transcurrido = (asOfDate − inicio) / duración del ciclo en días × 100` (365 o 366).
  - `hoursRemaining = max(0, required − logged)`.
  - `percentComplete` con 1 decimal y máximo 100. IF `hoursRequired = 0`, THEN `100`.
  - `daysRemainingInCycle` y `licenceDaysRemaining` en días naturales; pueden ser negativos.
  - Las horas requeridas salen del campo `cmeHoursRequired`, no de la tabla por rol.
- **R20 (estado CME):** El estado SHALL evaluarse en este orden y quedarse con el primero que se cumpla:
  1. `complete`: `hoursLogged >= hoursRequired`.
  2. `overdue`: `asOfDate` posterior al fin del ciclo.
  3. `at_risk`: `% transcurrido − percentComplete` **estrictamente mayor** que 15.
  4. `on_track`: en cualquier otro caso.
- **R21 `getCliniciansAtRisk`:** SHALL devolver los clínicos con estado `at_risk` u `overdue` según R20.
- **R22 `getCliniciansWithExpiringLicences`:** SHALL devolver los clínicos cuya licencia vence en `daysThreshold` días naturales o menos desde `asOfDate` (por defecto 90; 30 para alertas urgentes). Las licencias **ya vencidas** (días restantes negativos) SHALL incluirse.

## 8. Validaciones (`src/utils/validations.ts`)

- **R23 Formato del resultado:** Las validaciones SHALL devolver `{ valid: true, errors: [] }` si todo es correcto, o `{ valid: false, errors }` con **un mensaje por regla fallida**.
- **R24 `validateClaim(claim, knownLocationIds, asOfDate?)`:** SHALL aplicar las 5 reglas del briefing:
  - `claimAmount > 0`.
  - `submissionDate` no posterior a `asOfDate`.
  - `locationId` incluido en `knownLocationIds`.
  - `denialReason` presente si `status === "denied"`.
  - `patientId` cumple `/^HC-[A-Z0-9]{6}$/`.
- **R25 `validateClinician(clinician, asOfDate?)`:** SHALL aplicar las reglas del briefing:
  - `cmeHoursRequired >= 0` y `cmeHoursLogged >= 0`.
  - `role` es uno de los cuatro valores.
  - `licenceExpiryDate` es una fecha válida. IF es anterior a `asOfDate`, THEN SHALL producir el error `licence expired`.
- **R26 `validateAppointment(appointment, knownLocationIds)`:** SHALL devolver `{ valid, errors, warnings }`:
  - `scheduledTime` válido en formato 24 h `HH:MM` (00:00–23:59) → si no, error.
  - `locationId` conocido → si no, error.
  - Una cita `no_show` sin `noShowReason` SHALL generar un **warning** y no invalidar la cita.
- **R27 `isDenialRateAboveThreshold` / `isNoShowRateAboveThreshold`:** SHALL devolver `true` si `rate` es **estrictamente mayor** que el umbral (por defecto 8 y 20).
- **R28 (`asOfDate` opcional):** IF no se pasa `asOfDate` a `validateClaim` o `validateClinician`, THEN se usa la fecha actual. Es la única lectura del reloj permitida en el paquete.

## 9. Reglas transversales

- **R29 (funciones puras):** Las funciones SHALL trabajar solo con sus parámetros, sin estado global ni efectos secundarios (sin red, archivos, almacenamiento ni `console`). Única excepción: R28. El script de verificación (R37) no forma parte de la API del paquete y sí puede escribir en consola.
- **R30 (fechas):** Las fechas SHALL tratarse en UTC y compararse como `YYYY-MM-DD`, sin hora ni zona local de la sede.
- **R31 (redondeo):** Todo redondeo SHALL pasar por un único helper `round(value, decimals)` que corrija errores de coma flotante (`Number.EPSILON`).
- **R32 (casos límite):** Las funciones SHALL manejar arreglos vacíos, divisiones por cero y campos opcionales ausentes sin lanzar errores, salvo el error explícito de R13.
- **R33 (privacidad):** Los mensajes de error y los resultados calculados (tasas, informes, resúmenes) SHALL NOT incluir `patientId` ni `noShowReason`. Se identifican por `claimId`, `appointmentId` o `clinicianId` y el campo que falla. Mensajes en inglés.
- **R34 (datos):** Ejemplos y verificaciones SHALL usar solo los datos sintéticos de `requirements.md`.
- **R35 (comprobación de tipos):** `npm run typecheck` (`tsc --noEmit`, modo `strict`) SHALL terminar sin errores dentro de `packages/healthcoreDomain/`.
- **R37 (comprobación de resultados):** `npm run demo` SHALL ejecutar con `tsx` un script que compruebe los criterios de aceptación 3–27 con los datos de ejemplo y muestre ✅ o ❌ por cada comprobación. SHALL usar una función propia `check(nombre, obtenido, esperado)`, sin librerías de testing, y terminar con código de salida distinto de 0 si alguna comprobación falla.

## 10. Reglas de negocio

Valores de la tabla del briefing; SHALL codificarse exactamente (R4).

| Regla | Valor | Uso |
| --- | --- | --- |
| Denegación: benchmark de industria | 8 % | R15, R27 |
| No-show: umbral interno de alerta | 20 % | R18, R27 |
| Horas CME: physician / nurse practitioner | 40 / 30 h/año | Referencia; manda `cmeHoursRequired` (R19) |
| CME `at_risk`: rezago | > 15 puntos porcentuales | R20 |
| Alerta de licencia: primera / urgente | 90 / 30 días | R22 |

## 11. Criterios de aceptación

Fechas de referencia según "Aclaraciones de implementación": `asOfDate = 2025-05-14` (133 de 365 días del ciclo = 36,44 %), `weekEndingDate = 2025-03-16` y `2026-01-15` para `overdue`. `knownLocationIds = ["us-tx-001", "us-fl-001", "us-ga-001"]`. Valores calculados con los datos de ejemplo del briefing.

**Tipos y organización**
1. `npm run typecheck` termina sin errores; no hay `any` en el paquete.
2. Cada función está en el archivo que indica el briefing; los tipos, en `src/types/models.ts`.

**Colecciones y búsqueda**
3. `filterClaims(claims, { locationId: "us-tx-001", status: "denied" })` → `[CLM-000004]`; con `{}` → los 5 claims.
4. `filterAppointmentsByStatus(appts, ["completed"])` → `APT-000001`, `APT-000004`.
5. `sortClaimsById(claims, "desc")` → `CLM-000005 … CLM-000001`, y el arreglo original no cambia.
6. `sortAppointmentsByDate(appts, "asc")` → `APT-000001 … APT-000005`; con `"desc"` → orden inverso; el arreglo original no cambia. Desempate por hora (R8): una copia de `APT-000001` con la misma fecha y `scheduledTime: "08:00"`, creada en el demo a partir de los datos de ejemplo, va antes que `APT-000001` en `"asc"`.
7. `groupClaimsBy(claims, "status")` → `approved: [1, 3]`, `denied: [2, 4]`, `pending: [5]`.
8. `findClaimById(claims, "CLM-000003")` → el claim; con `"CLM-999999"` → `null`.
9. `binarySearchClaimById(asc, "CLM-000003")` → `2`; con `"CLM-999999"` → `-1`.

**Denegación**
10. `calculateDenialRate(claims)` → `40`; `calculateDenialRate([])` lanza un error.
11. `denialRateByPayer` → BlueCross `50`, Aetna `100`, Medicare `0`, Cigna `0`.
12. `denialRateByLocation` → `us-tx-001` `50`, `us-fl-001` `50`, `us-ga-001` `0`.
13. `flagHighDenialPayers(claims)` → `["BlueCross", "Aetna"]`, en ese orden; con umbral `100` → `[]`.

**No-shows**
14. `calculateNoShowCost` con `weekEndingDate = 2025-03-16` → `us-tx-001` `220`, `us-fl-001` `555`, `us-ga-001` `0`.
15. `noShowRateByLocation` → `us-tx-001` `50`, `us-fl-001` `100`, `us-ga-001` `0`.
16. `flagHighNoShowLocations(appts)` → `["us-tx-001", "us-fl-001"]`, en ese orden (orden de primera aparición).

**CME (`asOfDate = 2025-05-14`)**
17. `generateCMEReport` devuelve:

    | Clínico | `hoursRemaining` | `percentComplete` | Estado | `daysRemainingInCycle` | `licenceDaysRemaining` |
    | --- | --- | --- | --- | --- | --- |
    | CLN-000001 Marcus Reid | 12 | 70 | `on_track` | 231 | 412 |
    | CLN-000002 Sandra Flores | 24 | 20 | `at_risk` | 231 | 1 |
    | CLN-000003 David Okafor | 0 | 100 | `complete` | 231 | 597 |

18. `getCliniciansAtRisk` → Sandra. Con `asOfDate = 2026-01-15` → Marcus y Sandra (`overdue`); David sigue `complete`.
19. `getCliniciansWithExpiringLicences` con 90 días y con 30 días → solo Sandra. Con `asOfDate = 2026-01-15` y 90 días → solo Sandra (licencia ya vencida).

**Validaciones**
20. Los 5 claims de ejemplo son válidos con `asOfDate = 2025-05-14`.
21. Un claim con `claimAmount: 0`, `submissionDate` posterior a `asOfDate`, sede desconocida, `denied` sin `denialReason` y `patientId: "HC-12"` → `valid: false` y exactamente 5 errores.
22. `validateClinician` con `asOfDate = 2025-05-14` → los 3 clínicos son válidos. Con `2026-01-15` → Sandra da `licence expired`.
23. `validateAppointment`: las 5 citas de ejemplo son válidas y sin warnings. `scheduledTime: "25:00"` → error. Un `no_show` sin `noShowReason` → `valid: true` y 1 warning.
24. `isDenialRateAboveThreshold(8)` → `false`; `(8.01)` → `true`. `isNoShowRateAboveThreshold(20)` → `false`; `(20.01)` → `true`.

**Calidad**
25. Ninguna función modifica sus argumentos ni usa estado global (salvo R28).
26. Ningún mensaje de error ni resultado calculado (tasas, informes CME, resúmenes, listas de payers o sedes) contiene un `patientId` ni un `noShowReason`. No se aplica a las funciones de colecciones y búsqueda, que devuelven los propios claims, citas o clínicos recibidos.

**Agregaciones**
27. `summarizeClaimAmounts(claims)` → `{ count: 5, total: 1095, average: 219, min: 150, max: 340 }`; con `[]` → todos los valores a `0`.

**Verificación**
28. `npm run demo` muestra ✅ en todas las comprobaciones y termina con código 0.

## 12. Decisiones tomadas

Resueltas el 2026-11-30:

1. **`validateAppointment` (R26):** se mantiene, aunque no está en la lista del briefing, porque `Appointment` tiene reglas de validación propias.
2. **Verificación de resultados (R37):** `npm run typecheck` solo comprueba tipos; los resultados se comprueban con un script ejecutado por `npm run demo`.
3. **Licencias ya vencidas (R22):** cuentan como "vence dentro del umbral".
4. **Orden de los resultados (R15, R18):** orden de primera aparición en los datos de entrada.
5. **Agregaciones (R36):** se añade `summarizeClaimAmounts` para cubrir promedio, máximo y mínimo, que pide el ejercicio y no estaban en el briefing.
6. **Criterio de `sortAppointmentsByDate` (criterio 6):** se añade para que la función tenga comprobación propia, incluido el desempate por hora (R8).
7. **Alcance de la privacidad (R33, criterio 26):** se refiere a mensajes de error y resultados calculados, no a las funciones de colecciones y búsqueda, que devuelven los registros recibidos.
