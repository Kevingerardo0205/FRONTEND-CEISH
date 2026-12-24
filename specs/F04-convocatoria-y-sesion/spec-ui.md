# F04 · Convocatoria y sesión — spec-ui

**Versión:** 0.4 · **Fecha:** 24/12/2026 · **Rama:** `feat/F04-T04-renovacion-convocatoria`
**Historial:**
- 0.4 (24/12/2026, F04-T04) solicitudes de renovación en la convocatoria (spec-003 v1.7.57, RF-16.2,
  decisiones 134 a 137; TSK-016-SG14b del backend). Decisiones de la usuaria del 24/12/2026 (D18–D22):
  (1) sección aparte «4. Solicitudes de renovación» en el formulario, enviada en `renewalRequestIds`;
  (2) el frontend no valida la fecha de la sesión contra el vencimiento y muestra el texto del
  409 del backend, sin el código delante; (3) la Sección III del detalle pasa a tener dos tablas (se ajusta D5); (4) el
  pronunciamiento del pleno sobre la renovación queda fuera; (5) la lista y la tarjeta siguen sin
  conteo de renovaciones. Incluye la corrección de `MeetingItemTipo` (D23): hoy el detalle de una
  convocatoria con una renovación no se abre.
- 0.3 (17/12/2026, F04-T03) pronunciamiento del pleno sobre los informes de la Sección III
  (spec-003 v1.7.44 a v1.7.46, RF-15.3; TSK-016-SG09, SG09b y SG09c del backend). Decisiones de la
  usuaria del 17/12/2026 (D12–D17): formulario por informe sin pronunciamiento solo con
  `PLENO_RESULTADO_REGISTRAR`, observaciones obligatorias en «Observado», diálogo de confirmación
  propio, `PATCH` por el port y el adapter de reuniones, chip del informe ya pronunciado y fechas
  con hora en America/Guayaquil (lista y detalle).
- 0.2 (16/12/2026, F04-T02 «F04b») contadores de informes y resumen de revisiones (TSK-016-SG08e
  del backend, spec-003 v1.7.39, decisiones 63 y 64). Decisiones de la usuaria del 16/12/2026 sobre
  el Paso 0 de F04b (D8–D11): columna «Expedientes» con dos cifras, `informesCount` ausente → 0,
  columna «Revisiones» en la Sección III solo si algún informe trae resumen, y las capturas de
  `meeting-transport-envelope.spec.ts` reemplazadas por payloads anonimizados.
- 0.1 (15/12/2026) primer borrador. Documenta el estado actual (creación de la convocatoria con
  protocolos, §4) y el nuevo (informes de seguimiento en la creación y Secciones II y III del
  detalle, §5). Decisiones de la usuaria del 15/12/2026 sobre el Paso 0 (D1–D7).
  Ajuste posterior al código (mismo día): en el detalle, los campos de SG08b ausentes se leen como
  `null` (respuestas anteriores a SG08b); `itemTipo` `null` va a la Sección II.

**Cubre:** spec-003 v1.5.x (convocatorias, orden del día) y spec-003 RF-15.2 (informes de
seguimiento en la convocatoria, TSK-016-SG08b/SG08c del backend); desde 0.2, spec-003 v1.7.39
RF-09.2 y RF-ALR.f.7 (conteos y `revisionesResumen`, TSK-016-SG08e); desde 0.3, spec-003 v1.7.46
RF-15.3 «Registro del pronunciamiento» (v1.7.44, decisiones 73 a 81), `convocatoriaProtocoloId`
(v1.7.45, decisión 84) y `pronunciamiento`, `fechaPronunciamiento`, `observacionesPleno` en el
detalle (v1.7.46, decisión 85); desde 0.4, spec-003 v1.7.57 RF-16.2 (agendar la solicitud de
renovación, decisiones 134 a 137).
**Depende de:** F00 (tokens, AppShell), F03 (asignación), F06 (los informes los sube el investigador).

---

## 1. Alcance y roles

La Secretaría (y la Presidencia) crean la convocatoria a Pleno eligiendo los protocolos validados
y, desde esta versión, los informes de seguimiento presentados. El detalle de la convocatoria
muestra ambos tipos de punto del orden del día.

**Ruta:** pantalla de convocatorias de la Secretaría
(`src/features/resolutions/presentation/pages/calls-management/calls-management.page.ts`).

