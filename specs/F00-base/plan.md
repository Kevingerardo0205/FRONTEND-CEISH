# F00 · Base del rediseño — plan

**Estilo:** capas + Clean Architecture (ADR-001) · **Angular 20:** componentes standalone, signals, `ChangeDetectionStrategy.OnPush`
**Estado:** rutas verificadas con el inventario de solo lectura del código (28/10/2026).

---

## 1. Estructura real

```text
src/
├── app/                 ← app.routes.ts, app.config.ts
├── domain/              ← entidades y value objects compartidos
├── features/<seccion>/  ← {domain, application, infrastructure, presentation}
├── infrastructure/
│   ├── adapters/        ← adapters HTTP existentes
│   ├── api/endpoints.constant.ts   ← URLs del backend
│   ├── guards/          ← auth, role, verificado
│   ├── interceptors/    ← jwt, error, audit
│   └── services/notification.service.ts   ← notify() con UndoToast + confirm() con MatDialog
├── shared/              ← ui, pipes, utils, constants
└── styles/
```

## 2. Archivos nuevos de F00

| Archivo | Contenido |
|---|---|
| `src/domain/value-objects/stage.vo.ts` | Las 6 etapas: Recepción, Asignación, Evaluación (incluye riesgo), Resolución, Seguimiento, Renovación |
| `src/domain/value-objects/role.vo.ts` | 4 roles fijos: `SECRETARIA`, `PRESIDENTE`, `EVALUADOR`, `INVESTIGADOR`. Sin `ADMIN_TI`, `ADMIN` ni `PRESIDENTA`: confirmado por spec 001 v3.5.3 del backend (HU-001, TSK-001.1), 31/10/2026 |
| `src/domain/entities/menu-item.entity.ts` | `{ id, label, route, roles: RoleCode[], badge?: 'pendientes' }` |
| `src/domain/ports/menu-config.port.ts` | Port de la configuración del menú (clase abstracta) |
| `src/features/shell/domain/session-roles.port.ts` | `SessionRolesPort`: roles de la sesión (`roles(): string[]`, lectura síncrona desde T13d-0; antes `roles$`). Clase abstracta para no importar `@angular` en domain |
| `src/features/shell/domain/pending-count.port.ts` | `PendingCountPort`: `count$: Observable<number>` (clase abstracta) |
| `src/features/shell/application/` | `get-menu-for-role.use-case.ts`, `active-role.facade.ts`, `get-pending-count.use-case.ts` (fuente del badge 'pendientes') |
| `src/features/shell/infrastructure/` | `menu.config.ts` (menú de Secretaría, 5 entradas, y `StaticMenuConfigAdapter`); `auth-session.adapter.ts` (`AuthSessionRolesAdapter` y `AuthSessionUserAdapter`, implementan `SessionRolesPort` y `SessionUserPort` con `AuthFacade`; renombrado en T14, antes `auth-session-roles.adapter.ts`); `pending-count-mock.adapter.ts` (valor fijo configurable con `PENDING_COUNT_MOCK_VALUE`, 6 por defecto); `pending-count-http.adapter.ts` (`GET /secretaria/pendientes`, cuenta las filas; FALTA en backend, no se registra todavía) |
| ~~`src/features/shell/shell.providers.ts`~~ | Retirado en T14 (estaba vacío desde 41a8571). `MenuConfigPort`, `SessionRolesPort` y `SessionUserPort` se registran en `app.config.ts`; `PendingCountPort` no se registra hasta que exista `GET /secretaria/pendientes`. Sus 4 pruebas sobre `appConfig` siguen en `src/app/app.config.shell.spec.ts` |
| `src/features/shell/domain/role-home.ts` | `ROLE_HOME`: inicio de cada rol (D3). SECRETARIA → `/pendientes`; PRESIDENTE, EVALUADOR e INVESTIGADOR → `/dashboard/home`. Único lugar donde se cambia |
| `src/features/shell/presentation/role-selector/` | `RoleSelectorComponent` (T13c): selector de rol activo; navega a `ROLE_HOME` |
| `src/infrastructure/api/endpoints.constant.ts` | `ENDPOINTS.SECRETARIA.PENDIENTES` |
| `src/shared/ui/` | `stage-bar`, `page-header`, `button-group`, `tabs`, `filter-bar`, `data-table`, `status-chip`, `states`, `undo-toast` (servicio, componente y host), `dialog`, `inline-panel` |
| `src/app/app.component.ts` | Monta `<app-undo-toast-host />` una sola vez, junto al `router-outlet` |
| `src/styles/_tokens.scss` | Variables CSS de la §3 de spec-ui |

### EP1 — encabezado del protocolo (17/11/2026)

