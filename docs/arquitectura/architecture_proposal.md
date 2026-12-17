# Propuesta de arquitectura del backend de HealthCore

> **Estado:** propuesta para revisión del CTO y del equipo de ingeniería. No describe nada implementado: el backend todavía no existe.
> **Fuentes internas:** `context-healthcore.md`, specs 001–004, `packages/healthcoreDomain/src/requirements.md`, `specs/004-talent-pipeline-tracker/briefing.md` y `.agents/rules/gdpr-hipaa.md`.
> **Herramientas:** FastAPI, Pydantic, Uvicorn, Swagger, venv/uv, pip, `requirements.txt`

---

## 1. Contexto

HealthCore opera 12 clínicas: 9 en EE. UU. (Texas, Florida y Georgia) y 3 en Reino Unido (Londres y Mánchester). Tiene unas 200 personas y atiende unas 600 visitas de pacientes por semana. Sus sistemas no se hablan entre sí:

- Dos EHR distintos que no se comunican.
- Facturación de EE. UU. en una plataforma y la de Reino Unido en una hoja de cálculo.
- Citas por teléfono en EE. UU. y agenda manual en Reino Unido.
- Sin capa de datos compartida ni telemetría.

El equipo de Tecnología son 6 personas en Austin.

La empresa está sujeta a **HIPAA en EE. UU.** y **UK GDPR en Reino Unido**. Cumplimiento (Claire Whitfield) evalúa cualquier sistema que maneje datos de pacientes, y hoy las pistas de auditoría están incompletas.

**Qué necesita el backend:**

1. Una API única para toda la empresa, que hoy no existe.
2. Dar servicio a lo que ya tiene spec o código en el repo:
   - El formulario de consulta de pacientes (spec 002), que hoy simula el envío.
   - La lógica de KPIs de los lunes (spec 003): tasa de denegación, coste de no-shows y cumplimiento de CME.
   - El Talent Pipeline Tracker (spec 004), que hoy usa una API mock compartida de 4Geeks.
3. Crecer por fases hacia el resto de necesidades del briefing sin rehacerse, incluida la llegada de Reino Unido.

## 2. Alcance y decisiones iniciales

### 2.1 Alcance por fases

| Fase | Dominios | Motivo |
|---|---|---|
| **Fase 1** | Consultas, pacientes (mínimo), citas, facturación, clínicos, sedes y selección de personal | Ya tienen spec (002, 003, 004) o son la base de las que la tienen. |
| **Transversal desde el inicio** | Cumplimiento y auditoría | `gdpr-hipaa.md` exige auditar cada acceso o cambio sobre PHI. Añadirlo después obligaría a tocar todos los dominios. |
| **Fases posteriores** | Historia clínica (EHR), RR. HH. ampliado, analítica y reporting, plataforma y observabilidad | Solo aparecen en el briefing y aún no tienen spec. |

Límites de la fase 1:

- **Consultas:** recepción solo las lee. Convertir una consulta en cita queda para una fase posterior.
- **Pacientes:** es un dominio propio, pero en la fase 1 solo cubre la identidad mínima (`HC-XXXXXX`). Lo necesitan consultas, citas y facturación.
- **Selección de personal:** el backend sustituirá a la API de 4Geeks con el **mismo contrato de la spec 004 §5**, de modo que el frontend solo cambie la URL. Hasta que el backend exista, el tracker sigue usando la API de 4Geeks.

### 2.2 Decisiones iniciales

| Decisión | Apoyo |
|---|---|
| **Backend FastAPI único para toda la empresa**, en `services/api/`. | Lo pide el ejercicio. El README raíz define `services/` como "Centralized FastAPI company API" y recomienda no dividir en microservicios al principio. Un solo servicio es más fácil de operar para 6 personas. |
| **Solo datos sintéticos** en todos los entornos. | `gdpr-hipaa.md` exige datos sintéticos fuera de producción y bloquea cualquier implementación con datos reales sin aprobación de Cumplimiento. |
| **Dos jurisdicciones desde el diseño.** Solo se implementa EE. UU.; Reino Unido debe poder añadirse sin rehacer nada. | HIPAA en EE. UU. y UK GDPR en Reino Unido, con separación por jurisdicción (`gdpr-hipaa.md`). El modelo de la 003 ya prevé `country: "US" \| "UK"` y licencias `"UK"`. |
| **Autenticación y roles obligatorios**, aplicados a nivel de router. El mecanismo concreto se decide más adelante. | `gdpr-hipaa.md` dice que estar autenticado no autoriza el acceso por sí solo y exige mínimo privilegio. |
| **Excepción temporal: candidaturas sin autenticación**, solo con datos sintéticos. | El tracker no envía credenciales y el contrato debe mantenerse (spec 004). Ver el riesgo 5. |
| **Integraciones simuladas** (EHR, correo, SMS), documentadas como puntos de conexión futuros. | AGENTS.md prohíbe transmitir datos a sistemas reales y exige no presentar simulaciones como integraciones. |
| **JSON en snake_case** en todos los dominios. | Coincide con las specs 002 y 004 y con PEP8. La diferencia con la 003, que usa camelCase, se trata como punto de atención. |

