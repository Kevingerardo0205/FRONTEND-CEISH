# F04 · Convocatoria y sesión — tareas

**Versión:** 0.3 · **Fecha:** 17/12/2026
**Referencia:** `spec-ui.md` v0.3, `plan.md` v0.3.

---

## §1 Tareas activas

### F04-T03 · Pronunciamiento del pleno sobre los informes de seguimiento

**Capa:** domain → infrastructure → presentation (sin archivos nuevos de código).
**Rama:** `feat/pronunciamiento-informe-seguimiento`
**Backend:** TSK-016-SG09, SG09b y SG09c (spec-003 v1.7.44 a v1.7.46, RF-15.3, decisiones 73 a 85).
**Estado:** en curso.

**Alcance:** formulario de pronunciamiento por informe de la Sección III con permiso
`PLENO_RESULTADO_REGISTRAR` (D12), observaciones obligatorias en «Observado» (D13), diálogo de
confirmación (D14), `PATCH` por el port y el adapter con 409 en la fila y recarga (D15), chip del
informe pronunciado (D16), fechas de la convocatoria y de F12 (`fechaEntregaRevision`) en hora de
Ecuador (D17) y `observacionesPleno` en el recuadro ámbar de F06 (F06 spec-ui v0.3).

**Archivos a editar:** los de `plan.md` §4.

**Pruebas nuevas (mínimo):** el mapper lee `convocatoriaProtocoloId`, `pronunciamiento`,
`fechaPronunciamiento` y `observacionesPleno`; formulario visible solo sin pronunciamiento y con el
permiso; «Observado» sin observaciones no envía; confirmación antes del `PATCH`; 409 muestra el
mensaje y recarga; informe pronunciado muestra el chip; F06 muestra las observaciones en el hito
`OBSERVADO` (y la nueva fecha límite y el botón «Subir corrección»); las fechas de F12 y de la
convocatoria salen en hora de Ecuador (fixture en UTC con día u hora distintos).

**Mutaciones:** no mapear `convocatoriaProtocoloId`; mostrar el formulario a quien no tiene el
permiso; permitir «Observado» sin observaciones; enviar sin confirmación; no mostrar
`observacionesPleno` en F06; quitar la zona horaria.

**Criterio de terminado:** `tsc --noEmit` (app y spec) sin errores; `ng test` 0 fallos; `npx eslint`
sin errores en los archivos tocados; build prod exitoso; las 6 mutaciones detectadas. Dos rondas.

### F04-T02 (F04b) · Contadores de informes y resumen de revisiones

**Capa:** domain → infrastructure → presentation (sin archivos nuevos de código).
**Rama:** `feat/F04b-contadores-informes`
**Backend:** TSK-016-SG08e (spec-003 v1.7.39, decisiones 63 y 64).
**Estado:** implementada en `032641c` (pendiente de revisión y merge). Resultados en §2.

**Alcance:** `informesCount` en la lista y el detalle (columna «Expedientes» con dos cifras, D8;
ausente → 0, D9); `revisionesResumen` en los ítems de informe (columna «Revisiones» de la
Sección III, D10); `informesATratar` en la tarjeta de próxima reunión (F01 spec-ui v0.6);
payloads anonimizados en `meeting-transport-envelope.spec.ts` (D11), que cierra la anonimización
pendiente de las capturas.

**Archivos a editar:** los de `plan.md` §3.

**Pruebas nuevas (mínimo):** mapper: `informesCount`, `informesCount` ausente → 0,
`revisionesResumen` mapeado, `null` en PROTOCOLO, ausente → `null`; contrato: `informesCount` en
la lista y `revisionesResumen` en el detalle; página: resumen en la Sección III, «—» con `null`,
columna oculta cuando todo es `null`, «Expedientes» con dos cifras; tarjeta con informes y sin
informes; ningún nombre real en las capturas.

**Mutaciones:** quitar `informesCount` de `toMeeting`; `revisionesResumen` siempre `null`; omitir
`entregadas`; la tarjeta ignora `informesATratar`; la columna «Revisiones» visible con todo `null`;
sumar protocolos e informes en una sola cifra.

**Criterio de terminado:** `tsc --noEmit` (app y spec) sin errores; `ng test` 0 fallos; `npx eslint`
sin errores en los archivos tocados; build prod exitoso; las 6 mutaciones detectadas. Dos rondas.

