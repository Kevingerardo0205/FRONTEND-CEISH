# F04 · Convocatoria y sesión — tareas

**Versión:** 0.4 · **Fecha:** 24/12/2026
**Referencia:** `spec-ui.md` v0.4, `plan.md` v0.4.

---

## §1 Tareas activas

### F04-T04 · Solicitudes de renovación en la creación y el detalle de la convocatoria

**Capa:** domain → infrastructure → presentation (sin archivos nuevos de código).
**Rama:** `feat/F04-T04-renovacion-convocatoria`
**Backend:** TSK-016-SG14b, en `dev` (spec-003 v1.7.57, RF-16.2, decisiones 134 a 137).
**Estado:** implementada en `e7d5791` (pendiente de revisión y merge). Resultados en §2.

**Alcance:**
1. **Corrección del tipo cerrado `MeetingItemTipo` (D23).** `MeetingItemTipo`, `MEETING_ITEM_TIPOS` y
   el mapper admiten `SOLICITUD_RENOVACION` (hoy lanza `MeetingContractError` y el detalle no se
   abre), y `detailProtocols` deja de tratar como protocolo todo lo que no es informe.
2. **Creación (D18).** `GET …/pending-renewal-requests`, sección «4. Solicitudes de renovación»,
   vista previa, botón habilitado con cualquiera de los tres tipos y envío en `renewalRequestIds`.
3. **Errores (D19, spec-ui §6.5).** Los 5 códigos nuevos; `SESION_POSTERIOR_AL_VENCIMIENTO` con el
   texto de la API, sin el código delante, y sin validación de la fecha en el frontend.
4. **Detalle (D20, ajusta D5).** Sección III con dos tablas, cada una solo si tiene filas.

**Fuera de alcance:** pronunciamiento del pleno sobre la renovación (D21, EP10); conteo de
renovaciones en la lista y la tarjeta (D22, §3); prórroga de vencimiento; pantallas de solicitud del
investigador.

**Archivos a editar:** los de `plan.md` §5.

**Pruebas nuevas (mínimo):** mapper: ítem `SOLICITUD_RENOVACION` leído con `solicitudRenovacionId`,
ausente → `null`, `itemTipo` desconocido → `MeetingContractError`, pendientes mapeadas y `estado`
desconocido → error; adapter: ruta del `GET`, `create()` envía `renewalRequestIds` y lo omite si no
viene, los 5 códigos tipados; página: filas con estado y «Vence» sin correr el día, lista vacía,
contador, envío solo con renovaciones, `renewalRequestIds` separado de `followUpReportIds`, limpieza
y recarga; sesión posterior al vencimiento **sí** se envía y el 409 sale sin el código; detalle con los
tres tipos (cada uno solo en su tabla), solo con renovaciones y sin ninguno de los dos (sin
Sección III); ítem con `itemTipo` `null` en la Sección II.

**Mutaciones:** `MEETING_ITEM_TIPOS` sin `SOLICITUD_RENOVACION` (código anterior); `detailProtocols`
con `!== 'INFORME_SEGUIMIENTO'` (código anterior); `create()` sin copiar `renewalRequestIds`;
`hasAgendaItems` sin contar renovaciones; Sección III solo si hay informes (D5 anterior);
`SESION_POSTERIOR_AL_VENCIMIENTO` con texto propio delante; «Vence» con
`fechaVencimientoAprobacion` en lugar de la efectiva; «Vence» con `DatePipe`.

**Criterio de terminado:** `tsc --noEmit` (app y spec) sin errores; `ng test` 0 fallos (línea base del
Paso 0: 2169) más las pruebas nuevas; `npx eslint` sin errores en los archivos tocados; build prod
exitoso; cada mutación detectada o anotada como «no detectable» con su razón. Dos rondas.

### F04-T03 · Pronunciamiento del pleno sobre los informes de seguimiento

**Capa:** domain → infrastructure → presentation (sin archivos nuevos de código).
**Rama:** `feat/pronunciamiento-informe-seguimiento`
**Backend:** TSK-016-SG09, SG09b y SG09c (spec-003 v1.7.44 a v1.7.46, RF-15.3, decisiones 73 a 85).
**Estado:** implementada en `654f728` (pendiente de revisión y merge). Resultados en §2.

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

### F04-T04 · Totales (24/12/2026, dos rondas)

