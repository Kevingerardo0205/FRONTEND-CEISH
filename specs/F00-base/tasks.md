# F00 · Base del rediseño — tareas

Rama: `feat/f00-base` (desde `dev`, después del merge de `chore/format-prettier`).
Cada tarea: un commit pequeño, `npm test` en verde, `npm run lint` sin advertencias nuevas.

| # | Capa | Tarea | Archivos | Terminado cuando… | Estado |
|---|---|---|---|---|---|
| T01 | — | Confirmar estructura con el inventario. La sección es features/shell (ya decidido) | specs/F00-base/plan.md | El plan apunta a carpetas que existen | Hecho (9dd63ca) |
| T01b | — | Quitar del menú y de las rutas lo que queda fuera de alcance (security, amendments, radar de plazos), sin borrar el código todavía | features/dashboard/routes.ts, features/investigador/investigador.routes.ts, shared/constants/menu-ui.config.ts, features/auth/facades/auth.facade.ts, dashboard-secretaria.page.* | Esas rutas no aparecen y redirigen al inicio | Hecho (c9d537f) |
| T02 | shared | Tokens de diseño como variables CSS | src/styles/_tokens.scss, styles.scss | Colores y radios salen de variables; nada nuevo con hex sueltos | Hecho (395d84e) |
| T03 | domain | Stage VO (6 etapas) + pruebas | src/domain/value-objects/stage.vo.ts + spec | 100 % de cobertura; un código inválido da error controlado | Hecho (1a567e9) |
| T04 | domain | Role VO (4 roles fijos) y MenuItem | src/domain/value-objects/role.vo.ts, src/domain/entities/menu-item.entity.ts + spec | 100 % de cobertura | Hecho (b0f2570) |
| T05 | infra + app | menu.config.ts (Secretaría, 5 entradas) + GetMenuForRoleUseCase | src/domain/ports/menu-config.port.ts, features/shell/{application,infrastructure}/* + spec | La prueba confirma 5 entradas en orden para SECRETARIA | Hecho (00c957b) |
| T06 | app | ActiveRoleFacade (rol activo, cambio de rol, localStorage seguro) | features/shell/application/* + spec | Cubre varios roles y un localStorage que falla | Hecho (9355ba7) |
| T06b | domain + app + infra | ActiveRoleFacade depende de SessionRolesPort (clase abstracta en domain, para no importar @angular); el adapter AuthSessionRolesAdapter vive en infrastructure | features/shell/domain/session-roles.port.ts, features/shell/application/active-role.facade.ts, features/shell/infrastructure/auth-session-roles.adapter.ts + specs | ActiveRoleFacade no importa AuthFacade; rol por defecto según plan §2 | Hecho (3c3544d) |
| T07 | infra | roleGuard con rol activo (adaptar role.guard actual) | src/infrastructure/guards/role.guard.ts + spec | Redirige al inicio y avisa; las pruebas antiguas siguen en verde | Hecho (2afc6ff; prueba (g) en 8c5ad4f; pendiente de PR de F00b junto con T13a–T13d) |
| T08 | presentation | StageBar | src/shared/ui/stage-bar/* + spec | Criterio 2 de spec-ui | Hecho (c07697d) |
| T09 | presentation | PageHeader, ButtonGroup, Tabs, FilterBar | src/shared/ui/* + specs | Una acción principal; filtros recordados por vista | Hecho (4509807) |
| T10 | presentation | DataTable, StatusChip, estados vacío/cargando/error | src/shared/ui/* + specs | Criterio 6 de spec-ui | Hecho (c1ab158) |
| T11 | presentation | UndoToast (servicio + componente), Dialog, InlinePanel | src/shared/ui/*, infrastructure/services/notification.service.ts + specs | Criterio 5; foco atrapado y Esc en Dialog | Hecho (a88fb24) |
| T12 | infra | Port PendingCountPort + adapter mock (+ HTTP marcado FALTA) | features/shell/infrastructure/* + spec | El contador del menú sale del mock | Hecho (1df1f71) |
| T13a | infra + rutas | Códigos de rol en las rutas según la matriz fija (D2, D4, D5, D6) y `verificado.guard` con los 3 roles del comité | features/{ai-assistant-admin,audit,notifications,reports,resolutions,investigador,protocols,evaluations}/routes.ts, features/dashboard/routes.ts, src/infrastructure/guards/verificado.guard.ts + specs | Ningún `data.roles` usa códigos fuera de `Role.all()`; la tabla ruta→roles de D2/D4/D5 y las pruebas de `verificado.guard` están en verde | Hecho (bfd2dfc; 590 pruebas; mutaciones M1–M5 detectadas) |
| T13b | presentation | Providers de shell (`MenuConfigPort` y `SHELL_PROVIDERS`, hoy sin registrar) + AppShell de la Secretaría con menú lateral de 5 entradas y barra superior | features/shell/shell.providers.ts, src/app/app.config.ts, features/shell/presentation/app-shell/* + spec | Criterio 1 de spec-ui | Hecho (d87b76b; corrección 41a8571: búsqueda oculta, `SessionUserPort`, `MenuConfigPort` solo en app.config.ts, contador sin mock en la app real; 618 pruebas; mutaciones A–H detectadas) |
| T13c | presentation | Selector de rol con navegación al inicio de cada rol | features/shell/presentation/app-shell/* (selector) + spec | Criterios 3 y 8 de spec-ui | Hecho (7ee153a; 627 pruebas; mutaciones M1–M6 detectadas; `ROLE_HOME` en features/shell/domain/role-home.ts; selector también en DashboardPage) |
| T13d | presentation + app | Rutas nuevas bajo el AppShell (`/pendientes`, `/protocolos`, `/convocatorias`, `/reportes`, `/configuracion`) con lazy loading, redirects desde `/dashboard/...` donde haya equivalente y `RoleGuard` que redirige al inicio del rol activo | src/app/app.routes.ts, features/shell/presentation/app-shell/* + spec | Criterio 4 de spec-ui | Hecho (9a738e3 T13d-0, 52aabb3 T13d-1, fe4058b T13d-2, 88e1ff8 T13d-3 un solo AppShell, T13d-4 403 del login y OTP; 699 pruebas; mutaciones M0–M17, N1–N3 y K1–K5 detectadas, ver auditorías T13d, T13d-3 y T13d-4; decisiones D9–D15 en spec-ui §2 y §7) |
| T14 | — | Retirar solo lo que quede sin uso tras F00b (DashboardPage, sidebar, menu-ui.config.ts, permissions.directive.ts y dashboard-routing.module.ts, con sus pruebas, cuando ningún rol los use) | — | No quedan imports de código retirado; build y pruebas en verde. `DashboardPage`, el `sidebar` y `menu-ui.config.ts` siguen vivos para PRESIDENTE, EVALUADOR e INVESTIGADOR. Tras T13d-3: el padre `dashboard` con `DashboardPage` (`DASHBOARD_ROUTES`) se retira cuando ningún rol lo use; el hijo `dashboard` del AppShell (`SECRETARIA_DASHBOARD_ROUTES`), cuando F01–F08 muevan las pantallas de la Secretaría a sus rutas nuevas; el padre de respaldo sin layout de `app.routes.ts`, junto con `DashboardPage`; la rama `SECRETARIA` de `DashboardHomePage`, cuando `/pendientes` tenga su pantalla de F01. También van aquí `SHELL_PROVIDERS` vacío y el cambio de nombre de `auth-session-roles.adapter.ts` | Parcial (04/11/2026, rama `chore/t14-retiro-parcial`): retirados `shared/directives/permissions.directive.ts`, `dashboard/presentation/dashboard-routing.module.ts` y `features/shell/shell.providers.ts` (0 usos; ninguno tenía spec propio salvo `shell.providers.spec.ts`, cuyas 4 pruebas comprueban `appConfig` y se movieron a `src/app/app.config.shell.spec.ts` sin las aserciones sobre `SHELL_PROVIDERS`); `auth-session-roles.adapter.ts` → `auth-session.adapter.ts` (en `eslint.config.js` solo cambió la ruta de la excepción). 699 pruebas (sin cambio), lint 75 avisos (el aviso `no-explicit-any` era de `permissions.directive.ts`). Sigue pendiente lo que depende de `DashboardPage` y de F01 |
| T14b | docs | Regla de uso de StatusChip con ProtocolUI (no había duplicado) | specs/F00-base/plan.md (§8, §9, §10) | Regla escrita en plan §9; ningún mapeo estado→texto ni estado→tono fuera de ProtocolUI | Hecho (6bae87e) |
| T14d | presentation | Confirmación de acciones irreversibles: `ConfirmationService`, variantes y estado «enviando» de `Dialog`, cableado en los 15 puntos irreversibles de spec-ui §11 D17 (v0.13) más pronunciamiento y revocar acceso, retiro de `ConfirmDialogComponent`, `NotificationService.confirm()` y `user-list`, y corrección de la prueba de foco. Partes T14d-0 a T14d-4 en «Confirmación de acciones irreversibles» | spec-ui §11, plan §2 (T14d) | Criterios 14 a 21 de spec-ui; ningún punto irreversible de D17 sin confirmación | Hecho en la rama (25/12/2026), ver «Resultados de T14d» |
| T14e | presentation | `UndoToast` con Deshacer en las acciones reversibles de spec-ui §11 D17 (hoy: aprobar o rechazar un documento del checklist, `protocol-validation-detail.page.ts:1150`; sin prioridad, reenviar la invitación de un usuario, `user-management.page.ts:334`, spec-ui v0.13). **Registrada en T14d, sin implementar**; necesita un Paso 0 propio (¿hay una acción inversa en el backend o basta con volver a validar con la acción contraria?) | spec-ui §6.2 y §11 D17 | Criterio 5 de spec-ui en ese punto | Por hacer |
| T15 | arquitectura | Regla o prueba de capas (presentation sin HttpClient ni infrastructure; domain sin @angular), con la única excepción de plan §2 | eslint no-restricted-imports o spec | Romper la regla hace fallar el lint o la prueba | Hecho (1eb90e8) |
| T16 | — | Revisión final: build prod, pruebas, lint, visto bueno contra el canvas | — | Capturas del AppShell y StageBar comparadas con el diseño | Pendiente |

## Encabezado del protocolo (EP, desde el 17/11/2026)

Rama de EP1: `feat/f00-ep1-encabezado-protocolo` (desde `dev` `2b9b451`). Spec: spec-ui §5 (v0.8) y criterios 9 a 11; la adopción en el espacio, F10 D18. Cada EP2 a EP8 es una tarea y un PR aparte, en este orden.

| # | Capa | Tarea | Archivos | Terminado cuando… | Estado |
|---|---|---|---|---|---|
| EP1 | shared + protocols | `ProtocolHeaderComponent`, rediseño de `StageBar`, `protocolStatusTone` (regla T14b), mapper estricto del encabezado y adopción en el espacio del protocolo (sin `premium-header` ni colores fijos; el `<nav>` de las pestañas con `aria-label="Pestañas del protocolo"`) | plan §2 (EP1) | Criterios 9 a 11 de spec-ui y EARS 46 a 51 de F10; pruebas y mutaciones en verde | Hecho (`16f3b8e`) |
| EP1b | protocols + infraestructura compartida | Encabezado y pestaña Información desde el backend (TSK-001.27, backend `dev` `3d00183`): `mapToEntity` lee `principalInvestigator.fullName` y `studyType`/`riskLevel` como texto (`ProtocolEntity` con `string \| null`); el mapper estricto del encabezado lee `etapa` (orden de `Stage`, sin `etapaOrden`) y distingue `riskLevel` `null` (`Sin fijar`) de la clave ausente; la barra del espacio deja el cálculo temporal de D13 (se retiran `workspaceStageCode` y su tabla); la pestaña Información muestra `Sin investigador principal`, `Sin tipo de estudio` y el riesgo siempre. Rama `feat/ep1b-encabezado-desde-backend` | `src/infrastructure/adapters/protocol-api.adapter.ts` + spec nuevo, `src/domain/entities/protocol.entity.ts`, `features/protocols/domain/{protocol-header,workspace-status}.ts` + specs, `features/protocols/infrastructure/protocol-header.mapper.ts` + spec, `protocol-workspace.component.ts` + spec, `tabs/protocol-detail-tab.component.ts` + spec | Criterio 13 de spec-ui y EARS 22 y 52 a 55 de F10; mutaciones M1 a M6 detectadas; tsc, `ng test`, build y eslint sin empeorar | Hecho (`c539e1d`) |
| EP2 | presentation | Validación de documentos: `ProtocolHeader` en `protocol-validation-detail` y retiro del `official-header` con sus rellenos (coordinar con TSK-F02-3) | `protocols/presentation/pages/protocol-validation-detail/*` | Sin `'TRÁMITE EN PROCESO'`, `'1.0'` ni `'No especificado'` | Por hacer |
| EP3 | presentation | Dictámenes / consolidación (`evaluation-consolidation`) | `evaluations/presentation/pages/evaluation-consolidation/*` | Encabezado común y sin el encabezado propio | Por hacer |
| EP4 | presentation | Emitir resolución (`resolution-generator`), con la acción y su motivo (canvas EmitirResolucion) | `resolutions/presentation/pages/resolution-generator/*` | Sin `'PRT-' + id` | Por hacer |
| EP5 | presentation | Subsanación (detalle) | `evaluations/presentation/pages/subsanacion/*` | Sin `'Protocolo de Investigación'` | Por hacer |
| EP6 | presentation | Evaluador: `evaluation-form` y `peer-risk-assessment` (se retira la barra fija de 5 pasos, `peer-risk-assessment.page.ts:90-130`) | `evaluations/presentation/pages/{evaluation-form,peer-risk-assessment}/*` | La etapa sale de la regla común | Por hacer |
| EP7 | presentation | Reasignación de evaluadores | `evaluations/presentation/pages/reassignment/*` | Encabezado común | Por hacer |
| EP8 | presentation | Seguimiento y Renovación: hoy no cargan el protocolo; necesitan su `:id` y sus datos | `follow-up/*`, ~~`renewals/*`, `investigador/.../renovaciones/*`~~ (retiradas en F07-T01, 24/12/2026: Renovación es la etapa `workspace/:id/renewal`, dentro del espacio y con su encabezado) | Encabezado común con datos reales | Por hacer (Renovación: F07-T01) |
| EP-T | shared | Componente de pestañas por enlaces para las pestañas propias de cada pantalla de un protocolo: `<nav aria-label="Pestañas del protocolo">` con enlaces y `aria-current="page"` en la activa (`Tabs` es un `tablist` de botones y no sirve para rutas) | `src/shared/ui/` (nuevo) | Lo usa el espacio en lugar de su `tab-strip` | Por hacer |

**Resultados de EP1 (17/11/2026):**
- Línea base (`ep1-base-20261117-1039`): 1410 pruebas; `tsc` de app y de spec con exit 0; `npx eslint` con 0 errores y 68 avisos; build de producción con exit 0 y 19 avisos.
- Después (verificación 3, tras la revisión impeccable): **1462 pruebas** (+52: StageBar +6, ProtocolHeader 14, `protocolStatusTone` 3, `protocolVersionLabel` 3, mapper 8, adapter 4, servicio +4, espacio +10); `tsc` de app y de spec con exit 0; `npx eslint` con 0 errores y 68 avisos (ninguno en el código cambiado); build de producción con exit 0 y 19 avisos.
- Mutaciones (cada una revertida editando y comprobada con `cmp`; M1 a M5 con las 8 specs de EP1, M6 a M19 en primer plano con solo las specs que las cubren; M6 se repitió desde cero porque la primera corrida se cortó por memoria):

| Mutación | Qué se rompió | Resultado |
|---|---|---|
| M1 | StageBar: texto oculto como antes, sin "etapa actual" | 2 fallan |
| M2 | StageBar: sin consulta de contenedor (`overflow-x: auto`) | 2 fallan (3×2 y 2×3) |
| M3 | StageBar: sin "✓" en las terminadas | 1 falla |
| M4 | StageBar: sin `aria-current` | 4 fallan |
| M5 | ProtocolHeader: muestra también los pares sin valor | 3 fallan |
| M6 | ProtocolHeader: relleno `'S/C'` sin código ni versión | 1 falla |
| M7 | ProtocolHeader: ranura sin `select` | 1 falla |
| M8 | `protocolVersionLabel`: `v` + el texto tal cual | 5 fallan |
| M9 | Mapper: `'Sin título'` | 2 fallan |
| M10 | Mapper: versión 1 por defecto | 2 fallan |
| M11 | Servicio: no vacía el encabezado al cambiar de `:id` | 1 falla |
| M12 | Servicio: no guarda el encabezado | 3 fallan |
| M13 | Espacio: color fijo en las pestañas | 1 falla |
| M14 | Espacio: `<nav>` sin `aria-label` | 1 falla |
| M15 | Espacio: `'Sin título'` en el encabezado | 1 falla |
| M16 | Espacio: chip de estado siempre gris | 1 falla |
| M17 | Espacio: versión sin `protocolVersionLabel` | 2 fallan |
| M18 | `protocolStatusTone`: `pending` en gris | 3 fallan |
| M19 | Espacio: vuelve el `<main>` anidado | 1 falla |

- Revisión impeccable (audit): un hallazgo P1 corregido, el espacio tenía un `<main>` dentro del `<main>` del AppShell (dos landmarks main); ahora es un `<div>`, con su prueba y la mutación M19. Contraste revisado con los tokens: `--c-text-2` (#475569) sobre `--c-surface` da más de 7:1; la barra de las pendientes (`--c-border`) es de bajo contraste, pero el estado también se dice con el "✓", el peso del texto y el texto oculto (P3, sin cambio).
- Prueba de humo en el navegador contra el backend: NO EJECUTADO.

**Pendientes anotados en EP1 (17/11/2026):**
- La pestaña Resumen muestra `'Cargando...'` para siempre en el investigador principal (`protocol-detail-tab.component.ts:58`), porque `GET /protocols/:id` no lo trae.
- Diferencia de etapa entre el espacio y el listado para APROBADO con resolución (spec-ui §10); la resuelve la etapa en `GET /protocols/:id` (TSK-001.3).
- Datos del encabezado que faltan en el backend: investigador principal, nivel de riesgo, sesión y fecha (spec-ui §8).
- Dos `GET /protocols/:id` por carga del espacio (plan §10).

**Resultados de EP1b (18/11/2026, código `c539e1d`; docs `8e377c3`; backend `dev` `3d00183`):**
- Línea base (`dev` `f23a237`): `npx tsc -p tsconfig.app.json --noEmit` exit 0; `npx ng test --watch=false --browsers=ChromeHeadless` `Executed 1475 of 1475 SUCCESS`; `npx ng build --configuration production` exit 0 con 19 líneas `WARNING` (las de `canvg`/`core-js`); `npx eslint` de los 7 archivos de código: 0 problemas.
- Verificación final (dos veces): `tsc` exit 0; `ng test` `Executed 1478 of 1478 SUCCESS` las dos veces; build de producción exit 0 las dos veces, 19 líneas `WARNING` como la línea base; `npx eslint` de los 7 archivos de código: 0 problemas las dos veces; las 9 specs tocadas con `--no-ignore`: 0 problemas; `npx eslint src`: 68 avisos y 0 errores, como la línea base.
- Pruebas: +19 nuevas (mapper 3, `riskLevelFactValue` 3, `isAssignmentStatus` 1, la que comprueba que `workspaceStageCode` ya no se exporta 1, pestaña Información 3, espacio 3 y `protocol-api.adapter.spec.ts` nuevo con 5) y −16 de la etapa temporal retirada (`workspaceStageCode`): de 1475 a 1478.
- Mutaciones (cada una aplicada y revertida por un script que restaura los bytes y compara el hash de `git diff`: "REVERTIDO: OK" en todas; `npx ng test --watch=false --browsers=ChromeHeadless --include=<spec>`):

| Mutación | Qué se rompió (código anterior) | Prueba que falla | Resultado |
|---|---|---|---|
| M1 | `mapToEntity` vuelve a `String(raw.principalInvestigator \|\| …)` | `GET /protocols/:id: investigador por fullName, tipo de estudio y riesgo como texto`; `GET /protocols (lista con el objeto principalInvestigator): ninguna fila dice «[object Object]»` | `2 failed, 3 passed` |
| M1b | Solo la forma objeto (primera versión de EP1b): el texto de `GET /reception/protocols` se pierde | `GET /reception/protocols manda el investigador como texto: se conserva el nombre` | `1 failed, 4 passed` |
| M2 | La pestaña vuelve a `\|\| 'Cargando...'` | `sin datos usa los textos vacíos de la spec, nunca «Cargando...» ni «[object Object]»` | `1 failed, 15 passed` |
| M3 | El tipo de estudio vuelve a `studyType?.nombre \|\| type` | `muestra el nombre del investigador principal, el nombre del tipo de estudio y el riesgo`; `sin datos usa los textos vacíos…` | `2 failed, 14 passed` |
| M4 | La barra vuelve al cálculo de D13 desde el estado (tabla de `dev`) | `D19: APROBADO con etapa SEGUIMIENTO del backend marca Seguimiento (sin cálculo desde el estado)`; `D19: sin etapa del backend (null o desconocida) no muestra la barra, aunque el estado se reconozca` | `2 failed, 50 passed` |
| M5 | El riesgo `null` vuelve a ocultarse (`riskLevel ?? null`) | `D19: riskLevel null es un estado real: «Nivel de riesgo: Sin fijar»` | `1 failed, 51 passed` |
| M6 | El mapper deja de leer `etapa` (`stage: null`) | `lee código, versión, título, riesgo y etapa del objeto solo`; `D19: la etapa sale de etapa y su orden de Stage, sin mirar etapaOrden`; `un campo con otro tipo lanza ContractError con su ruta` | `3 failed, 60 passed` (mapper + espacio) |

- M2 a M6 se midieron antes de agregar `principalInvestigatorName` al adapter; ese cambio no toca sus archivos ni sus specs. M1 se volvió a medir después, junto con M1b.

**Notas de EP1b (18/11/2026):**
- Hallazgo en la verificación: `GET /reception/protocols` manda `principalInvestigator` como texto (`reception.service.ts:188-191` del backend), y `getReceptionProtocols` (lo usan `dashboard.facade.ts:66`, `secretariat-dashboard.service.ts:128`, `load-reception-protocols.use-case.ts:12` y `load-validation-queues.use-case.ts:17`) pasa por `mapToEntity`; el adapter acepta las dos formas (M1b). D19 (4) se precisó en este commit de docs, después del código.
- Usos que cambiaron por `ProtocolEntity.studyType` y `riskLevel` como `string | null` (solo lo que marcó `tsc` o el compilador de plantillas): `protocol-workspace.component.ts` (modal de pares: `studyType.nombre` = `p.studyType ?? ''` e `id: 0`, que ya era 0 porque `studyType` llegaba como texto) y la plantilla de `protocol-detail-tab.component.ts`. `editar-protocolo.page.ts:203` usa su propio tipo (`ProtocoloEdicion`) y no cambió.
- En `mapToEntity`, `type` y `studyTypeCode` dejaron de leer `studyType?.code`, que con `studyType` como texto siempre era `undefined`: mismo resultado.
- El nivel de riesgo salió de "Detalles adicionales" de la pestaña Información y va siempre en la primera tarjeta; `hasDeferredData()` ya no lo cuenta.
- Sin probar en el navegador contra el backend local: NO EJECUTADO en esta tarea.

**Pendiente anotado en EP1b (18/11/2026), sin tarea asignada:** el backend ya puede devolver el perfil `'BIOETICO'` (TSK-002-N50) y el frontend no lo reconoce. Sitios: (1) `PEER_EVALUATOR_PROFILES` (`src/domain/entities/peer-evaluation.entity.ts:99-104`, 4 perfiles sin Bioético, y la nota de `:113`); (2) las etiquetas de `src/features/evaluations/presentation/utils/active-assignment-view.util.ts:16-31` (mostraría el código tal cual); (3) `normalizeProfile` de `src/features/evaluations/presentation/utils/reassignment-candidates.util.ts:29-39` (devolvería `null`); (4) los catálogos aparte de `src/domain/entities/evaluator.entity.ts:1` (`'BIOETICA'`, `'METODOLOGIA'`) y de `src/features/evaluations/presentation/pages/subsanacion/subsanacion.page.ts:1328-1336` (mapa local). No se toca en EP1b. **Asignado el 19/11/2026 a F03 AP1** (`specs/F03-asignacion/spec-ui.md` D9, rama `feat/asignacion-presidenta`): los sitios (1) a (3) se alinean con `BIOETICO`; de (4), `evaluator.entity.ts` pasa a los códigos del backend y `subsanacion.page.ts` (que recibe el nombre del perfil, no el código) solo agrega la etiqueta de Bioético.

**Prueba intermitente anotada el 19/11/2026 (línea base de F03 AP1, `444c49f`), sin tarea asignada:** «NuevoProtocoloPage — paso 1 Datos (F09-9, C2, C2b y C2c) nuevo diseño (D15, C2d) con el teclado: enfocar el ⓘ lo abre y Enter (clic sin puntero) no lo cierra» (`src/features/investigador/presentation/pages/nuevo-protocolo/nuevo-protocolo.page.spec.ts:1076`) falló en 1 de 4 corridas completas de `npx ng test --watch=false` (`Expected undefined to be 'Pide la carta de interés institucional (Anexo 5)…'`); en otra corrida fallaron 2 pruebas cuyos nombres no se capturaron. No se comparó en `dev`: no se declara preexistente ni se corrige en F03. **Actualización (19/11/2026, verificación de F03 AP1):** se comparó en la línea base con tres corridas completas en un worktree de `444c49f`: esta prueba falló en las tres, y «DialogComponent al abrir, el foco entra al diálogo y queda atrapado» (`src/shared/ui/dialog/dialog.component.spec.ts:71`) en dos (`2 FAILED, 1476 SUCCESS` · `1 FAILED, 1477 SUCCESS` · `2 FAILED, 1476 SUCCESS`). Las dos son preexistentes e intermitentes, de foco; sin tarea asignada.

## Ajustes del AppShell (SH, desde el 17/11/2026)

Rama de SH1: `feat/f00-sh1-margen-movil` (desde `dev` `d9728c4`). Spec: spec-ui §3 y §4 (v0.9, D16 de F00) y criterio 12.

| # | Capa | Tarea | Archivos | Terminado cuando… | Estado |
|---|---|---|---|---|---|
| SH1 | shared + presentation | Margen lateral del contenido según la ventana (hallazgo de C5: 2.5rem fijo deja 240 px a 320 px): token `--shell-gutter` en `_tokens.scss` (2.5rem desde 1024 px, 1.5rem de 600 a 1023 px, 16 px por debajo de 600 px) y `.shell-content` lo usa; el margen vertical, el menú y la barra no cambian | `src/styles/_tokens.scss`, `features/shell/presentation/app-shell/app-shell.component.{scss,spec.ts}` | Criterio 12 de spec-ui; a 320, 599, 600, 1023 y 1024 px el margen es el esperado y a 320 px no hay desplazamiento horizontal; mutaciones M1 y M2 detectadas | Hecho (`5a34f61`) |

**Resultados de SH1 (17/11/2026):**
- Paso 0: el margen vivía solo en `.shell-content` (`padding: 2.5rem`, `app-shell.component.scss:338-345`); no había token de espaciado en `_tokens.scss`, por eso se creó `--shell-gutter`. Ninguna pantalla depende de ese margen: no hay márgenes laterales negativos ni `100vw` (solo `margin` verticales negativos en `reassignment.page.scss:79` y `mis-pendientes.page.scss:12`, y `max-width: calc(100vw - 2rem)` en `undo-toast`, que va fuera del contenido); `mis-protocolos` y el espacio del protocolo usan `max-width` solo como tope.
- Línea base (`dev` `d9728c4`, archivos `base-*-20261117.txt`): 1464 pruebas; `tsc` de app y de spec con exit 0; `npx eslint src` con 0 errores y 68 avisos; build de producción con exit 0 y 19 avisos.
- Después (dos vueltas iguales): **1475 pruebas** (+11 en `app-shell.component.spec.ts`: margen a 320, 599, 600, 1023 y 1024 px; menú de 280 px y barra de 64 px en esos anchos; sin desplazamiento horizontal a 320 px); `tsc` de app y de spec con exit 0; `npx eslint src` con 0 errores y 68 avisos (los `*.spec.ts` están fuera del lint por la configuración); build de producción con exit 0 y 19 avisos.
- Las pruebas copian el AppShell ya dibujado y todas las reglas CSS de la página a un iframe del ancho pedido, para que las consultas `@media` se evalúen contra ese ancho (Karma tiene una sola ventana).
- Mutaciones (revertidas copiando el archivo guardado y comprobadas con `cmp`; solo con `app-shell.component.spec.ts`):

| Mutación | Qué se rompió | Pruebas que fallan | Tests |
|---|---|---|---|
| M1 | `.shell-content` vuelve a `padding: 2.5rem` (código anterior) | a 320, 599, 600 y 1023 px el contenido deja el margen esperado | 4 failed, 69 passed |
| M2 | Sin el paso de 600 px (se quita `@media (max-width: 599.98px)` del token) | a 320 y 599 px el contenido deja 16 px | 2 failed, 71 passed |

- Revisión impeccable (audit, sin cambios): sin colores nuevos ni valores fijos fuera del token. Notas, sin corregir porque quedan fuera de SH1: (1) de 600 a 1023 px la barra superior deja 16 px y el contenido 24 px, así que sus bordes izquierdos no se alinean (8 px); (2) el espacio del protocolo suma su propio relleno (`clamp(16px, 3vw, 24px)`, `protocol-workspace.component.ts:183-289`), así que a 320 px su encabezado queda en 256 px (antes 208 px).
- Capturas a 320 px del espacio del protocolo y de Mis protocolos: NO EJECUTADO (el backend local no respondía en `localhost:3000` y sin inicio de sesión no se llega a esas pantallas). Lo que sí está medido: a 320 px el contenido mide 288 px; `mis-protocolos.page.spec.ts` ya comprueba que la página no se desborda a 240 px, y el `StageBar` de EP1 pasa a 2×3 por debajo de 400 px de barra.

## Confirmación de acciones irreversibles (T14d, desde el 25/12/2026)

Rama: `feat/f00-t14d-confirmacion` (desde `dev` `150d80e`). Spec: spec-ui §11 (v0.12), D17 a D24, y criterios 14 a 21; plan §2 (T14d). Un solo PR: al cerrarlo no queda ningún punto irreversible de D17 sin confirmación. Cada parte es un prompt y un commit de código; los resultados van en el commit de docs del final.

| # | Tarea | Archivos | Terminado cuando… | Estado |
|---|---|---|---|---|
| T14d-0 | Investigar y corregir la prueba intermitente de foco de `Dialog` (D24), **antes** de cambiar el componente | `src/shared/ui/dialog/dialog.component.spec.ts` (y lo que la evidencia señale) | Ver «T14d-0: cómo se investiga». Criterio 21 | Hecho (`261787d`) |
| T14d-1 | La pieza: `tone`, `busy` y `busyLabel` en `Dialog`; `ConfirmationService`, `ConfirmationHost` y `ConfirmationBody`; tokens `--c-danger`; anfitrión en `AppComponent` | `src/shared/ui/{dialog,confirmation}/*`, `src/styles/_tokens.scss`, `src/app/app.component.ts` + specs | Criterios 15 a 19 con pruebas en `shared/ui`; mutaciones M1 a M8 detectadas | Hecho (`71920d1`) |
| T14d-2 | Cablear los puntos del investigador y del evaluador: D17 filas 1, 2, 3, 4, 12, 13 y 14 | `nuevo-protocolo`, `protocol-validation-detail` (subsanación), `follow-up-stage`, `renewal-stage`, `evaluation-form`, `peer-risk-assessment`, `follow-up-reports` + specs | Criterio 14 en cada punto; mutación «llamar al caso de uso sin confirmar» detectada en cada uno | Hecho (`8f3a753`) |
| T14d-3 | Cablear los puntos de la Secretaría y de quien asigna: D17 filas 6 a 11, 15 y 16, y pasar el pronunciamiento al servicio | `protocol-validation-detail` (finalizar), `peer-assignment-form`, `calls-management` (convocatoria y pronunciamiento), `resolution-stage` (las dos ramas), `evaluation-consolidation`, `resolution-generator`, `template-management`, `ai-assistant-admin` + specs | Criterio 14 en cada punto; sin `app-dialog` ni signal de pendiente en `resolution-stage` y `calls-management` | Hecho (`17248e9` spec 0.14, `62fb99c`) |
| T14d-4 | Revocar acceso al servicio; dos pasos con `busy` y `ConfirmationBody` (D22); retirar `ConfirmDialogComponent`, `NotificationService.confirm()` y `user-list` (D23) | `user-management.page.ts`, `otorgar-prorroga.dialog.ts`, `editar-parametro.dialog.ts`, `notification.service.ts` + specs; se borran `confirm-dialog.component.ts` y `user-list.component.ts` | Criterio 20 con la salida de `git grep` pegada antes y después de borrar; build de producción en verde | Hecho (`4efdb81`) |

**T14d-0: cómo se investiga (D24).**
1. Corridas completas con la semilla de Jasmine a la vista: una configuración de Karma temporal en `%TEMP%` (no se commitea) con `client.jasmine.random: true` y un reportero que imprima la semilla, pasada con `--karma-config`. Al menos 5 corridas; se anotan la semilla y las pruebas que fallan en cada una.
2. Si falló: repetir 3 veces con la misma semilla (`client.jasmine.seed`).
   - Falla siempre con esa semilla → **depende del orden (H1).** Se busca la prueba anterior que deja el estado: en la corrida que falla se registra, justo antes de la comprobación, `document.activeElement`, los hijos de `body` y si hay contenedores de superposición del CDK. La corrección va en la prueba que deja el estado (limpieza en su `afterEach`) o, si es estado global que ninguna prueba debería dejar, en una limpieza explícita del `beforeEach` de `dialog.component.spec.ts`, con la razón escrita.
   - Falla a veces con la misma semilla → **depende del tiempo (H2).** La prueba espera la señal real del enfoque (el render que corre `afterNextRender`) en lugar de suponerla con `whenStable()`; si la causa está en el componente, se corrige ahí.
3. Prohibido: reintentar, alargar esperas, `xit` o `pending()`, quitar la comprobación del foco o cambiar `random` en la configuración del repositorio.
4. Terminado: la causa queda escrita con su evidencia (semillas, salidas) y la prueba pasa en 5 corridas completas seguidas. Mutación: volver a la versión anterior de la prueba o del componente y mostrar que con la semilla que fallaba vuelve a fallar (si la causa es de orden), o escribir «no detectable: <razón>» si es de tiempo.
5. Si la causa es la misma que la del ⓘ de `nuevo-protocolo.page.spec.ts` (nota del 19/11/2026), se anota aquí sin corregirla.

**Mutaciones previstas de T14d-1** (cada una reproduce la regla quitada):

| # | Mutación | Debe fallar |
|---|---|---|
| M1 | `accept()` sin la guarda de «en curso» | Un segundo clic durante la acción llama dos veces a `action` |
| M2 | Esc o Cancelar cierran con `busy` | La confirmación en curso no se cierra con Esc ni con Cancelar |
| M3 | `cancel()` llama a `action` o emite | Cancelar termina sin emitir y sin llamar a `action` |
| M4 | No cerrar en `NavigationStart` | Cambiar de ruta cierra la confirmación como cancelada |
| M5 | Abrir una segunda confirmación encima | La segunda llamada termina sin emitir y no reemplaza a la primera |
| M6 | Cambiar el mapeo de variantes (`peligro` → tono azul) | El ícono y el tono de cada variante |
| M7 | Mostrar los pares sin valor | Un par vacío o con solo espacios no aparece |
| M8 | Cerrar la confirmación al pulsar el botón principal, antes de que termine la acción | Mientras la acción está en curso, la confirmación sigue abierta con `aria-busy` |

En T14d-2 y T14d-3, la mutación de cada punto es el código anterior: llamar al caso de uso directo, sin `confirm()`. En T14d-4: volver a abrir `ConfirmDialogComponent` en revocar acceso, y volver a simular el envío con `confirmDisabled` en los dos pasos.

**Clasificadas en la revisión de la spec (25/12/2026, v0.13):** subir el PET del asistente IA es irreversible y entra en T14d-3 (D17 fila 16); reenviar la invitación de un usuario es reversible y pasa a T14e, sin prioridad. `PeerRiskAssessmentFormComponent` (`evaluations/presentation/components/peer-risk-assessment-form/`) no lo abre ningún archivo; su retiro no es parte de T14d.

### Resultados de T14d (25/12/2026)

Commits de la rama, en orden: `8d0f75d` (spec 0.12), `def0fc5` (spec 0.13), `261787d` (T14d-0), `71920d1` (T14d-1), `8f3a753` (T14d-2), `17248e9` (spec 0.14, carta firmada 9a/9b/9c), `62fb99c` (T14d-3), `4efdb81` (T14d-4). Línea base en `dev` `150d80e`: `tsc` app y spec exit 0; `npx eslint "src/**/*.ts"`: 0 errores, 64 avisos.

