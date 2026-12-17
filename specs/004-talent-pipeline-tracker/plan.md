# Plan 004: Talent Pipeline Tracker (frontend de candidaturas)

Basado en `spec.md` (R1–R41, criterios 1–22) y en `briefing.md` (valores de `status` y `stage` y sus etiquetas, contexto de HealthCore). Sin dependencias nuevas: solo lo que ya declara `package.json` (Next.js 16.5.1 con App Router, React 19.3.1, TypeScript 5 y Tailwind 4). Sin librerías de estado, formularios, peticiones, fechas, toasts ni testing (R37). La spec deja fuera los tests automáticos (§1), así que cada fase se comprueba con `lint`, `tsc`, `build` y una lista de comprobaciones manuales en el navegador.

Todas las rutas de este plan son relativas a `uis/talent-pipeline-tracker/` salvo que se indique lo contrario.

## 0. Pendiente antes de empezar

- [x] **API real o simulada.** `agents.md` pide envíos simulados; la spec consume la API mock compartida de 4Geeks (`https://playground.4geeks.com/tracker/api/v1`). Resuelto (Elena, 2026-12-16): se usa la API del playground tal como define la spec §5. No es un sistema de HealthCore ni contiene datos reales. En las pruebas manuales solo se crean candidaturas y notas **ficticias** (nombres, emails y teléfonos inventados), porque la API es compartida.
- [x] **Candidaturas de prueba.** Resuelto (Elena, 2026-12-16): como el formulario de alta no existe hasta la Fase 7, al inicio de la Fase 5 se crea con `curl` (`POST /records`) una candidatura ficticia que reutilizan las Fases 5–7 (paso 6.0). Al terminar la Fase 7 se borran con `curl` (`DELETE /records/:id`) todas las candidaturas ficticias creadas en las pruebas (paso 8.7). Ese endpoint está en el OpenAPI de la API, no en la spec, porque la app no borra candidaturas: solo se usa para limpiar.
- [x] **Cómo se verifica cada fase.** Resuelto (Elena, 2026-12-16): `npm run lint`, `npx tsc --noEmit`, `npm run build` y una lista de comprobación manual con `npm run dev`. No se añade ningún script a `package.json`.
- [x] **Aviso de éxito tras guardar el formulario (R31).** Resuelto (Elena, 2026-12-16): al guardar, la app navega a `/candidates/[id]?saved=created` o `?saved=updated`. El detalle muestra el aviso en su sección y no pasa `saved` al enlace "Volver al listado".
- [x] **`memory-bank/progress.md`.** Resuelto (Elena, 2026-12-16): se actualiza al final de cada fase (pasos 2.6, 3.8, 4.5, 5.11, 6.8, 7.6, 8.8, 9.7 y 10.3), fuera de las dos carpetas de trabajo, y solo con la autorización de Elena en cada momento.
- [x] **`.env.example` ignorado por git.** El `.gitignore` de la app ignora `.env*`, que también incluye `.env.example`. Se añade la excepción `!.env.example` en ese mismo `.gitignore` (paso 2.2), sin tocar el `.gitignore` de la raíz. Aprobado (Elena, 2026-12-16).
- [x] **`notes_count` en el detalle.** R18 no lo incluye entre los datos de la ficha, y el listado (R9) tampoco lo muestra. Por eso no se muestra en ningún sitio y R26 ("si se muestra…") no se aplica. Aprobado (Elena, 2026-12-16).
- [x] **Confirmación antes de borrar una nota (R25).** Se usa el `window.confirm` del navegador: sin librería y sin un componente de modal propio. Aprobado (Elena, 2026-12-16).

## 1. Estructura final

