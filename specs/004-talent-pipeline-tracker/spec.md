# Spec 004: Talent Pipeline Tracker (frontend de candidaturas)

Fuentes: el enunciado del Hito 3 de 4Geeks ("Talent Pipeline Tracker") y `specs/004-talent-pipeline-tracker/briefing.md` (contexto de HealthCore para este hito). API: `https://playground.4geeks.com/tracker/api/v1`, contrato comprobado con peticiones reales (ver §3 y §5).

Los valores de dominio y sus etiquetas SHALL copiarse literalmente del briefing. Una implementación genérica que ignore el contexto de HealthCore no es válida.

## 1. Objetivo y alcance

Herramienta interna para que el equipo de **People de HealthCore** (Diane Foster, VP de People) gestione el proceso de selección de **Asistente de Dirección para la sede de Austin**, que hoy se lleva en una hoja de cálculo compartida con más de 100 candidaturas.

- **Dentro:** app Next.js en `uis/talent-pipeline-tracker/` con listado, detalle, alta y edición de candidaturas, cambio de estado y etapa, y notas internas, consumiendo la API REST existente.
- **Fuera:** backend y cambios en la API, autenticación y roles, diseño visual pulido (no se evalúa, pero la interfaz SHALL ser usable y clara), tests automáticos, borrado de candidaturas, internacionalización (la UI es solo en español).

## 2. Contexto de dominio

| Dato | Valor |
| --- | --- |
| Empresa | HealthCore |
| Departamento | People (Diane Foster, VP de People) |
| Proceso | Asistente de Dirección |
| Sede | Austin |

### Valores de `status`

| Valor API | Etiqueta en la UI |
| --- | --- |
| `received` | Recibida |
| `in_progress` | En proceso |
| `selected` | Seleccionada |
| `discarded` | Descartada |

### Valores de `stage`

| Valor API | Etiqueta en la UI |
| --- | --- |
| `pending` | Pendiente de revisión |
| `review` | En revisión |
| `personal_interview` | Entrevista personal |
| `technical_interview` | Entrevista técnica |
| `offer_presented` | Oferta presentada |

- **R1:** Los valores crudos de la API (`in_progress`, `personal_interview`…) SHALL NOT aparecer nunca en la interfaz. Toda etiqueta visible SHALL salir de un único mapa de etiquetas en `/lib`.
- **R2:** Cualquier combinación de estado y etapa SHALL estar permitida; la app no añade reglas de negocio que la API no tenga.
- **R3:** `position` es texto libre (no es un valor de dominio cerrado).

## 3. Modelo de datos (`/types`)

Tipos TypeScript estrictos, sin `any`.

| Tipo | Campos |
| --- | --- |
| `CandidateStatus` | unión de los 4 valores de `status` |
| `CandidateStage` | unión de los 5 valores de `stage` |
| `Candidate` | `id`, `full_name`, `email`, `phone: string \| null`, `position: string \| null`, `linkedin_url: string \| null`, `cv_url: string \| null`, `status`, `stage`, `experience_years: number`, `notes_count: number`, `applied_at`, `updated_at` (fechas ISO en `string`) |
| `Note` | `id`, `record_id`, `content`, `created_at` |
| `CandidatesResponse` | `{ total, page, limit, data: Candidate[] }` |
| `NotesResponse` | `{ data: Note[], meta: { total } }` |
| `CandidateInput` (POST/PUT) | `full_name`, `email`, `phone`, `position`, `experience_years` obligatorios; `linkedin_url`, `cv_url` como `string \| null` |
| `CandidatePatch` | `status?`, `stage?` |
| `CandidateFilters` | `status?`, `stage?`, `search?`, `page` |

- **R4:** El listado de la API incluye además un array `notes` en cada candidatura. La app SHALL ignorarlo: no se declara en `Candidate` ni se muestra en el listado.

## 4. Rutas y vistas

| Ruta | Vista |
| --- | --- |
| `/` | Listado de candidaturas |
| `/candidates/new` | Alta de candidatura |
| `/candidates/[id]` | Detalle de candidatura |
| `/candidates/[id]/edit` | Edición de candidatura |

- **R5:** Toda la navegación SHALL usar el App Router de Next.js (`Link`, `useRouter`), sin recargas completas de página.
- **R6:** Todas las páginas SHALL compartir una cabecera con "HealthCore · People — Asistente de Dirección (Austin)" y un botón "Nueva candidatura" que lleva a `/candidates/new`.