**T14d-0 (D24).** Corridas completas con semilla fija (configuración de Karma temporal fuera del repositorio, `client.jasmine.seed`): 10101, 20202 y 30303 con 2256 SUCCESS; 40404 y 50505 con 2 FAILED. Al repetir: 40404 dio 2 / 1 (solo el ⓘ) / 2 FAILED, y 10101 dio 2 / 2 FAILED. La misma semilla pasa y falla, así que no depende del orden (H1 descartada). Diagnóstico con registro temporal: cuando pasa, `document.hasFocus()` es `true`; cuando falla es `false` y el foco queda en el `cdk-focus-trap-anchor`. **Causa:** Chrome no dispara `focus` en un elemento si su ventana no tiene el foco del sistema, y entonces el ancla del CDK no redirige el foco. **Corrección:** `focusAnchor()` de la prueba despacha el `FocusEvent('focus')`; con `hasFocus() === false`, la prueba de `Dialog` pasa. Criterio 21: 5 corridas completas seguidas con `npx ng test --watch=false`: 1 FAILED (ⓘ), 1 FAILED (ⓘ), 2256 SUCCESS, 2256 SUCCESS, 1 FAILED (ⓘ); la prueba de `Dialog` pasó en las 5. Mutación: el código anterior (sin `focusAnchor`) falla cuando la ventana no tiene el foco (diag-b, diag-c); no se puede forzar a voluntad, porque depende del foco de la ventana. El ⓘ de `nuevo-protocolo.page.spec.ts` («con el teclado: enfocar el ⓘ lo abre…») tiene la misma causa (`FocusMonitor` depende del evento `focus`): se anota y no se corrige en T14d.

