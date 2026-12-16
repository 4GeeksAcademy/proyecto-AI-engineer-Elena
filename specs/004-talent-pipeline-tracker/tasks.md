# Tasks 004: Talent Pipeline Tracker (frontend de candidaturas)

Derivadas de `plan.md`. Rutas relativas a `uis/talent-pipeline-tracker/` salvo que se indique lo contrario; los comandos se ejecutan dentro de esa carpeta. Marcar `[x]` solo tras implementar y verificar la tarea.

Comprobación de cada tarea, salvo que diga otra cosa: `npx tsc --noEmit` y `npm run lint` sin errores. Dentro de cada fase, las tareas están ordenadas para que cada archivo exista antes de que otro lo importe. Al final de cada fase hay tareas de comprobación, la actualización de `memory-bank/progress.md` (raíz del repo, solo con autorización de Elena) y el commit (solo con permiso de Elena).

En las pruebas manuales solo se usan datos **ficticios**, porque la API del playground es compartida (plan §0). Candidatura de pruebas: se crea con `curl` al inicio de la Fase 5 (T61) y la reutilizan las Fases 5–7. Decisión de Elena (2026-12-16), que resuelve cómo crear la "candidatura ficticia" del plan antes de que exista el formulario de alta.

## Fase 1: base y configuración (plan §2)

- [x] T1 -- Crear `.env.example` con `NEXT_PUBLIC_API_URL=https://playground.4geeks.com/tracker/api/v1` y un comentario, sin secretos. Archivo: `.env.example` (R41). Comprueba: el archivo solo contiene esa variable y el comentario.
- [x] T2 -- Comprobar que `.env.local` contiene `NEXT_PUBLIC_API_URL` (no se modifica ni se sube). Archivo: `.env.local` (R41). Comprueba: la variable está presente.
- [x] T3 -- Añadir `!.env.example` después de `.env*`. Archivo: `.gitignore` de la app (R41). Comprueba: `git check-ignore .env.example` no devuelve nada.
- [x] T4 -- `AppHeader`: texto "HealthCore · People — Asistente de Dirección (Austin)" con `Link` a `/` y botón "Nueva candidatura" con `Link` a `/candidates/new`. Archivo: `components/layout/AppHeader.tsx` (R5, R6).
- [x] T5 -- Layout: `lang="es"`, `metadata` con título "HealthCore · People — Asistente de Dirección (Austin)" y `AppHeader`; se mantienen las fuentes. Archivo: `app/layout.tsx` (R6).
- [x] T6 -- Sustituir el boilerplate de `app/page.tsx` por un marcador temporal (hasta la Fase 4). Archivo: `app/page.tsx` (—).
- [x] T7 -- Quitar los estilos de demo del boilerplate. Archivo: `app/globals.css` (—).
- [x] T8 -- Eliminar los SVG de `public/` que dejan de usarse. Archivos: `public/*.svg` (—). Comprueba: `grep -rn "\.svg" app components` sin resultados.

**Comprobaciones y cierre de la Fase 1:**

- [x] T9 -- `git check-ignore -v .env.local` lo muestra como ignorado y `git check-ignore .env.example` no devuelve nada (R41, criterio 22).
- [x] T10 -- `npm run lint`, `npx tsc --noEmit` y `npm run build` sin errores.
- [x] T11 -- `npm run dev`: la cabecera aparece en `/` y "Nueva candidatura" lleva a `/candidates/new` (aún 404) (R6, criterio 21). La comprobación "sin petición de documento nuevo" pasa a T100a: mientras la ruta no existe, el App Router responde 404 y Next hace una navegación completa a propósito (`fetch-server-response.js`, `!res.ok` → `doMpaNavigation`). Decisión de Elena (2026-12-16).
- [x] T12 -- Actualizar `memory-bank/progress.md` (raíz del repo) con el estado de la Fase 1, **con autorización de Elena** (plan 2.6).
- [x] T13 -- Commit de la Fase 1, **con permiso de Elena** (plan 2.6).

## Fase 2: tipos y utilidades puras (plan §3)