```text
uis/talent-pipeline-tracker/
├── .env.example                 # NEXT_PUBLIC_API_URL documentada, sin secretos (R41)
├── .gitignore                   # + !.env.example
├── README.md                    # sustituye el README de create-next-app
├── app/
│   ├── layout.tsx               # lang="es", metadata de HealthCore y cabecera común
│   ├── globals.css              # sin cambios salvo limpieza del boilerplate
│   ├── page.tsx                 # listado (/) envuelto en <Suspense>
│   └── candidates/
│       ├── new/page.tsx         # alta
│       └── [id]/
│           ├── page.tsx         # detalle
│           └── edit/page.tsx    # edición
├── components/
│   ├── layout/AppHeader.tsx
│   ├── feedback/                # LoadingMessage, ErrorMessage (con "Reintentar"), SuccessMessage
│   ├── candidates/              # CandidateList, CandidateTable, CandidateFilters, SearchInput, Pagination
│   ├── candidate/               # CandidateDetail, StatusStageControls
│   ├── notes/                   # NotesSection, NoteForm, NoteList
│   └── form/                    # CandidateForm, FormField, EditCandidate
├── hooks/
│   ├── useCandidates.ts         # listado
│   ├── useDebouncedValue.ts     # debounce de la búsqueda (~300 ms)
│   ├── useCandidate.ts          # una candidatura y su PATCH
│   └── useNotes.ts              # notas: cargar, añadir, eliminar
├── services/
│   ├── apiClient.ts             # base URL, request<T>() con async/await, conversión de errores
│   ├── apiError.ts              # ApiError tipado y mensajes en español
│   ├── candidates.ts            # GET (listado y ficha), POST, PUT, PATCH /records
│   └── notes.ts                 # GET, POST y DELETE /records/:id/notes
├── types/
│   └── candidate.ts             # todos los tipos de la spec §3
└── lib/
    ├── labels.ts                # único mapa de etiquetas de status y stage (R1)
    ├── constants.ts             # PAGE_SIZE = 20, DEBOUNCE_MS = 300, DEFAULT_POSITION
    ├── dates.ts                 # formato español de fechas
    ├── queryParams.ts           # leer y construir status/stage/search/page
    └── validation.ts            # validación y normalización del formulario
```

Decisiones:

- **Componentes agrupados por vista** (`candidates/`, `candidate/`, `notes/`, `form/`) dentro de `components/`, como pide la spec §10. `feedback/` concentra los mensajes de carga, error y éxito para que todas las operaciones los muestren igual (R33, R34).
- **Páginas finas.** Las páginas de `app/` solo resuelven `params` (en Next 16 es una `Promise`, tipada con `PageProps<'/candidates/[id]'>`) y renderizan un Client Component dentro de `<Suspense>` cuando este usa `useSearchParams` (R40). La lógica vive en los hooks.
- **Sin prop drilling (R39).** Cada sección pide sus datos con su propio hook (`NotesSection` usa `useNotes(id)`, el listado usa `useCandidates` y la URL). Como máximo se pasa un nivel de props (por ejemplo, `id` o `candidate`).
- **`notes` del listado.** No se declara en `Candidate` y no se lee en ningún sitio (R4). No se transforma la respuesta para quitarlo, porque la spec no lo pide.
- **Los valores crudos solo aparecen en `types/`, `lib/labels.ts`, `lib/queryParams.ts` y en el atributo `value` de los `<option>`**, que no se muestra. Todo texto visible pasa por `lib/labels.ts` (R1).
- **Fuera de la spec, no se hace:** borrado de candidaturas, autenticación, toasts, i18n y tests automáticos.

Orden de implementación: base y configuración → tipos y utilidades → servicios → listado → detalle → notas → formulario de alta y edición → revisión transversal → documentación.

## 2. Fase 1: base y configuración

| # | Paso | Archivos | Req. | Criterios |
| --- | --- | --- | --- | --- |
| 2.1 | Crear `.env.example` con `NEXT_PUBLIC_API_URL=https://playground.4geeks.com/tracker/api/v1` y un comentario. Comprobar que `.env.local` contiene esa variable (no se sube) | `.env.example` | R41 | 22 |
| 2.2 | Añadir `!.env.example` al `.gitignore` de la app, después de `.env*` | `.gitignore` | R41 | 22 |
| 2.3 | Layout: `lang="es"`, `metadata` con título "HealthCore · People — Asistente de Dirección (Austin)" y la cabecera común. Se mantienen las fuentes ya configuradas | `app/layout.tsx` | R6 | 21 |
| 2.4 | `AppHeader`: texto "HealthCore · People — Asistente de Dirección (Austin)" (enlace `Link` a `/`) y botón "Nueva candidatura" (`Link` a `/candidates/new`) | `components/layout/AppHeader.tsx` | R5, R6 | 19, 21 |
| 2.5 | Quitar el boilerplate de `create-next-app`: contenido de `app/page.tsx` (queda un marcador temporal hasta §5), estilos de demo en `globals.css` y los SVG de `public/` que dejan de usarse | `app/page.tsx`, `app/globals.css`, `public/*.svg` | — | — |
| 2.6 | Actualizar `memory-bank/progress.md` (con autorización de Elena) y hacer commit de la fase | `memory-bank/progress.md` (raíz del repo) | — | — |