**T14d-1.** `shared/ui`: TOTAL 150 SUCCESS. Mutaciones (todas detectadas):

| # | Qué se rompió | TOTAL |
|---|---|---|
| M1 | `accept()` sin la guarda de «en curso» | 1 FAILED, 149 SUCCESS |
| M2a | `Dialog` cierra con Esc o Cancelar estando `busy` | 3 FAILED, 147 SUCCESS |
| M2b | `cancel()` del servicio sin la guarda de «en curso» | 1 FAILED, 149 SUCCESS |
| M3 | `cancel()` llama a `accept()` | 4 FAILED, 146 SUCCESS |
| M4 | No cerrar en `NavigationStart` | 1 FAILED, 149 SUCCESS |
| M5 | Abrir una segunda confirmación encima | 1 FAILED, 149 SUCCESS |
| M6a | `peligro` con el ícono `send` | 1 FAILED, 149 SUCCESS |
| M6b | Botón de `peligro` con `--c-primary` | 1 FAILED, 149 SUCCESS |
| M7 | Mostrar los pares sin valor | 3 FAILED, 147 SUCCESS |
| M8 | Cerrar al pulsar el botón principal, antes de terminar la acción | 3 FAILED, 147 SUCCESS |

M6b, M7 y M8 se repitieron después de corregir la reversión de M6b; la tabla da la segunda medición (la primera dio 4 FAILED en M7 y M8).

