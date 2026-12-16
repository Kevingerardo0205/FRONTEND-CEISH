# F12 · Seguimiento del evaluador — tareas

**Versión:** 0.1 · **Fecha:** 16/12/2026
**Referencia:** `spec-ui.md` v0.1, `plan.md` v0.1.

---

## §1 Tareas activas

### F12-T01 · Bandeja de informes de seguimiento del evaluador

**Capa:** domain → application → infrastructure → presentation, más piezas compartidas (D3).
**Rama:** `feat/F12-bandeja-informes-evaluador`
**Backend:** TSK-016-SG08c y SG08d (spec-003 v1.7.37–v1.7.38). `rutaInformeInvestigador`
**depende de TSK-016-SG08f** (en paralelo).
**Estado:** implementada en `4042243` (pendiente de revisión y merge). Resultados en §2.

**Alcance:** ruta `follow-up-reports` (D1); enlace con contador en la bandeja (D2); mover
`TipoHito`, `labelTipoHito`, `validarArchivoInforme` y `TAMANO_MAXIMO_INFORME_BYTES` a una
ubicación compartida (D3) y eliminar el duplicado de `meeting.entity.ts`; descargas del informe
del investigador y del Anexo 19 propio (D4, D5); formulario de revisión (D6) y solo lectura (D7).

**Archivos:** los de `plan.md` §1 a §3.

**Pruebas nuevas (mínimo):** VO compartidos; `observacionesObligatorias`; mapper con
`rutaInformeInvestigador` y su ausencia → error; adapter (`HttpTestingController`) de los 4
endpoints; casos de uso; página: estados, tarjeta pendiente con formulario, entregada sin
formulario, descargas con la clave correcta, validaciones sin peticiones, error con `role="alert"`;
bandeja: enlace con contador; rutas: guards y rol.

**Mutaciones:**
- M1 el mapper no lee `rutaInformeInvestigador`;
- M2 observaciones no obligatorias con `OBSERVADO`;
- M3 `validarArchivoInforme` sin límite de tamaño;
- M4 la ruta sin `roles: ['EVALUADOR']`;
- M5 descargar con `rutaInformePdf` en lugar de `rutaInformeInvestigador`;
- M6 formulario visible con `entregado = true`;
- M7 enlace de la bandeja sin contador.

**Criterio de terminado:** `tsc --noEmit` (app y spec) sin errores; `ng test` 0 fallos; `npx eslint`
sin errores en los archivos tocados; build prod exitoso; las 7 mutaciones detectadas. Dos rondas.

---

## §2 Resultados

### F12-T01 · Totales (16/12/2026, dos rondas)

| Verificación | Ronda 1 | Ronda 2 |
|---|---|---|
| `npx tsc -p tsconfig.app.json --noEmit` | 0 errores | 0 errores |
| `npx tsc -p tsconfig.spec.json --noEmit` | 0 errores | 0 errores |
| `npx ng test --watch=false --browsers=ChromeHeadless` | `TOTAL: 2078 SUCCESS` | `TOTAL: 2078 SUCCESS` |
| `npx eslint --no-warn-ignored <35 archivos .ts tocados>` | 0 errores, 1 aviso | 0 errores, 1 aviso |
| `npx ng build --configuration production` | exitoso | exitoso |

Línea base de la rama (antes del código): `TOTAL: 2027 SUCCESS` → +51 pruebas. El aviso de eslint
es `no-explicit-any` en `evaluation-list.page.ts` (`items = signal<any[]>`), que ya estaba en
`dev`. El build solo muestra los 19 avisos de terceros no ESM (`canvg`/`core-js`, `jspdf`,
`jspdf-autotable`) que ya existían.

### F12-T01 · Mutaciones

Corridas con `ng test --include` sobre las specs de `features/evaluations`, `features/follow-up`,
`archivo-informe.util.spec.ts` y `tipo-hito.vo.spec.ts` (279 pruebas; 283 desde que se agregó
`route-roles.spec.ts`, ver notas). Los nombres salen de las líneas `… FAILED` de la salida. Cada
mutación se revirtió editando; `git diff --stat` volvió cada vez a
`34 files changed, 1665 insertions(+), 75 deletions(-)` (M1–M7) y a
`35 files changed, 1673 insertions(+), 79 deletions(-)` tras repetir M4.