Desde 0.3, la Secretaría registra en el detalle el pronunciamiento del pleno sobre cada informe de
la Sección III (§5.5). La Presidencia ve el mismo detalle sin el formulario.

Desde 0.4, el formulario permite agendar también solicitudes de renovación y el detalle las muestra
en la Sección III. Roles sin cambios: `GET …/pending-renewal-requests` y el `POST` son de SECRETARIA y
PRESIDENTE.

**No incluye (queda para otras tareas de F04):** tomar lista, resultados de la sesión de los
protocolos, corregir decisión, retiro de piezas viejas.

---

## 2. Decisiones

| # | Decisión |
|---|---|
| D1 | `omittedInformeReviewers` es una **lista** `{ informeEntregadoId, evaluatorId, reason }[]` (ver §6.3, verificado en el backend). Con omitidos se muestra el aviso ámbar dentro del banner de éxito: «N evaluador(es) no se asignaron a los informes por estar inactivos. La Secretaría recibió el detalle por correo.» y, por informe, el detalle con su etiqueta. No se usa «no fueron notificados». |
| D2 | Informe con 0 revisores (la respuesta lo permite saber por `advertencias`, código `INFORME_SIN_REVISORES`): «El informe {código} {tipo} n.º {n} quedó sin revisores activos.» |
| D3 | Se elimina `SEGUIMIENTO_NO_DISPONIBLE` de `MeetingErrorCode`, de los textos de error y de las pruebas: el backend ya acepta `followUpReportIds`. |
| D4 | La etiqueta del informe sale de `tipoHito` y `numeroSecuencia` («Informe de avance n.º 2»). `tipoPuntoAgenda` (con `INFORME_FIN`) no entra al modelo del frontend. |
| D5 | El detalle se separa en Sección II (protocolos) y Sección III (informes de seguimiento y, desde 0.4, solicitudes de renovación). La Sección III se muestra si hay al menos un ítem de cualquiera de los dos tipos (ajustada en 0.4 por D20; hasta 0.3, solo si había informes). |
| D6 | `TipoHito` se redefine en `src/domain/entities/meeting.entity.ts` porque `src/domain/` no puede importar de una feature (regla de capas). Es deuda: ver `tasks.md` §3. |
| D7 | Tras crear la convocatoria con éxito se recargan la lista de convocatorias, los protocolos pendientes **y** los informes pendientes. |
| D8 | (0.2) Columna «Expedientes» de la lista: dos cifras separadas, como dos `count-pill`: «3 protocolos» y «2 informes» (singular con 1: «1 protocolo», «1 informe»). Nunca se suman en una sola cifra. |
| D9 | (0.2) `informesCount` ausente en la respuesta (backend anterior a SG08e) → `0`. Si viene, se valida como número. `protocolCount` cuenta solo `PROTOCOLO` desde SG08e. |
| D10 | (0.2) Columna «Revisiones» en la Sección III: aparece solo si al menos un informe trae `revisionesResumen` distinto de `null`; si todos son `null` (usuario sin `EVALUACION_INFORMES`), la columna no se muestra. Texto: «2 revisores · 1 entregó · 1 Observado»; solo las recomendaciones con valor mayor que 0. Una fila con `null` en una tabla con la columna visible muestra «—». `revisionesResumen` ausente → `null`. |
| D11 | (0.2) `meeting-transport-envelope.spec.ts`: las capturas de Postman se reemplazan por payloads con la forma del backend tras SG08e (`informesCount`, `revisionesResumen`, `informesATratar`), anonimizados: sin nombres, cédulas ni correos de personas reales. |
| D12 | (0.3) Sección III: cada informe **sin** pronunciamiento muestra un formulario con los tres valores («Aprobado», «Observado», «Cierre definitivo») y un campo de observaciones. Solo lo ve quien tiene el permiso `PLENO_RESULTADO_REGISTRAR` (hoy, SECRETARIA); la Presidencia ve la convocatoria sin el formulario. Sin `convocatoriaProtocoloId` (backend anterior a SG09b) no hay formulario. |
| D13 | (0.3) Observaciones **obligatorias** con «Observado» (texto sin espacios al inicio ni al final distinto de vacío); opcionales con «Aprobado» y «Cierre definitivo». Es una regla de pantalla más estricta que el backend, que las acepta opcionales en los tres casos (spec-003 RF-15.3); decisión de la usuaria del 17/12/2026. Sin observaciones, «Observado» no se envía. Las observaciones vacías no se envían en el cuerpo. |
| D14 | (0.3) Antes del `PATCH` se abre el diálogo de confirmación propio (`app-dialog` de `shared/ui`, no `window.confirm`) con el texto «El pronunciamiento no se puede cambiar una vez registrado.». La columna «Revisiones» (D10) sigue visible junto al formulario. |
| D15 | (0.3) El `PATCH` va por `IMeetingRepositoryPort.registrarPronunciamiento` y `MeetingApiAdapter` (la página no hace llamadas HTTP). Éxito → recarga del detalle. 409 → el mensaje del backend en la fila del informe (reunión no realizada, convocatoria cancelada, ya pronunciado) y recarga del detalle. Otro error → mensaje legible en la fila, sin recarga. |
| D16 | (0.3) Informe con pronunciamiento: chip con el pronunciamiento y la fecha («Observado · 17/12/2026, 10:30», hora de Ecuador) y, debajo, las observaciones si las hay; sin formulario. Tonos: Aprobado verde, Observado ámbar, Cierre definitivo gris. |
| D17 | (0.3) Fechas con hora en America/Guayaquil con `fechaHoraEcuador` (`dd/MM/yyyy, HH:mm`): `meetingDate` de la lista y del detalle y `evalSubmissionDeadline` del detalle. No se usa `DatePipe` con `'America/Guayaquil'`: Angular solo acepta desfases (`-0500`) y con un nombre IANA vuelve en silencio a la zona del navegador (`timezoneToOffset` de `@angular/common`). |
| D18 | (0.4) Sección aparte en el formulario: «4. Solicitudes de renovación», con el mismo patrón de casillas que los informes, contador y mensaje de lista vacía propios. Cada fila: código y título, investigador, estado («Solicitada» o «Aplazada») y «Vence: dd/MM/yyyy». Se envía en `renewalRequestIds`, separado de `followUpReportIds`. |
| D19 | (0.4) El frontend **no** valida la fecha de la sesión contra `fechaVencimientoEfectiva`: ni bloquea ni avisa. Decide el backend; el mensaje del 409 `SESION_POSTERIOR_AL_VENCIMIENTO` se muestra con el texto que devuelve la API (español, con las fechas), **sin el código delante** y sin texto propio (§6.5). |
| D20 | (0.4) La Sección III tiene **dos tablas separadas**: informes (como hasta 0.3) y solicitudes de renovación, con su propio rótulo. Cada tabla se muestra solo si tiene filas. La Sección II queda solo con protocolos. El PDF del backend también lleva ambos tipos a la Sección III, pero en **una** sola tabla, donde la columna «Informe» de la renovación dice «Solicitud de renovación del aval (Anexo 25)»; la separación en dos tablas es de la pantalla. |
| D21 | (0.4) El pronunciamiento del pleno sobre la renovación (aprobar, rechazar, aplazar) queda **fuera** de F04-T04 y se remite a EP10 (`specs/F11-vista-por-rol/tasks.md`). La tabla de renovaciones no lleva columna «Pronunciamiento» ni formulario. |
| D22 | (0.4) Se acepta por ahora que la lista de convocatorias («Expedientes», D8) y la tarjeta de próxima reunión (F01) no cuenten renovaciones: el backend no envía ese conteo. Una convocatoria solo con renovaciones sale como «0 protocolos» y «0 informes». No bloquea esta tarea; ver `tasks.md` §3. |
| D23 | (0.4) Corrección incluida en el alcance: `MeetingItemTipo` y `MEETING_ITEM_TIPOS` admiten `SOLICITUD_RENOVACION`. Hasta 0.3 el mapper lanza `MeetingContractError` con ese valor y el detalle no se abre. La Sección II pasa a filtrar por lo que **es** protocolo (`PROTOCOLO` o `null`), no por lo que no es informe. Un `itemTipo` desconocido sigue siendo error de contrato. |