- [x] T14 -- `CandidateStatus` y `CandidateStage` como uniones de literales copiadas de la spec §2. Archivo: `types/candidate.ts` (R2, R38).
- [x] T15 -- `Candidate` con los 13 campos de la spec §3 (sin `notes`; fechas ISO como `string`; `phone`, `position`, `linkedin_url` y `cv_url` como `string | null`) y `Note`. Archivo: `types/candidate.ts` (R3, R4, R38).
- [x] T16 -- `CandidatesResponse` (`{ total, page, limit, data }`) y `NotesResponse` (`{ data, meta: { total } }`). Archivo: `types/candidate.ts` (R38).
- [x] T17 -- `CandidateInput`, `CandidatePatch` y `CandidateFilters`, campo a campo según la spec §3. Archivo: `types/candidate.ts` (R38).
- [x] T18 -- `STATUS_LABELS: Record<CandidateStatus, string>`, `STAGE_LABELS: Record<CandidateStage, string>` con las etiquetas literales del briefing, y las listas ordenadas de opciones para los desplegables. Archivo: `lib/labels.ts` (R1).
- [x] T19 -- Constantes `PAGE_SIZE = 20`, `DEBOUNCE_MS = 300` y `DEFAULT_POSITION = "Asistente de Dirección"`. Archivo: `lib/constants.ts` (R11, R13).
- [x] T20 -- `formatDate(iso)` con `Intl.DateTimeFormat("es-ES", { day: "numeric", month: "short", year: "numeric" })`, sin el punto final del mes ("15 dic 2026"). Archivo: `lib/dates.ts` (R18).
- [x] T21 -- `parseListParams(searchParams) → CandidateFilters`: descarta `status`/`stage` desconocidos y usa `page = 1` si no es un entero ≥ 1. Archivo: `lib/queryParams.ts` (R12, R13).
- [x] T22 -- `buildListQuery(filters)` (omite los vacíos y `page=1`) y `buildApiQuery(filters)` (igual, con `limit=20`). Archivo: `lib/queryParams.ts` (R12, R13).
- [x] T23 -- `validateCandidateForm(values)`: errores por campo con mensajes en español (nombre, teléfono y puesto no vacíos tras `trim`; email con formato válido; años numéricos ≥ 0, admite `.5`; LinkedIn y CV, si se rellenan, URL válida con `new URL()` y protocolo `http`/`https`). Archivo: `lib/validation.ts` (R29).
- [x] T24 -- `toCandidateInput(values) → CandidateInput`: `trim` en todos los textos, años a `number` y URL vacías a `null`. Archivo: `lib/validation.ts` (R32).

**Comprobaciones y cierre de la Fase 2:**

- [x] T25 -- `npx tsc --noEmit` y `npm run lint` sin errores; `grep -rnw "any" types lib` sin resultados (R38, criterio 17).
- [x] T26 -- Revisión manual: las 9 etiquetas de `lib/labels.ts` coinciden carácter a carácter con el briefing, y `Candidate` tiene los 13 campos sin `notes` (R1, R4, criterios 15, 17).
- [x] T27 -- Actualizar `memory-bank/progress.md` con el estado de la Fase 2, **con autorización de Elena** (plan 3.8).
- [x] T28 -- Commit de la Fase 2, **con permiso de Elena** (plan 3.8).

## Fase 3: servicios (plan §4)