| Verificación | Ronda 1 | Ronda 2 |
|---|---|---|
| `npx tsc -p tsconfig.app.json --noEmit` | 0 errores | 0 errores |
| `npx tsc -p tsconfig.spec.json --noEmit` | 0 errores | 0 errores |
| `npx ng test --watch=false --browsers=ChromeHeadless` en dos mitades (`src/features` y el resto) | 1492 + 696 = 2188 SUCCESS | 1492 + 696 = 2188 SUCCESS |
| `npx eslint --no-warn-ignored <10 archivos .ts tocados>` | 0 errores, 0 avisos | 0 errores, 0 avisos |
| `npx ng build --configuration production` | exitoso | exitoso (en una copia de `src`) |

Línea base (Paso 0): `TOTAL: 2169 SUCCESS` → +19 pruebas.

### F04-T04 · Mutaciones

Corridas sobre las 4 specs de reuniones (147 pruebas) en copias aisladas de `src`: el árbol del repo no
se modificó y al terminar `diff -rq` no dio diferencias. CMP = CallsManagementPage «solicitudes de
renovación (F04-T04)».

| # | Mutación | Pruebas que fallan (nombre medido) | Tests |
|---|---|---|---|
| M1 | `MEETING_ITEM_TIPOS` sin `SOLICITUD_RENOVACION` (código anterior) | MeetingMapper toDetail «ítem SOLICITUD_RENOVACION … el detalle se lee con itemTipo y solicitudRenovacionId»; «… solicitudRenovacionId ausente → null; con otro tipo → MeetingContractError» | 2 FAILED, 145 SUCCESS |
| M2 | `detailProtocols` con `!== 'INFORME_SEGUIMIENTO'` (código anterior) | CMP «… cada tipo aparece solo en su tabla; `itemTipo` null va a la Sección II» | 1 FAILED, 146 SUCCESS |
| M3 | `create()` no copia `renewalRequestIds` | MeetingApiAdapter «create() envía renewalRequestIds separado de followUpReportIds (F04-T04)» | 1 FAILED, 146 SUCCESS |
| M4 | `hasAgendaItems` no cuenta renovaciones | CMP «solo con renovaciones habilita el envío…»; «tras crear limpia la selección…»; «sesión posterior al vencimiento…»; «los otros errores de renovación…» | 4 FAILED, 143 SUCCESS |
| M5 | Sección III solo si hay informes (D5 anterior) | CMP «… solo con renovaciones: hay Sección III, sin tabla de informes ni pronunciamiento» | 1 FAILED, 146 SUCCESS |
| M6 | `SESION_POSTERIOR_AL_VENCIMIENTO` sin caso propio (texto propio y «Detalle:» delante) | CMP «sesión posterior al vencimiento: se envía sin aviso y el 409 sale con el texto de la API, sin el código (D19)» | 1 FAILED, 146 SUCCESS |
| M7 | «Vence» con `fechaVencimientoAprobacion` | CMP «lista cada solicitud con código, título, estado, vencimiento efectivo e investigador» | 1 FAILED, 146 SUCCESS |
| M8 | «Vence» con `DatePipe` | no detectable: Angular interpreta `YYYY-MM-DD` como fecha local y el resultado es el mismo | 147 SUCCESS |
| M9 | «Vence» con `fechaEcuador` (agregada: es el error real de correr un día) | CMP «lista cada solicitud con código, título, estado, vencimiento efectivo e investigador» | 1 FAILED, 146 SUCCESS |
| M10 | el 409 conserva el prefijo del código (agregada) | la misma prueba de M6 | 1 FAILED, 146 SUCCESS |

### F04-T04 · Notas

- M1–M5 y M7–M9 se corrieron antes de quitar el prefijo del 409; ese cambio solo tocó
  `describeMeetingError` y su prueba. M6 y M10 y las dos rondas se corrieron con el código final.
- Decisión de la usuaria del 24/12/2026, posterior al spec: el 409 va sin el código delante. D19 y §6.5
  se actualizaron después del código, igual que la nota sobre `DatePipe` de spec-ui §5.1 (por M8).
- No se probó en el navegador contra el backend en ejecución: NO EJECUTADO.

### F04-T03 · Totales (17/12/2026, dos rondas)

| Verificación | Ronda 1 | Ronda 2 |
|---|---|---|
| `npx tsc -p tsconfig.app.json --noEmit` | 0 errores | 0 errores |
| `npx tsc -p tsconfig.spec.json --noEmit` | 0 errores | 0 errores |
| `npx ng test --watch=false --browsers=ChromeHeadless` | `TOTAL: 2140 SUCCESS` | `TOTAL: 2140 SUCCESS` |
| `npx eslint --no-warn-ignored <18 archivos .ts tocados>` (incluye la regla de capas) | 0 errores, 0 avisos | 0 errores, 0 avisos |
| `npx ng build --configuration production` | exitoso, 0 errores | exitoso, 0 errores |