| # | Mutación | Pruebas que fallan (nombre medido) | Tests |
|---|---|---|---|
| M1 | mapper: `rutaInformeInvestigador` no se lee (`undefined as unknown as string`) | AsignacionInformeMapper (F12) «mapea una fila pendiente 1:1, con rutaInformeInvestigador (TSK-016-SG08f)»; «mapea una fila entregada con recomendación, fecha y rutaInformePdf (Anexo 19)»; «rutaInformeInvestigador ausente (backend sin SG08f) → ContractError con la ruta del campo»; «rutaInformeInvestigador null o vacío → ContractError (string nunca nulo)»; RevisionInformeHttpAdapter (F12) «listarAsignaciones: GET my-follow-up-assignments, desenvuelve data y trae rutaInformeInvestigador (SG08f)»; «listarAsignaciones: respuesta sin rutaInformeInvestigador → error de contrato» | 6 FAILED, 273 SUCCESS |
| M2 | observaciones obligatorias solo con `CIERRE_DEFINITIVO` (no con `OBSERVADO`) | EntregarRevisionInformeUseCase (F12 D6) «OBSERVADO sin observaciones: error y ninguna petición»; FollowUpReportsPage (F12) «OBSERVADO sin observaciones: muestra el error y no hace ninguna petición (D6)»; RecomendacionRevision (F12) «observaciones obligatorias con OBSERVADO y CIERRE_DEFINITIVO, opcionales con APROBADO» | 3 FAILED, 276 SUCCESS |
| M3 | `validarArchivoInforme` sin límite de tamaño (`if (false && …)`) | EntregarRevisionInformeUseCase (F12 D6) «PDF de más de 10 MB: error y ninguna petición»; validarArchivoInforme «devuelve error cuando el archivo supera 10 MB» | 2 FAILED, 277 SUCCESS |
| M4 | ruta `follow-up-reports` sin `roles: ['EVALUADOR']` (solo `AuthGuard`, como `list`) | EVALUATION_ROUTES (Routing Architecture) «follow-up-reports: AuthGuard como list y RoleGuard con el @Roles(EVALUADOR) del backend (F12 D1)»; Route role codes (T13a) «en evaluación, solo la asignación (PRESIDENTE, F03 D1) y follow-up-reports (EVALUADOR, F12 D1) declaran data.roles, con RoleGuard» | 2 FAILED, 281 SUCCESS |
| M5 | «Descargar informe del investigador» con `rutaInformePdf` en lugar de `rutaInformeInvestigador` | FollowUpReportsPage (F12) descargas ««Descargar informe del investigador» pide la URL con rutaInformeInvestigador (D4)» | 1 FAILED, 278 SUCCESS |
| M6 | formulario visible con `entregado = true` (`@if (true)`) | FollowUpReportsPage (F12) «fila entregada: solo lectura, sin formulario, con fecha, recomendación y «Descargar mi Anexo 19» (D7)» | 1 FAILED, 278 SUCCESS |
| M7 | enlace de la bandeja sin contador (`if (n === null \|\| true)`) | EvaluationListPage: enlace a informes de seguimiento (F12 D2) «con rol EVALUADOR muestra «Informes de seguimiento (N pendientes)» contando solo las no entregadas»; «con una sola pendiente usa el singular «(1 pendiente)»» | 2 FAILED, 277 SUCCESS |

### F12-T01 · Notas

- La ronda 1 inicial falló en `route-roles.spec.ts` «en evaluación, solo la asignación declara
  data.roles: PRESIDENTE, con RoleGuard (F03 D1)» (`1 FAILED, 2077 SUCCESS`): es el inventario
  de rutas con `data.roles`. Se agregó `follow-up-reports` (EVALUADOR, F12 D1) al inventario y se
  repitieron M4 (ahora la detectan 2 pruebas) y las dos rondas completas.
- P2 (D3): se borró `features/follow-up/domain/value-objects/tipo-hito.vo.ts`;
  `git grep "value-objects/tipo-hito.vo"` solo encuentra la ubicación compartida (y un comentario
  en `agenda-protocolo.entity.spec.ts`). Las pruebas de `labelTipoHito` y `validarArchivoInforme`
  se movieron a `tipo-hito.vo.spec.ts` y `archivo-informe.util.spec.ts` (más «TIPOS_HITO lista
  los tres tipos» y «acepta un PDF de exactamente 10 MB»). F06 y F04 siguen verdes.
- D8: hasta que TSK-016-SG08f llegue a `dev` del backend, la pantalla muestra «No pudimos cargar
  los informes asignados.» y el enlace de la bandeja queda sin cifra.
- No se hizo prueba de humo en el navegador contra el backend local (NO EJECUTADO): depende de
  TSK-016-SG08f.
- Las mutaciones M1 a M4 son las cuatro de este plan; el texto del Paso 0 anterior no estaba
  disponible al escribirlas, así que se reconstruyeron desde las reglas nuevas.

---

## §3 Deuda

| Deuda | Acción |
|---|---|
| Prueba de humo en el navegador (F12 contra el backend local) | Correrla cuando TSK-016-SG08f esté en `dev` del backend. |