- [x] T29 -- Clase `ApiError` con `status`, `message` en español y `fieldErrors?: Partial<Record<keyof CandidateInput | "content", string>>`. Archivo: `services/apiError.ts` (R7).
- [x] T30 -- Traducción a `ApiError`: 404 → "Candidatura no encontrada" (en los endpoints de notas, 404 → "Esta nota ya no existe"; decisión de Elena, 2026-12-16); 422 → mensaje propio en español por cada `detail[].loc[1]` conocido; error de red → "No se ha podido conectar con el servidor. Inténtalo de nuevo."; otro → mensaje genérico en español. Nunca se copian los `msg` en inglés. Archivo: `services/apiError.ts` (R7, R8, R30).
- [x] T31 -- `request<T>(path, options)`: base `process.env.NEXT_PUBLIC_API_URL`, `async/await`, JSON, fallo de `fetch` como error de red y `ApiError` en respuestas no `ok`. Único `fetch` de la app. Archivo: `services/apiClient.ts` (R7, R8).
- [x] T32 -- `getCandidates(filters)` (con `buildApiQuery`) y `getCandidate(id)`. Archivo: `services/candidates.ts` (R4).
- [x] T33 -- `createCandidate(input)`, `updateCandidate(id, input)` y `patchCandidate(id, patch)`. Archivo: `services/candidates.ts` (R35).
- [x] T34 -- `getNotes(id)`, `addNote(id, content)` (devuelve `Note` sin envolver) y `deleteNote(id, noteId)` (sin cuerpo). Archivo: `services/notes.ts` (R22, R24, R25).

**Comprobaciones y cierre de la Fase 3:**

- [x] T35 -- `npx tsc --noEmit` y `npm run lint` sin errores; `grep -rn "fetch(" app components hooks lib types` sin resultados (R36).
- [x] T36 -- Contrato con `curl` (solo lectura): `GET /records?limit=1` devuelve `{ total, page, limit, data }` y `GET /records/999999999` devuelve 404 con `{ error: "Record not found" }`. Si algo difiere de la spec §3/§5, parar y consultar a Elena (R7, criterio 17).
- [x] T37 -- Actualizar `memory-bank/progress.md` con el estado de la Fase 3, **con autorización de Elena** (plan 4.5).
- [x] T38 -- Commit de la Fase 3, **con permiso de Elena** (plan 4.5).

## Fase 4: listado `/` (plan §5)

- [x] T39 -- `LoadingMessage`, que se renderiza dentro de la sección que lo usa. Archivo: `components/feedback/LoadingMessage.tsx` (R15, R33, R34).
- [x] T40 -- `ErrorMessage`: texto y botón "Reintentar" opcional. Archivo: `components/feedback/ErrorMessage.tsx` (R15, R33, R34).
- [x] T41 -- `SuccessMessage`, sin toasts. Archivo: `components/feedback/SuccessMessage.tsx` (R33, R34).
- [x] T42 -- `useDebouncedValue(value, DEBOUNCE_MS)`. Archivo: `hooks/useDebouncedValue.ts` (R11).
- [x] T43 -- `useCandidates(filters)`: llama a `getCandidates` cuando cambian los filtros; expone `status`, `data`, `error` y `retry()`; descarta respuestas tardías. Archivo: `hooks/useCandidates.ts` (R12, R15, R33).
- [x] T44 -- `CandidateFilters`: desplegables Estado y Etapa con "Todos" y las etiquetas de `lib/labels.ts`. Archivo: `components/candidates/CandidateFilters.tsx` (R1, R10).
- [x] T45 -- `SearchInput`: estado local inicializado desde la URL y actualización de `search` con debounce. Archivo: `components/candidates/SearchInput.tsx` (R11, R14).
- [x] T46 -- `CandidateTable`: nombre, puesto (`null` → "No indicado"), estado y etapa con etiqueta, y fecha con `formatDate`; fila completa con `Link` a `/candidates/[id]?<query actual>`; sin notas ni `notes_count`. Archivo: `components/candidates/CandidateTable.tsx` (R1, R9, R16, R19, R27).
- [x] T47 -- `Pagination`: "Anterior" / "Siguiente" y "Página X de Y" con `Y = max(1, ceil(total / limit))`; desactivados en la primera y la última página. Archivo: `components/candidates/Pagination.tsx` (R13).
- [x] T48 -- `CandidateList` (`"use client"`): lee filtros con `useSearchParams` + `parseListParams`, escribe con `router.replace` + `buildListQuery`, `page = 1` al cambiar filtro o búsqueda, y "Limpiar filtros" → `/`. Archivo: `components/candidates/CandidateList.tsx` (R10, R12, R14, R39, R40).
- [x] T49 -- Estados de `CandidateList`: cargando, error con "Reintentar" y vacío con "No hay candidaturas que coincidan con los filtros". Archivo: `components/candidates/CandidateList.tsx` (R15, R33).
- [x] T50 -- Renderizar `CandidateList` dentro de `<Suspense fallback={<LoadingMessage />}>`. Archivo: `app/page.tsx` (R40).