Línea base (Paso 0, `dev` `0dfb28f`): `TOTAL: 2113 SUCCESS` → +27 pruebas; tsc app y spec 0 errores;
eslint de los mismos archivos sin salida; build exitoso. El build muestra 20 avisos, todos de
módulos de terceros que no son ESM (`canvg`/`core-js`, `jspdf`); en la línea base no se contaron.
Las dos rondas se repitieron después del ajuste de prettier (ver notas).

### F04-T03 · Mutaciones

Corridas sobre 12 specs (las 4 de reuniones de `src/infrastructure`, la de
`calls-management`, las 6 de `src/features/follow-up` y la de F12; 208 pruebas) con
`ng test --include=…`. Los nombres salen de
las líneas `… FAILED` de la salida. Cada mutación se revirtió editando y `git diff --stat` volvió a
`18 files changed, 919 insertions(+), 14 deletions(-)` (M1–M3), `920` (desde M4, por la prueba
endurecida) y `972` (M6, tras agregar la comprobación de zona).

| # | Mutación | Pruebas que fallan (nombre medido) | Tests |
|---|---|---|---|
| M1 | mapper: `convocatoriaProtocoloId: null` (no se lee) | MeetingMapper toDetail «pronunciamiento del pleno (F04-T03, TSK-016-SG09b/SG09c) lee convocatoriaProtocoloId, pronunciamiento, fechaPronunciamiento y observacionesPleno»; «… informe sin pronunciamiento: id leído y los tres campos en null»; «… convocatoriaProtocoloId con otro tipo → MeetingContractError»; CONTRATO «GET /meetings/:id: convocatoriaProtocoloId en cada ítem y el pronunciamiento en el informe (F04-T03, SG09b/SG09c)»; CONTRATO «GET /meetings/:id: protocolos en orden ASC, con nulos preservados» | 5 FAILED, 203 SUCCESS |
| M2 | formulario a quien no tiene el permiso (`canRegisterPronunciamiento = computed(() => true)`) | CallsManagementPage «pronunciamiento del pleno (F04-T03) sin el permiso (Presidencia) no hay formulario: «Sin pronunciamiento»» | 1 FAILED, 207 SUCCESS |
| M3 | «Observado» sin observaciones permitido (`faltanObservaciones` siempre `false`) | CallsManagementPage «… «Observado» sin observaciones (o solo espacios) no se puede enviar» | 1 FAILED, 207 SUCCESS |
| M4 | envío sin confirmación (`onRegistrarPronunciamiento` llama a `onConfirmarPronunciamiento`) | CallsManagementPage «… pide confirmación antes del PATCH y, al confirmar, envía y recarga el detalle»; «… cancelar el diálogo no envía nada» | 2 FAILED, 206 SUCCESS |
| M5 | F06 sin `observacionesPleno` (se quita el `@if` del recuadro ámbar) | FollowUpStagePage «hito OBSERVADO: observaciones del pleno en el recuadro ámbar, nueva fecha límite y «Subir corrección» (F04-T03, D8)» | 1 FAILED, 207 SUCCESS |
| M6 | sin zona horaria: las 4 fechas con `DatePipe` `'dd/MM/yyyy, HH:mm'` (mismo formato, sin zona) | CallsManagementPage «fechas en hora de Ecuador (F04-T03, D17) lista: meetingDate en UTC del día siguiente sale con el día y la hora de Ecuador»; «… detalle: meetingDate y evalSubmissionDeadline en hora de Ecuador»; FollowUpReportsPage (F12) «fila entregada: fechaEntregaRevision en hora de Ecuador (F04-T03, D17)» | 3 FAILED, 205 SUCCESS |

### F04-T03 · Notas

- **M6 y la zona del equipo.** El navegador de las pruebas corre en la zona del equipo
  (`SA Pacific Standard Time`, UTC-5, igual que Ecuador). Con solo la comprobación por valor, M6
  no se detectó (`TOTAL: 56 SUCCESS` en las 2 specs de fechas); con `TZ=UTC` tampoco, porque
  Chrome en Windows no toma esa variable (`TOTAL: 56 SUCCESS`). Se agregó a las tres pruebas de
  fecha la comprobación que ya usa `fecha-ecuador.util.spec.ts`: espiar `Intl.DateTimeFormat` y
  exigir que cada instante del fixture se formatee con `timeZone: 'America/Guayaquil'`. En M6
  fallan solo esas comprobaciones (`Expected false to be true`); las de valor pasan en este equipo.
  En un equipo con otra zona fallarían también las de valor.
- **M4, primer intento:** la prueba «cancelar» no daba valor de retorno al spy de
  `registrarPronunciamiento`; con la mutación, `undefined.subscribe` dejó a Karma desconectado
  (`Executed 182 of 208 (2 FAILED) DISCONNECTED`). No se contó: se agregó
  `repo.registrarPronunciamiento.and.returnValue(of(undefined))` al `setup` y se repitió.