---

## 3. Endpoints

| Método y ruta | Uso | Estado |
|---|---|---|
| `GET /api/evaluations/meetings` | lista paginada; cada convocatoria trae `protocolCount` (solo `PROTOCOLO`) e `informesCount` (SG08e) | existe |
| `GET /api/evaluations/meetings/:id` | detalle; cada ítem trae `itemTipo`, `informeEntregadoId`, `tipoHito`, `numeroSecuencia`, `tipoPuntoAgenda` (en los protocolos vienen en `null`); desde SG08e, `informesCount` y, por ítem, `revisionesResumen` `{ total, entregadas, recomendaciones: { APROBADO, OBSERVADO, CIERRE_DEFINITIVO } }` en los `INFORME_SEGUIMIENTO` solo para quien tiene `EVALUACION_INFORMES` (si no, `null`); desde SG09b, `convocatoriaProtocoloId` (uuid) en cada ítem y, desde SG09c, `pronunciamiento` (`APROBADO`, `OBSERVADO`, `CIERRE_DEFINITIVO` o `null`), `fechaPronunciamiento` (ISO o `null`) y `observacionesPleno` (texto o `null`), los tres en `null` en los `PROTOCOLO`. Ausentes (backend anterior) → `null`; si vienen, se validan | existe |
| `PATCH /api/follow-up/meetings/:convocatoriaId/informes/:convocatoriaProtocoloId/pronunciamiento` | registrar el pronunciamiento (D12–D15); cuerpo `{ pronunciamiento, observaciones? }`; la respuesta 200 no se lee (la pantalla recarga el detalle) | existe (SG09) |
| `GET /api/evaluations/meetings/next` | tarjeta de próxima reunión (F01): `protocolosATratar` (solo `PROTOCOLO`) e `informesATratar` (número desde SG08e) | existe |
| `GET /api/evaluations/meetings/pending-protocols` | protocolos validados sin agendar | existe |
| `GET /api/evaluations/meetings/pending-follow-up-reports` | informes presentados sin agendar: `{ informeEntregadoId, ceishCode, title, tipoHito, numeroSecuencia, fechaEntrega, investigatorName }` | existe (SG08b) |
| `GET /api/evaluations/meetings/pending-renewal-requests` | (0.4) solicitudes en `SOLICITADA` o `APLAZADA`, por fecha efectiva ascendente: `{ solicitudRenovacionId, protocolId, ceishCode, title, investigatorName, estado, fechaSolicitud, fechaVencimientoAprobacion, fechaVencimientoEfectiva }`. Ids numéricos; `ceishCode`, `title`, `investigatorName` y `fechaSolicitud` (ISO) pueden ser `null`; las dos fechas de vencimiento son de calendario (`YYYY-MM-DD`) | existe (SG14b) |
| `POST /api/evaluations/meetings` | crear; acepta `protocolVersionIds`, `followUpReportIds` y, desde 0.4, `renewalRequestIds` (`number[]`, opcional) | existe (SG08b/SG08c/SG14b) |

