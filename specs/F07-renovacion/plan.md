# F07 · Renovación — plan de construcción

**Versión:** 0.2 · **Fecha:** 25/12/2026
**Referencia:** `spec-ui.md` v0.3 (D1 a D15 y desvíos de §2.1).
**Historial:** 0.2 (25/12/2026) desvíos de la implementación (§4 y §2); 0.1 (24/12/2026) primer plan.

---

## 1. Capas y archivos nuevos

### 1.1 Domain global (`src/domain/`, D6)

- `entities/renewal-request.entity.ts`: `EstadoSolicitudRenovacion` (`SOLICITADA | EN_PLENO | APLAZADA |
  APROBADA | RECHAZADA`), `SolicitudRenovacion`, `ProrrogaRenovacion`, `ESTADOS_SOLICITUD_VIVA` y
  `esSolicitudViva(estado)`; la función pura `claveAnexo25(protocolId, uuid)` →
  `protocols/{id}/renewal/{uuid}.pdf`.
- `ports/IRenewalRequestPort.ts`: clase abstracta con `obtener(protocolId)`,
  `solicitarUrlSubida(clave)`, `subirArchivo(uploadUrl, file)` y `registrar(protocolId, archivoClave)`.

### 1.2 Application

- `src/features/follow-up/application/obtener-solicitud-renovacion.use-case.ts`: `GET` del estado.
- `src/features/follow-up/application/solicitar-renovacion.use-case.ts`: D7 completo; emite
  `{ tipo: 'progreso', porcentaje }` y `{ tipo: 'completado' }`, como `SubirInformeHitoUseCase`. El
  `uuid` entra por un token inyectable (`RENEWAL_UUID`, por defecto `crypto.randomUUID()`) para que
  la prueba fije la clave.
- `src/features/protocols/application/detectar-renovacion-viva.use-case.ts` (D5): `true` solo si el
  `GET` trae una solicitud viva; `false` con `null`, otros estados o error (no propaga el error).

### 1.3 Infrastructure

- `src/infrastructure/mappers/renewal-request.mapper.ts`: lee y valida el contrato (§6 del spec-ui);
  un campo con otro tipo es error de contrato, como `MeetingMapper`.
- `src/infrastructure/adapters/renewal-request-api.adapter.ts`: `ApiClientService` para los dos
  endpoints de follow-up; `S3StorageService` para la URL firmada y el `PUT`.

### 1.4 Presentation

- `src/features/follow-up/presentation/pages/renewal-stage/renewal-stage.page.ts` (D13): estados de
  §4, formulario de D8, errores de D11 y fechas de D14.

## 2. Archivos editados

| Archivo | Cambio |
|---|---|
| `src/domain/value-objects/workspace-stage-state.vo.ts` | D3: quitar `UNAVAILABLE_STAGE_CODES` y su rama; excepción de RENOVACION con SEGUIMIENTO actual en `isStageNotReached`; comentarios de `:66-75` y `:100-105` |
| `src/domain/catalogs/estado.catalog.ts` | D5 (a): `VENCIDO_SIN_RENOVACION: { id: 22, categoria: 'PROTOCOLO' }`. El backend lo cataloga como `RENOVACION`; el tipo del frontend solo admite `RECEPCION \| PROTOCOLO` y el estado es del protocolo |
| `src/features/protocols/domain/workspace-status.ts` | Etiqueta «Vencido sin renovación» |
| `src/features/protocols/presentation/pages/protocol-workspace/protocol-workspace.component.ts` | D5 (b)-(d): consulta condicionada, una vez por `:id`, y la acción del encabezado |
| `src/features/protocols/routes.ts` | Ruta `renewal`: `RenewalStagePage` con `providers` de sus casos de uso. **Desvío:** el caso de uso de D5 no va aquí, es `providedIn: 'root'` (§4) |
| `src/features/protocols/presentation/pages/protocol-workspace/protocol-workspace-stage.page.ts` | Quitar `RENOVACION` del tipo, de `TITLES` y de la condición `:96` (ya no se usa para esa etapa) |
| `src/app/app.config.ts` | `{ provide: IRenewalRequestPort, useClass: RenewalRequestApiAdapter }` (D6) |
| `src/infrastructure/api/endpoints.constant.ts` | `FOLLOW_UP.RENEWAL_REQUEST(protocolId)` |
| `src/features/investigador/presentation/pages/detalle-protocolo/detalle-protocolo.page.ts` | D9: destino del botón |
| `src/features/investigador/investigador.routes.ts` | D10: quitar `renovacion/:id` |
| `src/features/dashboard/routes.ts` | D10: quitar `renewals` |
| `src/shared/utils/protocol-ui.util.ts` | **Desvío (no previsto):** entrada `VENCIDO_SIN_RENOVACION` (chip `rejected`); `EstadoUIMap` es exhaustivo sobre el catálogo y `tsc` la exige |