### F04-T01 · Informes de seguimiento en la creación y el detalle de la convocatoria

**Capa:** domain → infrastructure → presentation (sin archivos nuevos de código).
**Rama:** `feat/F04-convocatoria-informes`
**Estado:** implementada en `d1505c3` (pendiente de revisión y merge).

**Archivos editados:**
- `src/domain/entities/meeting.entity.ts`
- `src/domain/ports/IMeetingRepositoryPort.ts`
- `src/infrastructure/api/endpoints.constant.ts`
- `src/infrastructure/mappers/meeting.mapper.ts` (+ spec)
- `src/infrastructure/adapters/meeting-api.adapter.ts` (+ spec)
- `src/infrastructure/adapters/meeting-contract.spec.ts`
- `src/infrastructure/adapters/meeting-transport-envelope.spec.ts` (solo la expectativa del `create()` sintético)
- `src/features/resolutions/presentation/pages/calls-management/calls-management.page.ts` (+ spec)

**Criterio de terminado:**
- `tsc --noEmit` (app y spec) sin errores.
- `ng test` ≥ 1975 (línea base) + pruebas nuevas, 0 fallos.
- `npx eslint` sin errores en los archivos tocados.
- Build prod exitoso.
- 7 mutaciones verificadas (M1–M5 del Paso 0 y M6–M7 pedidas por la usuaria).

---

## §2 Resultados

### F04-T02 (F04b) · Totales (16/12/2026, dos rondas)

| Verificación | Ronda 1 | Ronda 2 |
|---|---|---|
| `npx tsc -p tsconfig.app.json --noEmit` | 0 errores | 0 errores |
| `npx tsc -p tsconfig.spec.json --noEmit` | 0 errores | 0 errores |
| `npx ng test --watch=false --browsers=ChromeHeadless` | `TOTAL: 2027 SUCCESS` | `TOTAL: 2027 SUCCESS` |
| `npx eslint --no-warn-ignored <12 archivos .ts tocados>` | 0 errores | 0 errores |
| `npx ng build --configuration production` | exitoso | exitoso |

F04-T01 cerró en 2002 SUCCESS; la línea base de esta rama no se volvió a medir en esta sesión. El build solo muestra los 19 avisos de terceros
no ESM (`canvg`/`core-js`, `jspdf`, `jspdf-autotable`) que ya existían.

### F04-T02 (F04b) · Mutaciones

Corridas sobre las 8 specs tocadas (171 pruebas) con `ng test`. Los nombres salen de las líneas
`… FAILED` de la salida. Cada mutación se revirtió editando; `git diff --stat` volvió cada vez a
`12 files changed, 393 insertions(+), 26 deletions(-)`.

| # | Mutación | Pruebas que fallan (nombre medido) | Tests |
|---|---|---|---|
| M1 | mapper: `informesCount` no se lee (`undefined as unknown as number`) | CONTRATO «GET /meetings: contrato incluye informesCount junto a protocolCount (F04b, TSK-016-SG08e)»; «GET /meetings: no introduce defaults en place/status/academicYear»; MeetingApiAdapter «list() envía page/limit/status como query params y desenvuelve data/meta»; doble envoltorio «getById() [C, forma SG08e]: protocolo e informe, informesCount y revisionesResumen»; doble envoltorio «list() [A, forma SG08e]: items con protocolCount e informesCount, paginación y place null»; MeetingMapper toDetail «revisionesResumen mapeado en INFORME_SEGUIMIENTO (F04b, TSK-016-SG08e)»; toPaginated «desenvuelve data/meta y mapea cada reunión 1:1»; «informesCount ausente (respuesta anterior a SG08e) → 0 (F04b, D9)»; «informesCount con otro tipo → MeetingContractError (F04b)»; «mapea informesCount (F04b, TSK-016-SG08e)» | 10 FAILED, 161 SUCCESS |
| M2 | mapper: `revisionesResumen: null` siempre | CONTRATO «GET /meetings/:id: revisionesResumen con datos en el informe y null en los protocolos (F04b)»; doble envoltorio «getById() [C, forma SG08e]…»; toDetail «revisionesResumen mapeado en INFORME_SEGUIMIENTO…»; toDetail «revisionesResumen sin entregadas → MeetingContractError en la ruta del campo (F04b)» | 4 FAILED, 167 SUCCESS |
| M3 | mapper: `entregadas` no se valida | las mismas 4 pruebas que M2 | 4 FAILED, 167 SUCCESS |
| M4 | la tarjeta ignora `informesATratar` (`const m = 0`) | ProximaReunionCardComponent «tarjeta con informes en singular: «1 protocolo · 1 informe de seguimiento» (F04b)»; «tarjeta con informes: «N protocolos · M informes de seguimiento» (F04b, F01 v0.6)» | 2 FAILED, 169 SUCCESS |
| M5 | la columna Revisiones se ve aunque todos los resúmenes sean `null` (`detailReports().length > 0`) | CallsManagementPage «Sección III: la columna Revisiones no aparece cuando todos los resúmenes son null» | 1 FAILED, 170 SUCCESS |
| M6 | protocolos e informes sumados en una sola cifra | «Expedientes: dos cifras separadas «3 protocolos» y «2 informes», sin sumarlas»; «Expedientes: singular «1 protocolo» y «1 informe»; 0 informes también se muestra» | 2 FAILED, 169 SUCCESS |