## 3. Patrón arquitectónico

### 3.1 Comparativa de los patrones del curso

| Patrón | Qué es | Ventajas para HealthCore | Inconvenientes para HealthCore | Encaje |
|---|---|---|---|---|
| **MVC** | Separa los datos (Modelo), la presentación (Vista) y la lógica que los conecta (Controlador). | Los routers encajan como controladores y Pydantic como modelo. Bastaría para dominios casi CRUD, como candidaturas o la bandeja de consultas. | El backend no tiene vistas, porque los frontends viven en `uis/`. No indica dónde van las reglas de negocio: las fórmulas de la 003 acabarían en los controladores. No tiene sitio para la auditoría transversal ni para la jurisdicción. | Bajo |
| **En capas** | Capas apiladas: API → servicios (negocio) → acceso a datos. Cada capa solo llama a la de abajo. | La lógica de la 003 queda en una capa propia, separada de HTTP. La capa de API puede reproducir el contrato de la 004 sin tocar la lógica. Los schemas de salida filtran `patientId` y `noShowReason` (R33). Autenticación y auditoría se aplican en un único punto de entrada. Cada dominio nuevo sigue el mismo molde. | No dice cómo cambiar un sistema externo simulado por el real ni cómo añadir una segunda jurisdicción sin reescribir el acceso a datos. | Alto |
| **Hexagonal** | El dominio define interfaces (puertos) y la tecnología externa se conecta con adaptadores intercambiables. | Encaja con las integraciones futuras: hoy un adaptador simulado y mañana el real, sin tocar el dominio. Permite un adaptador por jurisdicción y deja el destino de la auditoría por decidir. | Mucha ceremonia para dominios simples como candidaturas, que solo replican un contrato. Es mucho para 6 personas si se aplica a todo. En el curso solo se vio como introducción. | Medio (alto en los bordes) |
| **Serverless** | Funciones independientes que el proveedor ejecuta bajo demanda. | Podría servir para tareas puntuales futuras, como el informe de los lunes a las 7:00 o las alertas de licencias. | Repetiría la auditoría y la autorización en cada función. Complica mantener una única URL base para el contrato de la 004. La residencia de datos depende de un proveedor y una región no aprobados. Fragmenta 11 dominios. | Bajo |

### 3.2 Recomendación

**Arquitectura en capas en todos los dominios, con puertos y adaptadores (hexagonal) solo en los bordes.**

- **Capas:** API (router y schemas Pydantic) → servicio (reglas de negocio) → acceso a datos. Así las fórmulas de la 003 tienen un único lugar, el contrato de la 004 vive solo en la capa de API, y autenticación, roles y auditoría se aplican de forma uniforme.
- **Puertos y adaptadores solo donde algo es externo o variable:**
  1. **Sistemas externos** (EHR, correo, SMS): adaptador simulado ahora, real cuando se apruebe.
  2. **Jurisdicción:** el acceso a datos pasa por un puerto con un adaptador por país. Reino Unido llega como un adaptador nuevo.
  3. **Destino de la auditoría:** adaptador simulado ahora; el destino protegido lo decide Cumplimiento.

### 3.3 Qué se descarta

- **MVC puro:** no hay vistas que servir, y no ofrece sitio para la lógica de negocio ni para la auditoría.
- **Serverless como base:** fragmenta la auditoría y la autorización, choca con la URL única del contrato de la 004 y depende de un proveedor no aprobado. Puede valorarse más adelante para tareas programadas aisladas.
- **Hexagonal completa en todos los dominios:** el coste es desproporcionado para dominios casi CRUD y para un equipo de 6 personas.

## 4. Investigación

**Leyenda:** **[OFICIAL]** = documentación oficial · **[CURSO]** = material del curso de 4Geeks · **[COMUNIDAD]** = práctica habitual, no es estándar.

### 4.1 Estructura de un proyecto FastAPI