**T14d-2** (D17 filas 1 a 4 y 12 a 14). Mutación de cada punto: el código anterior, que llamaba al caso de uso sin confirmar.

| Punto | Pruebas que fallan | TOTAL |
|---|---|---|
| 1 `nuevo-protocolo` | «Enviar abre la confirmación «envio»…»; «Cancelar no envía y deja el paso 3 como estaba» | 2 FAILED, 123 SUCCESS |
| 2 `protocol-validation-detail` (subsanación) | «Enviar subsanación abre la confirmación «envio»…»; «Cancelar no envía» | 2 FAILED, 44 SUCCESS |
| 3 `follow-up-stage` | «elegir el archivo abre la confirmación «envio»…»; «Cancelar no sube el informe…»; «un archivo que no es PDF muestra el error en la tarjeta sin abrir la confirmación» | 3 FAILED, 14 SUCCESS |
| 4 `renewal-stage` | «Enviar solicitud abre la confirmación «envio»…»; «Cancelar no envía, deja el archivo elegido…» | 2 FAILED, 21 SUCCESS |
| 12 `evaluation-form` | «Enviar abre la confirmación «envio»…»; «Cancelar no envía» | 2 FAILED, 2 SUCCESS |
| 13 `peer-risk-assessment` | «Enviar abre la confirmación «decision»…»; «Cancelar no sube el informe ni envía la propuesta» | 2 FAILED, 2 SUCCESS |
| 14 `follow-up-reports` | «Entregar revisión abre la confirmación «envio»…»; «Cancelar no entrega…» | 2 FAILED, 16 SUCCESS |