### F04-T02 (F04b) · Notas

- Se anonimizó la captura real de `meeting-transport-envelope.spec.ts` (D11): los dos nombres
  de investigador anteriores se reemplazaron por «Investigador Prueba» e «Investigadora Prueba».
  Grep de los nombres anteriores en `src/` y `specs/` = 0.
- Prettier (`--check --end-of-line auto`, por `core.autocrlf=true`): se partieron las líneas
  largas de F04b que marcaba. Las advertencias que quedan en los 3 specs de `pendientes` ya
  estaban en `dev` (mismo número de líneas); no se formatearon. Por esos saltos de línea el diff
  final quedó en `405 insertions(+), 26 deletions(-)`.
- Las mutaciones se midieron antes del ajuste de prettier, que no cambia la lógica.

### F04-T01 · Totales (15/12/2026, dos rondas)

| Verificación | Ronda 1 | Ronda 2 |
|---|---|---|
| `npx tsc -p tsconfig.app.json --noEmit` | 0 errores | 0 errores |
| `npx tsc -p tsconfig.spec.json --noEmit` | 0 errores | 0 errores |
| `npm test -- --watch=false --browsers=ChromeHeadless` | `TOTAL: 2002 SUCCESS` | `TOTAL: 2002 SUCCESS` |
| `npx eslint --no-warn-ignored <11 archivos .ts tocados>` | 0 errores | 0 errores |
| `npx ng build --configuration production` | exitoso | exitoso |

Línea base (Paso 0): 1975 SUCCESS → +27 pruebas. El build solo muestra los avisos de terceros
(`canvg` / `core-js` no ESM) que ya existían.

### F04-T01 · Mutaciones

Corridas sobre las 5 specs de reuniones (113 pruebas) con
`npx ng test --watch=false --browsers=ChromeHeadless --include=…`. Los nombres salen de las líneas
`… FAILED` de la salida completa. Cada mutación se revirtió editando; `git diff --stat` volvió a
`11 files changed, 1117 insertions(+), 42 deletions(-)` (y a `1126/43` tras endurecer la prueba
del adaptador durante M6).

| # | Mutación | Pruebas que fallan (nombre medido) | Tests |
|---|---|---|---|
| M1 | `create()` no copia `followUpReportIds` al cuerpo | `MeetingApiAdapter create() envía followUpReportIds junto a protocolVersionIds` | 1 FAILED, 112 SUCCESS |
| M2 | `toCreated` no lee `omittedInformeReviewers` (siempre `[]`) | `MeetingMapper toCreated (POST /meetings) lee omittedInformeReviewers como lista y los informes sin revisores de advertencias (SG08c)` | 1 FAILED, 112 SUCCESS |
| M3 | `KNOWN_CODES` sin `INFORME_YA_AGENDADO` | `normalizeMeetingError reconoce los códigos de informes en el Error re-lanzado por el ErrorInterceptor`; `MeetingApiAdapter create() traduce 409 INFORME_YA_AGENDADO a MeetingApiError tipado` | 2 FAILED, 111 SUCCESS |
| M4 | Envío habilitado solo con protocolos (`selectedVersionIds().length > 0`, código anterior) | `CallsManagementPage informes de seguimiento (F04-T01) con revisores omitidos muestra el aviso ámbar dentro del banner de éxito`; `… tras crear recarga los protocolos pendientes y los informes pendientes`; `… muestra el error INFORME_YA_AGENDADO con su texto`; `… con solo informes habilita el envío y manda followUpReportIds sin protocolVersionIds` | 4 FAILED, 109 SUCCESS |
| M5 | Sección II sin filtrar por `itemTipo` | `CallsManagementPage informes de seguimiento (F04-T01) detalle mixto: el informe no aparece en la Sección II` | 1 FAILED, 112 SUCCESS |
| M6 | Mapper de `omittedInformeReviewers` con el tipo equivocado (número, sin leer la lista) | `MeetingApiAdapter create() envía followUpReportIds junto a protocolVersionIds`; `MeetingMapper toCreated (POST /meetings) lee omittedInformeReviewers como lista y los informes sin revisores de advertencias (SG08c)`; `… omittedInformeReviewers que no es lista (número) → MeetingContractError`; `… rechaza un omitido con reason fuera del contrato`; `… omittedInformeReviewers vacío → []` | 5 FAILED, 108 SUCCESS |
| M7 | Tras crear, recargar solo protocolos y no informes | `CallsManagementPage informes de seguimiento (F04-T01) tras crear recarga los protocolos pendientes y los informes pendientes` | 1 FAILED, 112 SUCCESS |