| Convención | Tipo y fuente | Cómo influye en la propuesta |
|---|---|---|
| Paquete `app/` con `__init__.py` en cada carpeta, `main.py` y routers separados. La guía lo presenta como ejemplo, no como norma ("Let's say you have a file structure like this"). | [OFICIAL] https://fastapi.tiangolo.com/tutorial/bigger-applications/ | Se adopta `app/` con `main.py` como punto de entrada. Como la estructura no es obligatoria, se puede organizar por dominio. |
| `APIRouter` como "mini FastAPI", con `prefix` (sin `/` final) y `tags`. `include_router` permite fijar el prefijo sin modificar el router original. | [OFICIAL] https://fastapi.tiangolo.com/tutorial/bigger-applications/ | Un router por dominio. La versión `/api/v1` se añade al incluir los routers en `main.py`. |
| Importar el submódulo (`from .routers import items`) y no `router` directamente, porque todos los módulos definen `router` y los nombres chocarían. Se admiten importaciones relativas y absolutas. | [OFICIAL] https://fastapi.tiangolo.com/tutorial/bigger-applications/ | Importaciones absolutas del submódulo entre dominios (sección 5.3). |
| Prevención de importaciones circulares: dos módulos que se importan mutuamente fallan al cargarse, y se evita con dependencias en un solo sentido entre módulos. La documentación de FastAPI no trata este punto. | [CURSO] 4Geeks, módulo "Separación por Dominios y Responsabilidades en Python", lección "Prevención de Importaciones Circulares" | Regla de dependencias entre dominios de la sección 5.3. |
| Organizar por tipo de archivo "didn't scale well for our monolith with many domains". Propone carpetas por dominio, cada una con su router, schemas y servicio, e importaciones absolutas con alias explícito. | [COMUNIDAD] https://github.com/zhanymkanov/fastapi-best-practices | Se organiza por dominio: 8 dominios en la fase 1 y más en fases posteriores. |
| La plantilla oficial Full Stack organiza `backend/app/` por tipo de archivo (`api/`, `core/`, `models.py`, `crud.py`). | [COMUNIDAD] https://github.com/fastapi/full-stack-fastapi-template | Se toma la idea de `core/` para lo transversal. El resto de la plantilla usa herramientas fuera del alcance del curso. |
| Modelos separados para entrada, salida y almacenamiento (`UserIn`, `UserOut`, `UserInDB`), porque la salida no debe exponer datos privados. | [OFICIAL] https://fastapi.tiangolo.com/tutorial/extra-models/ | Cada dominio tiene schemas de entrada y de salida distintos. |
| `response_model` valida la salida y la limita y filtra a los campos declarados. La guía prefiere clases separadas antes que excluir campos. | [OFICIAL] https://fastapi.tiangolo.com/tutorial/response-model/ | Es la principal defensa contra la PHI en las respuestas (riesgo 1). |
| Las variables de entorno viven fuera del código y llegan siempre como texto (`str`); convertirlas y validarlas es tarea del código. | [OFICIAL] https://fastapi.tiangolo.com/environment-variables/ · https://fastapi.tiangolo.com/advanced/settings/ | Un único módulo `core/config.py` lee `os.environ` (librería estándar) y convierte los valores. |

**Fuera del alcance del curso** (solo se mencionan): `pydantic-settings` y `python-dotenv`, que usa la guía oficial de configuración; y SQLModel, PostgreSQL, Alembic, Docker Compose, Traefik, JWT, Pytest, Playwright y el cliente generado, que usa la plantilla Full Stack.

### 4.2 Frontend y backend como sistemas separados

| Convención | Tipo y fuente | Cómo influye en la propuesta |
|---|---|---|
| No hay documentación oficial que recomiende monorepo o repositorios separados. La plantilla oficial Full Stack es un monorepo (`backend/` y `frontend/`). | [COMUNIDAD] https://github.com/fastapi/full-stack-fastapi-template | Se mantiene el monorepo actual: el backend en `services/api/` y los frontends en `uis/`. |
| FastAPI genera OpenAPI y Swagger a partir de los modelos declarados. | [OFICIAL] https://fastapi.tiangolo.com/tutorial/response-model/ | Swagger es el contrato visible entre frontend y backend, y permite comparar `recruitment` con la spec 004 §5. |
| Next.js: solo las variables con prefijo `NEXT_PUBLIC_` llegan al navegador; se insertan en el bundle durante `next build`. Las demás solo existen en el servidor. Los `.env` casi nunca se suben al repositorio. | [OFICIAL] https://nextjs.org/docs/app/guides/environment-variables | El frontend solo conoce la URL de la API, que no es un secreto. Los secretos viven en el backend. |
| `.env.example` no aparece en la documentación de Next.js. | [COMUNIDAD] (el tracker ya lo usa) | El backend también tendrá un `.env.example` sin valores. |
| CORS: mecanismo de cabeceras HTTP con el que el servidor indica qué otros orígenes pueden leer sus respuestas. Lo aplica el navegador. PUT, PATCH, DELETE y los cuerpos JSON provocan una petición previa (preflight `OPTIONS`). Con credenciales no se admite el comodín `*`. | [OFICIAL] https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS | Hace falta CORS, porque el tracker usa PUT, PATCH y DELETE desde otro origen. |
| Un origen es la combinación de protocolo, dominio y puerto. `CORSMiddleware` admite `allow_origins` explícitos; por defecto solo permite `GET` y ninguna credencial; no se admite `["*"]` con credenciales. | [OFICIAL] https://fastapi.tiangolo.com/tutorial/cors/ | Lista explícita de orígenes leída del entorno (sección 7.3). |

## 5. Estructura de carpetas y módulos

### 5.1 Ubicación y criterio

- **Ubicación: `services/api/`.** El README raíz pone `api/` como ejemplo de "one main FastAPI app" con módulos por dominio, y `services/README.md` exige una subcarpeta por servicio con su propio README.
- **Criterio: organización por dominio** (sección 4.1). Cada fase añade una carpeta sin tocar las existentes, y las capas se ven dentro de cada dominio.