| Archivo | Contenido |
|---|---|
| `src/shared/ui/protocol-header/protocol-header.component.{ts,html,scss}` + spec | `ProtocolHeaderComponent` (`app-protocol-header`), standalone y OnPush: entradas `code`, `version`, `status`, `heading`, `facts` y `stage`; ranura `[protocolHeaderAction]`; usa `StatusChip` y `StageBar`. Solo interpolación (sin `innerHTML`) |
| `src/shared/ui/stage-bar/*` | Rediseño según el canvas (spec-ui §5): barra por etapa, "✓", texto oculto "completada / etapa actual / pendiente", rejilla de 6, 3 o 2 columnas con consulta de contenedor (`container-type: inline-size`) |
| `src/shared/utils/protocol-status-tone.ts` + spec | `protocolStatusTone(cssClass)`: la función de la regla T14b (§9), que no se había creado: pending→ámbar, review→azul, approved→verde, rejected→rojo, cualquier otro valor→gris |
| `src/features/protocols/domain/protocol-header.ts` + spec | `ProtocolHeaderData` (`code`, `version`, `title`, `riskLevel`, todos `string \| null`), el port `ProtocolHeaderPort` (clase abstracta) y `protocolVersionLabel()` (`"2.0"` → `v2`; lo que no es un entero ≥ 1, con o sin `.0`, → `null`) |
| `src/features/protocols/infrastructure/protocol-header.mapper.ts` + spec | Mapper estricto de `GET /protocols/:id` para el encabezado, con `contract-readers`: acepta el envoltorio del `ResponseInterceptor` o el objeto solo; un campo ausente, `null` o vacío → `null`; otro tipo → `ContractError`. Sin `'Sin título'`, `'DESCONOCIDO'`, `version \|\| 1` ni `new Date()` (los rellenos de `ProtocolApiAdapter.mapToEntity`, `protocol-api.adapter.ts:353,371,402,407`, que no se toca) |
| `src/features/protocols/infrastructure/protocol-header-http.adapter.ts` + spec | `GET /protocols/:id` con `ApiClientService`; el error se propaga |
| `src/features/protocols/protocol-header.providers.ts` | `PROTOCOL_HEADER_PROVIDERS`, registrado en los `providers` de la ruta `workspace/:id` (`protocols/routes.ts`) |
| `protocol-workspace.service.ts` (cambia) | `loadProtocol` pide el protocolo y el encabezado juntos (`forkJoin`); los dos se vacían con otro `:id` y se conservan si falla la recarga del mismo (F10 D14). **Costo conocido:** son dos `GET /protocols/:id` por carga, hasta que el adapter compartido deje de rellenar (entonces el encabezado sale del mismo `ProtocolEntity`) |

### EP1b — encabezado y pestaña Información desde el backend (18/11/2026)

| Archivo | Cambio |
|---|---|
| `src/infrastructure/adapters/protocol-api.adapter.ts` + spec nuevo | `mapToEntity` lee `principalInvestigator.fullName` (objeto de `GET /protocols/:id` y de `GET /protocols`), `studyType` y `riskLevel` como texto o `null`. Sin spec previo: el adapter solo estaba simulado en `protocol-workspace.service.spec.ts` |
| `src/domain/entities/protocol.entity.ts` | `studyType` y `riskLevel`: `string \| null`; se ajusta solo lo que marque `tsc` |
| `features/protocols/domain/protocol-header.ts` + spec | `ProtocolHeaderData.stage` (`Stage \| null`); `riskLevel` distingue `null` (sin fijar) de `undefined` (clave ausente); `riskLevelFactValue()` y `RISK_LEVEL_UNSET_LABEL` (`Sin fijar`) |
| `features/protocols/infrastructure/protocol-header.mapper.ts` + spec | Lee `etapa` (orden de `Stage`, sin `etapaOrden`; desconocida → `null`) y la presencia de `riskLevel` |
| `features/protocols/domain/workspace-status.ts` + spec | Se retiran `workspaceStageCode` y `STAGE_BY_STATUS_CODE` (F10 D19) |
| `protocol-workspace.component.ts` + spec | La barra usa `header().stage`; el dato de riesgo usa `riskLevelFactValue` |
| `tabs/protocol-detail-tab.component.ts` + spec | `Sin investigador principal`, `Sin tipo de estudio` y el nivel de riesgo siempre visible |

`src/features/shell/presentation/app-shell/` y `role-selector/` ya existen (T13b y T13c). Las rutas por rol activo están en `src/app/app.routes.ts`, `src/features/dashboard/routes.ts` y `src/infrastructure/guards/role-home.guard.ts` (T13d).

### T14d — confirmación de acciones irreversibles (25/12/2026)

Spec: `spec-ui.md` §11 (v0.12), D17 a D24. Rama `feat/f00-t14d-confirmacion` (desde `dev` `150d80e`). Todo es `presentation` (`shared/ui` y las páginas); no cambia ningún caso de uso, port ni adapter.

**Archivos nuevos** (búsqueda de equivalentes en §9, filas T14d):

| Archivo | Qué |
|---|---|
| `src/shared/ui/confirmation/confirmation.types.ts` | `ConfirmationKind` (`'envio' \| 'decision' \| 'peligro'`), `ConfirmationSummaryItem` (`{ label, value: string \| readonly string[] }`), `ConfirmationRequest<T>` (D18) y la tabla de variantes de D19 (ícono, clase de tono, `busyLabel` por defecto) |
| `src/shared/ui/confirmation/confirmation.service.ts` + spec | `confirm<T>(request): Observable<T>`; estado en un signal de solo lectura (`current`: la solicitud y si está en curso); `accept()` y `cancel()`, que usa el anfitrión. Cierra como cancelada en `NavigationStart` si no está en curso. Mismo patrón que `UndoToastService` (signal + anfitrión único) |
| `src/shared/ui/confirmation/confirmation-host.component.ts` + spec | `<app-confirmation-host />`: dibuja `app-dialog` con `tone`, `busy` y `app-confirmation-body` a partir de `current()` |
| `src/shared/ui/confirmation/confirmation-body.component.ts` + spec | `<app-confirmation-body>`: consecuencia y resumen (D21); lo usan el anfitrión y los dos componentes de D22 |

**Archivos que cambian:**

