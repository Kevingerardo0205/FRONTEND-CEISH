# F04 · Convocatoria y sesión — plan de construcción

**Versión:** 0.4 · **Fecha:** 24/12/2026
**Referencia:** `spec-ui.md` v0.4, `tasks.md` F04-T01, F04-T02, F04-T03 y F04-T04.
**Historial:** 0.1 (15/12/2026) F04-T01 · 0.2 (16/12/2026) §3 F04-T02 (F04b) · 0.3 (17/12/2026)
§4 F04-T03 (pronunciamiento del pleno y fechas en hora de Ecuador) · 0.4 (24/12/2026) §5 F04-T04
(solicitudes de renovación en la convocatoria).

---

## 1. Capas y archivos (F04-T01: informes en la convocatoria)

No se crean archivos de código: se extienden las piezas compartidas de reuniones. La pantalla
llama al port directamente, como el resto de pantallas de la Secretaría.

| Capa | Archivo | Cambio |
|---|---|---|
| domain | `src/domain/entities/meeting.entity.ts` | `TipoHito` (D6), `PendingFollowUpReport`, `OmittedInformeReviewer`; `MeetingProtocol` + `itemTipo`, `informeEntregadoId`, `tipoHito`, `numeroSecuencia`; `CreateMeetingDto.followUpReportIds`; `CreatedMeeting.omittedInformeReviewers` e `informesSinRevisores`; `MeetingErrorCode` sin `SEGUIMIENTO_NO_DISPONIBLE` y con los 5 códigos nuevos |
| domain | `src/domain/ports/IMeetingRepositoryPort.ts` | `getPendingFollowUpReports()` |
| infrastructure | `src/infrastructure/api/endpoints.constant.ts` | `PENDING_FOLLOW_UP_REPORTS` |
| infrastructure | `src/infrastructure/mappers/meeting.mapper.ts` | `toPendingFollowUpReports`; ítems del detalle con los campos nuevos: si vienen se validan; si faltan (respuesta anterior a SG08b, como la captura real de `meeting-transport-envelope.spec.ts`) quedan en `null` — ajuste del 15/12/2026 hecho después del código; `toCreated` lee `omittedInformeReviewers` (lista) y `advertencias` (`INFORME_SIN_REVISORES`) |
| infrastructure | `src/infrastructure/adapters/meeting-api.adapter.ts` | `getPendingFollowUpReports()`; `create()` envía `followUpReportIds`; `KNOWN_CODES` con los códigos nuevos |
| presentation | `calls-management.page.ts` | sección 3 de informes, validación de envío, vista previa, aviso ámbar, detalle en Secciones II y III, recarga de ambas listas |

## 2. Pruebas

Se extienden las specs existentes: `meeting.mapper.spec.ts`, `meeting-api.adapter.spec.ts`,
`meeting-contract.spec.ts`, `calls-management.page.spec.ts`.

## 3. Capas y archivos (F04-T02 «F04b»: contadores de informes y resumen de revisiones)

Sin archivos nuevos de código.

| Capa | Archivo | Cambio |
|---|---|---|
| domain | `src/domain/entities/meeting.entity.ts` | `RevisionesResumen`; `Meeting.informesCount`; `MeetingProtocol.revisionesResumen`; `NextMeeting.informesATratar` |
| infrastructure | `src/infrastructure/mappers/meeting.mapper.ts` | `toMeeting`: `informesCount` ausente → 0 (D9); `toMeetingProtocol`: `revisionesResumen` ausente → `null`, si viene se valida; `toNextMeeting`: `informesATratar` (null o ausente → 0, F01 v0.6) |
| presentation | `calls-management.page.ts` | columna «Expedientes» con dos `count-pill` (D8); columna «Revisiones» de la Sección III (D10) |
| presentation | `proxima-reunion-card.component.ts` (F01) | línea «N protocolos · M informes de seguimiento» |
| pruebas | `meeting.mapper.spec.ts`, `meeting-contract.spec.ts`, `meeting-api.adapter.spec.ts`, `meeting-transport-envelope.spec.ts` (D11), `calls-management.page.spec.ts`, `proxima-reunion-card.component.spec.ts` | casos nuevos y fixtures con los campos de SG08e |

## 4. Capas y archivos (F04-T03: pronunciamiento del pleno y hora de Ecuador)

Sin archivos nuevos de código. Se reutilizan `DialogComponent` y `StatusChipComponent`
(`shared/ui`), `fechaHoraEcuador` (`shared/utils/fecha-ecuador.util.ts`) y
`AuthFacade.hasPermission` (como `resolution-generator.page.ts`).