**Comprobaciones y cierre de la Fase 4** (`npm run dev`):

- [x] T51 -- `npm run lint`, `npx tsc --noEmit` y `npm run build` sin errores (R40).
- [x] T52 -- 20 filas con las 5 columnas y etiquetas en español; ningún valor crudo visible (criterios 1, 15).
- [x] T53 -- Estado + Etapa + búsqueda combinados actualizan URL y tabla sin recarga; cualquier cambio vuelve a `page` 1 (criterios 2–4).
- [x] T54 -- Pestaña Red: al escribir en la búsqueda sale una sola petición ~300 ms después de dejar de teclear (R11, criterio 3).
- [x] T55 -- Recargar y abrir la URL en otra pestaña muestra el mismo listado (criterio 5).
- [x] T56 -- "Página X de Y" correcto; "Anterior" desactivado en la página 1 y "Siguiente" en la última (criterio 4).
- [x] T57 -- Filtros sin resultados → mensaje de vacío; *Offline* → error en español y "Reintentar" funciona al reconectar (criterio 14).
- [x] T58 -- Pulsar una fila abre `/candidates/[id]?…` conservando la query (R19).
- [x] T59 -- Actualizar `memory-bank/progress.md` con el estado de la Fase 4, **con autorización de Elena** (plan 5.11).
- [x] T60 -- Commit de la Fase 4, **con permiso de Elena** (plan 5.11).

## Fase 5: detalle `/candidates/[id]` (plan §6)

- [x] T61 -- Crear con `curl` (`POST /records`) la candidatura de pruebas con datos inventados (incluido un campo opcional a `null`) y anotar su `id` para las Fases 5–7. Archivo: ninguno (decisión de Elena, ver cabecera). Comprueba: la respuesta trae `received` / `pending`. Creada el 2026-12-16: `id` `8ff573d3-edb5-49ec-999d-968980537d03` ("Candidata Ficticia Pruebas", `cv_url` a `null`); respuesta 201 con `received` / `pending`.
- [x] T62 -- `useCandidate(id)`: carga con `getCandidate`; expone `status`, `candidate`, `error`, `notFound` (404) y `retry()`. Archivo: `hooks/useCandidate.ts` (R17, R33).
- [x] T63 -- `updateStatusStage(patch)` en `useCandidate`: llama a `patchCandidate` y sustituye la candidatura por la devuelta. Archivo: `hooks/useCandidate.ts` (R20, R35).
- [x] T64 -- `CandidateDetail` (`"use client"`): ficha con nombre, email (`mailto:`), teléfono (`tel:`), puesto, LinkedIn y CV (`target="_blank" rel="noopener noreferrer"`), años, estado, etapa, fecha de aplicación y última actualización con `formatDate`; `null` → "No indicado". Archivo: `components/candidate/CandidateDetail.tsx` (R1, R18).
- [x] T65 -- Estados de `CandidateDetail`: 404 → "Candidatura no encontrada" con enlace al listado; otro error → `ErrorMessage` con "Reintentar". Archivo: `components/candidate/CandidateDetail.tsx` (R17).
- [x] T66 -- Resolver `params` (Promise en Next 16) y renderizar `CandidateDetail` con `id` dentro de `<Suspense>`. Archivo: `app/candidates/[id]/page.tsx` (R5, R40).
- [x] T67 -- Enlace "← Volver al listado": `Link` a `/?<query recibida>` sin `saved`. Archivo: `components/candidate/CandidateDetail.tsx` (R19).
- [x] T68 -- `StatusStageControls`: dos desplegables con etiquetas; `PATCH` al cambiar con el control deshabilitado; si va bien, vista actualizada y "Cambios guardados"; si falla, valor anterior y error en la sección; sin reglas entre estado y etapa. Montarlo en `CandidateDetail`. Archivos: `components/candidate/StatusStageControls.tsx`, `components/candidate/CandidateDetail.tsx` (R2, R20, R33, R34, R35).
- [x] T69 -- Botón "Editar datos" → `Link` a `/candidates/[id]/edit?<query recibida>`. Archivo: `components/candidate/CandidateDetail.tsx` (R21).
- [x] T70 -- Aviso de éxito: `saved=created` → "Candidatura registrada"; `saved=updated` → "Cambios guardados", con `SuccessMessage` en la cabecera de la ficha. Archivo: `components/candidate/CandidateDetail.tsx` (R31, R34).