## 5. Endpoints (`/services`)

Base: `process.env.NEXT_PUBLIC_API_URL`. Todas las llamadas SHALL usar `async/await` y estar centralizadas en `/services`; los componentes no llaman a `fetch` directamente.

| Operación | Método y ruta | Envía | Devuelve |
| --- | --- | --- | --- |
| Listar | `GET /records?status&stage&search&page&limit` | query params | `CandidatesResponse` |
| Ver | `GET /records/:id` | — | `Candidate` |
| Crear | `POST /records` | `CandidateInput` | `Candidate` (nace como `received` / `pending`) |
| Editar | `PUT /records/:id` | `CandidateInput` | `Candidate` |
| Cambiar estado/etapa | `PATCH /records/:id` | `CandidatePatch` | `Candidate` completa y actualizada |
| Listar notas | `GET /records/:id/notes` | — | `NotesResponse` |
| Añadir nota | `POST /records/:id/notes` | `{ content }` (mín. 1 carácter) | `Note` (sin envolver) |
| Borrar nota | `DELETE /records/:id/notes/:note_id` | — | — |

### Errores de la API

| Caso | Forma de la respuesta |
| --- | --- |
| Validación (422) | `{ detail: [{ loc: ["body", "<campo>"], msg, ... }] }` (mensajes en inglés) |
| No encontrado (404) | `{ error: "Record not found" }` |

- **R7:** `/services` SHALL convertir cualquier respuesta no exitosa en un error tipado con un mensaje en español apto para la UI, entendiendo ambos formatos. Los mensajes técnicos en inglés de la API SHALL NOT mostrarse tal cual.
- **R8:** Un error de red (sin respuesta) SHALL tratarse igual: mensaje claro en español, nunca un fallo silencioso.

## 6. Listado (`/`)

- **R9 Columnas:** nombre completo, puesto, estado (etiqueta), etapa (etiqueta) y fecha de aplicación. WHEN se pulsa una fila, THE app SHALL abrir su detalle.
- **R10 Filtros:** dos desplegables, Estado y Etapa, cada uno con la opción "Todos" y las etiquetas del briefing. Se combinan entre sí y con la búsqueda. Un botón "Limpiar filtros" vuelve al listado sin filtros.
- **R11 Búsqueda:** un campo que filtra por nombre o email (parámetro `search` de la API) mientras el usuario escribe, con un retraso (debounce) de ~300 ms, sin recargar la página.
- **R12 URL como estado:** `status`, `stage`, `search` y `page` SHALL vivir en los query params (`useSearchParams`). Recargar o compartir la URL SHALL mostrar el mismo listado.
- **R13 Paginación:** 20 resultados por página. Botones "Anterior" / "Siguiente" e indicador "Página X de Y" (calculado con `total` y `limit`). "Anterior" se desactiva en la página 1 y "Siguiente" en la última.
- **R14:** WHEN cambia un filtro o la búsqueda, THE listado SHALL volver a la página 1.
- **R15 Estados:** mientras carga SHALL mostrarse un indicador de carga; IF la petición falla, THEN un mensaje de error con opción de reintentar; IF no hay resultados, THEN un mensaje "No hay candidaturas que coincidan con los filtros".
- **R16:** El listado SHALL NOT mostrar notas (como máximo, `notes_count`).

## 7. Detalle (`/candidates/[id]`)

- **R17 Carga:** carga la candidatura con `GET /records/:id`. IF la API responde 404, THEN THE página SHALL mostrar "Candidatura no encontrada" con un enlace al listado.
- **R18 Datos:** muestra nombre, email (enlace `mailto:`), teléfono (enlace `tel:`), puesto, LinkedIn y CV (enlaces en pestaña nueva), años de experiencia, estado, etapa, fecha de aplicación y última actualización. Los campos `null` se muestran como "No indicado". Las fechas en formato español (p. ej. "15 dic 2026").
- **R19 Volver:** un enlace "← Volver al listado" SHALL devolver al listado con la misma página, filtros y búsqueda que tenía el usuario (los query params viajan del listado al detalle).
- **R20 Estado y etapa:** dos desplegables con las etiquetas del briefing. WHEN el usuario cambia uno, THE app SHALL enviar el `PATCH` en ese momento (una sola interacción, sin botón de guardar). Mientras se guarda, el control queda deshabilitado. IF tiene éxito, THEN se actualiza la vista con la candidatura devuelta y se muestra "Cambios guardados". IF falla, THEN el control vuelve al valor anterior y se muestra el error.
- **R21 Editar:** un botón "Editar datos" lleva a `/candidates/[id]/edit`.