### F04-T01 · Notas

- M5: el Paso 0 preveía que fallara la prueba (13) de la Sección III; con esta mutación la
  Sección III sigue bien y la que falla es «detalle mixto».
- M6, primer intento: la prueba del adaptador se suscribía sin manejador de error; el error del
  mapper llegó a `afterAll` y Karma se desconectó sin línea `TOTAL`. No se contó como detección:
  se endureció la prueba (captura `next`/`error` y verifica `omittedInformeReviewers`) y se repitió.
- M7, primer intento: la reversión de M6 había fallado en una línea (sed), la corrida quedó
  contaminada y se descartó; se corrigió la línea editando y se repitió.
- Los campos de SG08b del detalle se aceptan ausentes (→ `null`) para no alterar la captura real
  anterior a SG08b de `meeting-transport-envelope.spec.ts`. Cambio de `plan.md`/`spec-ui.md`
  hecho después del código.

---

## §3 Deuda

| Deuda | Acción |
|---|---|
| Fechas con hora sin zona fija fuera del alcance de F04-T03 (decisión D6 de la usuaria del 17/12/2026: no se tocan). Búsqueda del 17/12/2026: `rg "\| date:? ?'[^']*(HH\|hh\|short\|medium)" src --glob "*.ts"`. Pantallas con un instante y `DatePipe` sin zona: `ai-assistant-admin.page.ts:97` (`petUpdatedAt`), `amendment-list.page.ts:261` (`submittedAt`), `audit-logs.page.ts:131` (`timestamp`), `protocol-trail.page.ts:65` (`event.date`), `audit-feed.component.ts:59` (`timestamp`), `detalle-protocolo.page.ts:168` (`event.fecha`), `notifications-center.page.ts:77` y `:104` (`createdAt`), `protocol-validation-detail.page.ts:141` (`submissionDate`), `protocol-detail-tab.component.ts:197` y `:268`, `resolution-generator.page.ts:70` (`submissionDate`), `protocol-detail.page.ts:52` (`submissionDate`, solo fecha). Además, `resolution-stage.page.ts:166` y `:301` pasan `'America/Guayaquil'` al `DatePipe`, que Angular ignora en silencio (solo acepta desfases como `-0500`; ver spec-ui D17), y `calls-management.page.ts` `nextSessionLabel` usa `toLocaleDateString` sin zona. La búsqueda da más pantallas que las 7 del Paso 0 de la usuaria; no se pudo cotejar cuáles eran esas 7. | Tarea aparte: `fechaHoraEcuador`/`fechaEcuador` en cada una, con prueba de un instante UTC de otro día u hora. |
| ~~`TipoHito` duplicado: `src/domain/entities/meeting.entity.ts` y `src/features/follow-up/domain/value-objects/tipo-hito.vo.ts` (también la etiqueta: `labelTipoHito`).~~ | **Cerrada por F12-T01** (16/12/2026): `TipoHito`, `TIPOS_HITO` y `labelTipoHito` viven en `src/domain/value-objects/tipo-hito.vo.ts`; `meeting.entity.ts` y F06 los importan de allí (`specs/F12-seguimiento-evaluador/plan.md` §1). |