**Comprobaciones y cierre de la Fase 5:**

- [x] T71 -- `npm run lint`, `npx tsc --noEmit` y `npm run build` sin errores.
- [x] T72 -- Desde un listado filtrado (p. ej. página 2 y "En proceso"), abrir un detalle: todos los campos, `null` como "No indicado" y fechas como "15 dic 2026" (criterio 6).
- [x] T73 -- "← Volver al listado" restaura página, filtros y búsqueda (criterio 8).
- [x] T74 -- `/candidates/999999999` → "Candidatura no encontrada" con enlace al listado (criterio 7).
- [x] T75 -- Sobre la candidatura de T61: cambiar estado y etapa → control deshabilitado, "Cambios guardados" y "Última actualización" cambia; en *Offline*, vuelve al valor anterior y muestra el error (criterio 9).
- [x] T76 -- Combinación "Descartada" + "Oferta presentada" aceptada sin bloqueo (R2).
- [x] T77 -- Actualizar `memory-bank/progress.md` con el estado de la Fase 5, **con autorización de Elena** (plan 6.8).
- [x] T78 -- Commit de la Fase 5, **con permiso de Elena** (plan 6.8).

## Fase 6: notas internas (plan §7)

- [x] T79 -- `useNotes(id)`: carga con `getNotes`, independiente de la ficha, y ordena de más reciente a más antigua por `created_at` sobre una copia; estado de carga con error y `retry()`. Archivo: `hooks/useNotes.ts` (R22, R23, R33).
- [x] T80 -- `add(content)` y `remove(noteId)` en `useNotes`: insertan la nota devuelta al principio o la quitan tras el `DELETE`, con estados de envío y borrado (error y éxito). Archivo: `hooks/useNotes.ts` (R24, R25, R33, R35).
- [x] T81 -- `NoteForm`: `textarea` y "Añadir nota", desactivado con `content.trim()` vacío o mientras se envía; envía con `trim` y se vacía al crear. Archivo: `components/notes/NoteForm.tsx` (R24, R32).
- [x] T82 -- `NoteList`: contenido y fecha con `formatDate`; "Eliminar" con `window.confirm` antes del `DELETE`; error en la sección si falla. Archivo: `components/notes/NoteList.tsx` (R23, R25).
- [x] T83 -- `NotesSection`: usa `useNotes(id)`, con su propia carga y error con "Reintentar", sin afectar a la ficha. Archivo: `components/notes/NotesSection.tsx` (R22, R34).
- [x] T84 -- Montar `NotesSection` solo en `CandidateDetail`. Archivo: `components/candidate/CandidateDetail.tsx` (R27).

**Comprobaciones y cierre de la Fase 6** (sobre la candidatura de T61):

- [x] T85 -- `npm run lint`, `npx tsc --noEmit` y `npm run build` sin errores.
- [x] T86 -- Notas ordenadas de más reciente a más antigua, con fecha (R23).
- [x] T87 -- "Añadir nota" desactivado con texto vacío o solo espacios; al añadir, la nota aparece arriba sin recargar y el campo se vacía (criterio 10).
- [x] T88 -- "Eliminar": cancelar no borra; aceptar la quita sin recargar (criterio 10).
- [x] T89 -- DevTools *Block request URL* sobre `…/notes`: la ficha se ve y solo la sección de notas muestra el error (R22).
- [x] T90 -- `grep -rn "NotesSection\|getNotes" components/candidates app/page.tsx` sin resultados (criterio 16).
- [x] T91 -- Actualizar `memory-bank/progress.md` con el estado de la Fase 6, **con autorización de Elena** (plan 7.6).
- [x] T92 -- Commit de la Fase 6, **con permiso de Elena** (plan 7.6).

