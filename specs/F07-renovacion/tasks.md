# F07 · Renovación — tareas

**Versión:** 0.1 · **Fecha:** 24/12/2026
**Referencia:** `spec-ui.md` v0.1, `plan.md` v0.1.

---

## §1 Tareas activas

### F07-T01 · Solicitud de renovación en la etapa Renovación del espacio y retiro de las pantallas viejas

**Capa:** todas (domain → application → infrastructure → presentation) + rutas + retiro.
**Rama:** `feat/F07-T01-renovacion-etapa`
**Estado:** Paso 1 hecho (`6b1c389`; spec-ui 0.2 con D5 a D8, D11, D13 y D14 confirmadas y el diseño
D15 del 24/12/2026). Paso 2 en curso.
**Cubre:** spec-003 RF-16.1 v1.7.58; `spec-ui.md` D1 a D14; criterios F07-01 a F07-14.

**Línea base** (Paso 0, 24/12/2026, `dev` `b10fc7c`): `tsc` exit 0; `TOTAL: 2188 SUCCESS`; `npx eslint`
de los archivos que se tocan: 0 errores, 1 aviso que ya existía (`adverse-events-list.page.ts:163`,
`no-explicit-any`); build de producción con 19 avisos de terceros y 0 errores.

**Alcance:**
1. **Dominio de la barra (D3):** RENOVACION deja de ser `unavailable`; se abre con SEGUIMIENTO actual.
2. **Protocolo sin etapa (D4, D5):** `VENCIDO_SIN_RENOVACION` en el catálogo y su etiqueta; consulta
   condicionada del espacio y acción «Ver solicitud de renovación».
3. **Puerto global, adapter y mapper (D6)** de `GET` y `POST …/renewal-request` + URL firmada.
4. **Casos de uso (D7, D5)** de lectura, envío y detección de solicitud viva.
5. **Página `RenewalStagePage` (D8, D11, D13, D14)** en la ruta `renewal`, con sus providers.
6. **Destino del botón** de `detalle-protocolo` (D9).
7. **Retiro (D10):** `renovaciones.page.ts`, carpeta `features/renewals`, rutas y la entrada de
   `route-roles.spec.ts`.

**Archivos nuevos, editados y borrados:** `plan.md` §1 y §2.

**Pruebas existentes que hoy afirman «RENOVACION siempre no disponible» y se ajustan en el Paso 3:**

| Archivo | Líneas (en `b10fc7c`) | Qué afirman hoy | Qué deben afirmar |
|---|---|---|---|
| `src/domain/value-objects/workspace-stage-state.vo.spec.ts` | 13-15 | RENOVACION `unavailable` posterior a la actual está «sin alcanzar» | RENOVACION `PENDIENTE` con EVALUACION actual está sin alcanzar; con SEGUIMIENTO actual, no (D3) |
| `src/features/protocols/domain/workspace-stage-state.spec.ts` | 111, 122, 126-135 | `deriveStageStates` da RENOVACION `unavailable`, también con RENOVACION actual | `PENDIENTE` con SEGUIMIENTO actual; `EN_CURSO` con RENOVACION actual; `NO_APLICA` en cerrado sin cambio (150, 161, 169) |
| `src/features/protocols/presentation/pages/protocol-workspace/protocol-workspace.component.spec.ts` | 426-427 | EVALUACION, RESOLUCION y RENOVACION sin pestañas | Sin cambio de fondo (la página nueva no usa pestañas); revisar el título |
| (mismo) | 804-816 | Nombre: «… SEGUIMIENTO y RENOVACION son no disponibles»; con ASIGNACION actual, RENOVACION «etapa pendiente, aún no disponible» | La aserción sigue valiendo (ASIGNACION es anterior a SEGUIMIENTO); se corrige el nombre. Caso nuevo con SEGUIMIENTO actual: RENOVACION «pendiente» con enlace (F07-01) |
| (mismo) | 1440-1452 | Con la etapa actual en RECEPCION, las posteriores (incluida RENOVACION) sin enlace ni `aria-current` (F11-42) | Sigue valiendo. Caso nuevo: con SEGUIMIENTO actual, abrir `renewal` por URL no redirige (F07-01) |
| `src/shared/ui/stage-bar/stage-bar.component.spec.ts` | 97, 124, 142 | Con EVALUACION o ASIGNACION actual, RENOVACION pendiente y sin enlace | Siguen valiendo (etapa actual anterior a SEGUIMIENTO). Caso nuevo con SEGUIMIENTO actual y estados de `deriveStageStates`: RENOVACION con enlace |
| (mismo) | 325-342 | Estados explícitos `{ kind: 'unavailable' }` | Se conservan: el componente sigue admitiendo el tipo (D3) |
| `src/features/route-roles.spec.ts` | 81 | `'investigador\|renovacion/:id'` | Se borra la entrada (D10) |
| `src/shared/utils/estado.resolver.spec.ts` | 33-39 (`EXPECTED_CODE_BY_ID`) | El catálogo no tiene ids fuera de la tabla del backend | Agregar `22: 'VENCIDO_SIN_RENOVACION'` a la tabla |
| `src/features/protocols/domain/workspace-status.spec.ts` | 61 | `isAssignmentStatus` recorre el catálogo | Sin cambio (22 no es `COMPLETO`); revisar las etiquetas |