**Comprobación antes de pasar a la Fase 2:**

- `git check-ignore -v .env.local` lo muestra como ignorado y `git check-ignore .env.example` no devuelve nada (no ignorado).
- `npm run lint`, `npx tsc --noEmit` y `npm run build` sin errores.
- `npm run dev`: la cabecera aparece en `/` y el botón lleva a `/candidates/new` (aún da 404) sin recarga completa. Para comprobarlo: pestaña Red de DevTools, sin petición de documento nuevo.

## 3. Fase 2: tipos y utilidades puras

| # | Paso | Archivos | Req. | Criterios |
| --- | --- | --- | --- | --- |
| 3.1 | `CandidateStatus` y `CandidateStage` como uniones de literales copiadas de la spec §2 | `types/candidate.ts` | R2, R38 | 17 |
| 3.2 | `Candidate` (sin `notes`), `Note`, `CandidatesResponse`, `NotesResponse`, `CandidateInput`, `CandidatePatch` y `CandidateFilters`, campo a campo según la spec §3. Fechas ISO como `string` y nulos explícitos (`string \| null`) | `types/candidate.ts` | R3, R4, R38 | 17 |
| 3.3 | `STATUS_LABELS: Record<CandidateStatus, string>` y `STAGE_LABELS: Record<CandidateStage, string>` con las etiquetas literales del briefing, y las listas ordenadas de opciones para los desplegables. Ningún otro archivo define etiquetas | `lib/labels.ts` | R1 | 15, 21 |
| 3.4 | Constantes: `PAGE_SIZE = 20`, `DEBOUNCE_MS = 300` y `DEFAULT_POSITION = "Asistente de Dirección"` | `lib/constants.ts` | R11, R13 | — |
| 3.5 | `formatDate(iso)`: `Intl.DateTimeFormat("es-ES", { day: "numeric", month: "short", year: "numeric" })`, sin el punto final del mes, para obtener "15 dic 2026" | `lib/dates.ts` | R18 | 6 |
| 3.6 | `parseListParams(searchParams) → CandidateFilters`: descarta los `status`/`stage` que no estén en los mapas y usa `page = 1` si no es un entero ≥ 1. `buildListQuery(filters)`: construye la query de la URL omitiendo los vacíos y `page=1`. `buildApiQuery(filters)`: igual, pero añade `limit=20` para la API | `lib/queryParams.ts` | R12, R13 | 5 |
| 3.7 | `validateCandidateForm(values) → errores por campo` con los mensajes en español de la tabla de la spec §8: nombre, teléfono y puesto no vacíos tras `trim`; email con formato válido; años numéricos ≥ 0 (admite `.5`); LinkedIn y CV, si se rellenan, URL válida con `new URL()` y protocolo `http`/`https`. `toCandidateInput(values) → CandidateInput`: aplica `trim` a todo, convierte los años a `number` y las URL vacías a `null` | `lib/validation.ts` | R29, R32 | 13 |
| 3.8 | Actualizar `memory-bank/progress.md` (con autorización de Elena) y hacer commit de la fase | `memory-bank/progress.md` (raíz del repo) | — | — |

**Comprobación antes de pasar a la Fase 3:**

- `npx tsc --noEmit` y `npm run lint` sin errores.
- `grep -rnw "any" types lib` sin resultados.
- Revisión manual: las 9 etiquetas de `lib/labels.ts` coinciden carácter a carácter con el briefing, y `Candidate` tiene los 13 campos de la spec §3 sin `notes`.
- Las funciones de `lib/` se comprueban en uso a partir de la Fase 4 (no hay runner de tests, y la spec los deja fuera).

## 4. Fase 3: servicios (acceso a la API)