### 5.2 Árbol

```
services/
└── api/                          Backend único de HealthCore (FastAPI)
    ├── README.md                 Objetivo, dominios y cómo arrancar (venv o uv, pip, Uvicorn)
    ├── requirements.txt          Dependencias del curso: fastapi, uvicorn
    ├── .env.example              Variables documentadas, sin valores secretos
    └── app/                      Paquete Python raíz (__init__.py en cada carpeta)
        ├── main.py               Crea la app, configura CORS, incluye los routers bajo /api/v1 y expone /health
        │
        ├── core/                 Piezas transversales sin dominio
        │   ├── config.py         Lee os.environ una sola vez (orígenes CORS, jurisdicciones activas…)
        │   ├── security.py       Autenticación y roles que se aplican a nivel de router (mecanismo por decidir)
        │   ├── jurisdiction.py   Resuelve EE. UU. o Reino Unido a partir de la sede y elige el adaptador de datos
        │   └── errors.py         Errores comunes; nunca incluyen PHI
        │
        ├── shared/               Contenido común a varios dominios
        │   ├── catalogs.py       Catálogo único de valores: IDs de sede, tipos de servicio…
        │   └── schemas.py        Schemas comunes: paginación y formato de error
        │
        ├── audit/                Cumplimiento y auditoría (transversal)
        │   ├── router.py         Consulta de eventos, solo para el rol de cumplimiento
        │   ├── schemas.py        Evento: actor, recurso, acción, momento, resultado, propósito, jurisdicción
        │   ├── service.py        Registra y consulta eventos; lo usan todos los dominios
        │   ├── ports.py          PUERTO: interfaz del destino de auditoría
        │   └── adapters/
        │       └── memory.py     ADAPTADOR simulado en memoria (el destino protegido se decide después)
        │
        ├── locations/            Sedes: base que consultan otros dominios
        ├── patients/             Pacientes: identidad mínima (HC-XXXXXX)
        ├── inquiries/            Consultas del formulario y bandeja de recepción
        ├── appointments/         Citas y KPIs de no-shows
        ├── billing/              Reclamaciones y KPIs de denegación
        ├── clinicians/           Clínicos, licencias y CME
        ├── recruitment/          Candidaturas (contrato de la spec 004 §5)
        │
        ├── storage/              BORDE DE JURISDICCIÓN: de dónde salen los datos
        │   ├── ports.py          PUERTO: interfaz de lectura y escritura por jurisdicción
        │   └── us/               ADAPTADOR de EE. UU. con datos sintéticos (Reino Unido: uk/ en el futuro)
        │
        └── integrations/         BORDES EXTERNOS: solo puerto y simulación, sin integración real
            ├── ehr/              Puerto EHR y adaptador simulado (punto de conexión futuro)
            └── notifications/    Puerto de correo y SMS y adaptador simulado (punto de conexión futuro)

        Fases posteriores (solo nombrados): clinical_records/, hr/, analytics/, platform/
```

### 5.3 Capas dentro de un dominio

Todos los dominios siguen el mismo molde. Ejemplo con `billing/`:

```
billing/
├── router.py       CAPA API: rutas; autenticación, rol y auditoría aplicados a nivel de router
├── schemas.py      CAPA API: modelos Pydantic de entrada y salida (la salida solo lleva los campos necesarios)
├── service.py      CAPA DE NEGOCIO: reglas de la 003 (tasa de denegación, umbrales…), sin nada de HTTP
├── repository.py   CAPA DE DATOS: pide los datos a storage/ según la jurisdicción
└── constants.py    Umbrales con nombre (8 %, 20 %, 15 puntos, 90/30 días), como R4 de la 003
```

**Recorrido de una petición:** `router` → `service` → `repository` → puerto de `storage` → adaptador `us/`. El servicio no sabe de qué país vienen los datos. El router solo traduce HTTP: valida la entrada con el schema, llama al servicio y devuelve el schema de salida.

**Ejemplo: cómo llegaría Reino Unido sin tocar los servicios.**

1. Se crea la carpeta `storage/uk/`, un adaptador que cumple la misma interfaz que `storage/us/` (el puerto de `storage/ports.py`) pero lee y escribe en el almacén de Reino Unido, separado del de EE. UU.
2. `core/jurisdiction.py` aprende a asociar las sedes con `country: "UK"` (Londres, Mánchester) al adaptador `uk/`, y `core/config.py` activa esa jurisdicción con una variable de entorno.
3. Cuando recepción pide las consultas de una sede de Londres, `inquiries/service.py` llama a su `repository` igual que siempre. El repository pide los datos al puerto, y `core/jurisdiction.py` entrega el adaptador `uk/`. Ni el router ni el servicio cambian, y los datos de Reino Unido nunca pasan por el almacén de EE. UU.
4. Lo que sí cambia está fuera del código de los dominios: las reglas de UK GDPR que decida Cumplimiento, los roles con acceso a Reino Unido y las decisiones de moneda y zona horaria (sección 9).