Las líneas son de `b10fc7c`; si se mueven, se buscan por el nombre de la prueba.

**Pruebas nuevas:** `plan.md` §5. Criterios F07-01 a F07-14 cubiertos.

**Mutaciones:** M1 a M11 de `plan.md` §6.

**Documentación que se actualiza en el Paso 1 (este commit):**
- `specs/F11-vista-por-rol/ep2c.md`: EP2c-RF-11, §3.4, §3.6, §3.8 y criterio 26 (D12).
- `specs/F00-base/plan.md:279` y `:297`; `specs/F00-base/tasks.md:45` (EP8).
- `specs/F10-menu-por-rol/spec-ui.md:180`.
- `specs/F11-vista-por-rol/tasks.md:20` (EP10) y `:143` (F-04).
- `specs/F09-investigador-borrador-envio/spec-ui.md:192` (P5: `renovaciones.page.ts:145` se retira).

**Criterio de terminado:**
- `npx tsc -p tsconfig.app.json --noEmit` sin errores.
- `npx ng test --watch=false --browsers=ChromeHeadless`: ≥ 2188 + N pruebas nuevas, 0 fallos, dos veces.
- `npx eslint` de los archivos nuevos y editados sin errores; ningún archivo empeora contra `dev`.
- `npx ng build --configuration production` sin errores (19 avisos de terceros).
- `git grep` de `investigador/renovacion`, `renewals/request`, `RenovacionesPage`, `RenewalRequestPage`,
  `RENEWAL_ROUTES` y `features/renewals` sin resultados en `src/` (en `specs/` solo como historia).
- M1 a M11 con la prueba que falla en §2.

---

## §2 Resultados (a completar tras el Paso 6)

### F07-T01 · Totales

Pendiente.

### F07-T01 · Mutaciones

| # | Mutación | Prueba que falla | Línea `TOTAL` |
|---|---|---|---|

### F07-T01 · Notas

Pendiente.

---

## §3 Deuda

| Hallazgo | Qué hacer |
|---|---|
| (D4, D5) `VENCIDO_SIN_RENOVACION` (id 22) sin `etapa` en `catalogos.estados`: el protocolo vencido no tiene barra y D5 lo suple con una acción del encabezado. | Tarea de backend: `etapa = 'RENOVACION'`, `orden = 6` para el id 22 (migración aditiva). Después se retira D5. |
| El Anexo 25 enviado no se puede descargar desde la etapa. | Tarea aparte, con `POST /storage/download-url`. |
| Pronunciamiento del pleno sobre la renovación. | EP10 (`specs/F11-vista-por-rol/tasks.md`) y F04 D21. |
| `detalle-protocolo.page.ts` no tiene enlaces de entrada (solo `investigador/protocolo-legacy/:id`). | Fuera de alcance (D9); decidir en una tarea de retiro. |