### Notas internas

- **R22:** Las notas SHALL cargarse con `GET /records/:id/notes`, por separado de la candidatura: IF fallan las notas, THEN la ficha se sigue mostrando y solo la sección de notas muestra el error.
- **R23:** Las notas se ordenan de la más reciente a la más antigua, cada una con su fecha.
- **R24 Añadir:** un campo de texto y un botón "Añadir nota", deshabilitado si el texto está vacío (tras quitar espacios) o mientras se envía. WHEN se crea, THE nota devuelta SHALL añadirse arriba de la lista sin recargar, y el campo se vacía.
- **R25 Eliminar:** cada nota tiene un botón de eliminar. WHEN se pulsa, THE app SHALL pedir confirmación antes de enviar el `DELETE`. IF tiene éxito, THEN la nota desaparece de la lista sin recargar.
- **R26:** Si se muestra `notes_count`, SHALL actualizarse localmente al añadir o eliminar notas.
- **R27:** Las notas internas SHALL ser visibles únicamente en el detalle.

## 8. Formulario de alta y edición

Un único componente de formulario reutilizado en `/candidates/new` (vacío, `POST`) y `/candidates/[id]/edit` (relleno con los datos actuales, `PUT`).

| Campo | Etiqueta | Control | Obligatorio | Validación en el front |
| --- | --- | --- | --- | --- |
| `full_name` | Nombre completo | texto | Sí | no vacío tras quitar espacios |
| `email` | Email | `type="email"` | Sí | formato de email |
| `phone` | Teléfono | `type="tel"` | Sí | no vacío; formato libre (prefijos internacionales) |
| `position` | Puesto | texto | Sí | no vacío. En el alta, valor por defecto "Asistente de Dirección", editable |
| `experience_years` | Años de experiencia | `type="number"`, `step="0.5"` | Sí | número ≥ 0; admite medios años |
| `linkedin_url` | LinkedIn | `type="url"` | No | si se rellena, URL válida; vacío se envía como `null` |
| `cv_url` | Enlace al CV | `type="url"` | No | igual que LinkedIn |

- **R28:** El formulario SHALL NOT incluir `status`, `stage`, `id`, `notes_count`, `applied_at` ni `updated_at`.
- **R29 Validación previa:** THE formulario SHALL validar todos los campos antes de enviar e impedir el envío si hay errores, mostrando un mensaje en español junto a cada campo. Esta validación es obligatoria: la API solo valida el formato del email y acepta nombres vacíos, años negativos y URLs inválidas.
- **R30 Errores del servidor:** IF la API responde 422, THEN el error SHALL asociarse al campo indicado en `loc` con un mensaje propio en español. IF no se puede asociar a un campo, THEN se muestra "No se ha podido guardar la candidatura".
- **R31 Envío:** mientras se envía, el botón de guardar queda deshabilitado y muestra que está guardando. IF tiene éxito, THEN la app navega al detalle de la candidatura (la nueva o la editada) y muestra un aviso de éxito. IF falla, THEN el formulario conserva lo escrito y muestra el error.
- **R32:** Los textos introducidos SHALL enviarse sin espacios al principio ni al final.

## 9. Estados asíncronos (transversal)

- **R33:** Cada operación con la API SHALL tener en la UI al menos tres estados visibles: cargando, éxito y error. Ninguna operación falla en silencio.
- **R34:** Los mensajes de error y de éxito SHALL mostrarse dentro de la sección que los provoca (sin librería de toasts).
- **R35:** Tras un `PATCH`, `PUT` o `POST`, la interfaz SHALL reflejar el cambio sin recarga completa de página.

## 10. Estructura de carpetas

Dentro de `uis/talent-pipeline-tracker/`:

| Carpeta | Contenido |
| --- | --- |
| `app/` | Rutas del App Router (`page.tsx`, `layout.tsx` y las de `candidates/`) |
| `components/` | Componentes de UI: tabla del listado, filtros, búsqueda, paginación, ficha, controles de estado y etapa, notas, formulario, mensajes de carga y error |
| `hooks/` | Hooks propios que encapsulan carga y estados (p. ej. listado, candidatura, notas) |
| `services/` | Funciones de acceso a la API (una por endpoint) y tratamiento de errores |
| `types/` | Tipos de §3 |
| `lib/` | Utilidades puras: mapa de etiquetas, formato de fechas, validación del formulario, construcción de query params |