**Regla de dependencias entre dominios** (evita las importaciones circulares):

1. Las dependencias van en un solo sentido: dominios → `locations` / `patients` → `core`, `shared`, `audit` y `storage`.
2. Un dominio solo puede usar el `service` de otro, nunca su `router` ni su `repository`.
3. Entre dominios se usan importaciones absolutas del submódulo, con alias (sección 4.1).

| Dominio | Qué contiene | Puede depender de |
|---|---|---|
| `locations` | Sedes, `country` US/UK, tarifas por servicio | `shared` |
| `patients` | Identidad mínima y jurisdicción del paciente | `core` |
| `inquiries` | Consultas del formulario 002 | `locations`, `patients` |
| `appointments` | Citas, tasa y coste de no-shows | `locations`, `patients` |
| `billing` | Reclamaciones, tasa de denegación, resumen de importes | `locations`, `patients` |
| `clinicians` | Clínicos, informe de CME, licencias | `locations` |
| `recruitment` | Candidaturas y notas | `core` |
| `audit` | Eventos de auditoría | `core` |

## 6. Routers y endpoints

### 6.1 Criterio de agrupación

- **Un router por dominio**, con `prefix` igual al nombre del dominio y `tags` del mismo nombre para agruparlo en Swagger.
- **Versión común `/api/v1`**, aplicada en `main.py` al incluir cada router. Las rutas de las tablas no la repiten.
- **KPIs bajo `/metrics/...` dentro de su dominio.** Las fórmulas de la 003 pertenecen al dominio de sus datos, y así sus rutas no chocan con las rutas de detalle `/{id}`.
- **Autenticación, rol y auditoría a nivel de router.** Cada router declara qué roles admite y qué acciones audita, y una ruta concreta solo puede restringir más.
- **Roles provisionales:** recepción, facturación, operaciones clínicas, people, cumplimiento y dirección.

**La fase 1 es casi solo de lectura, por decisión.** Recepción solo lee las consultas, y crear o modificar citas llega en una fase posterior, cuando se convierta una consulta en cita. Las únicas escrituras son `POST /inquiries`, que recibe el formulario, y las de `recruitment`, que exige el contrato de la spec 004.

En la columna "Auditoría", "Sí" significa que la ruta genera un evento con metadatos y sin PHI. Las métricas también se auditan, porque procesan PHI aunque devuelvan agregados.

### 6.2 Endpoints por dominio

**`locations`**: prefix `/locations`, tags `locations`

| Método | Ruta | Qué hace | Rol | Auditoría |
|---|---|---|---|---|
| GET | `/locations` | Lista las sedes, con filtro opcional por país | Cualquier rol autenticado | No |
| GET | `/locations/{location_id}` | Detalle de una sede: nombre, ciudad, país, teléfono, sin tarifas | Cualquier rol autenticado | No |
| GET | `/locations/{location_id}/fees` | Tarifas medias por tipo de servicio, que usa el cálculo del coste de no-shows (R16) | Facturación, dirección | No |

**`patients`**: prefix `/patients`, tags `patients`

| Método | Ruta | Qué hace | Rol | Auditoría |
|---|---|---|---|---|
| GET | `/patients/{patient_id}` | Identidad mínima de un paciente. No hay búsqueda libre, para impedir que se recorra el listado completo. | Recepción, operaciones clínicas | Sí |

**`inquiries`**: prefix `/inquiries`, tags `inquiries`

| Método | Ruta | Qué hace | Rol | Auditoría |
|---|---|---|---|---|
| POST | `/inquiries` | Recibe una consulta del formulario y la valida con las reglas de la spec 002 | **Público** (lo envía el paciente; ver el punto de atención 7) | Sí |
| GET | `/inquiries` | Bandeja de recepción: listado paginado sin `health_concern`, con filtros por sede, fecha y tipo de servicio | Recepción | Sí |
| GET | `/inquiries/{inquiry_id}` | Detalle completo, incluido `health_concern` | Recepción | Sí |

**`appointments`**: prefix `/appointments`, tags `appointments`

| Método | Ruta | Qué hace | Rol | Auditoría |
|---|---|---|---|---|
| GET | `/appointments` | Lista paginada de citas, filtrada por sede, estado y fechas | Operaciones clínicas, recepción | Sí |
| GET | `/appointments/{appointment_id}` | Detalle de una cita; `noShowReason` solo para roles autorizados | Operaciones clínicas | Sí |
| GET | `/appointments/metrics/no-show-rate` | Tasa de no-shows por sede (003, R17) | Operaciones clínicas, dirección | Sí |
| GET | `/appointments/metrics/no-show-cost` | Coste semanal de no-shows de una sede, a partir de `location_id` y `week_ending` (R16) | Operaciones clínicas, dirección | Sí |
| GET | `/appointments/metrics/high-no-show-locations` | Sedes por encima del umbral, 20 % por defecto (R18) | Operaciones clínicas, dirección | Sí |

**`billing`**: prefix `/billing`, tags `billing`