Verificación del paso: `tsc` exit 0; `eslint` 0 errores (los avisos son los mismos que en `dev`); suites tocadas juntas, 718 SUCCESS.

**T14d-3** (D17 filas 6 a 11, 15, 16 y pronunciamiento). Para el 8 y el 9 se reprodujo solo el cambio de cada uno, porque comparten archivo o la versión anterior no compila con la prueba nueva; para los demás, el archivo completo de la versión anterior.

| Mutación | Qué se rompió | TOTAL |
|---|---|---|
| 6 | Finalizar la revisión sin confirmar | 2 FAILED, 46 SUCCESS |
| 7 | Asignar evaluadores sin confirmar | 2 FAILED, 52 SUCCESS |
| 8 | Crear la sesión sin confirmar | 2 FAILED, 53 SUCCESS |
| Pronunciamiento | `calls-management` anterior, con su `app-dialog` propio (revierte también el 8) | 5 FAILED, 50 SUCCESS |
| 9b | Registrar la carta sin solicitudes sin confirmar | 3 FAILED, 42 SUCCESS |
| 9m | Sin el aviso previo del motivo de reemplazo | 1 FAILED, 44 SUCCESS |
| 10 | Emitir la resolución sin confirmar | 2 FAILED, 9 SUCCESS |
| 11 | Generar y enviar la resolución sin confirmar | 2 FAILED, 9 SUCCESS |
| 15 | Reemplazar el archivo del formato sin confirmar | 2 FAILED, 33 SUCCESS |
| 16 | Subir el PET sin confirmar | 3 FAILED, 5 SUCCESS |

La prueba «cancelar el diálogo no envía nada» del pronunciamiento no falla con el código anterior: ese código tampoco enviaba al cancelar. Verificación del paso: `tsc` exit 0; `eslint` 0 errores (avisos iguales a `dev`); suites tocadas juntas, 1058 SUCCESS.

**T14d-4.** Criterio 20, `git grep -n -e ConfirmDialogComponent -e confirm-dialog.component.ts -e NotificationService.confirm -e UserListComponent -e app-user-list -e ConfirmDialogData -- src`. Antes de borrar, 12 líneas: `user-list.component.ts` (2), `notification.service.spec.ts` (2), `notification.service.ts` (4) y `confirm-dialog.component.ts` (4). Después de borrar, 0 líneas (exit 1). Todos los `.confirm({` que quedan en `src` son de `this.confirmation` (`ConfirmationService`). `src/styles/confirm-dialog.component.scss` se queda, porque lo usa `conflict-dialog`.

| Mutación | Qué se rompió | Pruebas que fallan | TOTAL |
|---|---|---|---|
| M-R | `user-management` anterior, que revoca con `ConfirmDialogComponent` (se restauró también el componente) | «abre la confirmación «peligro» con Nombre y Roles…»; «Revocar acceso: revoca, avisa y recarga la lista»; «Mantener (cancelar) no revoca nada» | 3 FAILED, 9 SUCCESS |
| M-P | `otorgar-prorroga.dialog` anterior, que simula el envío con `confirmDisabled` | «el paso «confirmar» usa app-confirmation-body…»; «sin motivo no hay lista de pares»; «mientras otorga: aria-busy…» | 3 FAILED, 4 SUCCESS |
| M-E | `editar-parametro.dialog` anterior, igual | «el paso «confirmar» usa app-confirmation-body…»; «mientras guarda: aria-busy…» | 2 FAILED, 7 SUCCESS |

**Verificación final** (sobre `4efdb81`):
- `npx tsc -p tsconfig.app.json --noEmit` y `npx tsc -p tsconfig.spec.json --noEmit`: exit 0, dos veces.
- `npx eslint` sobre los 27 archivos `.ts` (sin pruebas) que cambia la rama: 0 errores y 5 avisos, los mismos que en `dev` archivo por archivo. `npx eslint "src/**/*.ts"`: 0 errores, 64 avisos, igual que la línea base.
- `npx ng test --watch=false`, tres corridas:
  - 2338 SUCCESS;
  - 1 FAILED, 2337 SUCCESS;
  - 1 FAILED, 2337 SUCCESS.

  La prueba que falla en la segunda y la tercera es el ⓘ de `nuevo-protocolo` (la nota de T14d-0). Ya fallaba de forma intermitente en la línea base sobre `dev` `150d80e`. Su código no cambia en la rama, y sola pasa en 3 de 3 corridas (125 SUCCESS). La prueba de `Dialog` pasó en las tres.
- `npx ng build --configuration production`: exit 0, dos veces; total inicial de 826.28 kB. Los únicos avisos son los de módulos no ESM de `canvg`/`core-js`, una dependencia externa.

**Desvíos y notas** (aprobados en la revisión de cada paso):
- T14d-1: la tabla de variantes vive en `dialog/dialog-tone.ts` y no en `confirmation.types.ts`, para que `Dialog` no dependa de `confirmation`.
- T14d-2: el resumen de la subsanación muestra Código y Título en lugar de «Documentos corregidos»; el de la renovación muestra solo Archivo.
- T14d-3, punto 10: el resumen no tiene «Resultado», porque la consolidación no tiene un resultado único (D21: el par no se agrega).
- T14d-3, punto 16: el título dice «Reemplazar el PET del asistente» también sin PET previo; en ese caso no aparece el par vacío «PET actual».
- T14d-3, punto 15: «Archivo actual» muestra solo el nombre del archivo, no la ruta interna.
- T14d-3, punto 9: el motivo de reemplazo vacío se avisa antes de abrir la confirmación, con `MENSAJE_MOTIVO_REEMPLAZO`, que ahora exporta `subir-carta-firmada.use-case.ts`. Antes lo rechazaba el caso de uso después de pulsar.
- T14d-3, pruebas: el `Router` simulado del bloque «ErrorInterceptor real» de `resolution-stage` recibe `events`, porque el servicio cierra la confirmación al navegar. En `calls-management`, la fecha esperada se calcula con `fechaHoraEcuador`, para que la prueba no dependa de la zona horaria.
- T14d-4, revocar el acceso: Cancelar dice «Mantener», como antes (D21 no fija el texto de Cancelar para esta fila). Si la revocación falla, la confirmación se cierra sin aviso, igual que antes: el código anterior tampoco manejaba el error.
- T14d-4, dos pasos (D22): los botones siguen diciendo «Aceptar» y «Confirmar»; el estado enviando dice «Guardando…», el texto de antes. El párrafo de consecuencia es la pregunta que ya mostraban («¿Otorgar una prórroga de N días para …?», «¿Cambiar … de A a B?»). Los pares son Motivo (prórroga) y Alcance (parámetro). El error del servidor se sigue mostrando dentro del diálogo, porque son componentes de su pantalla y no pasan por el servicio.

## Calidad

- En `cf5ef01` (ajustes de revisión T01b–T03): el script `lint` quedó con `--max-warnings 76`, se ocultó el botón "Solicitar Enmienda" de `detalle-protocolo.page.ts` y se agregó la fuente Outfit en `index.html`.
- Línea base actual: **699 pruebas** y **75 avisos** de lint, 0 errores (T14 parcial: 0 pruebas de diferencia, porque las 4 de `shell.providers.spec.ts` se movieron a `app.config.shell.spec.ts`; un aviso menos, el de `permissions.directive.ts`). Antes de T14, 699 pruebas (T13d-4: +19; 11 en `auth-errors.spec` (nuevo), 4 en `login.page.spec` (nuevo) y 4 en `error.interceptor.spec`). Antes de T13d-4 eran 680 (T13d-3: +9; 1 en `app.routes.spec`, misma instancia del AppShell, y 8 en `role-home.routes.spec`, estructura sin navegar). Antes de T13d-3 eran 671 (T13d: +44; T13d-0 +2 en `active-role-startup.spec`; T13d-1 +24 en `app.routes.spec`; T13d-2 +18: 5 más en `app.routes.spec`, 4 en `role-home.routes.spec`, 3 en `auth.guard.spec` (nuevo), 3 en `dashboard.page.spec`, 2 en `role.guard.spec` y 1 en `error.interceptor.spec`). Antes de T13d eran 627 (T13c: +9; 6 en `RoleSelectorComponent`, 2 en `dashboard.page.spec` y 1 en el Role VO, por el nombre legible). Antes de T13c eran 618 (corrección de T13b: +4; `shell.providers.spec` pasa de 2 a 4 y `AuthSessionUserAdapter` agrega 2). Antes de la corrección eran 614, con **21** pruebas en `AppShellComponent` (no 16, como decía la fila anterior); antes de T13b, 590; antes de T13a, 584.