| # | Paso | Archivos | Req. | Criterios |
| --- | --- | --- | --- | --- |
| 4.1 | `ApiError` (clase con `status`, `message` en español y `fieldErrors?: Partial<Record<keyof CandidateInput \| "content", string>>`). Traducción: 404 → "Candidatura no encontrada" (en los endpoints de notas, 404 → "Esta nota ya no existe"; decisión de Elena, 2026-12-16); 422 → por cada `detail[].loc[1]` conocido, un mensaje propio en español por campo; error de red (sin respuesta) → "No se ha podido conectar con el servidor. Inténtalo de nuevo."; cualquier otro → mensaje genérico en español. Los `msg` en inglés de la API no se copian nunca | `services/apiError.ts` | R7, R8, R30 | 14 |
| 4.2 | `request<T>(path, options)`: lee `process.env.NEXT_PUBLIC_API_URL`, usa `async/await`, envía y recibe JSON, captura el fallo de `fetch` como error de red y lanza `ApiError` en respuestas no `ok`. Es el único `fetch` de la app | `services/apiClient.ts` | R7, R8 | — |
| 4.3 | `getCandidates(filters)`, `getCandidate(id)`, `createCandidate(input)`, `updateCandidate(id, input)` y `patchCandidate(id, patch)`: una función por endpoint de la spec §5 | `services/candidates.ts` | R4, R35 | 17 |
| 4.4 | `getNotes(id)`, `addNote(id, content)` (devuelve `Note` sin envolver) y `deleteNote(id, noteId)` (respuesta sin cuerpo) | `services/notes.ts` | R22, R24, R25 | 17 |
| 4.5 | Actualizar `memory-bank/progress.md` (con autorización de Elena) y hacer commit de la fase | `memory-bank/progress.md` (raíz del repo) | — | — |

**Comprobación antes de pasar a la Fase 4:**

- `npx tsc --noEmit` y `npm run lint` sin errores.
- `grep -rn "fetch(" app components hooks lib types` sin resultados: `fetch` solo aparece en `services/apiClient.ts`.
- Contrato de la API comprobado con `curl` (solo lectura, sin datos personales): `GET /records?limit=1` devuelve `{ total, page, limit, data }`, y `GET /records/999999999` devuelve 404 con `{ error: "Record not found" }`. Si algo difiere de la spec §3/§5, se para y se consulta a Elena antes de seguir.

## 5. Fase 4: listado (`/`)

| # | Paso | Archivos | Req. | Criterios |
| --- | --- | --- | --- | --- |
| 5.1 | `LoadingMessage`, `ErrorMessage` (texto más botón "Reintentar" opcional) y `SuccessMessage`, que se renderizan dentro de la sección que los usa (sin toasts) | `components/feedback/*.tsx` | R15, R33, R34 | 14 |
| 5.2 | `useDebouncedValue(value, DEBOUNCE_MS)` | `hooks/useDebouncedValue.ts` | R11 | 3 |
| 5.3 | `useCandidates(filters)`: llama a `getCandidates` cuando cambian los filtros; expone `status: "loading" \| "success" \| "error"`, `data`, `error` y `retry()`. Descarta las respuestas que llegan tarde si ya cambiaron los filtros | `hooks/useCandidates.ts` | R12, R15, R33 | 1, 14 |
| 5.4 | `CandidateList` (`"use client"`): lee los filtros con `useSearchParams` y `parseListParams`, y escribe en la URL con `router.replace` y `buildListQuery`. Cualquier cambio de filtro o búsqueda pone `page = 1`. Botón "Limpiar filtros" → `/` | `components/candidates/CandidateList.tsx` | R10, R12, R14, R39, R40 | 2, 4, 5 |
| 5.5 | `CandidateFilters`: desplegables Estado y Etapa, con la opción "Todos" y las etiquetas de `lib/labels.ts` | `components/candidates/CandidateFilters.tsx` | R1, R10 | 2, 15 |
| 5.6 | `SearchInput`: estado local del texto (inicializado desde la URL) y actualización de `search` en la URL con debounce | `components/candidates/SearchInput.tsx` | R11, R14 | 3 |
| 5.7 | `CandidateTable`: columnas nombre, puesto (`null` → "No indicado"), estado y etapa con su etiqueta, y fecha de aplicación con `formatDate`. Toda la fila es navegable con `Link` a `/candidates/[id]?<query actual>`. No muestra notas ni `notes_count` | `components/candidates/CandidateTable.tsx` | R1, R9, R16, R19, R27 | 1, 15, 16 |
| 5.8 | `Pagination`: "Anterior" / "Siguiente" e indicador "Página X de Y", con `Y = max(1, ceil(total / limit))`. "Anterior" se desactiva en la página 1 y "Siguiente" en la última | `components/candidates/Pagination.tsx` | R13 | 4 |
| 5.9 | Estados del listado: cargando, error con "Reintentar" y, si no hay resultados, "No hay candidaturas que coincidan con los filtros" | `components/candidates/CandidateList.tsx` | R15, R33 | 14 |
| 5.10 | `app/page.tsx`: renderiza `CandidateList` dentro de `<Suspense fallback={<LoadingMessage />}>` | `app/page.tsx` | R40 | 19 |
| 5.11 | Actualizar `memory-bank/progress.md` (con autorización de Elena) y hacer commit de la fase | `memory-bank/progress.md` (raíz del repo) | — | — |