## Fase 7: formulario de alta y edición (plan §8)

- [x] T93 -- `FormField`: `label` asociado al control y error junto al campo (`aria-describedby`, `aria-invalid`). Archivo: `components/form/FormField.tsx` (R29).
- [x] T94 -- `CandidateForm` (`"use client"`): los 7 campos de la spec §8 con sus etiquetas y tipos (`email`, `tel`, `url`, `number` con `step="0.5"` y `min="0"`), sin `status`, `stage`, `id`, `notes_count`, `applied_at` ni `updated_at`; recibe `initialValues` y `onSubmit(input) → Promise<Candidate>`. Archivo: `components/form/CandidateForm.tsx` (R28).
- [x] T95 -- Validación previa con `validateCandidateForm` y `noValidate`; con errores no se envía y se muestran junto a cada campo; se envía `toCandidateInput(values)`. Archivo: `components/form/CandidateForm.tsx` (R29, R32).
- [x] T96 -- Envío: botón deshabilitado con "Guardando…"; 422 → `fieldErrors` en sus campos o "No se ha podido guardar la candidatura"; lo escrito se conserva si falla. Archivo: `components/form/CandidateForm.tsx` (R30, R31, R33).
- [x] T97 -- Alta: valores vacíos y `position = DEFAULT_POSITION`; `onSubmit = createCandidate`; si va bien, `router.push('/candidates/<id>?saved=created')`. Archivo: `app/candidates/new/page.tsx` (R31, R35).
- [x] T98 -- `EditCandidate` (`"use client"`): carga con `useCandidate(id)` (carga, error y 404 como el detalle), rellena `CandidateForm`, `onSubmit = updateCandidate`, si va bien `router.push('/candidates/<id>?<query del listado>&saved=updated')`, y enlace "Cancelar" al detalle. Archivo: `components/form/EditCandidate.tsx` (R31, R35).
- [x] T99 -- Edición: solo resolver `params` (Promise en Next 16) y renderizar `EditCandidate` con `id` dentro de `<Suspense>`. Archivo: `app/candidates/[id]/edit/page.tsx` (R5, R40).

**Comprobaciones y cierre de la Fase 7** (solo datos ficticios):

- [x] T100 -- `npm run lint`, `npx tsc --noEmit` y `npm run build` sin errores.
- [x] T100a -- Pestaña Red (grabando, "Mantener registro", filtro Documento): desde `/`, "Nueva candidatura" abre `/candidates/new` sin petición de documento nuevo (R5, criterio 19). Movida desde T11 (decisión de Elena, 2026-12-16).
- [x] T101 -- Alta: puesto relleno con "Asistente de Dirección" y editable; al guardar, "Guardando…", detalle con "Candidatura registrada" y "Recibida" / "Pendiente de revisión"; anotar el `id` creado para T107 (criterio 11).
- [x] T102 -- Bloqueo del envío sin petición en la pestaña Red: nombre vacío o solo espacios, email `ana@`, años `-1`, LinkedIn `no-es-url`; cada error junto a su campo, en español; años `2.5` aceptados (criterio 13).
- [x] T103 -- `trim`: los espacios al inicio y al final no aparecen en el detalle; LinkedIn vacío se ve como "No indicado"; anotar el `id` creado para T107 (R32).
- [x] T104 -- Edición de la candidatura de T61: formulario relleno; cambiar el teléfono y guardar → detalle con "Cambios guardados" y el dato nuevo; "Volver al listado" conserva la query (criterio 12).
- [x] T105 -- 422 (prueba negativa temporal): desactivar en local la validación del email, enviar uno que la API rechace, ver el error en español junto a Email (no el `msg` en inglés); revertir y comprobar con `git diff` que no queda (R30).
- [x] T106 -- *Offline* al guardar → mensaje de error y el formulario conserva lo escrito (R31, criterio 14).
- [x] T107 -- Borrar con `curl` (`DELETE /records/:id`) todas las candidaturas ficticias creadas en las pruebas (T61, T101 y T103). Archivo: ninguno (limpieza de datos de prueba en la API compartida; el endpoint está en el OpenAPI de la API, no en la spec, porque la app no borra candidaturas). Comprueba: `GET /records/:id` de cada `id` devuelve 404. Hecho el 2026-12-16: borradas `8ff573d3-edb5-49ec-999d-968980537d03` y `58e61557-fc6f-4021-bf62-5d719e11e17e` (las únicas creadas durante las pruebas; el total de la API pasó de 102 a 100), `DELETE` → 204 y `GET` → 404 en ambas.
- [x] T108 -- Actualizar `memory-bank/progress.md` con el estado de la Fase 7, **con autorización de Elena** (plan 8.8).
- [x] T109 -- Commit de la Fase 7, **con permiso de Elena** (plan 8.8).