### Auditoría de mutaciones (28/10/2026)

- 15 mutaciones a mano (M1–M15) sobre T03–T12.
- 14 detectadas en la primera corrida.
- M9 era una prueba vacía (cargando sin filas), corregida en `3c81c54`.
- M6 se aplicó con una variante que compila (el rol guardado nunca se usa).

### Auditoría de mutaciones T07 (31/10/2026) — role.guard.ts · 584 pruebas totales

M1–M7 se midieron con 8 pruebas en `role.guard.spec.ts`, antes de agregar (g); M8 y M9, con 9.

| Mutación | Qué se rompió | Prueba que falla | Tests |
|---|---|---|---|
| M1 variante equivalente del código anterior | `user.roles.some(...)` en lugar de `hasAnyRole(requiredRoles)`, que además quitaba los roles vencidos | (c) concede acceso cuando el rol activo está en los roles requeridos; (d) depende del rol activo, no de todos los roles del usuario; (f) acepta cadena | 3 failed, 5 passed |
| M2 saltarse comprobación de usuario | Eliminar `if (!user) return …` | (b) redirige a /auth/login si no hay sesión activa | 1 failed, 7 passed |
| M3 devolver `true` siempre | Eliminar lógica de activeRole + notify + redirect | (d), (e), notifica exactamente una vez | 3 failed, 5 passed |
| M4 no notificar al denegar | Quitar `notificationService.notify(…)` | (d), (e), notifica exactamente una vez | 3 failed, 5 passed |
| M5 redirigir a `/auth/login` en vez de `/dashboard` | `createUrlTree(['/auth/login'])` en el deny | (d), (e) createUrlTree(['/dashboard']) | 2 failed, 6 passed |
| M6 no normalizar `data.roles` como arreglo | `rawRoles as string[]` sin `Array.isArray` | no detectable: `String.prototype.includes` coincide exactamente igual que `Array.prototype.includes` para cadenas completas | 0 failed, 8 passed |
| M7 quitar provider `SessionRolesPort` de `app.config.ts` | `{ provide: SessionRolesPort, useClass: AuthSessionRolesAdapter }` eliminado | SessionRolesPort está provisto en appConfig: ActiveRoleFacade se inyecta sin NullInjectorError | 1 failed, 7 passed |
| M8 leer `activeRole()` una sola vez | Se guarda en un campo en el constructor y `canActivate` usa ese campo | (c) concede acceso cuando el rol activo está en los roles requeridos; (f) acepta data.roles como cadena simple además de arreglo; (g) si el rol activo cambia entre dos llamadas, la segunda decide con el rol nuevo | 3 failed, 6 passed |
| M9 dejar pasar sin rol activo | `if (!active) return true` antes de la comparación | (e) deniega si activeRole() devuelve null (usuario sin rol vigente reconocido) | 1 failed, 8 passed |

### Auditoría de mutaciones T13a (31/10/2026) — rutas + verificado.guard.ts · 590 pruebas totales

Las mutaciones de rutas se midieron con `route-roles.spec.ts` (4 pruebas); la de `verificado.guard` con `verificado.guard.spec.ts` (7 pruebas). Todas se revirtieron editando el archivo.

| Mutación | Qué se rompió | Prueba que falla | Tests |
|---|---|---|---|
| M1 volver a poner ADMIN_TI en reports | `roles: ['SECRETARIA', 'PRESIDENTE', 'ADMIN_TI']` en `reports/stats` | no usa códigos de rol fuera de Role.all(); mantiene la tabla ruta → roles de las decisiones D2, D4 y D5 | 2 failed, 2 passed |
| M2 devolver ADMIN_ALL al padre de audit | `data: { permissions: ['ADMIN_ALL'] }` en `dashboard/audit`, sin `data.roles` | mantiene la tabla ruta → roles de las decisiones D2, D4 y D5 | 1 failed, 3 passed |
| M3 quitar SECRETARIA de notifications/templates | `roles: ['PRESIDENTE']` | mantiene la tabla ruta → roles de las decisiones D2, D4 y D5 | 1 failed, 3 passed |
| M4 agregar PRESIDENTA a una ruta de investigador | `roles: ['INVESTIGADOR', 'SECRETARIA', 'PRESIDENTA']` en `investigador/nuevo-protocolo` | no usa códigos de rol fuera de Role.all(); mantiene la tabla ruta → roles de las decisiones D2, D4 y D5 | 2 failed, 2 passed |
| M5 quitar un rol del comité de los exentos de verificado.guard | lista `['SECRETARIA', 'PRESIDENTE']`, sin `EVALUADOR` | debe consultar los 3 roles del comité exentos de verificación; debe bloquear y notificar a un investigador no verificado (no exento) | 2 failed, 5 passed |

### Auditoría de mutaciones T13b (corregida 02/11/2026) — AppShellComponent + proveedores del shell · 618 pruebas totales

La tabla de `a673afe` no correspondía al código de `d87b76b` y se reemplaza:
- Citaba pruebas que no existen (por ejemplo, "el primer elemento debe ser 'Mis pendientes' con ruta '/dashboard/secretaria'"). `MENU_ITEMS` no cambió en `d87b76b` y la prueba real usa `/pendientes`.
- Citaba código que no existe (`menuConfig.getMenu`, `rawPendingCount`).
- Los conteos ("612 passed") no salían de una corrida.
- **M6 (búsqueda):** `d87b76b` nunca tuvo un `<input class="search-box">` ni estilos de búsqueda. La prueba sí lo habría detectado, porque su selector incluía `.search-box`. La corrección agrega `[role="search"]` al selector.

Mutaciones medidas con `npx ng test --watch=false --browsers=ChromeHeadless --include 'src/features/shell/**/*.spec.ts'` (56 pruebas del shell). Cada una se revirtió editando y se comprobó que el hash de `git diff` volvía al de partida.

| Mutación | Qué se rompió | Prueba que falla | Tests |
|---|---|---|---|
| A orden del menú | `execute(role).reverse()` en `menuItems` | muestra exactamente 5 entradas en el orden especificado para SECRETARIA; muestra el menú de Secretaría si el rol activo es SECRETARIA | 2 failed, 54 passed |
| B menú sin rol activo | `execute('SECRETARIA')` en lugar de `execute(role)` | no muestra el menú de Secretaría si el rol activo es INVESTIGADOR; no muestra el menú de Secretaría a un usuario con varios roles si el rol activo es EVALUADOR | 2 failed, 54 passed |
| C sin `aria-current` | Quitar `[attr.aria-current]` del enlace | marca la entrada activa con aria-current="page" al navegar a su ruta | 1 failed, 55 passed |
| D volver a poner la búsqueda | `<input class="search-box" type="text">` en la barra | no contiene ningún elemento de búsqueda global (D7: oculta hasta que exista el endpoint) | 1 failed, 55 passed |
| D2 búsqueda sin clase | `<div role="search"><input type="text" /></div>` | la misma | 1 failed, 55 passed |
| E mock en la app real | `{ provide: PendingCountPort, useClass: PendingCountMockAdapter }` en `app.config.ts` | con appConfig no hay fuente de pendientes: el contador emite null (sin mock); ningún registro de la app real provee PendingCountPort | 2 failed, 54 passed |
| F `AuthFacade` en el AppShell | `import { AuthFacade } from '@features/auth/facades/auth.facade'` | eslint: `23:1 error '@features/auth/facades/auth.facade' import is restricted from being used by a pattern. Capas: shell no importa otras secciones  no-restricted-imports` | `✖ 77 problems (1 error, 76 warnings)` |
| G sin registro de `MenuConfigPort` | Quitar la línea de `app.config.ts` (único registro) | inyectar AppShellComponent y GetMenuForRoleUseCase con appConfig.providers no lanza NullInjectorError; con appConfig, GetMenuForRoleUseCase da las 5 entradas de SECRETARIA; MenuConfigPort se registra en un solo lugar (app.config.ts, no SHELL_PROVIDERS) | 3 failed, 53 passed |
| H INVESTIGADOR en el respaldo del asistente | `['SECRETARIA', 'EVALUADOR', 'PRESIDENTE', 'INVESTIGADOR']` | la lista de roles de respaldo es la del backend (sin ADMIN_TI ni INVESTIGADOR) | 1 failed, 55 passed |

- `GET /secretaria/pendientes` no existe en el backend: no hay controlador `secretaria` y solo aparece en `specs/003-flujo-mvp/spec.md:198` (RF-ALR.f). Sin `PendingCountPort` registrado, `GetPendingCountUseCase` emite `null` y el contador queda oculto. `PendingCountMockAdapter` solo se usa en pruebas.
- `SessionUserPort` (`features/shell/domain`) y su adapter `AuthSessionUserAdapter` se registran en `app.config.ts`, igual que `SessionRolesPort`. El adapter vive en `auth-session-roles.adapter.ts`, la única excepción de capas que puede leer `@features/auth`, para no tocar `eslint.config.js`, que volvió a quedar igual que en `d87b76b~1`.

### Auditoría de mutaciones T13c (02/11/2026) — RoleSelectorComponent + ROLE_HOME · 627 pruebas totales

Mutaciones medidas con `npx ng test --watch=false --browsers=ChromeHeadless`, sobre `src/features/shell/**/*.spec.ts`, `dashboard.page.spec.ts` y `role.vo.spec.ts` (79 pruebas). Cada una se revirtió editando y se comprobó que el hash de `git diff` volvía al de partida.