**Comprobación antes de pasar a la Fase 5** (`npm run dev`):

- `npm run lint`, `npx tsc --noEmit` y `npm run build` sin errores. `build` falla si algún `useSearchParams` queda fuera de `<Suspense>` (R40).
- Se ven 20 filas con las 5 columnas y etiquetas en español; ningún valor crudo visible (criterios 1, 15).
- Estado + Etapa + búsqueda combinados actualizan la URL y la tabla sin recarga, y al cambiar cualquiera de ellos `page` vuelve a 1 (criterios 2–4).
- En la pestaña Red, al escribir en la búsqueda solo sale una petición unos ~300 ms después de dejar de teclear.
- Recargar y abrir la URL en otra pestaña muestra el mismo listado (criterio 5).
- "Página X de Y" correcto; "Anterior" desactivado en la página 1 y "Siguiente" en la última.
- Filtros sin resultados → mensaje de vacío. DevTools en modo *Offline* → mensaje de error en español y "Reintentar" funciona al volver a conectar (criterio 14).
- Pulsar una fila abre `/candidates/[id]?…` (la página aún no existe) conservando la query.

## 6. Fase 5: detalle (`/candidates/[id]`)

| # | Paso | Archivos | Req. | Criterios |
| --- | --- | --- | --- | --- |
| 6.0 | Crear con `curl` (`POST /records`) la candidatura ficticia de pruebas para las Fases 5–7 y anotar su `id` | — | — | — |
| 6.1 | `useCandidate(id)`: carga con `getCandidate`; expone `status`, `candidate`, `error`, `notFound` (404), `retry()` y `updateStatusStage(patch)`, que llama a `patchCandidate` y sustituye la candidatura por la devuelta | `hooks/useCandidate.ts` | R17, R20, R33, R35 | 6, 9 |
| 6.2 | `app/candidates/[id]/page.tsx`: resuelve `params` (Promise en Next 16) y renderiza `CandidateDetail` con `id` dentro de `<Suspense>` | `app/candidates/[id]/page.tsx` | R5, R40 | 19 |
| 6.3 | `CandidateDetail` (`"use client"`): ficha con nombre, email (`mailto:`), teléfono (`tel:`), puesto, LinkedIn y CV (`target="_blank" rel="noopener noreferrer"`), años de experiencia, estado, etapa, fecha de aplicación y última actualización con `formatDate`. Los `null` se muestran como "No indicado". Con 404: "Candidatura no encontrada" y enlace al listado. Con otro error: `ErrorMessage` con "Reintentar" | `components/candidate/CandidateDetail.tsx` | R17, R18, R1 | 6, 7, 15 |
| 6.4 | Enlace "← Volver al listado": `Link` a `/?<query recibida>`, sin el parámetro `saved` | `components/candidate/CandidateDetail.tsx` | R19 | 8 |
| 6.5 | `StatusStageControls`: dos desplegables con etiquetas. Al cambiar, se envía el `PATCH` en ese momento con el control deshabilitado. Si va bien: vista actualizada y "Cambios guardados". Si falla: vuelve al valor anterior y muestra el error en esa sección. Sin reglas entre estado y etapa | `components/candidate/StatusStageControls.tsx` | R2, R20, R33, R34, R35 | 9, 14 |
| 6.6 | Botón "Editar datos" → `Link` a `/candidates/[id]/edit?<query recibida>` | `components/candidate/CandidateDetail.tsx` | R21 | — |
| 6.7 | Aviso de éxito: si la URL trae `saved=created` o `saved=updated`, `SuccessMessage` "Candidatura registrada" o "Cambios guardados" en la cabecera de la ficha | `components/candidate/CandidateDetail.tsx` | R31, R34 | 14 |
| 6.8 | Actualizar `memory-bank/progress.md` (con autorización de Elena) y hacer commit de la fase | `memory-bank/progress.md` (raíz del repo) | — | — |

**Comprobación antes de pasar a la Fase 6:**

