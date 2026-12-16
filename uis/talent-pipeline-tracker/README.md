# Talent Pipeline Tracker (HealthCore · People)

Herramienta interna para que el equipo de **People de HealthCore** (Diane Foster, VP de People) gestione el proceso de selección de **Asistente de Dirección para la sede de Austin**, que hasta ahora se llevaba en una hoja de cálculo compartida con más de 100 candidaturas.

Permite listar, filtrar y buscar candidaturas, ver su detalle, cambiar su estado y etapa, añadir y eliminar notas internas, y dar de alta o editar candidaturas. La interfaz está solo en español.

- Spec, plan y tareas: [`specs/004-talent-pipeline-tracker/`](../../specs/004-talent-pipeline-tracker/) (`briefing.md`, `spec.md` con R1–R41 y 22 criterios de aceptación, `plan.md`, `tasks.md`).

> **API compartida y pública.** La app consume la API mock del playground de 4Geeks (`https://playground.4geeks.com/tracker/api/v1`). No es un sistema de HealthCore y cualquiera puede leer y escribir en ella. **Usa solo datos ficticios** (por ejemplo, emails `@example.com` y teléfonos `555`). Antes de usar la herramienta con candidaturas reales, People y Cumplimiento deben aprobar un backend propio, el control de acceso y la retención de datos.

## Stack

- Next.js 16.5.1 (App Router, con `cacheComponents`), React 19.3.1 y TypeScript 5 en modo estricto.
- Tailwind CSS 4.
- Sin librerías de estado, formularios, peticiones, fechas, toasts ni testing (spec R37).

## Puesta en marcha

Desde `uis/talent-pipeline-tracker/`:

```bash
cp .env.example .env.local   # define NEXT_PUBLIC_API_URL (no se sube al repositorio)
npm install
npm run dev                  # http://localhost:3000
```

| Comando | Para qué |
| --- | --- |
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Compilación de producción; falla si un `useSearchParams` queda fuera de `<Suspense>` |
| `npm run start` | Sirve la compilación de producción |
| `npm run lint` | ESLint (`eslint-config-next`) |
| `npx tsc --noEmit` | Comprobación de tipos |

`npx tsc --noEmit` necesita los tipos de ruta que genera Next (`PageProps<"/candidates/[id]">`). En un clon limpio, ejecuta antes `npm run build` o `npm run dev`.

## Rutas

| Ruta | Vista |
| --- | --- |
| `/` | Listado con filtros de estado y etapa, búsqueda por nombre o email y paginación (20 por página). Filtros, búsqueda y página viven en la URL |
| `/candidates/new` | Alta de candidatura |
| `/candidates/[id]` | Detalle: datos, cambio de estado y etapa, y notas internas |
| `/candidates/[id]/edit` | Edición de los datos de la candidatura |

La query del listado viaja al detalle y a la edición, para que "← Volver al listado" devuelva a la misma página, filtros y búsqueda.

## Estructura

| Carpeta | Contenido |
| --- | --- |
| `app/` | Rutas del App Router. Las páginas son finas: resuelven `params` dentro de `<Suspense>` y renderizan un Client Component |
| `components/layout/` | `AppHeader`: cabecera común con "Nueva candidatura" |
| `components/feedback/` | `LoadingMessage`, `ErrorMessage` (con "Reintentar") y `SuccessMessage`, que se muestran dentro de cada sección |
| `components/candidates/` | Listado: `CandidateList`, `CandidateFilters`, `SearchInput`, `CandidateTable`, `Pagination` |
| `components/candidate/` | Detalle: `CandidateDetail`, `StatusStageControls` |
| `components/notes/` | Notas internas: `NotesSection`, `NoteForm`, `NoteList` |
| `components/form/` | Formulario único de alta y edición: `CandidateForm`, `FormField`, `EditCandidate` |
| `hooks/` | `useCandidates`, `useCandidate`, `useNotes`, `useDebouncedValue` |
| `services/` | Acceso a la API: `apiClient.ts` (único `fetch`), `apiError.ts` (errores con mensajes en español), `candidates.ts`, `notes.ts` |
| `types/` | `candidate.ts`: tipos de la API |
| `lib/` | Utilidades puras: `labels.ts` (único mapa de etiquetas), `constants.ts`, `dates.ts`, `queryParams.ts`, `validation.ts` |

## Decisiones

De la spec (§13) y del plan (§0 y §1):

- **Etiquetas del briefing.** Los valores de la API (`in_progress`, `personal_interview`…) nunca se muestran: toda etiqueta sale de `lib/labels.ts`.
- **Cualquier combinación de estado y etapa es válida.** La app no añade reglas que la API no tenga.
- **Estado y etapa se guardan al cambiar el desplegable** (`PATCH`, sin botón de guardar). Si falla, el control vuelve al valor anterior y se muestra el error.
- **Búsqueda en vivo** con 300 ms de espera, filtrada en la API con `search`. Cambiar un filtro o la búsqueda vuelve a la página 1.
- **Validación previa obligatoria** en el formulario, porque la API solo valida el formato del email. Los años de experiencia admiten medios años (2,5 sí; 2,3 no). Los textos se envían sin espacios al principio y al final, y las URL vacías como `null`.
- **Errores en español.** `services/` traduce los 404, 422 y errores de red; nunca se muestran los mensajes en inglés de la API. El 404 de las notas dice "Esta nota ya no existe".
- **Aviso de éxito tras guardar** mediante `?saved=created|updated` en la URL del detalle.
- **Mensajes dentro de cada sección**, sin toasts. Las notas cargan aparte de la ficha: si fallan, la ficha se sigue viendo.
- **Confirmación con `window.confirm`** antes de borrar una nota.
- **`notes_count` no se muestra**, y el array `notes` del listado se ignora: las notas solo aparecen en el detalle.
- **Enlaces externos seguros.** LinkedIn y CV solo se enlazan si son `http(s)`; cualquier otro valor se muestra como texto, porque la API compartida no valida URL.
- **Alta y edición llaman a `services/` directamente** (`createCandidate`, `updateCandidate`), como piden las tareas T97 y T98. Todo el acceso a la API sigue en `services/`.

## Verificación

No hay tests automáticos: la spec los deja fuera de alcance. Resultado de la verificación del 2026-12-16:

- `npm run lint`, `npx tsc --noEmit` y `npm run build`: sin errores.
- Revisión del código: sin valores crudos de la API en la UI, sin `any`, `fetch` solo en `services/apiClient.ts`, etiquetas solo en `lib/labels.ts`, `"use client"` en todos los componentes con estado o eventos, `useSearchParams` siempre bajo `<Suspense>`, sin dependencias nuevas, sin estado global y sin `console`, `localStorage` ni `sessionStorage`.
- Comprobaciones manuales en el navegador de los 22 criterios de aceptación (listado, detalle, notas, alta, edición, errores sin conexión y error 422 del servidor), solo con datos ficticios. Las candidaturas de prueba se borraron de la API al terminar.

El detalle de cada fase está en [`specs/004-talent-pipeline-tracker/tasks.md`](../../specs/004-talent-pipeline-tracker/tasks.md).