**Borrados (D10):** `src/features/investigador/presentation/pages/renovaciones/renovaciones.page.ts`,
`src/features/renewals/routes.ts`, `src/features/renewals/presentation/pages/renewal-request/renewal-request.page.ts`.

## 3. Reutilización y equivalentes (resultado de los Paso 0)

| Necesidad | Se reutiliza | No se usa |
|---|---|---|
| Validar el PDF | `validarArchivoInforme` (`shared/utils/archivo-informe.util.ts:8`) | — |
| URL firmada y `PUT` | `S3StorageService.getUploadUrl` (`:31-35`) y `uploadFileToS3` (`:63-80`) | `app-upload-documentos` (no sube ni devuelve clave), `app-file-uploader` (solo emite los `File`) |
| Mensaje de error | `extractApiErrorMessage`, `apiErrorStatus` | — |
| Fechas con hora | `fecha-ecuador.util.ts` (F04 D17) | `DatePipe` sin zona |
| Estados de carga | `LoadingState`, `ErrorState` | — |
| Aviso de éxito | `NotificationService` | `MatSnackBar` directo |

No existía un puerto para `…/renewal-request` (`git grep "IFollowUp\w*Port|FollowUpRepository"` vacío;
`IAgendaFollowUpPort` solo cubre la agenda de hitos).

## 4. Proveedores

- `IRenewalRequestPort` → `RenewalRequestApiAdapter` en `app.config.ts` (raíz, D6).
- `ObtenerSolicitudRenovacionUseCase` y `SolicitarRenovacionUseCase` en los `providers` de la ruta
  `renewal` (como F06).
- ~~`DetectarRenovacionVivaUseCase` en los `providers` de `workspace/:id`~~. **Desvío (25/12/2026):**
  `@Injectable({ providedIn: 'root' })`. Lo inyecta `ProtocolWorkspaceComponent`, cuyas pruebas
  reemplazan los `providers` del componente; el puerto ya es global (D6).
- Tras **cualquier** `409` del envío la página vuelve a pedir el `GET` antes de mostrar el error
  (D11 pedía solo la duplicada): el backend no envía un código que permita distinguirlas.

## 5. Pruebas por capa

| Capa | Archivo | Qué prueba |
|---|---|---|
| domain | `src/domain/entities/renewal-request.entity.spec.ts` (nuevo) | `esSolicitudViva` para los 5 estados; `claveAnexo25` |
| domain | `workspace-stage-state.vo.spec.ts`, `features/protocols/domain/workspace-stage-state.spec.ts` | D3 (§6) |
| application | `obtener-solicitud-renovacion.use-case.spec.ts`, `solicitar-renovacion.use-case.spec.ts`, `detectar-renovacion-viva.use-case.spec.ts` (nuevos) | Orden de D7, que no llama al backend con un archivo inválido, la clave fija, el progreso, que el error de un paso corta los siguientes; D5 (d) |
| infrastructure | `renewal-request.mapper.spec.ts`, `renewal-request-api.adapter.spec.ts` (nuevos) | Contrato del `GET` con `null` y con solicitud; URL y cuerpo exacto del `POST` (`{ archivoClave }`, sin más claves) con `HttpTestingController` |
| presentation | `renewal-stage.page.spec.ts` (nuevo) | Criterios F07-07 a F07-13 |
| presentation | `protocol-workspace.component.spec.ts`, `stage-bar.component.spec.ts` | F07-01 a F07-06 |
| rutas | `route-roles.spec.ts`, `workspace-routes.spec.ts` | D10 y la ruta `renewal` con su componente nuevo |

## 6. Mutaciones previstas

| # | Mutación (reproduce el código anterior o la regla quitada) |
|---|---|
| M1 | Devolver `UNAVAILABLE_STAGE_CODES = ['RENOVACION']` |
| M2 | Quitar la excepción de `isStageNotReached` (RENOVACION `PENDIENTE` bloqueada con SEGUIMIENTO actual) |
| M3 | Excepción para cualquier etapa actual (RENOVACION abrible desde RECEPCION) |
| M4 | D5 sin condición: pedir el `GET` también con `stage` no nulo |
| M5 | D5 con cualquier solicitud (`APROBADA`/`RECHAZADA` muestran la acción) |
| M6 | Formulario con solicitud viva |
| M7 | Formulario para `SECRETARIA` |
| M8 | `POST` con la clave de otro protocolo o con propiedades extra |
| M9 | Saltar `validarArchivoInforme` |
| M10 | Tras `201`, no volver a pedir el `GET` |
| M11 | Sin `VENCIDO_SIN_RENOVACION` en el catálogo («Estado no reconocido») |

## 7. Pantallas a verificar tras el PR

- Espacio de un protocolo en SEGUIMIENTO: barra con «Renovación» enlazada.
- Espacio de un protocolo en EVALUACION: «Renovación» pendiente con aviso.
- Espacio de un protocolo `RECHAZADO`: «Renovación» no aplica.
- `detalle-protocolo` (`investigador/protocolo-legacy/:id`): el botón lleva al espacio.