| Método | Ruta | Qué hace | Rol | Auditoría |
|---|---|---|---|---|
| GET | `/billing/claims` | Lista paginada de reclamaciones, filtrada por sede, estado, aseguradora y servicio (R5) | Facturación | Sí |
| GET | `/billing/claims/{claim_id}` | Detalle de una reclamación | Facturación | Sí |
| GET | `/billing/metrics/denial-rate` | Tasa de denegación global (R13) | Facturación, dirección | Sí |
| GET | `/billing/metrics/denial-rate/by-payer` | Tasa por aseguradora (R14) | Facturación, dirección | Sí |
| GET | `/billing/metrics/denial-rate/by-location` | Tasa por sede (R14) | Facturación, dirección | Sí |
| GET | `/billing/metrics/high-denial-payers` | Aseguradoras por encima del umbral, 8 % por defecto (R15) | Facturación, dirección | Sí |
| GET | `/billing/metrics/claim-amounts` | Conteo, total, media, mínimo y máximo de importes (R36) | Facturación, dirección | Sí |

**`clinicians`**: prefix `/clinicians`, tags `clinicians`

| Método | Ruta | Qué hace | Rol | Auditoría |
|---|---|---|---|---|
| GET | `/clinicians` | Lista de clínicos, filtrada por sede y rol | People, operaciones clínicas | Sí (pendiente de confirmar por Cumplimiento) |
| GET | `/clinicians/{clinician_id}` | Detalle de un clínico | People | Sí |
| GET | `/clinicians/metrics/cme-report` | Informe de CME a una fecha `as_of` (R19, R20) | People | Sí |
| GET | `/clinicians/metrics/at-risk` | Clínicos `at_risk` u `overdue` (R21) | People | Sí |
| GET | `/clinicians/metrics/expiring-licences` | Licencias que caducan en `days` días: 90 por defecto, 30 para alertas urgentes (R22) | People, operaciones clínicas | Sí |

**`recruitment`**: prefix `/recruitment`, tags `recruitment`

Las rutas son idénticas a la spec 004 §5, incluidos los formatos de error (422 con `detail[].loc`, 404 con `error`) y el 204 del `DELETE`. Para cambiar de backend, el tracker solo tiene que apuntar `NEXT_PUBLIC_API_URL` a `…/api/v1/recruitment`.

| Método | Ruta | Qué hace | Rol | Auditoría |
|---|---|---|---|---|
| GET | `/records` | Lista con `status`, `stage`, `search`, `page` y `limit` | Sin autenticación (excepción temporal) | No |
| GET | `/records/{id}` | Detalle de una candidatura | Sin autenticación (excepción temporal) | No |
| POST | `/records` | Crea una candidatura (nace como `received` / `pending`) | Sin autenticación (excepción temporal) | Sí |
| PUT | `/records/{id}` | Edita los datos de una candidatura | Sin autenticación (excepción temporal) | Sí |
| PATCH | `/records/{id}` | Cambia el estado y la etapa | Sin autenticación (excepción temporal) | Sí |
| GET | `/records/{id}/notes` | Lista las notas internas | Sin autenticación (excepción temporal) | No |
| POST | `/records/{id}/notes` | Añade una nota | Sin autenticación (excepción temporal) | Sí |
| DELETE | `/records/{id}/notes/{note_id}` | Borra una nota | Sin autenticación (excepción temporal) | Sí |

La auditoría de las escrituras responde a un problema concreto del briefing de la 004: "el estado de dos candidatos había sido sobreescrito por error".

**`audit`**: prefix `/audit`, tags `audit`

| Método | Ruta | Qué hace | Rol | Auditoría |
|---|---|---|---|---|
| GET | `/audit/events` | Consulta eventos filtrados por actor, recurso, acción, fechas y jurisdicción | Cumplimiento | Sí (leer la auditoría también se audita) |

No hay rutas de escritura. Los eventos solo los registra `audit/service.py` cuando lo invocan los demás dominios, y el registro es de solo añadir.

**Fuera de los dominios:** `GET /health`, en `main.py`, comprueba que la API responde. Es público y no se audita. La telemetría completa queda para la fase de plataforma.

## 7. Frontend y backend como sistemas separados

### 7.1 Comunicación por API

- Los frontends (`uis/website/`, `uis/talent-pipeline-tracker/`) y el backend (`services/api/`) son sistemas separados dentro del mismo monorepo. Se comunican solo por HTTP, con JSON en snake_case.
- El contrato es el esquema OpenAPI que FastAPI genera a partir de los schemas Pydantic, visible en Swagger. En candidaturas, ese esquema debe coincidir con la spec 004 §5.
- El tracker ya centraliza sus llamadas en `services/` y traduce los errores 404 y 422 a mensajes en español. Por eso el backend debe conservar esos formatos.
- El formulario de la spec 002 no llamará al backend hasta que se cambie su spec (sección 9).

### 7.2 Variables de entorno en cada lado