Desde 0.4, cada ítem de `GET /api/evaluations/meetings/:id` puede traer `itemTipo`
`SOLICITUD_RENOVACION` y trae `solicitudRenovacionId` (número o `null`). Ausente (backend anterior) →
`null`; si viene, se valida.

---

## 4. Estado existente (antes de esta versión)

- Formulario: tipo de sesión, fecha, fecha límite de evaluaciones (sugerida con
  `calculate-eval-date`), lugar.
- «2. Expedientes Validados»: lista con casillas de `pending-protocols`, filtro por código, título o
  investigador. Hacía falta al menos un protocolo.
- Hoja de vista previa con «PROTOCOLOS SELECCIONADOS».
- Al crear: banner verde «Convocatoria X registrada.» con descarga del PDF de agenda.
- Detalle: una sola tabla de protocolos (#, Código, Título, Investigador, Plazo normativo).

## 5. Pantallas (nuevo)

### 5.1 Creación

- Nueva sección «3. Informes de seguimiento (N seleccionados)» debajo de la de protocolos, con la
  misma lista con casillas. Cada fila: `{código} — {título}`, debajo
  `{Informe de avance n.º 2} · Entregado: dd/MM/yyyy · IP: {investigador}`.
- Vacío: «No hay informes de seguimiento listos para agendar.»
- El botón «Agendar y Notificar» se habilita con al menos un protocolo **o** un informe.
  Sin ninguno: «Debe seleccionar al menos un protocolo o informe de seguimiento.»
- La hoja de vista previa agrega «INFORMES DE SEGUIMIENTO SELECCIONADOS».

**Desde 0.4 (D18):**

- Nueva sección «4. Solicitudes de renovación (N seleccionadas)» debajo de la de informes. Cada
  fila: `{código} — {título}`, debajo `{Solicitada | Aplazada} · Vence: dd/MM/yyyy · IP: {investigador}`.
  Sin código, título o investigador: «Sin código», «Sin título», «No registrado», como en los informes.
- «Vence» usa `fechaVencimientoEfectiva` (incluye prórrogas) con `fechaCalendario`
  (`shared/utils/fecha-ecuador.util.ts`), no con `fechaEcuador` ni `new Date(texto)`, que leen la
  fecha como medianoche UTC y en Ecuador mostrarían el día anterior. (Corregido después del código:
  `DatePipe` no tiene ese problema con fechas sin hora; se usa `fechaCalendario` por uniformidad.)
- Vacío: «No hay solicitudes de renovación listas para agendar.»
- El botón «Agendar y Notificar» se habilita con al menos un ítem de cualquiera de los tres tipos.
  Sin ninguno: «Debe seleccionar al menos un protocolo, informe de seguimiento o solicitud de
  renovación.» (reemplaza el texto anterior).
- `renewalRequestIds` solo viaja si hay solicitudes elegidas.
- La hoja de vista previa agrega «SOLICITUDES DE RENOVACIÓN SELECCIONADAS»; vacía:
  «(Ninguna solicitud de renovación)».
- Al cerrar el formulario se limpia la selección; tras crear con éxito se recargan también las
  solicitudes pendientes (amplía D7). Si el `POST` falla, el formulario y la selección se conservan.

### 5.2 Resultado de la creación

- Banner verde de siempre. Si `omittedInformeReviewers` no está vacío o hay informes sin revisores,
  dentro del banner va un aviso ámbar con los textos de D1 y D2.

### 5.3 Detalle

- Sección II · Protocolos de investigación: ítems con `itemTipo` `PROTOCOLO` o `null` (respuestas
  anteriores a SG08b) (0.4, D23).
- Sección III (0.4, D20): se muestra con al menos un informe o una solicitud de renovación. Título:
  «III. Informes de seguimiento y solicitudes de renovación». Cada tabla, con su rótulo, solo si
  tiene filas y en el orden de la agenda (`order`).
- Tabla «Informes de seguimiento» (sin cambios en sus columnas ni en el pronunciamiento): #, Código, Título, Informe («Informe de avance n.º 2»),
  Investigador y, desde 0.2, Revisiones (solo con algún resumen, D10).
- Tabla «Solicitudes de renovación del aval (Anexo 25)» (0.4): #, Código, Título, Investigador. Sin
  estado ni vencimiento (el detalle no los trae), sin «Plazo normativo» y sin «Pronunciamiento» (D21).

### 5.4 Lista de convocatorias (0.2)

- Columna «Expedientes»: «{protocolCount} protocolos» y «{informesCount} informes» en dos
  `count-pill` (D8).
- Desde 0.3, «Fecha y Hora» en hora de Ecuador (D17).

### 5.5 Pronunciamiento del pleno en la Sección III (0.3)

- Columna nueva «Pronunciamiento» en la tabla de la Sección III, después de «Revisiones».
- Informe con pronunciamiento (D16): chip y, si hay, las observaciones debajo.
- Informe sin pronunciamiento y usuario con `PLENO_RESULTADO_REGISTRAR` (D12): tres opciones,
  campo «Observaciones» (con «Observado» la etiqueta dice «Observaciones (obligatorias)») y botón
  «Registrar». El botón está deshabilitado sin opción elegida o con «Observado» sin observaciones
  (D13), con el aviso «Con «Observado» las observaciones son obligatorias.».
- «Registrar» abre el diálogo «Registrar pronunciamiento» con «El pronunciamiento no se puede
  cambiar una vez registrado.», el informe y el valor elegido; «Confirmar» envía el `PATCH` (D14).
- Informe sin pronunciamiento y usuario sin el permiso: «Sin pronunciamiento».
- Errores en la fila del informe, `role="alert"` (D15).
- Detalle: fecha de la reunión y «Entrega de evaluaciones» en hora de Ecuador (D17).

## 6. Errores y avisos

### 6.1 Errores nuevos del POST

| Código | Texto |
|---|---|
| `REPORTES_DUPLICADOS` (400) | Hay informes de seguimiento repetidos en la selección. |
| `INFORME_NO_ENCONTRADO` (404) | Uno o más informes de seguimiento no fueron encontrados. |
| `INFORME_NO_PRESENTADO` (409) | Solo se pueden agendar informes ya presentados por el investigador. |
| `INFORME_YA_AGENDADO` (409) | Uno o más informes de seguimiento ya están agendados en otra convocatoria. |
| `ORDEN_DEL_DIA_VACIO` (400) | La convocatoria debe incluir al menos un protocolo, informe de seguimiento o solicitud de renovación. (texto de 0.4) |

### 6.2 Se elimina

`SEGUIMIENTO_NO_DISPONIBLE` (D3).

### 6.3 `omittedInformeReviewers` — dónde se verificó

Leído en modo solo lectura el 15/12/2026 en el backend
(`C:\Users\Usuario\Desktop\8vo\API II\CEISH-ESPOCH`, sin cambios en `dev`):
- `src/modules/evaluations/application/services/create-meeting.use-case.ts`: interfaz
  `OmittedInformeReviewer { informeEntregadoId: number; evaluatorId: number; reason: OmittedEvaluatorReason }`;
  los informes sin revisores se agregan a `warnings` como
  `INFORME_SIN_REVISORES: El informe de seguimiento con ID {id} quedó sin revisores activos; …`.
- `src/modules/evaluations/application/services/omitted-evaluators-notice.ts`:
  `OmittedEvaluatorReason = 'USUARIO_INACTIVO' | 'SIN_ROL_EVALUADOR' | 'PERFIL_INACTIVO'`.
- `src/modules/evaluations/infrastructure/controllers/meetings.controller.ts` (`createMeeting`):
  `data.omittedInformeReviewers` y `advertencias` (= `warnings`) en la respuesta del POST.

La lista no trae nombre ni código del informe: el frontend toma la etiqueta del informe elegido en
la lista de pendientes por `informeEntregadoId`. No trae el nombre del evaluador (solo su id), así
que no se muestra.

### 6.4 Errores del `PATCH …/pronunciamiento` (0.3)

El `ErrorInterceptor` convierte el 409 en `{ type: 'CONCURRENCY_ERROR', status: 409, message }`;
`normalizeMeetingError` lo lee como `MeetingApiError` con `status = 409` y el mensaje del backend.

| Respuesta (spec-003 RF-15.3) | En la fila |
|---|---|
| 409 «La convocatoria fue cancelada.» | el mensaje del backend + recarga del detalle |
| 409 «La reunión de esta convocatoria aún no se ha realizado.» | el mensaje del backend + recarga del detalle |
| 409 «Este informe ya tiene pronunciamiento.» | el mensaje del backend + recarga del detalle (la fila pasa a mostrar el chip) |
| Otro (400, 403, 404, red) | texto de `describeMeetingError`, sin recarga |

### 6.5 Errores del `POST` por solicitudes de renovación (0.4)

Leído en modo solo lectura el 24/12/2026 en el backend (`dev` `4c30fd9`):
`create-meeting.use-case.ts` y `meeting-typeorm.repository.ts` (`scheduleRenewalRequests`). El
mensaje llega con el código delante: `CODIGO: texto`. Si una solicitud falla, no se crea nada.

| Código | En pantalla |
|---|---|
| `SESION_POSTERIOR_AL_VENCIMIENTO` (409) | **solo el texto de la API, sin el prefijo `SESION_POSTERIOR_AL_VENCIMIENTO:`** (D19). Ejemplo: «La sesión del 08/10/2026 es posterior al vencimiento del aval (07/10/2026) de la solicitud de renovación con ID 9; elija una fecha de sesión anterior.» |
| `SOLICITUDES_DUPLICADAS` (400) | Hay solicitudes de renovación repetidas en la selección. |
| `SOLICITUD_RENOVACION_NO_ENCONTRADA` (404) | Una o más solicitudes de renovación no fueron encontradas. |
| `SOLICITUD_RENOVACION_NO_AGENDABLE` (409) | Solo se pueden agendar solicitudes de renovación solicitadas o aplazadas. |
| `SOLICITUD_RENOVACION_INFORMES_VENCIDOS` (409) | El protocolo tiene informes de seguimiento vencidos; no se puede agendar su renovación. |

Los cuatro últimos siguen el patrón de §6.1: texto propio y «Detalle: {mensaje de la API}»
(`describeMeetingError`). `SESION_POSTERIOR_AL_VENCIMIENTO` es la excepción: sin caso propio saldría
como «Ocurrió un error inesperado. Detalle: …». Si la API no envía texto: «La fecha de la sesión es
posterior al vencimiento del aval de una solicitud de renovación.»