- **R36:** Componentes, tipos y acceso a datos SHALL estar separados según esta tabla.

## 11. Restricciones

- **R37 Stack:** solo Next.js (App Router), React y TypeScript (incluido Tailwind, ya instalado). SHALL NOT usarse librerías externas de gestión de estado (Redux, Zustand, Jotai…) ni de formularios o peticiones.
- **R38:** Tipado estricto; SHALL NOT usarse `any`.
- **R39 Estado:** el estado SHALL estar acotado al componente o hook que lo necesita, sin prop drilling. El estado del listado vive en la URL (R12).
- **R40 Server/Client:** los componentes que usen `useSearchParams`, `useState` o manejadores de eventos SHALL ser Client Components (`"use client"`). Los que usen `useSearchParams` SHALL envolverse en `<Suspense>`, como exige Next.js.
- **R41 Variables de entorno:** `NEXT_PUBLIC_API_URL` se lee de `.env.local`, que SHALL NOT subirse al repositorio. SHALL existir un `.env.example` con la variable documentada y sin valores secretos.

## 12. Criterios de aceptación

1. El listado muestra las candidaturas de la API con nombre, puesto, estado, etapa y fecha de aplicación.
2. Los filtros por estado y etapa funcionan con query params y sin recargar la página; se combinan entre sí y con la búsqueda.
3. La búsqueda por nombre o email funciona mientras se escribe, sin recargar la página.
4. La paginación muestra "Página X de Y", navega con Anterior / Siguiente y vuelve a la página 1 al cambiar un filtro o la búsqueda.
5. Recargar el listado con filtros en la URL muestra el mismo resultado.
6. El detalle carga el candidato correcto por id y muestra todos los campos; los `null` aparecen como "No indicado".
7. Un id inexistente muestra "Candidatura no encontrada".
8. "Volver al listado" conserva página, filtros y búsqueda.
9. Estado y etapa se actualizan desde el detalle con `PATCH` en una sola interacción; si falla, el control vuelve al valor anterior y se ve el error.
10. Las notas se listan, se añaden y se eliminan (con confirmación) desde el detalle, sin recargar.
11. Se pueden registrar candidaturas nuevas con `POST`; nacen como "Recibida" / "Pendiente de revisión".
12. Se pueden editar los datos de una candidatura con `PUT`, con el formulario relleno.
13. El formulario no se envía con nombre vacío, email inválido, años negativos o URLs inválidas, y muestra el error junto a cada campo.
14. Cargando, éxito y error son visibles en todas las operaciones asíncronas.
15. Ningún valor crudo de la API (`in_progress`, `personal_interview`…) aparece en la interfaz.
16. Las notas solo aparecen en el detalle.
17. Los tipos TypeScript cubren todas las estructuras de la API y no hay `any`.
18. Las carpetas separan componentes, hooks, tipos, servicios y utilidades.
19. La navegación usa el App Router y las rutas dinámicas sin recargas completas.
20. No hay prop drilling ni librerías de gestión de estado.
21. La interfaz refleja el contexto de HealthCore (cabecera, puesto, sede, etiquetas del briefing).
22. `.env.local` no está en el repositorio y existe `.env.example`.

## 13. Decisiones tomadas

1. **Paginación con botones** (no cargar todo de una vez): 20 por página; `page` en la URL.
2. **Filtros, búsqueda y página en la URL** con `useSearchParams`, para recargar y compartir.
3. **Búsqueda en vivo** con debounce de ~300 ms; filtrado en el servidor con el parámetro `search`.
4. **Cambiar un filtro o la búsqueda vuelve a la página 1.**
5. **Columnas del listado:** nombre, puesto, estado, etapa y fecha de aplicación; toda la fila enlaza al detalle.
6. **Estado y etapa sin reglas:** cualquier combinación es válida.
7. **PATCH al cambiar el desplegable**, sin botón de guardar.
8. **Confirmación antes de borrar una nota.**
9. **Edición en ruta propia** (`/candidates/[id]/edit`), reutilizando el formulario del alta.
10. **Puesto por defecto** "Asistente de Dirección" en el alta, editable.
11. **Años de experiencia con medios años** (`step="0.5"`).
12. **Se ignora `notes`** del listado; las notas se piden siempre con su endpoint.
13. **Mensajes dentro de cada sección**, sin toasts.
14. **Cabecera común** con el contexto de HealthCore y el botón "Nueva candidatura".
15. **UI solo en español.**