| Lado | Qué contiene | Reglas |
|---|---|---|
| Frontend (Next.js) | `NEXT_PUBLIC_API_URL`: solo la URL base de la API | Se inserta en el bundle durante el build, así que la ve cualquiera y nunca lleva secretos. Va en `.env.local`, que no se sube; `.env.example` sí se sube. |
| Backend (FastAPI) | Orígenes CORS permitidos, jurisdicciones activas y, en el futuro, secretos de autenticación | Se leen con `os.environ` en `core/config.py`, una sola vez. `.env` no se sube; `.env.example` documenta las variables sin valores. |

### 7.3 CORS

- **Qué es:** el navegador solo deja que un frontend lea respuestas de otro origen (protocolo, dominio y puerto) si el servidor lo autoriza con cabeceras CORS.
- **Por qué hace falta aquí:**
  - En local, el tracker (`localhost:3000`) y la API (`localhost:8000`) son orígenes distintos.
  - El tracker usa PUT, PATCH, DELETE y cuerpos JSON, así que el navegador envía antes una petición de preflight.
- **Configuración:** lista explícita de orígenes leída del entorno, sin comodín `*`. Si la autenticación acaba usando credenciales, el comodín ni siquiera está permitido.
- **Qué no protege:** CORS no afecta a las llamadas de servidor a servidor y no sustituye a la autenticación. Solo controla qué webs pueden leer las respuestas desde un navegador.

## 8. Riesgos

### 8.1 Riesgos principales

★ = los tres más graves. Son los que, si el equipo no sigue la estructura, provocan un incumplimiento de HIPAA o UK GDPR, no solo un fallo técnico.

| # | Riesgo | Qué podría salir mal | Por qué importa en HealthCore | Mitigación |
|---|---|---|---|---|
| 1 ★ | **PHI en respuestas, errores, logs o auditoría** | Alguien devuelve el modelo interno en lugar del schema de salida, incluye `patientId`, `noShowReason` o `health_concern` en un error, o copia el payload completo en un evento de auditoría. | `gdpr-hipaa.md` prohíbe PHI en logs, errores y telemetría, y R33 de la 003 la prohíbe en errores y resultados. | Schemas de entrada y salida separados en todos los dominios, salida filtrada con `response_model` y eventos de auditoría solo con metadatos. |
| 2 ★ | **Un router sin autenticación, rol ni auditoría** | Un dominio nuevo se añade sin aplicarlas a nivel de router, o una ruta las esquiva. | Quedarían datos de pacientes accesibles sin control ni rastro, cuando el briefing ya dice que las pistas de auditoría están incompletas. | Autenticación y auditoría a nivel de router como parte obligatoria del molde de dominio, revisada en cada PR. |
| 3 ★ | **Mezcla de jurisdicciones** | Un `repository` o un `service` lee los datos sin pasar por el puerto de `storage/`, y al llegar Reino Unido los datos de los dos países acaban juntos. | Se rompe la separación por jurisdicción de `gdpr-hipaa.md` y habría transferencias entre EE. UU. y Reino Unido sin aprobación. Es lo que obligaría a rehacer la arquitectura. | Todo acceso a datos pasa por el puerto de `storage/`, y la jurisdicción se resuelve en `core/jurisdiction.py` a partir de la sede. |
| 4 | **Entrada de datos reales** | Se cargan datos de producción o de personas reales para probar. | Activa las condiciones de bloqueo de `gdpr-hipaa.md`. Ya pasó en la 004: una candidatura de prueba con email y teléfono de apariencia real. | Solo datos sintéticos (`@example.com`, teléfonos 555, IDs ficticios), con un aviso en el README y en `.env.example`. |
| 5 | **API de candidaturas abierta** (excepción temporal) | La excepción se olvida y llega a uso real sin autenticación, o alguien carga candidaturas reales. | Son datos personales de candidatos, y el puesto exige "discreción con información sensible". | Excepción documentada con condición de cierre: autenticación obligatoria antes de cualquier dato real. |
| 6 | **Lógica de negocio en los routers** (deriva hacia MVC) | Las fórmulas de la 003 o las validaciones de la 002 se escriben dentro de la ruta. | No se pueden reutilizar desde otros dominios ni desde el futuro informe de los lunes, y los cálculos acaban duplicados. | El router solo traduce HTTP; toda regla va en `service.py`. |
| 7 | **Sin catálogo único de valores** | Los IDs de sede (`us-tx-001` en la 003, nombres de clínica en la 002) y los tipos de servicio (`paediatric` frente a "Paediatric Care") no casan entre sí. | Las consultas no se cruzan con sedes, citas ni tarifas, y los KPIs por sede salen mal. | `shared/catalogs.py` como única fuente, con un mapeo documentado desde los valores de la 002 y la 003. |

### 8.2 Otros puntos de atención

