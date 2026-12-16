# F12 · Seguimiento del evaluador — plan de construcción

**Versión:** 0.1 · **Fecha:** 16/12/2026
**Referencia:** `spec-ui.md` v0.1, `tasks.md` F12-T01.

---

## 1. Piezas compartidas (D3)

| Archivo | Qué contiene | Antes |
|---|---|---|
| `src/domain/value-objects/tipo-hito.vo.ts` (+ spec) | `TipoHito`, `TIPOS_HITO`, `labelTipoHito` | `features/follow-up/domain/value-objects/tipo-hito.vo.ts` (F06) y duplicado en `src/domain/entities/meeting.entity.ts` (F04) |
| `src/shared/utils/archivo-informe.util.ts` (+ spec) | `TAMANO_MAXIMO_INFORME_BYTES`, `validarArchivoInforme` | `features/follow-up/application/subir-informe-hito.use-case.ts` (F06) |

- `meeting.entity.ts` deja de declarar `TipoHito` y `TIPOS_HITO`; `labelInformeSeguimiento` usa
  `labelTipoHito` (mismo texto).
- `meeting.mapper.ts`, `follow-up.mapper.ts`, `agenda-protocolo.entity.ts`,
  `follow-up-stage.page.ts` y `subir-informe-hito.use-case.ts` importan de la ubicación
  compartida. Se borra `features/follow-up/domain/value-objects/tipo-hito.vo.ts`.
- Las pruebas de F06 que probaban `labelTipoHito` y `validarArchivoInforme` pasan a los specs de
  la ubicación compartida; las de F04 no cambian.

## 2. Capas de F12 (`src/features/evaluations/`)

### 2.1 Domain (`domain/`)

| Archivo | Qué contiene |
|---|---|
| `revision-informe.vo.ts` (+ spec) | `RecomendacionRevision`, `RECOMENDACIONES_REVISION`, `labelRecomendacion`, `observacionesObligatorias` |
| `asignacion-informe.entity.ts` | `AsignacionInformeSeguimiento` (fila de la bandeja) y `contarPendientes` |
| `revision-informe.port.ts` | `IRevisionInformePort`: `listarAsignaciones`, `solicitarSubida`, `subirArchivo`, `entregarRevision`, `urlDescarga` |

### 2.2 Application (`application/`)

| Archivo | Qué contiene |
|---|---|
| `obtener-asignaciones-informe.use-case.ts` (+ spec) | llama al port |
| `entregar-revision-informe.use-case.ts` (+ spec) | valida (recomendación, observaciones, PDF) y hace los 3 pasos; emite progreso/completado |
| `descargar-archivo-informe.use-case.ts` (+ spec) | `urlDescarga(clave)` para `abrirEnPestana` |

### 2.3 Infrastructure (`infrastructure/`)

| Archivo | Qué contiene |
|---|---|
| `asignacion-informe.mapper.ts` (+ spec) | DTO → entidad, con validación de contrato (D8) |
| `revision-informe-http.adapter.ts` (+ spec, `HttpTestingController`) | implementa el port con `ApiClientService` y `S3StorageService` |

### 2.4 Composición y presentation

| Archivo | Qué contiene |
|---|---|
| `revision-informe.providers.ts` | `REVISION_INFORME_PROVIDERS`: port → adapter y los 3 casos de uso |
| `presentation/pages/follow-up-reports/follow-up-reports.page.ts` (+ spec) | pantalla de §3 del spec-ui |

## 3. Archivos editados

| Archivo | Cambio |
|---|---|
| `src/infrastructure/api/endpoints.constant.ts` | `EVALUATIONS.FOLLOW_UP_ASSIGNMENTS: { MY, UPLOAD_URL(id), SUBMIT(id) }` |
| `src/features/evaluations/routes.ts` (+ spec) | ruta `follow-up-reports` (D1); `providers` en `list` y en la nueva |
| `src/features/evaluations/presentation/pages/evaluation-list/evaluation-list.page.ts` (+ spec nuevo) | enlace con contador (D2) |
| piezas de §1 | importan de la ubicación compartida |
| `src/features/route-roles.spec.ts` | inventario de rutas con `data.roles`: agrega `follow-up-reports` (EVALUADOR). Cambio hecho después del código (ver `tasks.md` §2, notas) |

## 4. Reutilización y equivalentes (Paso 0)

| Pieza | Resultado | Nota |
|---|---|---|
| Bandeja de informes del evaluador | (a) no había nada | `grep my-follow-up\|follow-up-assignments src/` = 0 |
| `TipoHito` / `labelTipoHito` | (b) se mueve a `src/domain/value-objects/` | cierra la deuda de F04 tasks §3 |
| `validarArchivoInforme` | (b) se mueve a `src/shared/utils/` | F06 la reutiliza |
| PUT a S3 con progreso | (c) `S3StorageService.uploadFileToS3` | igual que F06 |
| Descarga en pestaña | (c) `abrirEnPestana` de `@shared/utils/descarga-en-pestana.util` | igual que F08/F09 |
| `POST /storage/download-url` | (c) mismo cuerpo `{ key }` que `urlDescargaCarta` | se desenvuelve `{ data }` |
| Estados | (c) `LoadingState`, `EmptyState`, `ErrorState`, `StatusChip` | |
| Mensajes de error | (c) `extractApiErrorMessage` | |
| Rol activo | (c) `ActiveRoleFacade` (como F06) | |

## 5. Duplicados temporales

Ninguno. El duplicado `TipoHito` de F04 se elimina en esta tarea.

## 6. Pruebas por capa

| Capa | Pruebas |
|---|---|
| domain | `tipo-hito.vo`, `revision-informe.vo` (puras) |
| shared | `archivo-informe.util` (pura) |
| application | 3 casos de uso con port simulado |
| infrastructure | mapper; adapter con `HttpTestingController` (incluye `rutaInformeInvestigador`) |
| presentation | página (estados, formulario, solo lectura, descargas) y enlace de la bandeja |
| rutas | `routes.spec.ts`: guards y roles de `follow-up-reports` |

## 7. Pantallas actuales a verificar tras el PR

- `/dashboard/evaluations/list` (EVALUADOR): dictámenes y análisis de riesgo siguen igual; aparece el enlace.
- F06 `workspace/:id/follow-up`: agenda y subida del investigador sin cambios.
- F04 calls-management: Sección III con la etiqueta «Informe de avance n.º N».
