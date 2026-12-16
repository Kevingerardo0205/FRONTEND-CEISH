# F04 · Convocatoria y sesión — plan de construcción

**Versión:** 0.2 · **Fecha:** 16/12/2026
**Referencia:** `spec-ui.md` v0.2, `tasks.md` F04-T01 y F04-T02.
**Historial:** 0.1 (15/12/2026) F04-T01 · 0.2 (16/12/2026) §3 F04-T02 (F04b).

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