1. **Auditoría simulada en memoria:** se pierde al reiniciar y no es inmutable. No debe presentarse como pista de auditoría válida hasta que Cumplimiento decida el destino protegido.
2. **`POST /inquiries` público:** expuesto a spam o abuso con datos de salud. Se mitiga con validación estricta según la 002 y auditoría del alta; limitar el ritmo de envíos queda como medida futura.
3. **Divergencia entre la 003 en TypeScript y su versión en Python:** las Aclaraciones de `requirements.md` son la única fuente de verdad, y hay que verificar los mismos casos de aceptación en ambos lados.
4. **Ruptura del contrato de la spec 004:** antes de cambiar la URL del tracker, comparar Swagger con la spec 004 §5 (rutas, 404, 422 y 204).
5. **camelCase de la 003 frente al snake_case de la API:** hará falta una tabla de correspondencia de campos (por ejemplo, `claimId` ↔ `claim_id`) antes de que el dashboard consuma la API.
6. **Importaciones circulares:** respetar la regla de dependencias de la sección 5.3.
7. **Listados masivos de PHI:** paginación común en `shared/schemas.py`, y listados con menos campos que el detalle.
8. **Reidentificación por agregados:** una métrica por sede con muy pocos casos puede apuntar a un paciente. Hay que acordar con Cumplimiento un mínimo de casos para publicarla.
9. **Integraciones simuladas presentadas como reales:** los nombres y el README deben decir "simulado" y "punto de conexión futuro".
10. **Conexión del formulario de la spec 002:** no conectarlo sin revisar antes su spec con Cumplimiento (sección 9).
11. **CORS con comodín:** nunca `*`; lista explícita en el entorno.
12. **Secretos en Git:** configuración solo desde `os.environ`, `.env` en `.gitignore` y `.env.example` sin valores.
13. **Roles provisionales:** validar los seis roles con cada responsable de área y con Cumplimiento (mínimo privilegio).
14. **Auditoría de clínicos:** son datos laborales, no PHI, pero sí datos personales en Reino Unido. Se auditan hasta que Cumplimiento confirme el criterio.
15. **Capacidad del equipo:** con 6 personas, ordenar la fase 1 empezando por `audit`, `locations` y `recruitment`, que ya tiene contrato.

## 9. Puntos abiertos e impacto futuro

### 9.1 Puntos abiertos

| Punto | Quién decide | Cuándo |
|---|---|---|
| Mecanismo concreto de autenticación y mapa definitivo de roles | Tecnología con Cumplimiento | Antes de implementar la fase 1 |
| Cierre de la excepción de candidaturas sin autenticación | Tecnología con People y Cumplimiento | Antes de usar candidaturas reales |
| Detalles del contrato de la 004 que no fija la spec: si el listado incluye el array `notes` y si se mantienen las validaciones laxas de la API de 4Geeks (nombres vacíos, años negativos) | Tecnología | Al implementar `recruitment` |
| Destino protegido de la auditoría (inmutable, retención, acceso segregado) | Cumplimiento | Antes de tratar datos reales |
| Confirmar que se auditan los datos de clínicos | Cumplimiento | Antes de implementar `clinicians` |
| Catálogo único de IDs de sede y tipos de servicio | Tecnología con Operaciones Clínicas | Antes de implementar `inquiries` y `appointments` |
| Persistencia: dónde se guardan los datos más allá de los adaptadores sintéticos | Tecnología | Fuera del alcance de este ejercicio |
| Moneda y zona horaria para Reino Unido: la 003 trabaja en USD y en UTC; faltan GBP y la zona horaria del informe de los lunes a las 7:00 | Tecnología con Facturación y Dirección | Antes de crear el adaptador `storage/uk/` |
| Política de versiones: los cambios incompatibles van a `/api/v2` y `/api/v1` se mantiene durante la transición; falta fijar cuánto dura esa transición | Tecnología | Antes del primer cambio incompatible |

### 9.2 Impacto futuro

- **Spec 002 (formulario):** conectarlo a `POST /inquiries` exige cambiar R27 (hoy no hay red), el mensaje de éxito (decisión 8) y el aviso de privacidad, el transporte seguro y la retención (decisión 9), con Cumplimiento. Esa spec no se modifica ahora.
- **Spec 004 (tracker):** cuando el backend exista, el único cambio previsto es el valor de `NEXT_PUBLIC_API_URL`. Si se cierra la excepción de autenticación, habrá que añadir credenciales en el frontend.
- **Paquete `healthcoreDomain` (003):** su lógica en TypeScript y la del backend en Python deben mantenerse equivalentes. Habrá que decidir si el dashboard consume el paquete o la API.
- **Reino Unido:** se incorpora con un adaptador `storage/uk/` y sus reglas de UK GDPR, sin cambiar routers ni servicios. Antes hay que decidir moneda, zona horaria y la base legal de cualquier vista agregada entre países.
- **Consulta → cita:** fase posterior. Añadirá escritura en `appointments` y, cuando se apruebe, el puerto EHR con un adaptador real.
- **Fases posteriores:** `clinical_records/` (sobre el puerto EHR), `hr/`, `analytics/` (informe de los lunes, dashboards, alertas) y `platform/` (telemetría). Cada una sigue el mismo molde de dominio y la misma regla de dependencias.
