# F06 · Seguimiento — plan de construcción

**Versión:** 0.1 · **Fecha:** 14/12/2026
**Referencia:** `spec-ui.md` v0.1, `tasks.md` F06-T01.

---

## 1. Capas y archivos nuevos

### 1.1 Domain (`src/features/follow-up/domain/`)

| Archivo | Qué contiene |
|---|---|
| `value-objects/tipo-hito.vo.ts` | `TipoHito` (unión de strings), `tipoDocumentoPorHito`, `labelTipoHito` |
| `value-objects/estado-hito.vo.ts` | `EstadoHito`, `CodigoPronunciamiento`, `esSubible`, `labelEstadoHito` |
| `entities/agenda-protocolo.entity.ts` | `InformeHito`, `HitoSeguimiento`, `AgendaProtocolo` |
| `ports/IAgendaFollowUpPort.ts` | port abstracto: `obtenerAgenda`, `solicitarSubidaInforme`, `subirArchivo`, `enviarInforme` |

### 1.2 Application (`src/features/follow-up/application/`)

| Archivo | Qué contiene |
|---|---|
| `obtener-agenda.use-case.ts` | `ObtenerAgendaUseCase` — llama al port |
| `subir-informe-hito.use-case.ts` | `SubirInformeHitoUseCase` — valida, 3 pasos, emite `EventoSubida` |

### 1.3 Infrastructure (`src/features/follow-up/infrastructure/`)

| Archivo | Qué contiene |
|---|---|
| `follow-up.mapper.ts` | `FollowUpMapper.toAgendaProtocolo(dto)` — DTO → `AgendaProtocolo` |
| `follow-up-http.adapter.ts` | `FollowUpHttpAdapter` implementa `IAgendaFollowUpPort`; inyecta `ApiClientService` y `S3StorageService` |

### 1.4 Presentation (`src/features/follow-up/presentation/pages/follow-up-stage/`)

| Archivo | Qué contiene |
|---|---|
| `follow-up-stage.page.ts` | `FollowUpStagePage` — página con signals, casos de uso y template inline |

---

## 2. Archivos editados

| Archivo | Cambio |
|---|---|
| `src/infrastructure/api/endpoints.constant.ts` | Agregar `FOLLOW_UP: { SCHEDULE, UPLOAD_URL, SUBMIT }` |
| `src/features/protocols/routes.ts` | Ruta `follow-up`: cargar `FollowUpStagePage` con sus providers; quitar `stage: 'SEGUIMIENTO'` del `data` |
| `src/domain/value-objects/workspace-stage-state.vo.ts` | Quitar `'SEGUIMIENTO'` de `UNAVAILABLE_STAGE_CODES` (D7) |
| `src/features/protocols/domain/workspace-stage-state.spec.ts` | Actualizar 3 casos que esperaban `SEGUIMIENTO: unavailable` |

---

## 3. Reutilización y equivalentes

| Pieza nueva | Equivalente reutilizado |
|---|---|
| PUT a S3 con progreso | `S3StorageService.uploadFileToS3` (inyectado en `FollowUpHttpAdapter`) — no se duplica |
| Validación PDF + 10 MB | Función local `validarArchivoInforme` (mismo patrón que `validarArchivoCarta` en `subir-carta-firmada.use-case.ts`) |
| Patrón 3 pasos | `defer → switchMap` de `SubirCartaFirmadaUseCase`; observable de progreso en lugar de `Observable<void>` |
| `extractApiErrorMessage` | `@shared/utils/api-error-message.util` — reutilizado en la página |
| Estados de carga | `LoadingState`, `EmptyState`, `ErrorState` de `@shared/ui/states/states.component` |
| `takeUntilDestroyed` | Patrón de `ProtocolWorkspaceStagePage` y `ResolutionStagePage` |

---

## 4. Proveedor del port

El port se registra en los `providers` de la ruta `follow-up` del workspace
(`src/features/protocols/routes.ts`), junto con `ObtenerAgendaUseCase` y
`SubirInformeHitoUseCase`. Siguiendo el patrón de `PROTOCOL_HEADER_PROVIDERS`.

---

## 5. Pruebas por capa

| Capa | Cobertura objetivo | Tipo |
|---|---|---|
| domain (VOs + entidad) | 100 % | Unitarias puras sin TestBed |
| application (casos de uso) | 90 % | Unitarias con port simulado |
| infrastructure (mapper + adapter) | 80 % | Mapper puro; adapter con `HttpTestingController` |
| presentation (página) | 70 % flujos críticos | TestBed |

---

## 6. Mapa de equivalencias (resultado del Paso 0)

| Pieza | Resultado | Nota |
|---|---|---|
| Pantalla de seguimiento | (a) no había nada | `detalle-protocolo.page.ts` tiene datos inventados; no se reutiliza |
| Subida de PDF en 3 pasos | (c) se reutiliza el patrón de `SubirCartaFirmadaUseCase` | El PUT delega en `S3StorageService` |
| PUT a S3 sin interceptor | (c) `S3StorageService.uploadFileToS3` es seguro (interceptor filtra por `apiUrl`) | No se duplica `subirArchivo` |
| Validación PDF + 10 MB | (c) se copia la función (no se extrae a shared) | Registrado como no-deuda (patrón establecido en el repo) |
| Feature follow-up | (c) ya existe; se agrega la agenda dentro de ella | Sin tocar las páginas de eventos adversos |
| Ruta `workspace/:id/follow-up` | (c) ya existe como placeholder; se reemplaza el componente | Se quita `stage: 'SEGUIMIENTO'` del `data` |

---

## 7. Duplicados temporales

Ninguno: `detalle-protocolo.page.ts` (con datos inventados) ya tenía su tarea de retiro
listada en F11 §8. No se toca en esta tarea.

---

## 8. Pantallas actuales a verificar tras el PR

- `mis-protocolos.page.ts` — pestaña "Seguimiento" aparece en la tarjeta del
  workspace para protocolos en etapa SEGUIMIENTO.
- Barra de etapas: SEGUIMIENTO muestra `EN_CURSO` en lugar de `unavailable`.
- Pestaña Seguimiento con protocolo en ASIGNACION: sigue bloqueada
  (`isStageNotReached` devuelve `true` para etapas posteriores).