| Capa | Archivo | Cambio |
|---|---|---|
| domain | `src/domain/entities/meeting.entity.ts` | `PronunciamientoPleno` y `PRONUNCIAMIENTOS_PLENO`; `MeetingProtocol` + `convocatoriaProtocoloId`, `pronunciamiento`, `fechaPronunciamiento`, `observacionesPleno`; `RegistrarPronunciamientoDto` |
| domain | `src/domain/ports/IMeetingRepositoryPort.ts` | `registrarPronunciamiento(convocatoriaId, convocatoriaProtocoloId, dto)` |
| infrastructure | `src/infrastructure/api/endpoints.constant.ts` | `FOLLOW_UP.PRONUNCIAMIENTO(convocatoriaId, convocatoriaProtocoloId)` |
| infrastructure | `src/infrastructure/mappers/meeting.mapper.ts` | `toMeetingProtocol`: los cuatro campos; ausentes → `null`, si vienen se validan (`pronunciamiento` fuera de los tres valores → `MeetingContractError`) |
| infrastructure | `src/infrastructure/adapters/meeting-api.adapter.ts` | `registrarPronunciamiento()`: `PATCH` con `{ pronunciamiento, observaciones? }`; `normalizeMeetingError` lee el 409 que deja el `ErrorInterceptor` (`{ status, message }`) |
| presentation | `calls-management.page.ts` | columna «Pronunciamiento» de la Sección III (D12–D16); `fechaHoraEcuador` en la lista y el detalle (D17) |
| presentation | `src/features/evaluations/presentation/pages/follow-up-reports/follow-up-reports.page.ts` (F12) | `fechaEntregaRevision` con `fechaHoraEcuador` |
| domain + infrastructure + presentation | F06: `agenda-protocolo.entity.ts`, `follow-up.mapper.ts`, `follow-up-stage.page.ts` | `InformeHito.observacionesPleno` (ausente → `null`) y su texto en el recuadro ámbar del hito `OBSERVADO` (F06 spec-ui v0.3) |
| pruebas | `meeting.mapper.spec.ts`, `meeting-api.adapter.spec.ts`, `calls-management.page.spec.ts`, `follow-up.mapper.spec.ts`, `follow-up-stage.page.spec.ts`, `follow-up-reports.page.spec.ts` | casos nuevos y fixtures con los campos de SG09c |

## 5. Capas y archivos (F04-T04: solicitudes de renovación en la convocatoria)

Sin archivos nuevos de código. La página sigue llamando al port directamente (§1). Se reutilizan el
patrón de casillas de los informes y `fechaCalendario` (`shared/utils/fecha-ecuador.util.ts`).

| Capa | Archivo | Cambio |
|---|---|---|
| domain | `src/domain/entities/meeting.entity.ts` | `MeetingItemTipo` y `MEETING_ITEM_TIPOS` + `SOLICITUD_RENOVACION` (D23); `MeetingProtocol.solicitudRenovacionId`; `PendingRenewalRequest` y su estado (`SOLICITADA`, `APLAZADA`); `CreateMeetingDto.renewalRequestIds`; `MeetingErrorCode` + los 5 códigos de spec-ui §6.5 |
| domain | `src/domain/ports/IMeetingRepositoryPort.ts` | `getPendingRenewalRequests()` |
| infrastructure | `src/infrastructure/api/endpoints.constant.ts` | `MEETINGS.PENDING_RENEWAL_REQUESTS` |
| infrastructure | `src/infrastructure/mappers/meeting.mapper.ts` | `itemTipo` acepta `SOLICITUD_RENOVACION`; `solicitudRenovacionId` ausente → `null`, si viene se valida; `toPendingRenewalRequests` (`estado` fuera de los dos valores → `MeetingContractError`) |
| infrastructure | `src/infrastructure/adapters/meeting-api.adapter.ts` | `getPendingRenewalRequests()`; `create()` copia `renewalRequestIds` (arma el cuerpo campo por campo); `KNOWN_CODES` + los 5 códigos |
| presentation | `calls-management.page.ts` | sección 4, vista previa, `hasAgendaItems`, envío, limpieza y recarga (D18); `ERROR_TEXT` y `describeMeetingError` (D19, §6.5); `detailProtocols` por `PROTOCOLO` o `null` (D23); Sección III con dos tablas (D20) |
| pruebas | `meeting.mapper.spec.ts`, `meeting-api.adapter.spec.ts`, `meeting-contract.spec.ts`, `calls-management.page.spec.ts` y los dobles de `IMeetingRepositoryPort` que exija el compilador | casos nuevos; se ajustan los textos de «al menos un…» |