- `npm run lint`, `npx tsc --noEmit` y `npm run build` sin errores.
- Desde un listado filtrado (p. ej. página 2 y estado "En proceso"), abrir un detalle: se ven todos los campos y los `null` como "No indicado"; las fechas tienen el formato "15 dic 2026" (criterio 6).
- "← Volver al listado" restaura la misma página, filtros y búsqueda (criterio 8).
- `/candidates/999999999` → "Candidatura no encontrada" con enlace al listado (criterio 7).
- Cambiar estado y etapa sobre una candidatura **ficticia** creada para las pruebas: el control se deshabilita, aparece "Cambios guardados" y "Última actualización" cambia. En modo *Offline*: el control vuelve al valor anterior y se muestra el error (criterio 9).
- Combinación poco habitual (p. ej. "Descartada" + "Oferta presentada") aceptada sin bloqueo (R2).

## 7. Fase 6: notas internas (en el detalle)

| # | Paso | Archivos | Req. | Criterios |
| --- | --- | --- | --- | --- |
| 7.1 | `useNotes(id)`: carga con `getNotes` (independiente de la ficha) y ordena de más reciente a más antigua por `created_at` sobre una copia. `add(content)` inserta la nota devuelta al principio; `remove(noteId)` la quita tras el `DELETE`. Estados por operación: carga, envío y borrado, con error y éxito | `hooks/useNotes.ts` | R22, R23, R24, R25, R33, R35 | 10, 14 |
| 7.2 | `NotesSection`: usa `useNotes(id)` y muestra su propia carga y su propio error con "Reintentar", sin afectar a la ficha | `components/notes/NotesSection.tsx` | R22, R34 | 10, 14 |
| 7.3 | `NoteForm`: `textarea` y botón "Añadir nota", desactivado si `content.trim()` está vacío o mientras se envía. Se vacía al crear la nota. Envía el texto con `trim` | `components/notes/NoteForm.tsx` | R24, R32 | 10 |
| 7.4 | `NoteList`: contenido y fecha de cada nota con `formatDate`, y botón "Eliminar" con `window.confirm` antes del `DELETE`. Mensaje de error en la sección si falla | `components/notes/NoteList.tsx` | R23, R25 | 10 |
| 7.5 | Montar `NotesSection` solo en `CandidateDetail` (nunca en el listado) | `components/candidate/CandidateDetail.tsx` | R27 | 16 |
| 7.6 | Actualizar `memory-bank/progress.md` (con autorización de Elena) y hacer commit de la fase | `memory-bank/progress.md` (raíz del repo) | — | — |

**Comprobación antes de pasar a la Fase 7** (sobre la candidatura ficticia):

- `npm run lint`, `npx tsc --noEmit` y `npm run build` sin errores.
- Las notas aparecen ordenadas de más reciente a más antigua, con fecha.
- "Añadir nota" está desactivado con texto vacío o solo espacios. Al añadir, la nota aparece arriba sin recargar y el campo se vacía.
- "Eliminar": cancelar en la confirmación no borra nada; aceptar la quita sin recargar (criterio 10).
- Notas fallidas sin romper la ficha: en DevTools, bloquear solo la URL `…/notes` (*Block request URL*) → la ficha se ve y solo la sección de notas muestra el error (R22).
- `grep -rn "NotesSection\|getNotes" components/candidates app/page.tsx` sin resultados (criterio 16).

## 8. Fase 7: formulario de alta y edición