| Mutación | Qué se rompió | Prueba que falla | Tests |
|---|---|---|---|
| M1 selector con un solo rol | `visible = roles().length > 0` | criterio 8: con un solo rol no hay selector; DashboardPage: con un solo rol, el menú de avatar no muestra el selector | 2 failed, 77 passed |
| M2 no navegar después de cambiar | Quitar `router.navigateByUrl(ROLE_HOME[code])` | criterio 3: al cambiar de rol cambia el activo y navega al inicio del rol nuevo; criterio 8: SECRETARIA+EVALUADOR con EVALUADOR activo, al cambiar a SECRETARIA queda en /pendientes | 2 failed, 77 passed |
| M3 navegar al inicio del rol anterior | `ROLE_HOME[previous]` con el rol activo antes del cambio | las mismas dos de M2 | 2 failed, 77 passed |
| M4 navegar aunque `switchRole` devuelva false | Navegar fuera del `if` | si switchRole devuelve false, no navega | 1 failed, 78 passed |
| M5 quitar el selector de DashboardPage | Borrar `<app-role-selector>` de `dashboard.page.html` | DashboardPage: el menú de avatar muestra el selector para volver a SECRETARIA; DashboardPage: con un solo rol, el menú de avatar no muestra el selector | 2 failed, 77 passed |
| M6 SECRETARIA → `/dashboard/home` en `ROLE_HOME` | `SECRETARIA: '/dashboard/home'` | criterio 8: SECRETARIA+EVALUADOR con EVALUADOR activo, al cambiar a SECRETARIA queda en /pendientes | 1 failed, 78 passed |

- Criterio 8, parte del rol inicial: ya lo cubren `active-role.facade.spec.ts` ("con varios roles y nada guardado, activa el de mayor prioridad" y "usa el último rol guardado si sigue siendo válido"). No se duplicó.
- "Ve el menú de Secretaría" con el rol activo SECRETARIA lo cubre `app-shell.component.spec.ts` (T13b).
- La navegación al inicio la hace presentation (`RoleSelectorComponent`), no `ActiveRoleFacade`. El TODO T13 del facade se reemplazó por esa nota.

### Auditoría de mutaciones T13d (03/11/2026) — rutas por rol activo · 671 pruebas totales

Mutaciones medidas con `npx ng test --watch=false --browsers=ChromeHeadless --include=<spec>` sobre el spec de cada fila. Cada una se aplicó y revirtió con un script que guarda el archivo original y compara el hash de `git diff` antes y después ("REVERTIDO: OK" en todas). M0 se midió antes del commit de T13d-0, con la suite completa; M1–M7 antes del commit de T13d-1; M8–M17 antes del de T13d-2.

| Mutación | Qué se rompió | Prueba que falla | Tests |
|---|---|---|---|
| M0 corrección de D15 revertida | `sessionRoles = toSignal(toObservable(computed(() => port.roles())))` en `ActiveRoleFacade`: el comportamiento anterior (los roles llegan con un effect) | Rol activo en la primera navegación (T13d-0): al recargar (usuario ya guardado), el guard de la primera navegación ve el rol activo; después de setAuth() del login, la navegación inmediata ve el rol activo; y 10 de `ActiveRoleFacade`, que leen el rol sin `TestBed.tick()` | 12 failed, 617 passed (suite completa) |
| M1 quitar el `canMatch` | Borrar `canMatch: [activeRoleIs('SECRETARIA')]` del primer padre | D9: EVALUADOR en /dashboard/protocols/workspace/1/info ve DashboardPage; D9: al cambiar de rol con el selector, la navegación al inicio del rol cambia de layout. Después el navegador se cuelga (bucle `/dashboard/home` → `/pendientes` → RoleGuard → `/dashboard/home` para EVALUADOR) | 2 failed; Executed 9 of 24 DISCONNECTED |
| M2 invertir el orden de los padres | `DashboardPage` primero, `AppShellComponent` después | D11: SECRETARIA: /dashboard → /pendientes; D11: SECRETARIA: /dashboard/home?tab=peers → /pendientes?tab=peers; D9: SECRETARIA en /dashboard/protocols/workspace/1/info ve el AppShell | 3 failed, 21 passed |
| M3 redirect de `/dashboard/home` sin condición por rol | El redirect a `/pendientes` también en el padre de `DashboardPage` | D11: PRESIDENTE: /dashboard/home?tab=peers se queda en /dashboard/home; D9: al cambiar de rol con el selector, la navegación al inicio del rol cambia de layout; ROLE_HOME admite a su rol: EVALUADOR, INVESTIGADOR y PRESIDENTE entran a /dashboard/home sin aviso | 5 failed, 19 passed |
| M4 redirect que pierde los query params | `redirectTo: '/pendientes'` (string) en lugar de `redirectKeepingQuery('/pendientes')` | D11: SECRETARIA: /dashboard/home?tab=peers → /pendientes?tab=peers | 1 failed, 23 passed |
| M5 `''` → `/auth/login` aunque haya sesión | Código anterior: `redirectTo: 'auth/login'` | D13: / con SECRETARIA va a /pendientes; / con EVALUADOR va a /dashboard/home | 2 failed, 22 passed |
| M6 `**` → `/auth/login` | Código anterior: `redirectTo: 'auth/login'` | D13: /ruta-que-no-existe con SECRETARIA va a /pendientes; /ruta-que-no-existe con EVALUADOR va a /dashboard/home | 2 failed, 22 passed |
| M7 ruta nueva con `component` | `/reportes` con `component: StatsDashboardPage` (import estático) | D10: cada ruta nueva usa loadComponent y no component | 1 failed, 23 passed |
| M8 RoleGuard vuelve a `/dashboard` | Código anterior de `role.guard.ts` (sin `RoleHome`) | RoleGuard (d), (d2), (d3), (e) y (g); D13: sesión sin rol activo: /pendientes → /auth/login con un solo aviso | 6 failed, 34 passed |
| M9 login fijo a `/dashboard/home` | Código anterior: `router.navigate(['/dashboard/home'])` | D13: login sin rol reconocido → /auth/login con aviso | 1 failed, 28 passed |
| M10 `ROLE_HOME[INVESTIGADOR] = '/pendientes'` | Un inicio que su rol no admite (bucle) | ROLE_HOME contra data.roles de las rutas: ROLE_HOME[INVESTIGADOR] apunta a una ruta que admite INVESTIGADOR (sin bucle). Con `app.routes.spec`, el navegador se cuelga por el bucle (Executed 18 of 30 DISCONNECTED); por eso esa prueba estática vive en su propio spec | 1 failed, 3 passed (`role-home.routes.spec`) |
| M11 DashboardHomePage vuelve a `user.rol` | Código anterior de `userRole` | D11: SECRETARIA+EVALUADOR con EVALUADOR activo se queda en /dashboard/home | 1 failed, 28 passed |
| M13 AuthGuard vuelve a `/dashboard` | Código anterior | AuthGuard: sin el permiso requerido vuelve al inicio del rol activo, no a /dashboard | 1 failed, 2 passed |
| M14 VerificadoGuard vuelve a `/dashboard` | Código anterior | VerificadoGuard: debe bloquear y notificar a un investigador no verificado (no exento) | 1 failed, 6 passed |
| M15 interceptor 403 vuelve a `/dashboard` | Código anterior: `router.navigate(['/dashboard'])` | ErrorInterceptor: D12: un 403 sin verificación pendiente navega al inicio del rol activo, no a /dashboard | 1 failed, 9 passed |
| M16 role-badge con `user.rol` | Código anterior de `userRole` en `DashboardPage` | D14: el role-badge muestra la etiqueta del rol activo, no user.rol; D14: con EVALUADOR activo y asistente solo de SECRETARIA, no se muestra | 2 failed, 3 passed |
| M17 showAssistant con `user.rol` | Código anterior de `showAssistant` | D14: showAssistant decide con el rol activo, no con user.rol | 1 failed, 4 passed |

- No hay M12: el número se saltó al armar la lista.
- M1 y M10 con `app.routes.spec` cuelgan el navegador por un bucle de redirecciones: las pruebas fallan antes del cuelgue (M1), o la prueba estática de `role-home.routes.spec` lo detecta sin navegar (M10).
- M9: con D11, el código anterior (`/dashboard/home` fijo) también lleva a la Secretaría a `/pendientes`, y para los otros roles `ROLE_HOME` ya es `/dashboard/home`. Solo cambia el caso sin rol activo, y esa es la única prueba que lo detecta.
- D15 confirmado: la prueba de T13d-0 falló con el código anterior en los dos casos (recarga y login), porque `toObservable` emite con un effect, después de la primera navegación. Se corrigió en el puerto (`SessionRolesPort.roles(): string[]`, lectura síncrona; el adapter lee el signal de `AuthFacade`) y en el facade (`computed` en lugar de `toSignal`). No hizo falta un resolver ni `APP_INITIALIZER`. El retraso también afectaba al `RoleGuard` de T07 al recargar.
- `dashboard.page.spec.ts` (T13c) fallaba si corría sola, por el locale `es` de la fecha: ahora registra el locale en el propio spec. Lo mostró la primera corrida de M16, que se repitió.
- Pruebas antiguas ajustadas a D12: en `role.guard.spec`, (d), (e), (g) y "notifica una vez" (el destino es `ROLE_HOME`; sin rol activo, un solo aviso: "Su cuenta no tiene un rol vigente."); en `verificado.guard.spec`, el destino es `RoleHome`. `active-role.facade.spec` y `auth-session-roles.adapter.spec` se ajustaron porque el puerto ya no es un Observable.
- Con D9, `/pendientes` (en `app.routes.ts`) y `/dashboard/...` (en `dashboard/routes.ts`) usan dos instancias distintas de `AppShellComponent`: al pasar de una ruta a la otra, el AppShell se vuelve a crear.

### Auditoría de mutaciones T13d-3 (03/11/2026) — un solo AppShell · 680 pruebas totales