| Archivo | Cambio |
|---|---|
| `src/shared/ui/dialog/dialog.component.{ts,html,scss}` + spec | Inputs `tone` (`ConfirmationKind \| null`, por defecto `null`) y `busy` (por defecto `false`), y `busyLabel`; ícono decorativo por variante; con `busy`: `aria-busy`, botones deshabilitados, Esc y Cancelar sin efecto. La corrección de la prueba de foco sale de T14d-0 (D24) |
| `src/styles/_tokens.scss` | `--c-danger: #991b1b` y `--c-danger-dark: #7f1d1d` (spec-ui §3) |
| `src/app/app.component.ts` | Monta `<app-confirmation-host />` junto a `<app-undo-toast-host />` |
| Las 15 páginas de D17 (filas 1 a 4 y 6 a 16, spec-ui v0.13) + sus specs | La acción llama a `confirmation.confirm({ …, action: () => useCase.execute(…) })` y conserva sus manejadores `next` y `error`. Las que tenían `app-dialog` (carta firmada) dejan la plantilla y el signal de pendiente |
| `calls-management.page.ts` (pronunciamiento) + spec | Sale el `app-dialog` de la plantilla, `pendingPronunciamiento` e `isRegisteringPronunciamiento` como «enviando» |
| `user-management.page.ts` + spec | Revocar acceso con `ConfirmationService` (variante `peligro`) |
| `otorgar-prorroga.dialog.ts`, `editar-parametro.dialog.ts` + specs | `busy` en lugar de `confirmDisabled` durante el envío y `app-confirmation-body` en el paso «confirmar» (D22) |
| `src/infrastructure/services/notification.service.ts` + spec | Sin `confirm()` ni `MatDialog` (D23) |

**Archivos que se borran** (D23, con `git grep` vacío antes de borrar): `src/shared/components/confirm-dialog/confirm-dialog.component.ts` y `src/features/auth/presentation/components/user-list/user-list.component.ts`. La hoja `src/styles/confirm-dialog.component.scss` se queda (la usa `conflict-dialog`).

**Cómo se prueba una pantalla:** con el `ConfirmationService` real (sin doble): la prueba pulsa la acción, lee `current()` (título, botón, variante y resumen), comprueba que el caso de uso **no** se llamó, y después llama a `accept()` o `cancel()`. No hace falta montar el anfitrión en cada pantalla; el anfitrión y `Dialog` se prueban una vez en `shared/ui`.

### application — rol activo

- Rol por defecto: el último guardado en localStorage (lectura y escritura dentro de try/catch), si sigue siendo válido para el usuario.
- Si no, el de mayor prioridad: `SECRETARIA` > `PRESIDENTE` > `EVALUADOR` > `INVESTIGADOR`.
- Los códigos que el VO no reconoce (`ADMIN_TI`, `PRESIDENTA`…) se ignoran sin lanzar error.

### presentation — notas de los componentes

- `FilterBar` recuerda los filtros por `viewKey` en memoria y no emite `changed` al cambiar de vista: la pantalla lee `state()`. Los filtros se pierden al recargar.
- `StatusTone` vive en `shared/ui/status-chip`, porque es de presentación y no de dominio.
- `DataTable` muestra los estados con esta prioridad: cargando > error > vacío > datos.
- `PageHeader` usa el input `heading` y no `title`.
- `UndoToast`: `UndoToastService.show({ message, undo?, duration?, tone? })`, un aviso a la vez (el nuevo reemplaza al anterior), 5 s por defecto. `tone` (`success` | `error` | `info`) existe para conservar el tipo de `notify()`. La región `role="status"` del host está siempre en el DOM.
- `notification.service`: misma firma pública. `notify()` usa `UndoToast` (4 s, como antes); `confirm()` sigue con `MatDialog` y un TODO para migrar a `Dialog` sección por sección. **T14d (25/12/2026):** `confirm()` se retira; las confirmaciones usan `ConfirmationService` (§2, T14d).
- `Dialog` (solo acciones irreversibles) e `InlinePanel`: `open` es un `model()`. Cancelar o Esc cierran; Confirmar solo emite `confirmed` y la pantalla decide cuándo cerrar. `Dialog` usa `cdkTrapFocus` con `autoCapture` (foco atrapado y devuelto al abrir/cerrar).

### Excepciones conocidas a las reglas de capas

- `AuthSessionRolesAdapter` importa `AuthFacade` de `features/auth` (regla 5 del README). Está aislado en infrastructure y se corrige cuando `AuthFacade` pase a `core`.
- T15 permite solo esta excepción.

### Regla de capas en eslint (T15)

`eslint.config.js`, `no-restricted-imports` con nivel `error`. Cubre alias (`@infrastructure/*`, `@features/*`) y rutas relativas (`…/infrastructure/…`, `…/features/…`). Los `*.spec.ts` quedan fuera. Cada bloque cubre carpetas que no se solapan, porque en flat config la última opción de la regla reemplaza a las anteriores.

| Carpetas | No pueden importar |
|---|---|
| `src/shared/ui/**` | `@angular/common/http`, infrastructure, ninguna sección (`features`) |
| `src/features/shell/presentation/**` | `@angular/common/http`, infrastructure, otra sección |
| `src/features/shell/application/**` | `@angular/common/http`, infrastructure, otra sección |
| `src/features/shell/domain/**` | `@angular/*`, infrastructure, otra sección (`rxjs` sí) |
| `src/domain/value-objects/stage.vo.ts`, `role.vo.ts`, `src/domain/entities/menu-item.entity.ts`, `src/domain/ports/menu-config.port.ts` | `@angular/*`, infrastructure |
| `src/features/shell/infrastructure/**`, `src/features/shell/*.ts` | otra sección (`shell.providers.ts`, raíz de composición, sí importa su infrastructure) |
| `src/features/shell/infrastructure/auth-session.adapter.ts` | otra sección salvo `@features/auth` (única excepción) |

Límite conocido: una ruta relativa a otra sección que no pase por `features/` (por ejemplo `../../auth/…` desde `shell/application`) no se detecta; usar siempre el alias `@features/*`.

**Fuera del alcance (migración por sección F01–F08).** Aplicando R1/R2 por línea de comandos (`--rule`) a `src/features/*/{presentation,application}` el 28/10/2026: 25 importaciones de infrastructure en 19 archivos (ninguna de `@angular/common/http`). Por destino: 18 `infrastructure/services`, 3 `infrastructure/api`, 2 `infrastructure/guards`, 1 `infrastructure/mappers`, 1 `infrastructure/adapters`.