- M1–M5 se midieron antes de agregar la comprobación de zona y antes del ajuste de prettier; ni una
  ni otro cambian la lógica de lo que esas mutaciones rompen.
- **Prettier** (`--check --end-of-line auto`, por `core.autocrlf=true`): 6 archivos que en `dev`
  cumplían y con esta tarea no (`follow-up.mapper.spec.ts`, `calls-management.page.ts` y su spec,
  `meeting-api.adapter.ts`, `meeting-contract.spec.ts`, `meeting.mapper.ts`) se formatearon solo a
  ellos (+18 líneas, solo saltos). Los otros 5 con aviso ya lo tenían en `dev` y no se formatearon:
  `follow-up-reports.page.ts` y su spec, `follow-up.mapper.ts`, `follow-up-stage.page.ts` y su spec.
- **D13 es más estricta que el backend:** spec-003 RF-15.3 acepta observaciones opcionales en los
  tres casos; la obligación con «Observado» es de pantalla (decisión de la usuaria).
- **`DatePipe` con `'America/Guayaquil'` no sirve** (spec-ui D17): Angular solo acepta desfases y con
  un nombre IANA vuelve a la zona del navegador. Afecta a `resolution-stage.page.ts` (deuda en §3).
- El `ErrorInterceptor` entrega el 409 como `{ type, status, message }`, que antes
  `normalizeMeetingError` convertía en «[object Object]»; ahora se lee como `MeetingApiError` con
  `status = 409` (prueba «lee el 409 que deja el ErrorInterceptor»).
- Prueba de humo en el navegador contra el backend local: NO EJECUTADA.
- El spec-ui se actualizó antes del código (commit de docs `bd21fdb`).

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
| (F04-T04, D22) La lista de convocatorias y la tarjeta de próxima reunión no cuentan solicitudes de renovación: el backend solo envía `protocolCount`/`informesCount` y `protocolosATratar`/`informesATratar`. | Primero, tarea de backend que agregue el conteo; después, F04 (columna «Expedientes») y F01 (tarjeta). |
| (F04-T04, D21) EP10 (`specs/F11-vista-por-rol/tasks.md`) describe hoy solo las pantallas con éxito falso; no nombra el pronunciamiento del pleno sobre la renovación. | Agregarlo al alcance de EP10, o darle tarea propia, cuando se aborde. |
| Fechas con hora sin zona fija fuera del alcance de F04-T03 (decisión D6 de la usuaria del 17/12/2026: no se tocan). Búsqueda del 17/12/2026: `rg "\| date:? ?'[^']*(HH\|hh\|short\|medium)" src --glob "*.ts"`. Pantallas con un instante y `DatePipe` sin zona: `ai-assistant-admin.page.ts:97` (`petUpdatedAt`), `amendment-list.page.ts:261` (`submittedAt`), `audit-logs.page.ts:131` (`timestamp`), `protocol-trail.page.ts:65` (`event.date`), `audit-feed.component.ts:59` (`timestamp`), `detalle-protocolo.page.ts:168` (`event.fecha`), `notifications-center.page.ts:77` y `:104` (`createdAt`), `protocol-validation-detail.page.ts:141` (`submissionDate`), `protocol-detail-tab.component.ts:197` y `:268`, `resolution-generator.page.ts:70` (`submissionDate`), `protocol-detail.page.ts:52` (`submissionDate`, solo fecha). Además, `resolution-stage.page.ts:166` y `:301` pasan `'America/Guayaquil'` al `DatePipe`, que Angular ignora en silencio (solo acepta desfases como `-0500`; ver spec-ui D17), y `calls-management.page.ts` `nextSessionLabel` usa `toLocaleDateString` sin zona. La búsqueda da más pantallas que las 7 del Paso 0 de la usuaria; no se pudo cotejar cuáles eran esas 7. | Tarea aparte: `fechaHoraEcuador`/`fechaEcuador` en cada una, con prueba de un instante UTC de otro día u hora. |
| ~~`TipoHito` duplicado: `src/domain/entities/meeting.entity.ts` y `src/features/follow-up/domain/value-objects/tipo-hito.vo.ts` (también la etiqueta: `labelTipoHito`).~~ | **Cerrada por F12-T01** (16/12/2026): `TipoHito`, `TIPOS_HITO` y `labelTipoHito` viven en `src/domain/value-objects/tipo-hito.vo.ts`; `meeting.entity.ts` y F06 los importan de allí (`specs/F12-seguimiento-evaluador/plan.md` §1). |