| # | Paso | Archivos | Req. | Criterios |
| --- | --- | --- | --- | --- |
| 8.1 | `FormField`: `label` asociado al control y mensaje de error junto al campo (`aria-describedby`, `aria-invalid`) | `components/form/FormField.tsx` | R29 | 13 |
| 8.2 | `CandidateForm` (`"use client"`), reutilizado en alta y edición: los 7 campos de la spec §8 con sus etiquetas y tipos (`type="email"`, `tel`, `url`, `number` con `step="0.5"` y `min="0"`). No incluye `status`, `stage`, `id`, `notes_count`, `applied_at` ni `updated_at`. Recibe `initialValues` y una función `onSubmit(input) → Promise<Candidate>` | `components/form/CandidateForm.tsx` | R28 | 11, 12 |
| 8.3 | Validación previa con `validateCandidateForm` en el envío (con `noValidate` para que los mensajes sean los propios en español). Si hay errores, no se envía y se muestran junto a cada campo. Se envía `toCandidateInput(values)` (con `trim` y URL vacías como `null`) | `components/form/CandidateForm.tsx` | R29, R32 | 13 |
| 8.4 | Envío: botón deshabilitado y con texto "Guardando…". Si la API responde 422, los `fieldErrors` de `ApiError` se colocan en sus campos; si no se pueden asociar, "No se ha podido guardar la candidatura". Lo escrito se conserva siempre que falla | `components/form/CandidateForm.tsx` | R30, R31, R33 | 13, 14 |
| 8.5 | `app/candidates/new/page.tsx`: valores iniciales vacíos y `position = DEFAULT_POSITION`. `onSubmit = createCandidate`. Si va bien: `router.push('/candidates/<id>?saved=created')` | `app/candidates/new/page.tsx` | R31, R35 | 11 |
| 8.6 | `app/candidates/[id]/edit/page.tsx`: solo resuelve `params` (Promise en Next 16) y renderiza `EditCandidate` con `id` dentro de `<Suspense>`, igual que el detalle (6.2–6.3). `EditCandidate` (`"use client"`): carga con `useCandidate(id)` (carga, error y 404 como en el detalle) y rellena `CandidateForm`. `onSubmit = updateCandidate`. Si va bien: `router.push('/candidates/<id>?<query del listado>&saved=updated')`. Enlace "Cancelar" de vuelta al detalle | `app/candidates/[id]/edit/page.tsx`, `components/form/EditCandidate.tsx` | R5, R31, R35, R40 | 12, 19 |
| 8.7 | Borrar con `curl` (`DELETE /records/:id`) todas las candidaturas ficticias creadas en las pruebas (la de 6.0 y las del alta y la prueba de `trim` de esta fase) | — | — | — |
| 8.8 | Actualizar `memory-bank/progress.md` (con autorización de Elena) y hacer commit de la fase | `memory-bank/progress.md` (raíz del repo) | — | — |

**Comprobación antes de pasar a la Fase 8** (solo datos ficticios):

- `npm run lint`, `npx tsc --noEmit` y `npm run build` sin errores.
- Alta: el puesto viene relleno con "Asistente de Dirección" y es editable. Al guardar: "Guardando…", navegación al detalle con "Candidatura registrada", y estado "Recibida" / etapa "Pendiente de revisión" (criterio 11).
- Bloqueo del envío (criterio 13), comprobando en la pestaña Red que no sale ninguna petición: nombre vacío o solo espacios, email `ana@`, años `-1`, LinkedIn `no-es-url`. Cada error se muestra junto a su campo, en español. Los años `2.5` sí se aceptan.
- `trim`: crear con espacios al inicio y al final; en el detalle se ven sin espacios. Un LinkedIn vacío se ve como "No indicado" (se envió `null`).
- Edición: el formulario aparece relleno; al cambiar el teléfono y guardar, se vuelve al detalle con "Cambios guardados" y el dato nuevo (criterio 12). "Volver al listado" sigue conservando la query.
- 422 del servidor (prueba negativa temporal): desactivar en local la validación del email, enviar uno que la API rechace, comprobar que el error aparece en español junto al campo Email y no el `msg` en inglés. Revertir el cambio y comprobar con `git diff` que no queda.
- *Offline* al guardar → mensaje de error y el formulario conserva lo escrito.

## 9. Fase 8: revisión transversal

| # | Paso | Archivos | Req. | Criterios |
| --- | --- | --- | --- | --- |
| 9.1 | Valores crudos: `grep -rnE "in_progress\|personal_interview\|technical_interview\|offer_presented" app components hooks services` solo puede encontrarlos en atributos `value` (ninguno en texto visible). Recorrido visual de todas las pantallas | — | R1 | 15 |
| 9.2 | Tipado: `grep -rnw "any" app components hooks services types lib` sin resultados en código | — | R38 | 17 |
| 9.3 | Separación: `fetch` solo en `services/apiClient.ts`; componentes sin llamadas directas a la API fuera de hooks y servicios; etiquetas solo en `lib/labels.ts` | — | R36 | 18 |
| 9.4 | Client/Server: todo archivo con `useState`, `useEffect`, `useSearchParams`, `useRouter` o manejadores lleva `"use client"`; los que usan `useSearchParams` están bajo `<Suspense>`. La navegación interna usa `Link`/`useRouter`, sin `<a href="/…">` | — | R5, R40 | 19 |
| 9.5 | Estado y dependencias: `package.json` sin dependencias nuevas respecto al inicio (`git diff package.json` vacío). Sin estado global ni contexto creado para pasar datos | — | R37, R39 | 20 |
| 9.6 | Repasar la spec §12 criterio a criterio en el navegador, con la lista de la §11 de este plan | — | — | 1–22 |
| 9.7 | Actualizar `memory-bank/progress.md` (con autorización de Elena) y hacer commit de la fase | `memory-bank/progress.md` (raíz del repo) | — | — |