| Carpeta | Importaciones de infrastructure |
|---|---|
| `features/auth/presentation` | 2 |
| `features/dashboard/application` | 1 |
| `features/dashboard/presentation` | 2 |
| `features/documents/application` | 2 |
| `features/evaluations/application` | 3 |
| `features/evaluations/presentation` | 5 |
| `features/investigador/application` | 4 |
| `features/investigador/presentation` | 1 |
| `features/notifications/application` | 1 |
| `features/protocols/presentation` | 2 |
| `features/resolutions/application` | 2 |

Cada sección amplía la regla a sus carpetas cuando las reemplaza. R3 aplicado a todo `src/domain/**` y `src/features/*/domain/**` no da errores; se puede ampliar sin migración (en `src/domain`, `ports/IAuthRepositoryPort.ts` importa `@features/auth`, que R3 no cubre).

## 3. Cambios clave

- **Menú:** hoy sale de `authFacade.menuConfig()` + `MODULE_UI_MAP` (`/auth/modules`, `/auth/permissions`). Pasa a una configuración local por rol (`menu.config.ts`).
- **Guards:** pasan de `data.permissions` con `permissionStrategy: 'any'` a `data.roles` + rol activo.
- **Avisos:** `notification.service` pasa a `UndoToast` + `Dialog`. La confirmación se reserva para lo irreversible.
- **Etapas:** el backend no expone la etapa. Se usa un mapeo temporal estado→etapa basado en `shared/utils/estado.resolver.ts`, marcado `// TODO RF-EST.2` y cubierto por pruebas.
- **Rutas viejas:** `/dashboard/...` redirige a las rutas nuevas, con el mismo patrón de redirects legacy de `features/protocols/routes.ts`.
  - En F00b (T13d, D9–D11) hay un solo redirect, condicionado por rol: `/dashboard`, `/dashboard/` y `/dashboard/home` → `/pendientes` con el rol activo `SECRETARIA`, conservando los query params.
  - **Estructura de rutas (T13d-3, un solo AppShell):** `app.routes.ts`, en este orden:
    1. `''` exacto → inicio del rol activo.
    2. Un único padre `''` con `AppShellComponent`, `canMatch` por rol activo `SECRETARIA` y `AuthGuard`. Sus hijos: `SECRETARIA_ROUTES` y `dashboard` → `SECRETARIA_DASHBOARD_ROUTES` (redirects de D11 + `DASHBOARD_CHILDREN`).
    3. Un padre `''` sin layout con `SECRETARIA_ROUTES`, para que otro rol reciba el aviso del `RoleGuard` (criterio 4) en vez de caer en `**`.
    4. `dashboard` → `DASHBOARD_ROUTES` (`DashboardPage`, `AuthGuard`) para los otros roles.
    5. `**` → inicio del rol activo.

    `DASHBOARD_CHILDREN` se comparte entre los padres 2 y 4. Retiro: el hijo `dashboard` del AppShell, cuando F01–F08 muevan las pantallas de la Secretaría a sus rutas nuevas; el padre 4 y el padre 3, en T14, cuando ningún rol use `DashboardPage`.
  - Rutas nuevas en `app.routes.ts` (`SECRETARIA_ROUTES`, bajo el AppShell, lazy, con `RoleGuard` SECRETARIA): `/pendientes`, `/protocolos`, `/convocatorias`, `/reportes` y `/configuracion/usuarios`. Cada sección de F01–F08 reemplaza la pantalla temporal de su ruta.
  - Inicio: `RoleHome` (`infrastructure/guards/role-home.guard.ts`) da `ROLE_HOME[rol activo]` a los guards, al interceptor, al login y a `''`/`**`.
- **Espacio del protocolo:** `protocol-workspace` se reutiliza como base en F02–F07.

## 4. Reutilizar / Ajustar / Reemplazar / Retirar

| Acción | Elementos |
|---|---|
| **Reutilizar** | `auth.guard`, `verificado.guard`, interceptores (jwt, error, audit), `endpoints.constant`, adapters, `session-expired-dialog`, `conflict-dialog`, `file-uploader`, pipes `protocol-status-*`, `estado.resolver` |
| **Ajustar** | `role.guard`: varios roles + rol activo |
| **Reemplazar** | `DashboardPage` (layout) y `sidebar` → `AppShell`; `notification.service` → `UndoToast`/`Dialog`; `confirm-dialog` → `ConfirmationService` (retirado en T14d, §11 D23 de spec-ui; antes figuraba en «Reutilizar»); `permissions.directive` → directiva por rol, o eliminarla (eliminada en T14, sin usos) |
| **Retirar** | `shared/constants/menu-ui.config.ts` |

## 5. Fuera de alcance

Se quita del menú y de las rutas en F00. El código se borra en F08.

- `features/security` (`role-matrix`, `role-dialog`, `security-api.adapter`, `update-user-roles.use-case`).
- `features/amendments` y la ruta `investigador/enmienda/:id`.
- `dashboard-secretaria`: `deadlines-radar`, `kpi-panel` y `audit-feed`.
- Las suplencias (`extend-temporary-role`, `suspend-temporary-role`) **no se tocan** hasta confirmarlas.

## 6. Pruebas

| Capa | Cobertura mínima | Qué se prueba |
|---|---|---|
| domain | 100 % | `Stage` (6 códigos y uno inválido), orden y etiquetas; `Role`; `MenuItem` |
| application | 90 % | `GetMenuForRoleUseCase` (Secretaría = 5 entradas en orden); `ActiveRoleFacade` (cambio de rol, localStorage que falla) |
| infrastructure | 80 % | Mapeo temporal estado→etapa; adapter de pendientes (mock y HTTP con `HttpTestingController`); `role.guard` |
| presentation | 70 % de los flujos críticos | `StageBar`, `AppShell`, `UndoToast`, `DataTable` (vacío, cargando, error) |
| arquitectura | — | Prueba o regla de capas: `presentation/**` sin `HttpClient` ni `infrastructure/**`; `domain/**` sin `@angular/*` |