## Fase 8: revisión transversal (plan §9)

- [x] T110 -- `grep -rnE "in_progress|personal_interview|technical_interview|offer_presented" app components hooks services` solo los encuentra en atributos `value`; recorrido visual de todas las pantallas sin valores crudos (R1, criterio 15).
- [x] T111 -- `grep -rnw "any" app components hooks services types lib` sin resultados en código (R38, criterio 17).
- [x] T112 -- `fetch` solo en `services/apiClient.ts`; componentes sin llamadas a la API fuera de hooks y servicios; etiquetas solo en `lib/labels.ts` (R36, criterio 18). Excepción permitida: `app/candidates/new/page.tsx` llama a `createCandidate` y `components/form/EditCandidate.tsx` a `updateCandidate`, porque lo piden T97 y T98 y cumplen la spec (§5, R36): no usan `fetch` y todo el acceso a la API sigue en `services/`. Decisión de Elena (2026-12-16).
- [x] T113 -- Todo archivo con `useState`, `useEffect`, `useSearchParams`, `useRouter` o manejadores lleva `"use client"`; los que usan `useSearchParams` están bajo `<Suspense>`; navegación interna con `Link`/`useRouter`, sin `<a href="/…">` (R5, R40, criterio 19).
- [x] T114 -- `git diff package.json` (respecto al inicio) sin dependencias nuevas; sin estado global ni contexto para pasar datos (R37, R39, criterio 20).
- [x] T115 -- Repasar los criterios 1–22 de la spec §12 en el navegador con la lista de `plan.md` §11.

**Comprobaciones y cierre de la Fase 8:**

- [x] T116 -- Todos los `grep` de T110–T114 dan el resultado esperado y `npm run build` sin errores.
- [x] T117 -- Actualizar `memory-bank/progress.md` con el estado de la Fase 8, **con autorización de Elena** (plan 9.7).
- [x] T118 -- Commit de la Fase 8, **con permiso de Elena** (plan 9.7).

## Documentación y estado (plan §10)

- [ ] T119 -- README de la app (sustituye el de `create-next-app`): objetivo y contexto de HealthCore, stack, `.env.example` → `.env.local`, comandos (`npm install`, `npm run dev`, `npm run lint`, `npm run build`), rutas, estructura, decisiones (plan §0 y §1), aviso de API mock compartida (solo datos ficticios) y resultado de la verificación. Archivo: `README.md` (plan 10.1).
- [ ] T120 -- Marcar las casillas de `plan.md` §11 con el resultado real o dejar constancia de lo no comprobado. Archivo: `specs/004-talent-pipeline-tracker/plan.md` (plan 10.2).

**Comprobaciones y cierre:**

- [ ] T121 -- Revisión manual: el README no contiene comandos que no existan en `package.json` y `plan.md` §11 no marca nada sin comprobar.
- [ ] T122 -- Actualizar `memory-bank/progress.md` con el Hito 3 (estado, R1–R41, 22 criterios, archivos creados, resultado de lint/tsc/build y de las comprobaciones manuales) y los próximos pasos, **con autorización de Elena** (plan 10.3).
- [ ] T123 -- Commit final de documentación (`README.md`, `plan.md`, `memory-bank/progress.md`), **con permiso de Elena** (plan 10.4).