Estructura nueva en `app.routes.ts`, en este orden:
1. `''` (`pathMatch: 'full'`) → `redirectToRoleHome`.
2. Padre `''` con `AppShellComponent` (lazy), `canMatch: [activeRoleIs('SECRETARIA')]` y `AuthGuard`. Hijos: `SECRETARIA_ROUTES` + `{ path: 'dashboard', loadChildren: SECRETARIA_DASHBOARD_ROUTES }` (los redirects de D11 + `DASHBOARD_CHILDREN`).
3. Padre de respaldo `''` sin layout, con `children: SECRETARIA_ROUTES` (criterio 4).
4. `dashboard` → `DASHBOARD_ROUTES` (`DashboardPage`, `AuthGuard`), para los otros roles.
5. `**` → `redirectToRoleHome`.

- `''` y `**` no quedan atrapados por el `canMatch`: `''` va antes, y una URL que ningún hijo reconoce sale de los tres padres y llega a `**`.
- **Criterio 4:** con otro rol activo, el `canMatch` del AppShell no coincide. Sin el padre de respaldo, `/pendientes` caía en `**` y llegaba al inicio **sin aviso** (N3). Con el respaldo, el `RoleGuard` de la ruta da el aviso "No tiene acceso a esta sección con el rol activo." y lleva al inicio del rol activo.
- **Pruebas cambiadas:** "D10: cada ruta nueva usa loadComponent y no component" buscaba el padre del AppShell como `children === SECRETARIA_ROUTES`; ahora ese es el padre de respaldo. Busca el padre por su `canMatch` y además comprueba que el hijo `dashboard` es lazy y que el respaldo no tiene layout. No se debilitó ninguna otra; `active-role-startup.spec` no cambió.

Mutaciones medidas con `npx ng test --watch=false --browsers=ChromeHeadless --include=<spec>` y revertidas con el script de hash de `git diff` ("REVERTIDO: OK" en todas).

| Mutación | Qué se rompió | Prueba que falla | Tests |
|---|---|---|---|
| N1 dos AppShell separados | `app.routes.ts` y `dashboard/routes.ts` como en `fe4058b` (T13d-2) | T13d-3: /pendientes ↔ /dashboard/protocols/workspace/1/info conserva la misma instancia del AppShell; D10: cada ruta nueva usa loadComponent y no component | 2 failed, 28 passed (`app.routes.spec`) |
| N2 (= M1) quitar el `canMatch` del padre unificado | Borrar `canMatch: [activeRoleIs('SECRETARIA')]` | Padre único del AppShell: el canMatch del AppShell coincide solo con el rol activo SECRETARIA; … no coincide con PRESIDENTE, EVALUADOR, INVESTIGADOR y sin rol activo. Con `app.routes.spec` el navegador se cuelga en la primera prueba (bucle `/pendientes` ↔ `/dashboard/home`: Executed 0 of 30 DISCONNECTED) | 5 failed, 5 passed (`role-home.routes.spec`, sin las 2 de D11) |
| N3 quitar el padre de respaldo | Borrar `{ path: '', children: SECRETARIA_ROUTES }` | criterio 4: INVESTIGADOR que abre /pendientes vuelve a /dashboard/home con aviso; criterio 4: EVALUADOR que abre /reportes vuelve a /dashboard/home con aviso | 2 failed, 28 passed |
| M2 invertir el orden | `dashboard` (`DashboardPage`) antes que el padre del AppShell | `app.routes.spec`: D11 SECRETARIA /dashboard → /pendientes; D11 SECRETARIA /dashboard/home?tab=peers; D9 SECRETARIA en workspace ve el AppShell; T13d-3 misma instancia. `role-home.routes.spec`: el AppShell va antes que 'dashboard' de DashboardPage y que ** | 4 failed, 26 passed / 1 failed, 9 passed |
| M3 redirect de `/dashboard/home` sin condición | El redirect también en `DASHBOARD_ROUTES` | Redirect de /dashboard/home solo en la rama de la Secretaría: en DashboardPage, home carga DashboardHomePage y no redirige. Con `app.routes.spec` el navegador se cuelga (bucle EVALUADOR `/dashboard/home` → `/pendientes` → RoleGuard: Executed 2 of 30 DISCONNECTED) | 1 failed, 11 passed (`role-home.routes.spec`) |
| M4 redirect que pierde los query params | `redirectTo: '/pendientes'` (string) en `SECRETARIA_DASHBOARD_ROUTES` | D11: SECRETARIA: /dashboard/home?tab=peers → /pendientes?tab=peers | 1 failed, 29 passed |
| M5 `''` → `/auth/login` aunque haya sesión | `redirectTo: 'auth/login'` | D13: / con SECRETARIA va a /pendientes; / con EVALUADOR va a /dashboard/home; sesión sin rol activo: '' → /auth/login con aviso | 3 failed, 27 passed |
| M6 `**` → `/auth/login` | `redirectTo: 'auth/login'` | D13: /ruta-que-no-existe con SECRETARIA va a /pendientes; … con EVALUADOR va a /dashboard/home | 2 failed, 28 passed |

- Las pruebas estructurales de `role-home.routes.spec` (canMatch del AppShell, orden de los padres y D11 solo en la rama de la Secretaría) no navegan: detectan las mutaciones que, navegando, forman un bucle y cuelgan el navegador antes de registrar un fallo.

### Auditoría de mutaciones T13d-4 (04/11/2026) — 403 del login y OTP · 699 pruebas totales

Hallazgo confirmado (Paso 0, prueba "403 de verificación (texto real) abre el OTP, sin navegar ni aviso de rol" con la cadena real interceptor → adapter → use case → `LoginPage`), con el código anterior:
- `open` de `MatDialog` no se llamó: el OTP no se abría.
- Se llamó `navigateByUrl` y el aviso "Su cuenta no tiene un rol vigente.".
- La pantalla mostraba "No tienes permisos para acceder a este recurso.".

Causas, todas ya en el código anterior:
1. El texto real del backend ("Por favor, confirma tu correo electrónico antes de iniciar sesión.") no incluye "verificar" ni "OTP", y además viene en `body.error.message` (`HttpExceptionFilter`), no en `body.message`.
2. El 403 genérico del interceptor navega a `RoleHome` (T13d-2) y relanza un `Error` sin status.
3. **Capa no incluida en el hallazgo:** `BaseApiService.handleError` también envolvía cualquier error en `new Error(error.message)`. Con el interceptor ya corregido, el login seguía sin abrir el OTP; el texto que llegaba era "Http failure response for /api/auth/login: 403 Forbidden". Por la misma razón, un 401 del login (cuenta desactivada o "Invalid credentials") mostraba "Http failure response for /api/auth/login: 401 Unauthorized".

Corrección:
- `features/auth/domain/auth-errors.ts` (nuevo, puro): `isEmailVerificationRequired` (403 con "confirma tu correo", "verificar" u "OTP"), `isAccountLocked` (403 con "locked") y `backendErrorMessage` (lee `body.message` y `body.error.message`). No existía un equivalente; el `nestedErrorMessage` privado del interceptor queda igual.
- `error.interceptor.ts`: en un 403 de las rutas públicas de auth que llama una pantalla (login, register, setup-account, confirm-email, resend-confirmation, forgot-password, reset-password) relanza el `HttpErrorResponse` original, sin navegar ni avisos. `/auth/refresh` es pública pero la llama el interceptor: queda fuera. El 403 de las demás peticiones sigue igual que en T13d-2 y usa la misma función para reconocer la verificación. El retry y el 401 no cambiaron.
- `auth-api.adapter.ts`: `login` llama a `apiClient.post` en lugar de `this.post`, para no pasar por `handleError`. Los demás errores llegan con el mismo mensaje, porque `handleError` solo copiaba `message`.
- `login.page.ts`: abre el OTP solo si `isEmailVerificationRequired`; con `isAccountLocked` muestra "Cuenta bloqueada temporalmente. Intente más tarde."; en otro caso, el mensaje del backend o `err.message`. El reintento tras cerrar el OTP con éxito se mantiene.

Mutaciones medidas con `--include` de `login.page.spec`, `error.interceptor.spec` y `auth-errors.spec`, y revertidas con el script de hash de `git diff` ("REVERTIDO: OK" en todas).

| Mutación | Qué se rompió | Prueba que falla | Tests |
|---|---|---|---|
| K1 volver a navegar en el 403 de `/auth/login` | Quitar el retorno temprano de las rutas públicas de auth | Interceptor: /api/auth/login, /api/auth/register y /api/auth/confirm-email: relanza el HttpErrorResponse original, sin navegar. Login: 403 de verificación (texto real) abre el OTP…; 403 de bloqueo muestra el mensaje de bloqueo…; si el OTP se cierra con éxito, el login se reintenta | 6 failed, 23 passed |
| K2 quitar "confirma tu correo" | Borrar esa condición de `isEmailVerificationRequired` | auth-errors: reconoce el texto real del backend en body.error.message; … en body.message. Login: 403 de verificación (texto real) abre el OTP…; si el OTP se cierra con éxito, el login se reintenta | 4 failed, 25 passed |
| K3 abrir el OTP con cualquier 403 (código anterior) | `isEmailVerificationRequired(err) \|\| err.status === 403` | Login: 403 de bloqueo muestra el mensaje de bloqueo, sin OTP ni navegación | 1 failed, 28 passed |
| K4 relanzar un `Error` genérico | `new Error('No tienes permisos para acceder a este recurso.')` en lugar del `HttpErrorResponse` | Las 3 de rutas públicas del interceptor; login: verificación, bloqueo y reintento | 6 failed, 23 passed |
| K5 login del adapter con `this.post` (código anterior) | Volver a pasar por `BaseApiService.handleError` | Login: 401 de cuenta desactivada muestra su mensaje, sin OTP; 403 de bloqueo…; 403 de verificación…; si el OTP se cierra con éxito… | 4 failed, 25 passed |

- Con K5, los mensajes que mostraba la pantalla eran "Http failure response for /api/auth/login: 403 Forbidden" (bloqueo) y "…: 401 Unauthorized" (cuenta desactivada).
- Cambio visible: el 401 de contraseña incorrecta muestra ahora el texto del backend, "Invalid credentials", en inglés (antes, "Http failure response…"). Traducirlo es parte de la propuesta de plan §8.