**Comprobación:** todos los `grep` anteriores dan el resultado esperado, `npm run build` sin errores y los 22 criterios marcados en la §11.

## 10. Documentación y estado

| # | Paso | Archivos |
| --- | --- | --- |
| 10.1 | README de la app (sustituye el de `create-next-app`): objetivo y contexto de HealthCore, stack, `.env.example` → `.env.local`, comandos (`npm install`, `npm run dev`, `npm run lint`, `npm run build`), rutas, estructura de carpetas, decisiones (§0 y §1 de este plan), aviso de que la API es la mock compartida de 4Geeks (solo datos ficticios) y resultado de la verificación | `README.md` |
| 10.2 | Marcar en este plan las casillas de la §11 con el resultado real (o dejar constancia de lo no comprobado) | `specs/004-talent-pipeline-tracker/plan.md` |
| 10.3 | **Con autorización de Elena** (fuera de las carpetas de trabajo): añadir el Hito 3 (estado, R1–R41, 22 criterios, archivos creados y resultado de lint/tsc/build y de las comprobaciones manuales) y los próximos pasos, como exige `agents.md` antes de cada commit | `memory-bank/progress.md` (raíz del repo) |
| 10.4 | Commit final de documentación | `README.md`, `specs/004-talent-pipeline-tracker/plan.md`, `memory-bank/progress.md` |

## 11. Verificación

Comandos, dentro de `uis/talent-pipeline-tracker/`:

```bash
npm run lint        # ESLint (eslint-config-next) sin errores
npx tsc --noEmit    # R38: tipado estricto sin errores
npm run build       # compila; falla si un useSearchParams queda sin <Suspense> (R40)
npm run dev         # comprobaciones manuales en http://localhost:3000
```

Durante la implementación, cada fase termina con `lint` y `tsc` y, desde la Fase 1, con `build` y sus comprobaciones manuales. No hay tests automáticos (fuera de alcance según la spec §1): no se afirmará que "pasan tests". Al final:

- [x] Criterios 1–5: listado, filtros, búsqueda, paginación y recarga de la URL (§5). Comprobado por Elena en el navegador (T52–T58).
- [x] Criterios 6–9: detalle, "No indicado", 404, volver con la query y PATCH con reversión (§6). Comprobado por Elena en el navegador (T72–T76).
- [x] Criterio 10: notas listar, añadir y eliminar con confirmación (§7). Comprobado por Elena en el navegador (T86–T89).
- [x] Criterios 11–13: alta, edición y validación previa (§8). Comprobado por Elena en el navegador (T100a–T105).
- [x] Criterio 14: cargando, éxito y error visibles en listado, ficha, PATCH, notas y formulario (pruebas *Offline*). Comprobado por Elena en modo *Offline* en listado, ficha, `PATCH` y formulario, y con `…/notes` bloqueada en las notas (T57, T75, T89, T106).
- [x] Criterios 15–16: sin valores crudos y notas solo en el detalle (§9.1, §7). `grep` sin resultados (T90, T110) y recorrido visual de Elena (T115).
- [x] Criterios 17–20: tipos sin `any`, carpetas separadas, App Router sin recargas y sin librerías de estado ni prop drilling (§9.2–§9.5). `grep` y `git diff` comprobados aquí (T111–T114); navegación sin recarga comprobada por Elena (T100a).
- [x] Criterio 21: cabecera, puesto por defecto, sede y etiquetas del briefing. Comprobado por Elena en el navegador (T11, T101, T115).
- [x] Criterio 22: `git check-ignore .env.local` lo ignora y `.env.example` está versionado. `git check-ignore -v .env.local` lo ignora y `.env.example` está versionado (T9).
- [x] Privacidad: los datos de candidaturas son datos personales de personas candidatas (no PHI de pacientes). En pruebas solo se usan datos ficticios, porque la API es compartida y pública; la app no escribe datos personales en `console` ni los guarda en `localStorage`/`sessionStorage`. Antes de usar la herramienta con candidaturas reales, People y Cumplimiento deben aprobar un backend propio, el control de acceso y la retención (fuera del alcance de la spec). Sin `console`, `localStorage` ni `sessionStorage` (comprobado aquí en la Fase 8). Las pruebas se hicieron con candidaturas ficticias, aunque una tenía un email y un teléfono con apariencia real; las 2 candidaturas de prueba se borraron de la API (T107). La aprobación de People y Cumplimiento sigue pendiente y queda fuera del alcance.