Línea base: **579 pruebas**.

## 7. Calidad

- `lint` con `--max-warnings 76`, que se baja en cada PR. Los archivos nuevos no agregan advertencias.

## 8. Pendientes

- **HU-001 resuelto (31/10/2026):** ADMIN_TI fue retirado del backend (TSK-001.1c, PR #63). PRESIDENTA no existe. Solo hay 4 roles: SECRETARIA, PRESIDENTE, EVALUADOR, INVESTIGADOR. Las cadenas sueltas `ADMIN`, `ADMIN_TI` y `PRESIDENTA` en las rutas se migran en T13.
- **Desbloqueado:** T07 hecho (2afc6ff; prueba (g) en 8c5ad4f): el guard decide con el rol activo. T13 en alcance de F00b.
- **Selector de rol activo** para quien tiene varios roles (decisión del 03/11/2026): Implementado. Caso real confirmado por el usuario (03/11/2026): la Presidenta tiene PRESIDENTE + EVALUADOR (preside y también evalúa protocolos). Pendiente de validar con ella y con la Secretaría: si prefiere cambiar de rol con el selector o ver todo junto, con qué rol entra primero, y si hay otras personas del comité con dos roles. Se define al diseñar la sección de Presidencia.
- **D2 (31/10/2026) — dudas abiertas de rutas:** en F00b no se cambia quién entra a las rutas de investigador ni a las de evaluación; solo se retiran de `data.roles` los códigos que no existen. Queda por definir:
  - quién entra a las rutas de investigador (el usuario indica que la Secretaría solo observa, desde su vista del protocolo con etapas, F02);
  - quién entra a evaluar.
- **Alias de permisos fuera de la matriz (31/10/2026):** `DOCUMENTOS_VALIDAR`, `RECEPCION_VER`, `EVALUATORS_ASSIGN` y `EVALUATORS_SUGGEST` no están en la matriz de HU-001; se quedan como están en las rutas hasta que la Secretaría valide la matriz (D8).
- **Código de error estable en el login (T13d-4, 04/11/2026) — propuesta al backend:** hoy el frontend reconoce los errores del login por el texto (`features/auth/domain/auth-errors.ts`): "confirma tu correo" (403, correo sin verificar → OTP), "locked" (403, cuenta bloqueada) y el mensaje del 401 de cuenta desactivada. Se propone que `validateUser` devuelva además un código estable en el cuerpo, por ejemplo `error: 'EMAIL_NOT_VERIFIED'`, `'ACCOUNT_LOCKED'` y `'ACCOUNT_DISABLED'`, para no depender del texto. Cuando exista, `isEmailVerificationRequired` e `isAccountLocked` leen el código primero. También conviene traducir "Account temporarily locked. Try again later." e "Invalid credentials".
- **Deuda técnica (T14, 04/11/2026):** BaseApiService.handleError convierte cualquier error en un Error sin status ni cuerpo; afecta a todos los adapters. El login ya no pasa por ahí (T13d-4). Revisar en una tarea aparte.
- **T14 (31/10/2026):** su alcance pasa a "retirar solo lo que quede sin uso" al cerrar F00b. `DashboardPage`, el `sidebar` y `menu-ui.config.ts` siguen vivos para `PRESIDENTE`, `EVALUADOR` e `INVESTIGADOR` (D1).
- **Para F01: revisar contra el canvas** (decisiones de texto y color, no de negocio; en `EstadoUIMap` de `shared/utils/protocol-ui.util.ts`):
  - `ARCHIVADO_VENCIMIENTO` usa `'pending'` (ámbar); ¿debería ser gris?
  - `DISCREPANCIA_RIESGO` usa `'rejected'` (rojo).
  - El texto de `COMPLETO` es "Validado / Pendiente Firma".

**Decisión tomada:** el armazón va en `features/shell`.

### PR de F00

| PR | Rama | Tareas | Estado |
|---|---|---|---|
| F00a | `feat/f00-base` | T01–T06b, T08–T12, T14b, T15 (todas hechas) | ✅ Hecho (PR #9) |
| F00b | `feat/f00b-shell` (desde `dev`, después del merge de F00a) | F00b = Secretaría: T07, T13a a T13d, T14 parcial, T16 | 🔲 En curso (T07 hecho 31/10/2026; pendientes T13a–T13d, T14 parcial y T16) |

**Propuesta fuera de F00:** un PR `chore/gitattributes` con `* text=auto eol=lf` (hoy no hay `.gitattributes` y cada máquina depende de su `core.autocrlf`).

## 9. Mapa de equivalencias

Búsqueda hecha el 28/10/2026 con `grep -rn` sobre `src/`, excluyendo el código nuevo (`src/shared/ui`, `src/features/shell`).
Clasificación: **(a)** no había nada equivalente · **(b)** existe y el nuevo lo reemplaza · **(c)** existe y debió reutilizarse.

| Pieza nueva | Equivalente actual (ruta) | Clasificación | Acción |
|---|---|---|---|
| `Dialog` | `shared/components/confirm-dialog` (vía `NotificationService.confirm()` y `user-management.page.ts`) | (b) | Migrar sección por sección (TODO en `notification.service`); retirar `ConfirmDialogComponent` cuando no tenga usos (T14d, propuesta). **T14d (25/12/2026):** se retira en T14d (spec-ui §11 D23) |
| `ConfirmationService` + `ConfirmationHost` (T14d) | `NotificationService.confirm()` (`MatDialog` + `ConfirmDialogComponent`; única llamada en `user-list.component.ts`, sin uso), `app-dialog` escrito a mano con un signal de pendiente (`resolution-stage`, `calls-management`, `otorgar-prorroga`, `editar-parametro`) y `window.confirm` (`security.page.ts`, sin ruta) | (b) | Reemplaza a `confirm()` y a los `app-dialog` de un paso; reutiliza `Dialog` como pieza visual y el patrón signal + anfitrión de `UndoToastService`. `window.confirm` se va con `features/security` en F08 (spec-ui §11) |
| `ConfirmationBodyComponent` (T14d) | Cuerpos armados a mano en cada `app-dialog` y `message` de `ConfirmDialogData` | (b) | Un solo formato: consecuencia + resumen (spec-ui §11 D21) |
| Variantes `tone` de `Dialog` (T14d) | `type` (`primary`, `warn`, `info`, `success`) e `icon` de `ConfirmDialogData` | (b) | Tres variantes por tipo de acción (spec-ui §11 D19); el resto se retira con `ConfirmDialogComponent` |
| `Dialog` | `shared/components/conflict-dialog` (`resolution-generator.page.ts`), `shared/components/session-expired-dialog` (`error.interceptor.ts`) | (a) | Propósito distinto (avisos del sistema). Se mantienen |
| `Dialog` | 13 diálogos propios con `MatDialog` (`assign-peers-modal`, `modal-reasignacion`, `extend/suspend-role-dialog`, `otp-verification`…) | (a) | Son formularios, no confirmaciones. Se revisan al reemplazar cada pantalla |
| `UndoToast` | `infrastructure/services/notification.service.ts` (`notify()`) | (b) | Ya reemplazado por dentro en T11 (`notify()` → `UndoToastService`) |
| `UndoToast` | `MatSnackBar` directo: 39 archivos, 167 llamadas a `snackBar.open(` | (b) | Se retira al reemplazar cada pantalla (F01–F08); las que sobrevivan, T14c (propuesta) |
| `StatusChip` | `shared/utils/protocol-ui.util.ts` (`ProtocolUI.label/class`, `EstadoUIMap`) + pipes `protocolStatusLabel` / `protocolStatusClass` | (a) | Corregido el 28/10: la auditoría anterior lo clasificó como (c), pero el Paso 0 de T14b confirmó que `StatusChip` solo recibe `label` y `tone` y que ningún código de producción mapea estados. **Regla de uso (T14b):** texto: `value: (r) => ProtocolUI.label(r.estado)`; tono: `protocolStatusTone(ProtocolUI.class(r.estado))`, con pending→ámbar, review→azul, approved→verde, rejected→rojo y cualquier otro valor→gris. La función se crea en F01, en la primera tarea que tenga una columna de estado real, con sus pruebas y mutaciones. No se escribe ningún mapeo estado→texto ni estado→tono fuera de `ProtocolUI` |
| `StatusChip` | `.status-badge` global en `src/styles/styles.scss` (hex sueltos) y clases locales `.status-chip`, `.badge-status` | (b) | Se retiran sección por sección, al reemplazar cada pantalla (§10) |
| `StageBar` | `protocols/presentation/pages/protocol-workspace/protocol-workspace.component.ts` (`progress-scaffold`, 4 pasos con `isStepActive`/`isStepCompleted`) | (b) | Reemplazado en S-1f (F10 D13) por `app-stage-bar`; en EP1 el `progress-scaffold` se retira junto con el `premium-header` |
| `ProtocolHeader` (EP1, búsqueda del 17/11/2026 con `git grep -nE "<header\|<h1\|timeline\|stage"` en las pantallas de un protocolo) | `premium-header` del espacio (`protocol-workspace.component.ts:85-131`, hex en `:177-183`) | (b) | Se retira en EP1 |
| `ProtocolHeader` | Encabezados propios con código y título: `official-header` de `protocol-validation-detail.page.ts:77-135` (rellenos `'TRÁMITE EN PROCESO'`, `'1.0'`, `'No especificado'`), `reassignment.page.html:3-15`, `ev-header` de `evaluation-form.page.ts:101-122`, `peer-risk-assessment.page.ts:62-80`, `evaluation-consolidation.page.ts:61-78`, `resolution-generator.page.ts:113-123` (`'PRT-' + id`), `subsanacion.page.ts:102-121` (`'Protocolo de Investigación'`) | (b) | EP2 a EP7 (`tasks.md`) |
| `StageBar` | Barra fija de 5 pasos que no son las etapas reales en `peer-risk-assessment.page.ts:90-130` | (b) | EP6 |
| `StageBar` | Barra de pasos propia de `nuevo-protocolo.page.html:34-48` (3 pasos del asistente, F09 D15 y D19) | (a) | Propósito distinto (pasos de un formulario); de ahí salen el aspecto y el texto oculto |
| `PageHeader` | — | (a) | No sirve para el encabezado del protocolo: no tiene chips ni etapas y la acción va por entradas, no proyectada |
| `StageBar` | Timelines de historial: `detalle-protocolo.page.ts`, `audit/protocol-trail.page.ts`; `mat-stepper` en formularios (`register`, `nuevo-protocolo`, `protocol-form`, `adverse-event-form`) | (a) | Propósito distinto (historial y asistentes de formulario) |
| `DataTable` | `mat-table` en 14 archivos (`workflow-table`, `peer-risk-pending-table`, `protocols/components/protocol-list.page.ts`, `protocol-reception-new`, `evaluation-list`, `user-table`…) y `<table>` en 19 | (b) | Cada lista se reemplaza en su sección (F01–F08). `DataTable` no tiene orden ni paginación; 2 archivos usan `mat-paginator` |
| `FilterBar` | Búsquedas propias en `dashboard-secretaria` (`SecretariatDashboardService.searchQuery`), `protocol-reception-new`, `user-management`, `calls-management`, `template-management`, `evaluator-load` | (b) | Se reemplazan con cada pantalla |
| `PageHeader` | Encabezados propios (`page-header`, `ops-header`, `header-section`…) en 31 archivos | (b) | Se reemplazan con cada pantalla |
| `ButtonGroup` | `view-selector` / `selector-btn` en `dashboard-secretaria.page.ts` | (b) | F01 |
| `Tabs` | `mat-tab-group` / `MatTabsModule` en 7 archivos (`protocol-workspace`, `protocol-detail-tab`, `protocol-validation-list`, `detalle-protocolo`, `subsanacion`, `notifications-center`, `protocols/components/protocol-detail.page.ts`) | (b) | Dentro del protocolo, F02–F07; fuera del protocolo pasan a `ButtonGroup` |
| `InlinePanel` | `mat-expansion-panel` en `audit-logs`, `sidebar`, `subsanacion` | (a) | Acordeones, propósito distinto |
| `Stage` VO | `domain/enums/protocol-status.enum.ts`, `domain/catalogs/estado.catalog.ts` + `estado.alias.ts` (estados, no etapas) | (a) | No existía el concepto de etapa. Los pasos de `protocol-workspace` se retiran con `StageBar` (F02) |
| `Role` VO | Cadenas de rol sueltas en `data.roles` de las rutas (`ADMIN`, `ADMIN_TI`, `PRESIDENTA`…), `verificado.guard.ts` (`adminRoles`), `dashboard-home.page.ts` (`userRole` por `user.rol`) | (a) | No había un tipo central. `role.guard` ya decide con el rol activo (`RoleCode`, T07, 2afc6ff); las cadenas de `data.roles` y `verificado.guard` se migran en T13 |
| `menu.config` + `GetMenuForRoleUseCase` | `AuthFacade.menuConfig()` + `shared/constants/menu-ui.config.ts` + `dashboard/presentation/components/sidebar` | (b) | T13 conecta el nuevo, T14 retira el viejo |
| `ActiveRoleFacade` | `AuthFacade.getActiveRoles()` (roles vigentes, sin selección) | (a) | No existía un rol elegido. Se reutiliza `getActiveRoles()` vía `AuthSessionRolesAdapter` |
| `ActiveRoleFacade` | `dashboard-home.page.ts`: `userRole` usa solo el rol primario (`user.rol`) | (b) | Se retira con `DashboardPage` (T14) |
| `role.guard` (T07) | `infrastructure/guards/role.guard.ts` | (b) | Adaptado en T07 (2afc6ff): decide con el rol activo, no con cualquier rol vigente |
| — | `shared/directives/permissions.directive.ts` (`appHasPermission`): 0 usos | (b) | Retirado en T14 |
| `PendingCountPort` | `SecretariatDashboardService.metrics` (`pendingReception`, `observed`, `overdue`, `slaRisk` calculados en el frontend) | (b) | Se retira con `dashboard-secretaria` en F01 (Mis pendientes) |
| `PendingCountPort` | `notifications-center.page.ts` (`matBadge` de no leídas) | (a) | Propósito distinto |
| `_tokens.scss` | `src/styles/_variables.scss` (variables Sass con hex) | (b) | Conviven; lo nuevo usa tokens y lo viejo se migra al reemplazar pantallas |

## 10. Duplicados temporales

| Qué convive | Por qué | Tarea que lo retira | PR |
|---|---|---|---|
| Menú viejo (`AuthFacade.menuConfig()` + `menu-ui.config.ts` + `sidebar`) y `menu.config` nuevo | `AppShell` todavía no existe | T13 (conecta) + T14 (retira) | PR F00 (`feat/f00-base`) |
| Filtro `OUT_OF_SCOPE_MENU_PERMISSIONS` en `AuthFacade.menuConfig()` (T01b) | Ocultar seguridad y enmiendas mientras vive el menú viejo | T14 | PR F00 |
| Cadenas de rol sueltas en `data.roles` (`ADMIN`, `ADMIN_TI`, `PRESIDENTA`) y `Role` VO | T07 ya compara con el rol activo; las rutas cambian con el nuevo `app.routes.ts` | T13 | PR F00b |
| `permissions.directive.ts` sin usos | Código muerto | Retirado en T14 | PR T14 (`chore/t14-retiro-parcial`) |
| `dashboard/presentation/dashboard-routing.module.ts` sin referencias | Código muerto (las rutas vivas están en `dashboard/routes.ts`) | Retirado en T14 | PR T14 (`chore/t14-retiro-parcial`) |
| `ConfirmDialogComponent` (`NotificationService.confirm()`) y `Dialog` | La firma de `confirm()` se mantiene para no romper pantallas | **T14d (25/12/2026, en `tasks.md`):** retirar `ConfirmDialogComponent`, `confirm()` y `user-list` (spec-ui §11 D23) | PR T14d (`feat/f00-t14d-confirmacion`) |
| `app-dialog` de dos pasos (`otorgar-prorroga`, `editar-parametro`) y `ConfirmationService` | El primer paso es un formulario propio de cada pantalla (spec-ui §11 D22) | No es un duplicado a retirar: se queda por decisión; se revisa si aparece un tercer uso igual | — |
| `MatSnackBar` directo (167 llamadas) y `UndoToast` | Las pantallas viejas lo usan directo | Cada sección F01–F08; **T14c (propuesta)** para las que no se reemplazan (auth, perfil…) | PR de cada sección |
| `.status-badge` (y `.badge-status`, `.status-tag`, `.status-chip` locales) y `StatusChip` | Las pantallas viejas pintan el estado con sus propias clases (vía pipes de `ProtocolUI`) | Cada sección F01–F08, al reemplazar sus pantallas; `.status-badge` se borra cuando no tenga usos. La regla de uso de `StatusChip` con `ProtocolUI` está en §9 (T14b) | PR de cada sección |
| `progress-scaffold` de `protocol-workspace` y `StageBar` | El backend no expone `etapa` (RF-EST.2) | Retirado en EP1 con el `premium-header` | PR EP1 (`feat/f00-ep1-encabezado-protocolo`) |
| Encabezados propios de las pantallas de un protocolo y `ProtocolHeader` | Se adopta una pantalla a la vez | EP2 a EP8 (`tasks.md`) | PR de cada EP |
| Dos `GET /protocols/:id` por carga del espacio (`ProtocolApiAdapter` y `ProtocolHeaderHttpAdapter`) | El adapter compartido rellena los datos que faltan y no se toca en EP1 | Cuando `mapToEntity` deje de rellenar (tarea aparte) | — |
| `SecretariatDashboardService.metrics` y `PendingCountPort` | El KPI está oculto (T01b) pero el servicio sigue calculando | F01 (Mis pendientes) | PR F01 |
| Listas con `mat-table`, buscadores y encabezados propios, y `DataTable`, `FilterBar`, `PageHeader` | Las pantallas se reemplazan una sección a la vez | Cada sección F01–F08 (README §3 regla 5) | PR de cada sección |
| Código de `features/security`, `features/amendments`, `deadlines-radar`, `kpi-panel`, `audit-feed` | Rutas redirigidas en T01b; el código se borra después | **F08 (propuesta de tarea en F08-configuracion-y-reportes)** | PR F08 |
| `_variables.scss` y `_tokens.scss` | Migración gradual de estilos | Cada sección, al reemplazar sus pantallas | PR de cada sección |

## 11. Pantallas actuales a verificar en cada PR

Fuente: `app.routes.ts`, `dashboard/routes.ts` y los `routes.ts` de cada feature. Todo cuelga de `/dashboard` (`AuthGuard`), salvo las rutas nuevas de la Secretaría. Desde T13d, `/dashboard/...` se muestra dentro del AppShell con el rol activo `SECRETARIA` y dentro de `DashboardPage` con los otros roles (estructura de rutas, §3).
Las rutas con `data.permissions` dependen de los permisos que el backend asigne al rol; aquí se ubican por el rol que normalmente los tiene.

**Secretaría**
- Rutas nuevas (T13d, D10; AppShell, `RoleGuard` SECRETARIA): `/pendientes` (`DashboardSecretariaPage`), `/protocolos` (`ProtocolValidationListPage`, temporal hasta F01), `/convocatorias` (`CallsManagementPage`), `/reportes` (`StatsDashboardPage`) y `/configuracion` → `/configuracion/usuarios` (`UserManagementPage`)
- `/dashboard/home` → `/pendientes` con el rol activo `SECRETARIA` (D11). `DashboardHomePage` elige su contenido con el rol activo (D14). `/dashboard/profile`
- `/dashboard/admin/users` (rol `SECRETARIA`, permiso `USUARIOS_VER`), `/dashboard/admin/templates` (rol `SECRETARIA`, permiso `CONFIG_PLANTILLAS`)
- `/dashboard/protocols/list`, `/dashboard/protocols/validation/list`, `/dashboard/protocols/reception/new` (roles `SECRETARIA`), `/dashboard/protocols/workspace/:id/{info|validation|evaluation|follow-up}`
- `/dashboard/evaluations/assignment`, `/dashboard/evaluations/reassignment/:protocolId`, `/dashboard/evaluations/reassign/:id`, `/dashboard/evaluations/consolidation/:id`, `/dashboard/evaluations/subsanaciones`
- `/dashboard/resolutions/calls`, `/dashboard/resolutions/generator` (roles `SECRETARIA`, `PRESIDENTE`)
- `/dashboard/follow-up/adverse-events`, `/dashboard/follow-up/adverse-events/new`, ~~`/dashboard/renewals/request`~~ (retirada en F07-T01, 24/12/2026: la solicitud vive en `/dashboard/protocols/workspace/:id/renewal`)
- `/dashboard/reports/{stats|msp|custom}` (roles `SECRETARIA`, `PRESIDENTE`)
- `/dashboard/audit/logs`, `/dashboard/audit/trail/:id` (roles `SECRETARIA`, `PRESIDENTE`), `/dashboard/notifications/center`
- `/dashboard/investigador/*` (las rutas del investigador también admiten `SECRETARIA`; ver D2 en §8)

**Evaluador**
- `/dashboard/home`, `/dashboard/profile`, `/dashboard/notifications/center`
- `/dashboard/evaluations/list`, `/dashboard/evaluations/evaluate/:id`, `/dashboard/evaluations/evaluate-risk/:id`
- `/dashboard/protocols/workspace/:id/evaluation`

**Presidente**
- `/dashboard/home`, `/dashboard/profile`, `/dashboard/notifications/center`
- `/dashboard/resolutions/calls`, `/dashboard/resolutions/generator`
- `/dashboard/reports/{stats|msp|custom}`, `/dashboard/audit/trail/:id`
- `/dashboard/admin/ai-assistant` (rol `SECRETARIA`; administración del asistente IA)

**Investigador**
- `/dashboard/home`, `/dashboard/profile`, `/dashboard/notifications/center`
- `/dashboard/investigador/{nuevo-protocolo|mis-protocolos|protocolo/:id/editar|protocolo-legacy/:id|evento-adverso/:id}` (`renovacion/:id` retirada en F07-T01, 24/12/2026: la solicitud vive en `/dashboard/protocols/workspace/:id/renewal`)
- `/dashboard/investigador/protocolo/:id` → redirige a `/dashboard/protocols/workspace/:id/info`

**Sin rol del comité** (se verifican igual): `/auth/{login|register|confirm-email|setup-account|forgot-password|reset-password}`. `audit/logs` y `notifications/templates` ya tienen roles de la matriz (ver Secretaría).

**Redirigidas en T01b** (deben llevar a `/dashboard/home`): `/dashboard/admin/security`, `/dashboard/amendments`, `/dashboard/investigador/enmienda/:id`.
