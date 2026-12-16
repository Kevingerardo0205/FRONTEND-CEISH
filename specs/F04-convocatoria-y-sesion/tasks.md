# F04 · Convocatoria y sesión — tareas

**Versión:** 0.2 · **Fecha:** 16/12/2026
**Referencia:** `spec-ui.md` v0.2, `plan.md` v0.2.

---

## §1 Tareas activas

### F04-T02 (F04b) · Contadores de informes y resumen de revisiones

**Capa:** domain → infrastructure → presentation (sin archivos nuevos de código).
**Rama:** `feat/F04b-contadores-informes`
**Backend:** TSK-016-SG08e (spec-003 v1.7.39, decisiones 63 y 64).
**Estado:** pendiente.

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

### Totales (15/12/2026, dos rondas)

| Verificación | Ronda 1 | Ronda 2 |
|---|---|---|
| `npx tsc -p tsconfig.app.json --noEmit` | 0 errores | 0 errores |
| `npx tsc -p tsconfig.spec.json --noEmit` | 0 errores | 0 errores |
| `npm test -- --watch=false --browsers=ChromeHeadless` | `TOTAL: 2002 SUCCESS` | `TOTAL: 2002 SUCCESS` |
| `npx eslint --no-warn-ignored <11 archivos .ts tocados>` | 0 errores | 0 errores |
| `npx ng build --configuration production` | exitoso | exitoso |

Línea base (Paso 0): 1975 SUCCESS → +27 pruebas. El build solo muestra los avisos de terceros
(`canvg` / `core-js` no ESM) que ya existían.

### Mutaciones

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

### Notas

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
| `TipoHito` duplicado: `src/domain/entities/meeting.entity.ts` y `src/features/follow-up/domain/value-objects/tipo-hito.vo.ts` (también la etiqueta: `labelTipoHito`). | Mover `TipoHito` y `labelTipoHito` a `src/domain/` y que F06 los reutilice, en una tarea aparte. |
