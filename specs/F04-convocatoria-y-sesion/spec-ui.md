# F04 · Convocatoria y sesión — spec-ui

**Versión:** 0.2 · **Fecha:** 16/12/2026 · **Rama:** `feat/F04b-contadores-informes`
**Historial:**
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
RF-09.2 y RF-ALR.f.7 (conteos y `revisionesResumen`, TSK-016-SG08e).
**Depende de:** F00 (tokens, AppShell), F03 (asignación), F06 (los informes los sube el investigador).

---

## 1. Alcance y roles

La Secretaría (y la Presidencia) crean la convocatoria a Pleno eligiendo los protocolos validados
y, desde esta versión, los informes de seguimiento presentados. El detalle de la convocatoria
muestra ambos tipos de punto del orden del día.

**Ruta:** pantalla de convocatorias de la Secretaría
(`src/features/resolutions/presentation/pages/calls-management/calls-management.page.ts`).

**No incluye (queda para otras tareas de F04):** tomar lista, resultados de la sesión, corregir
decisión, retiro de piezas viejas.

---

## 2. Decisiones

| # | Decisión |
|---|---|
| D1 | `omittedInformeReviewers` es una **lista** `{ informeEntregadoId, evaluatorId, reason }[]` (ver §6.3, verificado en el backend). Con omitidos se muestra el aviso ámbar dentro del banner de éxito: «N evaluador(es) no se asignaron a los informes por estar inactivos. La Secretaría recibió el detalle por correo.» y, por informe, el detalle con su etiqueta. No se usa «no fueron notificados». |
| D2 | Informe con 0 revisores (la respuesta lo permite saber por `advertencias`, código `INFORME_SIN_REVISORES`): «El informe {código} {tipo} n.º {n} quedó sin revisores activos.» |
| D3 | Se elimina `SEGUIMIENTO_NO_DISPONIBLE` de `MeetingErrorCode`, de los textos de error y de las pruebas: el backend ya acepta `followUpReportIds`. |
| D4 | La etiqueta del informe sale de `tipoHito` y `numeroSecuencia` («Informe de avance n.º 2»). `tipoPuntoAgenda` (con `INFORME_FIN`) no entra al modelo del frontend. |
| D5 | El detalle se separa en Sección II (protocolos) y Sección III (informes de seguimiento). La Sección III solo se muestra si hay informes. |
| D6 | `TipoHito` se redefine en `src/domain/entities/meeting.entity.ts` porque `src/domain/` no puede importar de una feature (regla de capas). Es deuda: ver `tasks.md` §3. |
| D7 | Tras crear la convocatoria con éxito se recargan la lista de convocatorias, los protocolos pendientes **y** los informes pendientes. |
| D8 | (0.2) Columna «Expedientes» de la lista: dos cifras separadas, como dos `count-pill`: «3 protocolos» y «2 informes» (singular con 1: «1 protocolo», «1 informe»). Nunca se suman en una sola cifra. |
| D9 | (0.2) `informesCount` ausente en la respuesta (backend anterior a SG08e) → `0`. Si viene, se valida como número. `protocolCount` cuenta solo `PROTOCOLO` desde SG08e. |
| D10 | (0.2) Columna «Revisiones» en la Sección III: aparece solo si al menos un informe trae `revisionesResumen` distinto de `null`; si todos son `null` (usuario sin `EVALUACION_INFORMES`), la columna no se muestra. Texto: «2 revisores · 1 entregó · 1 Observado»; solo las recomendaciones con valor mayor que 0. Una fila con `null` en una tabla con la columna visible muestra «—». `revisionesResumen` ausente → `null`. |
| D11 | (0.2) `meeting-transport-envelope.spec.ts`: las capturas de Postman se reemplazan por payloads con la forma del backend tras SG08e (`informesCount`, `revisionesResumen`, `informesATratar`), anonimizados: sin nombres, cédulas ni correos de personas reales. |

---

## 3. Endpoints

| Método y ruta | Uso | Estado |
|---|---|---|
| `GET /api/evaluations/meetings` | lista paginada; cada convocatoria trae `protocolCount` (solo `PROTOCOLO`) e `informesCount` (SG08e) | existe |
| `GET /api/evaluations/meetings/:id` | detalle; cada ítem trae `itemTipo`, `informeEntregadoId`, `tipoHito`, `numeroSecuencia`, `tipoPuntoAgenda` (en los protocolos vienen en `null`); desde SG08e, `informesCount` y, por ítem, `revisionesResumen` `{ total, entregadas, recomendaciones: { APROBADO, OBSERVADO, CIERRE_DEFINITIVO } }` en los `INFORME_SEGUIMIENTO` solo para quien tiene `EVALUACION_INFORMES` (si no, `null`) | existe |
| `GET /api/evaluations/meetings/next` | tarjeta de próxima reunión (F01): `protocolosATratar` (solo `PROTOCOLO`) e `informesATratar` (número desde SG08e) | existe |
| `GET /api/evaluations/meetings/pending-protocols` | protocolos validados sin agendar | existe |
| `GET /api/evaluations/meetings/pending-follow-up-reports` | informes presentados sin agendar: `{ informeEntregadoId, ceishCode, title, tipoHito, numeroSecuencia, fechaEntrega, investigatorName }` | existe (SG08b) |
| `POST /api/evaluations/meetings` | crear; acepta `protocolVersionIds` y `followUpReportIds` | existe (SG08b/SG08c) |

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

### 5.2 Resultado de la creación

- Banner verde de siempre. Si `omittedInformeReviewers` no está vacío o hay informes sin revisores,
  dentro del banner va un aviso ámbar con los textos de D1 y D2.

### 5.3 Detalle

- Sección II · Protocolos de investigación: ítems con `itemTipo` distinto de
  `INFORME_SEGUIMIENTO` (igual que hoy).
- Sección III · Informes de seguimiento: #, Código, Título, Informe («Informe de avance n.º 2»),
  Investigador y, desde 0.2, Revisiones (solo con algún resumen, D10).

### 5.4 Lista de convocatorias (0.2)

- Columna «Expedientes»: «{protocolCount} protocolos» y «{informesCount} informes» en dos
  `count-pill` (D8).

## 6. Errores y avisos

### 6.1 Errores nuevos del POST

| Código | Texto |
|---|---|
| `REPORTES_DUPLICADOS` (400) | Hay informes de seguimiento repetidos en la selección. |
| `INFORME_NO_ENCONTRADO` (404) | Uno o más informes de seguimiento no fueron encontrados. |
| `INFORME_NO_PRESENTADO` (409) | Solo se pueden agendar informes ya presentados por el investigador. |
| `INFORME_YA_AGENDADO` (409) | Uno o más informes de seguimiento ya están agendados en otra convocatoria. |
| `ORDEN_DEL_DIA_VACIO` (400) | La convocatoria debe incluir al menos un protocolo o informe de seguimiento. |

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
