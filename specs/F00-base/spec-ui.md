# F00 · Base del rediseño — spec-ui

**Versión:** 0.14 · **Fecha:** 25/12/2026 · **Rama:** `feat/f00-t14d-confirmacion` (desde `dev` `150d80e`)
**Cubre:** spec-001 RF-EST.1, RF-EST.2, RF-EST.3 y HU-001 (roles fijos) · spec-003 RF-ALR.f (solo la entrada del menú)
**Actualización 31/10/2026:** F00b se limita al módulo de la SECRETARIA (decisiones D1, D3, D4, D6 y D7).
**Actualización 10/11/2026 (v0.3):** el menú lateral de los 4 roles se define en F10 (`specs/F10-menu-por-rol/`). D1, §2, §4 y §10 remiten a F10.
**Actualización 11/11/2026 (v0.4):** excepción temporal en §5: en el espacio del protocolo, `StageBar` recibe una etapa calculada en el frontend hasta que `GET /protocols/:id` traiga `etapa` (F10 D13).
**Actualización 13/11/2026 (v0.5):** un solo marco para los 4 roles (F10 D16): el `AppShell` toma el aspecto del marco del Investigador (`DashboardPage`) y, al terminar T10-5 (T10-5a a T10-5d), lo usan todos los roles y se retira `DashboardPage`.
**Actualización 13/11/2026 (v0.6):** las partes T10-5b, T10-5c y T10-5d se unen en una sola tarea, T10-5b (F10 D16 (11)): PRESIDENTE, EVALUADOR e INVESTIGADOR pasan al AppShell y se borra `DashboardPage` en la misma tarea. Cambian D1, D9 (rutas), D14, §2 y §4. Cambian D1, D9 (rutas), D14, §2 (selector) y §4 (armazón).
**Actualización 14/11/2026 (v0.7):** §2 con la regla de negocio de F10 D17 (1): INVESTIGADOR es exclusivo; la única cuenta con dos roles posible hoy es PRESIDENTE + EVALUADOR.
**Actualización 17/11/2026 (v0.8, EP1):** Paso 0 de EP1 (frontend `dev` `2b9b451`; backend en solo lectura, `dev` `2d5cc0a`) y decisiones de la usuaria del 17/11/2026. §5: nuevo `ProtocolHeader` (encabezado del protocolo con las 6 etapas, para todas las pantallas de un protocolo y los 4 roles) y `StageBar` rediseñado según el canvas (barras, texto oculto con el estado de cada etapa, sin desplazamiento horizontal). §8 y §10 con los datos que faltan en `GET /protocols/:id`. Criterios 9 a 11. La adopción en el espacio del protocolo está en F10 D18.
**Actualización 17/11/2026 (v0.9, SH1):** §3 con el token `--shell-gutter` y §4 con D16, el margen lateral del contenido del AppShell según el ancho de la ventana (decisión de la usuaria; hallazgo de C5: con 2.5rem fijo, a 320 px el contenido quedaba en 240 px). Criterio 12.
**Actualización 18/11/2026 (v0.10, EP1b):** Paso 0 de EP1b (frontend `dev` `f23a237`; backend en solo lectura, `dev` `3d00183`, que incluye TSK-001.27) y decisiones de la usuaria del 18/11/2026. §5: se retira la excepción temporal de `StageBar` (la etapa del espacio es `etapa` de `GET /protocols/:id`, F10 D19) y `ProtocolHeader` recibe una excepción explícita a «si falta un dato no se muestra»: el nivel de riesgo `null` se muestra como «Sin fijar». §8: los datos del encabezado ya llegan (falta la sesión). §10: pendientes de etapa y de datos cerrados. Criterio 13. **Efecto de EP1b fuera del espacio:** `ProtocolApiAdapter.mapToEntity` lee `principalInvestigator.fullName`, lo que corrige también el «[object Object]» que recibían `getAll()` (`GET /protocols`) y sus pantallas: `workflow-table`, `protocol-validation-list`, `resolution-generator` y la búsqueda de `secretariat-dashboard`.

**Actualización 20/11/2026 (v0.11, F11):** §2 enlaza la matriz rol × etapa de F11 (`specs/F11-vista-por-rol/spec-ui.md` §3): qué ve y qué hace cada rol activo en cada etapa del protocolo (decisiones de la usuaria del 20/11/2026).

**Actualización 25/12/2026 (v0.12, T14d):** Paso 0 de T14d (frontend `dev` `150d80e`) y decisiones de la usuaria del 25/12/2026. Nueva §11, «Confirmación de acciones irreversibles»: clasifica las 15 acciones del inventario sin confirmación como irreversibles (14) o reversibles (1) según §6.2 (D17); define `ConfirmationService`, que abre el `Dialog` sin escribirlo en cada pantalla (D18), sus variantes `envio`, `decision` y `peligro` (D19), el estado «enviando» (D20) y el formato del cuerpo (D21); deja la confirmación en dos pasos (prórroga y parámetros) como componente propio de cada pantalla (D22); retira `ConfirmDialogComponent`, `NotificationService.confirm()` y el componente sin uso `user-list` (D23), y corrige la prueba intermitente de foco de `Dialog` (D24). Cambian §5 (fila `Dialog`), §6.2 y §9 (criterios 14 a 21). La acción reversible pasa a la tarea T14e (`UndoToast`), que no se implementa en T14d.

**Actualización 25/12/2026 (v0.13, T14d, revisión de la usuaria):** spec 0.12 aprobada, con dos decisiones sobre lo que había quedado sin clasificar: **subir el PET del asistente IA es irreversible** y entra en T14d (fila 16 de D17, variante `peligro`), y **reenviar la invitación de un usuario es reversible**, fuera de T14d (a T14e, sin prioridad). Quedan 15 acciones irreversibles en el alcance.

**Actualización 25/12/2026 (v0.14, T14d, pedido de la usuaria antes de T14d-3):** la fila 9 de la tabla de textos de D21 se separa en tres casos. La rama con solicitudes (`APROBADO_CON_CONDICION`) conserva el texto de la pantalla. La rama sin solicitudes (`APROBADO_DEFINITIVO`, `NO_APROBADO`), que antes no tenía texto propio, tiene uno para la primera carta y otro para el reemplazo de la carta vigente. Fuente: en esa rama la carta se puede reemplazar con motivo y la anterior queda como «Reemplazada» en el historial (`resolution-stage.page.ts`, `reemplazoNoDisponible`); el investigador ve el resultado del pleno desde que hay carta vigente (F11, `tasks.md`, regla 2).
---

## 1. Alcance

Todo lo que comparten las pantallas del rediseño:
- tokens de diseño;
- el armazón de la aplicación (menú lateral y barra superior);
- la barra de 6 etapas;
- los componentes compartidos;
- las rutas y los guards por rol.

**No incluye** el contenido de ninguna sección: eso va en F01 a F08.

## 2. Roles (fijos)

Fuente: spec-001 HU-001. Los roles **no se editan** desde el sistema. Una persona puede tener más de uno.

| Rol | Entra a |
|---|---|
| SECRETARIA (incluye administración) | Todo el menú de la Secretaría |
| PRESIDENTE | Menú en F10 (spec-ui §3): Sesiones del pleno · Reportes |
| EVALUADOR (+ perfil) | Menú en F10 (spec-ui §3): Mis evaluaciones |
| INVESTIGADOR | Menú en F10 (spec-ui §3): Mis protocolos · Nuevo protocolo · Subsanaciones |

**Regla (14/11/2026, F10 D17 (1), confirmada por la usuaria):** el rol INVESTIGADOR es exclusivo: un investigador no puede tener ningún otro rol y un miembro del comité no puede ser investigador. Las combinaciones posibles son solo entre roles del comité; la única cuenta con dos roles hoy es PRESIDENTE + EVALUADOR. El backend lo impide al asignar roles (`segregation-of-duties.service.ts:64-82` y `:174-177`).

**Qué ve cada rol de un protocolo (20/11/2026, F11 v0.1):** la matriz rol × etapa está en `specs/F11-vista-por-rol/spec-ui.md` §3. Principio: la consistencia visual se logra con las mismas piezas de §5 (`ProtocolHeader`, lista de documentos, chips de estado), no mostrando las mismas pantallas a todos.

**Varios roles a la vez:** cuando la persona tiene más de un rol, el avatar muestra un **selector de rol activo**. El menú y las rutas corresponden al rol elegido. — Confirmado (spec-001 v3.5.3, HU-001 resuelto por backend TSK-001.1c, 31/10/2026).

**Selector de rol activo:**
- Solo aparece si la persona tiene más de un rol.
- Al cambiar de rol, se recarga el menú y se navega al inicio de ese rol. **Nota (10/11/2026):** hoy solo el menú del AppShell cambia con el rol activo; el de `DashboardPage` se arma con los permisos de todos los roles y no cambia. Se corrige en F10 (T10-2).
- Mientras existan los dos layouts (D1), el selector vive en el avatar del AppShell y también en el menú de avatar de `DashboardPage`, para que quien cambie a PRESIDENTE, EVALUADOR o INVESTIGADOR pueda volver a SECRETARIA (T13c, 02/11/2026). **Actualización 13/11/2026 (F10 D16):** al retirar `DashboardPage` (T10-5b, F10 D16 (11)) queda un solo selector, el del avatar del AppShell.
- El rol inicial sigue la regla de `plan.md` §2 (application — rol activo): el último elegido si sigue siendo válido; si no, el de mayor prioridad (SECRETARIA > PRESIDENTE > EVALUADOR > INVESTIGADOR).
- Implementado. Caso real confirmado por el usuario (03/11/2026): la Presidenta tiene PRESIDENTE + EVALUADOR (preside y también evalúa protocolos). Pendiente de validar con ella y con la Secretaría: si prefiere cambiar de rol con el selector o ver todo junto, con qué rol entra primero, y si hay otras personas del comité con dos roles. Se define al diseñar la sección de Presidencia.

### Alcance de F00b (31/10/2026)

- **D1 — AppShell solo para SECRETARIA.** El `AppShell` (menú lateral y barra superior) se monta únicamente para el rol activo `SECRETARIA`. `PRESIDENTE`, `EVALUADOR` e `INVESTIGADOR` siguen con `DashboardPage` y su menú actual, sin cambios, hasta que se defina su sección. **Actualización 10/11/2026:** el layout sigue así, pero su menú pasa a la configuración por rol activo de F10 (D8 de F10, T10-2); el layout único es T10-5. **Actualización 13/11/2026 (F10 D16):** D1 se retira por partes. Un solo `AppShell` para los 4 roles, con el aspecto del marco del Investigador: T10-5a cambia el aspecto (sigue solo para SECRETARIA) y T10-5b pasa PRESIDENTE, EVALUADOR e INVESTIGADOR y retira `DashboardPage` (F10 D16 (11)).
- **D3 — Inicio por rol.** `SECRETARIA` entra a `/pendientes` dentro del AppShell (hasta F01, la pantalla actual de la Secretaría de forma temporal). `PRESIDENTE`, `EVALUADOR` e `INVESTIGADOR` entran a `/dashboard/home`, como hoy. Al cambiar de rol activo, cada uno va a su inicio. Se implementa en T13c y T13d.

### Inicio por rol activo (T13d, 03/11/2026)

- **D12 — Sin acceso, vuelve al inicio del rol activo.** `RoleGuard`, `AuthGuard`, `VerificadoGuard` y el 403 de `error.interceptor` mandan a `ROLE_HOME[rol activo]`. Sin rol activo (sesión sin un rol reconocido): `/auth/login` con el aviso "Su cuenta no tiene un rol vigente."
- **D13 — Login y ruta raíz.** El login lleva a `ROLE_HOME[rol activo]`. Las rutas `''` y `**`: con sesión, `ROLE_HOME[rol activo]`; sin sesión, `/auth/login`.
- **D14 — Layout actual con el rol activo.** En `DashboardPage`, la etiqueta del avatar y el asistente usan el rol activo (etiqueta del VO `Role`). `DashboardHomePage` elige su contenido con el rol activo, no con `user.rol`. El retiro sigue en T14. **Actualización 13/11/2026 (F10 D16):** la etiqueta del rol activo y el asistente pasan al AppShell en T10-5a; la parte de `DashboardPage` se retira en T10-5b.
- **D15 — El rol activo existe en la primera navegación.** Al recargar y justo después del login, los guards ven el rol activo correcto. Se confirmó que llegaba tarde y se corrigió en el puerto de roles y en el facade (T13d-0).

## 3. Tokens de diseño

| Token | Valor | Uso |
|---|---|---|
| `--c-primary` | `#3F51B5` | Acción principal, botón activo |
| `--c-primary-dark` | `#303F9F` | Hover, texto sobre fondo claro |
| `--c-primary-soft` | `#E8EAF6` | Fondo del elemento activo del menú y de chips informativos |
| `--c-brand` | `#0F2A4A` | Logo, avatar |
| `--c-bg` | `#F8FAFC` | Fondo de la página |
| `--c-surface` | `#FFFFFF` | Tarjetas, tablas |
| `--c-border` | `#E2E8F0` | Bordes |
| `--c-text` | `#0F172A` | Títulos |
| `--c-text-2` | `#475569` | Texto secundario |
| Tonos de estado | verde `#DCFCE7/#166534` · ámbar `#FEF3C7/#92400E` · rojo `#FEE2E2/#991B1B` · azul `#E8EAF6/#303F9F` · gris `#F1F5F9/#334155` | `StatusChip` |
| `--c-danger` · `--c-danger-dark` | `#991B1B` · `#7F1D1D` | Botón principal de la variante `peligro` y su hover (T14d, §11 D19) |
| Tipografía | Roboto (contenido) · Outfit (menú) | |
| Radios | 10 px (controles) · 16 px (tarjetas) | |
| Alto mínimo | 44 px en botones de acción · 40 px en filtros y botones de grupo | Accesibilidad |
| `--shell-gutter` | 2.5rem desde 1024 px · 1.5rem de 600 a 1023 px · 16 px por debajo de 600 px | Margen lateral del contenido del AppShell (D16 de F00, SH1) |

## 4. Armazón (AppShell)

- **Menú lateral de la Secretaría** (5 entradas): Mis pendientes (con contador) · Protocolos · Convocatorias · Reportes · Configuración. Abajo: Cerrar sesión.
- **Barra superior:** búsqueda global de protocolos (código o título), notificaciones y avatar con el selector de rol.
- El elemento activo del menú se resalta con `--c-primary-soft`.
- El menú sale de una **configuración por rol**. No va escrito en el HTML.
- **D1 (31/10/2026):** este armazón aplica solo al rol activo `SECRETARIA`. Los otros tres roles conservan `DashboardPage` y su menú actual hasta su sección. **Actualización 13/11/2026 (F10 D16):** los 4 roles pasan a este armazón en T10-5b.
- **F10 (10/11/2026):** las opciones de los 4 roles, la regla "ninguna opción lleva a una página que no existe", los íconos decorativos y "Cerrar sesión" en gris están en `specs/F10-menu-por-rol/spec-ui.md`. La Secretaría conserva estas 5 entradas (D1 de F10).
- **D7 (31/10/2026):** la búsqueda global se oculta hasta que exista el endpoint; la campana lleva a `notifications/center`, y el contador de no leídas solo se muestra cuando ya exista una fuente. Se implementa en T13b.
- **Aspecto (13/11/2026, F10 D16):** el armazón toma el aspecto del marco del Investigador: menú de 280 px, barra superior de 64 px con el botón del menú, "Panel de Gestión" con la fecha, la campana (D7) y el avatar cuadrado sin nombre; la marca es solo el texto "CEISH Espoch". El detalle está en F10 D16. Sigue sin búsqueda (D7).
- **D16 — Margen lateral del contenido (SH1, 17/11/2026, decisión de la usuaria; no es la D16 de F10).** El contenido (`.shell-content`) deja a cada lado el token `--shell-gutter`: 2.5rem desde 1024 px, 1.5rem entre 600 y 1023 px y 16 px por debajo de 600 px (la regla general de las páginas: 16 px de margen en celular, sin desplazamiento horizontal). Los cortes son de la ventana, como el del menú (F10 D16 (7)). El margen vertical sigue en 2.5rem. El menú (280 px) y la barra superior (64 px, con su propio margen) no cambian.

## 5. Componentes compartidos

| Componente | Qué hace | Reglas |
|---|---|---|
| `StageBar` | Barra de 6 etapas: Recepción → Asignación → Evaluación (incluye riesgo) → Resolución → Seguimiento → Renovación | Recibe la etapa actual tal como la devuelve el backend (RF-EST.2). Marca ✓ las anteriores. **No calcula la etapa.** **La excepción temporal de F10 D13 (11/11/2026), que calculaba la etapa del espacio en el frontend, se retiró en EP1b (18/11/2026, F10 D19):** en el espacio del protocolo la etapa es `etapa` de `GET /protocols/:id` (TSK-001.27); el orden sale de `Stage` y `etapaOrden` no se lee; `etapa` `null` o desconocida → no hay barra. **Aspecto (EP1, 17/11/2026, canvas ValidarDocumentos, AsignarEvaluadores, Espacio, EmitirResolucion, SeguimientoProtocolo y RenovacionProtocolo):** `<ol aria-label="Etapas del protocolo">` con una barra de 5-6 px y el nombre completo de cada etapa. Terminadas: barra `--c-primary` y "✓" junto al nombre. Actual: `aria-current="step"`, nombre en peso 700 y barra `--c-primary-soft`. Pendientes: barra `--c-border` y nombre `--c-text-2`. Cada etapa dice su estado con texto oculto (`.visually-hidden`): "completada", "etapa actual" o "pendiente", como la barra de pasos de F09 D19. **Sin desplazamiento horizontal:** 6 columnas; 3×2 cuando la barra mide menos de 768 px y 2×3 cuando mide menos de 400 px (se mide el ancho de la barra con una consulta de contenedor, no el de la ventana); se comprueba a 320 px. Archivado (12) y rechazado (18) siguen la regla del backend y el chip de estado lo explica; la versión nueva (21) vuelve a Recepción (decisiones de la usuaria, 17/11/2026). |
| `ProtocolHeader` | Encabezado de toda pantalla de un protocolo, igual para los 4 roles (EP1, 17/11/2026). Tarjeta (`--c-surface`, borde `--c-border`, `--radius-card`) con: un chip neutro con el código y la versión (`CEISH-ESPOCH-IO-034-2026 · v1`); un chip de estado con tono; el título como `h1`; una línea de datos en `--c-text-2` (pares `etiqueta: valor` separados por "·"); a la derecha, la acción principal de la pantalla (ranura `[protocolHeaderAction]`, con su motivo debajo si está deshabilitada); abajo, `StageBar` | Entradas: `code`, `version` (texto "v{N}", ver `protocolVersionLabel`), `status` (`{ label, tone }`), `heading` (obligatoria), `facts` (lista de `{ label, value }`) y `stage`. Sin salidas: la página es dueña de la acción que proyecta. **Si falta un dato no se muestra**, nunca un texto de relleno: sin código ni versión no hay chip; sin estado no hay chip de estado; un par sin valor no sale y, si no queda ninguno, la línea no existe; sin etapa no hay barra. **Excepción explícita (EP1b, 18/11/2026, decisión de la usuaria):** el nivel de riesgo `null` es un estado real (no fijado) y se muestra como `Nivel de riesgo: Sin fijar`; si la clave `riskLevel` no llega, el par no se muestra. El título nunca se inventa: si falta, la pantalla decide qué mostrar (en el espacio, F10 D18). Las pestañas propias de cada pantalla van **debajo y fuera** del componente. |
| `PageHeader` | Título, subtítulo y **una sola acción principal** con su texto de ayuda | La acción se deshabilita mostrando el motivo (por ejemplo, "Falta revisar 1 documento"). |
| `ButtonGroup` | Fila de botones rellenos para cambiar de vista dentro de un módulo (etapas, secciones de Configuración, reportes) | Sin contadores. Un solo botón activo. |
| `Tabs` | Pestañas subrayadas | **Solo dentro del espacio de un protocolo.** |
| `FilterBar` | Búsqueda + filtros propios de la vista | Recuerda los filtros de cada vista al cambiar de botón. |
| `DataTable` | Tabla con encabezado gris, filas clicables y columna de estado | Estados vacío, cargando y error incluidos. Desplazamiento horizontal en pantallas angostas. |
| `StatusChip` | Etiqueta de estado con 5 tonos | El color nunca va solo: siempre lleva texto. |
| `UndoToast` | Aviso de éxito con **Deshacer** | Reemplaza los diálogos "¿Está seguro?" en acciones reversibles. |
| `Dialog` | Ventana flotante (por ejemplo, Tomar lista, Invitar usuario) | Foco atrapado, se cierra con Esc y tiene un botón principal. **Desde T14d (25/12/2026):** las confirmaciones de un paso se abren con `ConfirmationService` y no se escriben en la plantilla de la pantalla; `Dialog` recibe la variante (`tone`) y el estado «enviando» (`busy`). El detalle está en §11. |
| `InlinePanel` | Panel que se abre dentro de una tarjeta (por ejemplo, Corregir decisión) | |
| `EmptyState` / `ErrorState` / `LoadingState` | Estados de carga | Mensaje en lenguaje del comité, no técnico. |

## 6. Reglas de interacción

1. **Una acción principal por pantalla.** Las demás acciones van como botones secundarios o enlaces.
2. **Deshacer en lugar de confirmar** para lo reversible. Para lo irreversible (enviar un correo oficial, firmar) se usa un `Dialog` de confirmación que explica la consecuencia. **Criterio (T14d, 25/12/2026):** una acción es irreversible cuando, una vez hecha, el sistema no ofrece cómo volver al estado anterior sin un trámite nuevo: sale un correo, cambia el estado del expediente para otro rol, queda en la bitácora o se sobrescribe un archivo sin copia. La clasificación de cada acción y la pieza que se usa están en §11.
3. Lenguaje del comité: "Validar", "Asignar", "Emitir". Nunca códigos internos.
4. Los colores de estado siempre van acompañados de texto.
5. Todo es usable con teclado. El foco es visible.

## 7. Rutas

| Ruta | Pantalla | Sección |
|---|---|---|
| `/pendientes` | Mis pendientes (inicio de la Secretaría) | F01 |
| `/protocolos` · `/protocolos?etapa=…` | Protocolos con botones por etapa | F01 |
| `/protocolos/:id/{recepcion\|evaluacion\|resolucion\|seguimiento\|renovacion\|recorrido}` | Espacio del protocolo. En `evaluacion` van dos vistas: "Evaluadores y dictámenes" y "Riesgo" | F02–F07 |
| `/convocatorias` · `/convocatorias/:id/sesion` | Convocatorias y sesión del pleno | F04 |
| `/reportes` | Reportes | F08 |
| `/configuracion/plazos` · `/configuracion/usuarios` | Configuración | F08 |

- Cada sección se carga de forma diferida (lazy).
- Un guard por rol protege cada ruta.
- Si alguien sin permiso entra a una ruta, vuelve a su inicio con un aviso.

**Rutas de F00b (T13d, 03/11/2026):**

- **D9 — `/dashboard/...` dentro del AppShell para la Secretaría.** Así, los enlaces a `/dashboard/...` de las pantallas de la Secretaría no la sacan del AppShell. Estructura desde T13d-3 (03/11/2026), un solo AppShell:
  - En `app.routes.ts`, un único padre `''` con `AppShellComponent`, `canMatch` por rol activo `SECRETARIA` y `AuthGuard`. Sus hijos son las rutas nuevas (D10) y `dashboard`, que carga `DASHBOARD_CHILDREN` con los redirects de D11. Al ir de `/pendientes` a `/dashboard/...` y volver, la instancia del AppShell es la misma.
  - Después, un padre `''` sin layout con las mismas rutas nuevas: con otro rol activo, su `RoleGuard` da el aviso y lleva al inicio (criterio 4).
  - Después, `dashboard` con `DashboardPage` y `AuthGuard`, para los otros roles. **Actualización 13/11/2026 (F10 D16):** PRESIDENTE, EVALUADOR e INVESTIGADOR pasan al AppShell y este padre se retira, todo en T10-5b (F10 D16 (11)).
- **D10 — Rutas nuevas, solo SECRETARIA.** Van bajo el AppShell, son lazy y llevan `RoleGuard` (`data.roles: ['SECRETARIA']`) más los permisos de la ruta de origen:
  - `/pendientes` → `DashboardSecretariaPage`;
  - `/protocolos` → `ProtocolValidationListPage` (temporal hasta F01);
  - `/convocatorias` → `CallsManagementPage` (`RESOLUCION_CONVOCATORIAS`);
  - `/reportes` → `StatsDashboardPage`;
  - `/configuracion` → `/configuracion/usuarios` → `UserManagementPage` (`USUARIOS_VER`). Plazos es F08.

  PRESIDENTE sigue entrando a convocatorias y reportes por `/dashboard/...`.
- **D11 — `/dashboard/home`, `/dashboard` y `/dashboard/` → `/pendientes`.** Solo con el rol activo `SECRETARIA`, y conservando los query params (`?tab=peers`). Con otros roles no cambia. En F00b no hay otros redirects sin condición.

**Roles por ruta (31/10/2026):**

- **D6:** las rutas de la Secretaría llevan `data.roles` + `RoleGuard`, además del permiso que ya tengan.
- **D4:** `audit/logs` y `audit/trail/:id` → `SECRETARIA`, `PRESIDENTE`; `notifications/templates` → `SECRETARIA`; la administración del asistente IA → `SECRETARIA`; `admin/users` y `admin/templates` → `SECRETARIA`; reportes y resoluciones → `SECRETARIA`, `PRESIDENTE`. Se retira `ADMIN_ALL` del padre de `audit` (no está en la matriz de HU-001 y cerraba la sección para todos).
- **D5:** `protocols/list`, `protocols/validation/list` y `protocols/reception/new` → `SECRETARIA`.
- Los roles de las rutas de investigador y de evaluación no cambian en F00b, salvo retirar los códigos que no existen (`ADMIN`, `ADMIN_TI`, `PRESIDENTA`). Quién entra a esas rutas queda como duda abierta en `plan.md` §8. El detalle ruta por ruta está en `plan.md` §11.

## 8. Endpoints que usa F00

| Endpoint | Para qué | Estado |
|---|---|---|
| Sesión actual (usuario + roles) | Menú, guards, selector de rol | Existe (auth) — verificar que devuelva **varios** roles |
| `GET /secretaria/pendientes` | Contador del menú (cantidad de filas de pendientes) | **FALTA** (spec-003 v1.5.1, RF-ALR.f) — mientras tanto, mock (6) |
| Etapa en la respuesta de cada protocolo | `StageBar` | Existe: `GET /protocols` (TSK-001.2) y `GET /protocols/:id` (TSK-001.27, backend `dev` `3d00183`). Se lee solo `etapa`; el orden sale de `Stage` (EP1b) |
| `GET /protocols/:id` para `ProtocolHeader` | Código (`ceishCode`), versión (`version`, texto `"N.0"`), título (`title`) y estado (`statusId`, `receptionStatus`) | Existe. **Desde TSK-001.27 (EP1b, 18/11/2026)** la misma respuesta trae `etapa`, `etapaOrden`, `principalInvestigator { id, fullName }`, `studyType` (nombre), `studyTypeCode`, `riskLevel` (nombre o `null` si no está fijado) y `riskLevelCode`; **sigue faltando** la sesión y su fecha. Texto anterior a EP1b: **FALTA** en la misma respuesta: investigador principal (no está en `toResponse` e `investigators` sale vacío porque `findById` no carga la relación, `protocol.typeorm.repository.ts:36-50`; hallazgo 6f), nivel de riesgo (`riskLevel?.name` sin la relación cargada), sesión y fecha (ningún endpoint va del protocolo a su sesión; solo `GET /evaluations/meetings/:id` lista los protocolos de una sesión) y `etapa` (TSK-001.3) |

## 9. Criterios de aceptación

1. Con rol SECRETARIA, el menú muestra exactamente 5 entradas en el orden indicado, y la ruta activa queda resaltada.
2. `StageBar` con `etapa = EVALUACION` muestra Recepción y Asignación con ✓, Evaluación como actual (con sus indicadores de riesgo y dictámenes) y el resto pendiente.
3. Un usuario con 2 roles ve el selector de rol activo; al cambiar de rol cambian el menú y la ruta de inicio.
4. Una ruta de Secretaría abierta con el rol INVESTIGADOR redirige a su inicio y muestra un aviso.
5. `UndoToast`: al pulsar Deshacer se llama a la acción inversa y el aviso desaparece.
6. `DataTable` muestra los estados vacío, cargando y error sin romper el diseño.
7. Ningún archivo de `presentation` importa `HttpClient` ni un adapter (lo comprueba una regla de lint o una prueba de arquitectura).
8. Selector de rol: un usuario con un solo rol no ve el selector. Un usuario con SECRETARIA y EVALUADOR, sin elección guardada, entra como SECRETARIA; si antes eligió EVALUADOR, entra como EVALUADOR. Al cambiar a SECRETARIA ve el menú de Secretaría y queda en `/pendientes`.
9. `StageBar`: cada etapa tiene su barra y su nombre; solo la actual lleva `aria-current="step"`; el texto oculto dice "completada", "etapa actual" o "pendiente"; las terminadas muestran "✓". A 320 px la barra va en 2×3 y por debajo de 768 px en 3×2, sin desplazamiento horizontal (EP1).
10. `ProtocolHeader`: sin código ni versión no hay chip neutro; sin estado no hay chip de estado; un dato sin valor no aparece en la línea de datos y, si no hay ninguno, la línea no existe; sin etapa no hay barra; la acción proyectada en `[protocolHeaderAction]` aparece a la derecha del título (EP1).
11. La versión `"2.0"` se muestra como `v2`; si no se puede leer un número entero (por ejemplo `"2.5"`, vacío o ausente), no se muestra (EP1).
12. El contenido del AppShell deja a cada lado 16 px a 320 y 599 px, 1.5rem (24 px) a 600 y 1023 px y 2.5rem (40 px) a 1024 px; a 320 px el AppShell no tiene desplazamiento horizontal; el menú mide 280 px y la barra 64 px en todos esos anchos (D16 de F00, SH1).
13. En el espacio del protocolo la barra marca la `etapa` de `GET /protocols/:id` (también Seguimiento); con `etapa` `null` o desconocida no hay barra. En el encabezado, `riskLevel` `null` se muestra `Nivel de riesgo: Sin fijar` y sin la clave no aparece (EP1b, F10 D19).
14. En cada uno de los 15 puntos de la tabla de D17 marcados «irreversible», pulsar la acción abre la confirmación con el título, el botón y la variante de esa fila y **no** llama al caso de uso; Cancelar, Esc o cambiar de ruta la cierran sin llamarlo; el botón principal lo llama **una sola vez** (T14d).
15. Mientras la acción está en curso, la confirmación sigue abierta con `aria-busy="true"`, los dos botones deshabilitados y el texto «enviando» de la variante en el botón principal; Esc y Cancelar no la cierran. Al terminar, bien o con error, se cierra y la pantalla muestra su aviso de siempre (D20).
16. Variantes: `envio` muestra el ícono `send` en tono azul; `decision`, `gavel` en tono ámbar; `peligro`, `warning` en tono rojo y el botón principal rojo. El ícono es decorativo (`aria-hidden="true"`) y el título dice la acción, sin depender del color (D19).
17. El cuerpo muestra primero la consecuencia y después el resumen como lista de pares `etiqueta: valor` (un valor con varios elementos va como lista); un par sin valor no se muestra (D21).
18. Al abrir, el foco va al botón Cancelar; al cerrar, vuelve al elemento que abrió la confirmación (D18).
19. Una segunda llamada a `confirm()` con una confirmación abierta no abre otra y termina sin emitir (D18).
20. `git grep` no encuentra `ConfirmDialogComponent`, `confirm-dialog.component.ts`, `NotificationService.confirm` ni `UserListComponent` en `src/` (D23).
21. «DialogComponent al abrir, el foco entra al diálogo y queda atrapado» pasa en 5 corridas seguidas de la suite completa, sin reintentos, sin esperas más largas y sin quitar la comprobación del foco (D24).

## 10. Pendientes

- Selector de rol activo para usuarios con varios roles: **confirmado** (spec-001 v3.5.3, HU-001 resuelto, 31/10/2026; ver §2).
- **ADMIN_TI y PRESIDENTA: resuelto (31/10/2026).** `ADMIN_TI` fue absorbido por `SECRETARIA` y retirado del backend; `PRESIDENTA` no existe. Solo hay 4 roles (ver §2). Las cadenas sueltas se retiran de las rutas en T13a.
- **Resuelto en EP1b (18/11/2026):** el espacio usa `etapa` de `GET /protocols/:id` (TSK-001.27, F10 D19). Texto anterior: **Etapa del espacio y del listado (EP1, 17/11/2026):** un protocolo APROBADO (17) con resolución emitida está en Seguimiento para el backend (`resolve-protocol-stage.ts:38-40`) y en el listado (`GET /protocols`), pero el espacio muestra Resolución, porque la tabla temporal del frontend (`workspace-status.ts:23-38`) no puede aplicar la excepción: `GET /protocols/:id` no dice si hay resolución. Por decisión de la usuaria no se aplica en el frontend; lo resuelve la etapa del backend en `GET /protocols/:id` (TSK-001.3).
- **Resuelto en EP1b (18/11/2026), salvo la sesión:** el nivel de riesgo ya llega y se muestra; el investigador principal llega y mostrarlo en el encabezado queda pendiente de decisión (F10 D18 (1)). Texto anterior: **Datos del encabezado que faltan (EP1):** investigador principal, nivel de riesgo y sesión con su fecha (ver §8). Hasta que el backend los entregue, la línea de datos del espacio no aparece.
- Menús de Presidencia, Evaluador e Investigador: se mantienen como están hoy (`DashboardPage` y su menú actual) hasta que se definan en sus secciones. F00b solo cubre el AppShell de la Secretaría (D1). **Resuelto (10/11/2026):** se definen en F10 (`specs/F10-menu-por-rol/`).

## 11. Confirmación de acciones irreversibles (T14d, 25/12/2026)

**Origen.** Paso 0 de T14d (frontend `dev` `150d80e`, solo lectura) y decisiones de la usuaria del 25/12/2026. Hoy conviven cuatro mecanismos: `app-dialog` escrito a mano en cada plantilla (4 usos), `ConfirmDialogComponent` de Material (1 uso vivo), `window.confirm` (3, en una pantalla sin ruta) y modales propios; y hay acciones vivas que cambian el flujo sin ninguna confirmación.

**Por qué en F00 y no en una spec aparte.** La regla (§6.2) y la pieza (`Dialog`, §5) son de F00, y el retiro de `ConfirmDialogComponent` ya era T14d en `plan.md` §10. Los puntos de las secciones F02 a F12 solo aplican esa regla: se enumeran aquí, en una sola tabla (D17), y las `spec-ui.md` de cada sección no se copian ni se cambian. Si una sección rediseña su pantalla después, conserva la fila de D17 que le toca.

### D17 — Clasificación de las 15 acciones

Regla de §6.2. **Lista confirmada por la usuaria el 25/12/2026:** las 13 acciones marcadas ⚠ en el inventario del Paso 0 más la 1 y la 9 de esta tabla, que tenían revisión o confirmación solo en parte. **Revisión de la spec (v0.13):** se agrega la fila 16 (subir el PET). Son 16 filas: 15 irreversibles y 1 reversible. **Corrección del inventario:** la propuesta de riesgo se envía desde `PeerRiskAssessmentPage` (con ruta, `evaluations/routes.ts:97`); el `PeerRiskAssessmentFormComponent` que citaba el inventario no lo abre ningún archivo (`git grep PeerRiskAssessmentForm` solo da su propio archivo).

| # | Rol | Acción | Punto de entrada (`dev` `150d80e`) | Clase | Por qué (qué costaría deshacerla) | Variante |
|---|---|---|---|---|---|---|
| 1 | INVESTIGADOR | Enviar el protocolo a la Secretaría | `nuevo-protocolo.page.ts:820` `onEnviarFinal` | Irreversible | El borrador pasa a la Secretaría y el investigador ya no lo edita; no existe acción de retirar (Paso 0: sin «retirar» ni «withdraw» en `src/`). El paso 3 del asistente (F09 D17) sigue siendo la revisión; la confirmación es la última barrera | `envio` |
| 2 | INVESTIGADOR | Reenviar la subsanación | `protocol-validation-detail.page.ts:1413` `onSubmitSubsanacion` | Irreversible | Cambia el estado del expediente y lo devuelve a la Secretaría; no hay forma de retirarlo | `envio` |
| 3 | INVESTIGADOR | Entregar el informe de seguimiento de un hito | `follow-up-stage.page.ts:311` `onFileSelected` → `subirHito` | Irreversible | El hito pasa a `PRESENTADO` y `esSubible` ya no deja subir otro informe (`subir-informe-hito.use-case.ts:23`); solo una observación del pleno lo reabre. **Cambio visible:** hoy el informe se envía al elegir el archivo; desde T14d, elegir el archivo abre la confirmación con su nombre, y Cancelar no envía nada | `envio` |
| 4 | INVESTIGADOR | Solicitar la renovación (Anexo 25) | `renewal-stage.page.ts:270` `enviar` | Irreversible | Crea la solicitud; una segunda da 409 de duplicada (F07-T01) y no hay retiro | `envio` |
| 5 | SECRETARIA | Aprobar o rechazar un documento del checklist | `protocol-validation-detail.page.ts:1150` `onValidateItem` | **Reversible** | Mientras no se finaliza la revisión, el mismo ítem se vuelve a validar con la otra acción y su estado se reemplaza (`onValidateItem` llama al mismo caso de uso). **No lleva confirmación:** pasa a T14e (`UndoToast` con Deshacer), fuera de T14d | — |
| 6 | SECRETARIA | Finalizar la revisión de documentos | `protocol-validation-detail.page.ts:1233` `onFinalize` | Irreversible | Genera el código CEISH y cierra Recepción; hoy solo se avisa *después* (`ReceptionSuccessDialog`) | `decision` |
| 7 | Quien asigna (ruta `assignment` del espacio, permiso `EVALUACION_ASIGNAR`) | Asignar evaluadores | `peer-assignment-form.page.ts:350` `onSubmit` | Irreversible | Cada par recibe su oficio por correo al asignar (spec-002 v1.3.0, RF-12.6); cambiar a un evaluador exige una reasignación trazable con motivo (RF-12.REV) | `envio` |
| 8 | SECRETARIA | Agendar y notificar una convocatoria o sesión | `calls-management.page.ts:1628` `onSubmitCall` | Irreversible | Crea la sesión y envía la convocatoria («Agendar y Notificar», F04 spec-ui); el aviso enviado no se retira | `envio` |
| 9 | SECRETARIA | Registrar la carta firmada | `resolution-stage.page.ts:649` (hoy sin confirmar) y `:652` `confirmarRegistro` (hoy con `app-dialog` solo si `exigeSolicitudes`) | Irreversible | La carta registrada queda como versión oficial en el historial. **Las dos ramas** pasan a confirmar; la que tiene solicitudes conserva su resumen por grupos | `decision` |
| 10 | SECRETARIA | Emitir la resolución consolidada | `evaluation-consolidation.page.ts:799` `onEmitResolution` | Irreversible | La resolución queda emitida con el resultado consolidado | `decision` |
| 11 | SECRETARIA | Generar y enviar la resolución | `resolution-generator.page.ts:712` `onGenerate` (lo dispara `resolution-form.component.ts:427`) | Irreversible | Genera y envía la resolución oficial; hoy solo hay un `ConflictDialog` después de un 409. Se confirma en la página, que es quien llama al caso de uso | `envio` |
| 12 | EVALUADOR | Enviar el dictamen final | `evaluation-form.page.ts:1963` `onSubmit` | Irreversible | El dictamen enviado ya no se edita | `envio` |
| 13 | EVALUADOR | Enviar la propuesta de nivel de riesgo | `peer-risk-assessment.page.ts:752` `onSubmit` | Irreversible | Se registra en la bitácora del protocolo en el acto (spec-002 RF-12.2c) y entra en el cálculo de coincidencia o discrepancia | `decision` |
| 14 | EVALUADOR | Entregar la revisión de un informe de seguimiento (Anexo 19) | `follow-up-reports.page.ts:419` `entregar` | Irreversible | La revisión entregada pasa a la Secretaría y no se reemplaza (F12) | `envio` |
| 15 | SECRETARIA | Reemplazar el archivo de un formato oficial | `template-management.page.ts:155` `onArchivoElegido`, **solo si el formato ya tiene archivo** | Irreversible (**decisión de la usuaria, 25/12/2026**, entre dos lecturas: reversible porque se puede volver a subir el anterior, o irreversible porque el servidor lo sobrescribe sin historial) | El `.docx` anterior se sobrescribe sin copia en el sistema y los investigadores descargan el nuevo desde ese momento. Subir el primer archivo de un formato que no tenía, o crear un formato nuevo (`guardar`, `:268`), no lleva confirmación | `peligro` |
| 16 | SECRETARIA | Subir el PET del asistente IA | `ai-assistant-admin.page.ts:431` `uploadPdf` | Irreversible (**decisión de la usuaria, 25/12/2026, v0.13**) | Sobrescribe el PET sin historial y cambia en el acto la normativa en la que se basa el asistente para todos los roles (además limpia el chat, `:446`). Por esta segunda razón se confirma **siempre**, también cuando aún no había PET. Elegir los roles autorizados (`saveRolesConfig`, `:471`) no forma parte de esta fila | `peligro` |

**Además pasan al servicio (ya confirmaban, con otro mecanismo):**

| Acción | Hoy | Clase | Variante |
|---|---|---|---|
| Registrar un pronunciamiento (`calls-management.page.ts:1471` y `:1482`) | `app-dialog` en la plantilla, con `confirmDisabled` como «enviando» | Irreversible («El pronunciamiento no se puede cambiar una vez registrado») | `decision` |
| Revocar el acceso de un usuario (`user-management.page.ts:235` `onDelete`) | `ConfirmDialogComponent` abierto con `MatDialog` | Irreversible: la persona pierde el ingreso en el acto | `peligro` |

**Fuera de T14d, con la razón:**
- Los 3 `window.confirm` de `security.page.ts` (`:251`, `:290`, `:358`): la pantalla no tiene ruta (`admin/security` redirige desde F00-T01b, `dashboard/routes.ts:29-33`; `git grep` no encuentra `SECURITY_ROUTES` ni `SecurityPage` fuera de su carpeta). Se retiran cuando F08 borre `features/security` (plan §10). **Decisión de la usuaria, 25/12/2026.**
- Prórroga de un hito y cambio de un parámetro del sistema: ya confirman, en dos pasos (D22).
- Los modales que son el formulario de la acción (`modal-reasignacion`, `extend-role-dialog`, `suspend-role-dialog`, `role-form-dialog`, `amendment-review-dialog`) y el modal propio de aceptar el cronograma: no son parte de las 15.
- Reenviar la invitación de un usuario (`user-management.page.ts:334`): **reversible** (decisión de la usuaria, 25/12/2026, v0.13). No cambia el estado de ningún expediente y repetirla no hace daño real. Si acaso, entra en T14e, sin prioridad.

### D18 — `ConfirmationService`: abrir la confirmación sin escribirla en la pantalla

- Servicio `providedIn: 'root'` en `src/shared/ui/confirmation/`, con un solo anfitrión, `<app-confirmation-host />`, montado una vez en `AppComponent` junto a `<app-undo-toast-host />`. El anfitrión dibuja el `Dialog` de §5; la pantalla no escribe `<app-dialog>` ni guarda un signal de «pendiente».
- **Firma:** `confirm<T>(request: ConfirmationRequest<T>): Observable<T>`. El observable es frío: la confirmación se abre al suscribirse.
  - **Confirmar:** el servicio se suscribe a `request.action()` y reenvía cada valor (así pasa también el progreso de una subida) y su error o su final. La pantalla conserva sus manejadores `next` y `error` de siempre.
  - **Cancelar, Esc o cambiar de ruta** (`NavigationStart`) sin acción en curso: el observable termina **sin emitir** y `action` no se llama. Quien necesite saberlo usa `defaultIfEmpty` o `finalize`.
  - **Desuscribirse** antes de confirmar cierra la confirmación sin llamar a `action`; durante la acción, cancela la suscripción a `action`, como cualquier observable.
- **Una confirmación a la vez.** Si ya hay una abierta, la nueva llamada termina sin emitir y no abre otra.
- **Foco.** Al abrir, el foco va al primer botón, Cancelar (el de menor riesgo, en las tres variantes). Al cerrar, vuelve al elemento que tenía el foco cuando se llamó a `confirm()` (el `autoCapture` de `cdkTrapFocus`, como hoy).
- **`ConfirmationRequest<T>`:**

| Campo | Obligatorio | Uso |
|---|---|---|
| `kind` | sí | `'envio' \| 'decision' \| 'peligro'` (D19) |
| `heading` | sí | Título con la acción en verbo: «Enviar el dictamen final» |
| `consequence` | sí | Qué pasa y por qué no se deshace, en lenguaje del comité (D21) |
| `summary` | no | Lista de `{ label, value }`; `value` es texto o lista de textos (D21) |
| `confirmLabel` | sí | Verbo concreto, nunca «Confirmar», «Aceptar» ni «Sí»: «Enviar dictamen» |
| `cancelLabel` | no | Por defecto «Cancelar» |
| `busyLabel` | no | Por defecto el de la variante (D20) |
| `action` | sí | `() => Observable<T>`, normalmente el `execute()` del caso de uso |

### D19 — Variantes por tipo de acción

| `kind` | Cuándo | Ícono (Material Icons, decorativo) | Tono del ícono (fondo / color) | Botón principal | «Enviando» por defecto |
|---|---|---|---|---|---|
| `envio` | Algo sale hacia otra persona o instancia: un envío, una entrega, un correo | `send` | `--tone-azul-bg` / `--tone-azul-fg` | `--c-primary` (como hoy) | «Enviando…» |
| `decision` | Se registra una decisión o un hecho oficial que no se cambia | `gavel` | `--tone-ambar-bg` / `--tone-ambar-fg` | `--c-primary` | «Registrando…» |
| `peligro` | Se quita un acceso o se sobrescribe algo sin copia | `warning` | `--tone-rojo-bg` / `--tone-rojo-fg` | Fondo `--c-danger` (`#991B1B`, el mismo valor de `--tone-rojo-fg`), texto `--c-surface`; al pasar el puntero, `--c-danger-dark` (`#7F1D1D`) | «Procesando…» |

- El ícono va a la izquierda del título, en un círculo de 40 px, con `aria-hidden="true"`. El título nombra la acción, así que el color nunca es la única señal (§6.4).
- `--c-danger` y `--c-danger-dark` son tokens nuevos de §3; el texto blanco sobre `#991B1B` tiene un contraste de 8.3:1 (AA y AAA).
- `Dialog` recibe la variante en el input `tone` (`'envio' | 'decision' | 'peligro' | null`). Con `null` (sin variante) se ve como hoy, para los usos de dos pasos (D22) que no la indiquen.

### D20 — Estado «enviando» del propio servicio

- Al pulsar el botón principal, el servicio marca la confirmación como «en curso»: `Dialog` recibe `busy = true` y entonces muestra `aria-busy="true"`, deshabilita los dos botones, cambia el texto del principal por `busyLabel` e ignora Esc y Cancelar.
- La pantalla ya no simula este estado con `confirmDisabled`. `confirmDisabled` queda solo para un formulario inválido (el paso «editar» de D22).
- Al terminar la acción, bien o con error, la confirmación se cierra y el resultado llega a la pantalla, que muestra su aviso de siempre (`UndoToast`, `snackBar`, un `role="alert"` en la tarjeta…). Para reintentar se vuelve a pulsar la acción. **Por qué se cierra también con error:** cada pantalla ya maneja sus errores, algunos con un orden fijado por su spec (por ejemplo el 409 de duplicada de F07-T01), y un error dentro del diálogo duplicaría ese manejo.
- Un segundo clic durante la acción no llama a `action` otra vez.

### D21 — Formato del cuerpo

- Lo dibuja un solo componente, `ConfirmationBodyComponent` (`app-confirmation-body`), que usan el anfitrión de D18 y los componentes de dos pasos de D22.
- **Orden fijo:** primero la consecuencia, como párrafo; después el resumen, como lista de definiciones (`<dl>`) con pares `etiqueta: valor`. Un valor que es una lista va como `<ul>` (por ejemplo, las solicitudes de la carta firmada o los evaluadores asignados).
- Un par sin valor (vacío o solo espacios) no se muestra; sin pares, no hay lista. Nunca un texto de relleno, como en `ProtocolHeader` (§5).
- El resumen usa datos que la pantalla ya tiene cargados: la confirmación no hace pedidos al backend.
- Textos de cada punto de D17 (las pruebas comprueban el título, el botón y la consecuencia; el resumen se comprueba por etiqueta):

| # | `heading` | `confirmLabel` | `consequence` | `summary` |
|---|---|---|---|---|
| 1 | Enviar el protocolo a la Secretaría | Enviar protocolo | La Secretaría recibirá el protocolo para revisar los documentos. Después del envío no podrá editarlo. | Título · Documentos cargados (cantidad) |
| 2 | Reenviar la subsanación | Reenviar | La Secretaría recibirá los documentos corregidos. Después del envío no podrá cambiarlos. | Código · Documentos corregidos (lista) |
| 3 | Entregar el informe de seguimiento | Entregar informe | El informe pasa a revisión del comité. No podrá reemplazarlo, salvo que el pleno lo observe. | Hito · Archivo |
| 4 | Solicitar la renovación | Enviar solicitud | La Secretaría recibirá la solicitud de renovación (Anexo 25). Después del envío no podrá retirarla ni cambiar el archivo. | Código · Archivo |
| 6 | Finalizar la revisión de documentos | Finalizar revisión | Se generará el código CEISH del protocolo y la recepción quedará cerrada. | Título · Documentos aprobados (N de M) |
| 7 | Asignar evaluadores | Asignar y notificar | Cada evaluador recibirá su oficio por correo en este momento. Para cambiar a un evaluador después hará falta una reasignación con motivo. | Código · Tipo de revisión · Evaluadores (lista «nombre — perfil») |
| 8 | Agendar y notificar la sesión | Agendar y notificar | Se creará la sesión y se enviará la convocatoria. El aviso enviado no se puede retirar. | Tipo · Fecha y hora · Lugar · Protocolos · Informes · Renovaciones (cantidades) |
| 9a | Registrar la carta firmada | Registrar carta | El texto de `textoConfirmacion` de la pantalla, sin cambios | Anexo · Archivo · un par por grupo de solicitudes (lista) |
| 9b | Registrar la carta firmada | Registrar carta | La carta quedará como versión oficial y el investigador verá el resultado del pleno desde este momento. Para corregirla después hará falta un reemplazo con motivo, que queda en el historial. | Resultado · Anexo · Archivo |
| 9c | Reemplazar la carta firmada | Reemplazar carta | Esta carta pasará a ser la versión oficial. La carta vigente quedará en el historial como reemplazada, con el motivo que escribió. | Resultado · Anexo · Archivo · Motivo del reemplazo |
| 10 | Emitir la resolución | Emitir resolución | La resolución quedará emitida con el resultado consolidado y no se podrá modificar. | Código · Resultado · Archivo |
| 11 | Generar y enviar la resolución | Generar y enviar | Se generará la resolución oficial y se enviará. El envío no se puede retirar. | Código · Tipo de resolución |
| 12 | Enviar el dictamen final | Enviar dictamen | Su dictamen quedará enviado y ya no podrá editarlo. | Código · Dictamen |
| 13 | Enviar la propuesta de riesgo | Enviar propuesta | Su propuesta queda registrada en la bitácora del protocolo y cuenta para fijar el nivel de riesgo. No podrá cambiarla. | Código · Nivel propuesto · Archivo |
| 14 | Entregar la revisión del informe | Entregar revisión | La Secretaría recibirá su revisión (Anexo 19). Después de entregarla no podrá reemplazarla. | Código · Informe · Archivo |
| 15 | Reemplazar el archivo del formato | Reemplazar archivo | El archivo actual se sobrescribe y el sistema no guarda una copia. Desde este momento se descargará el nuevo. | Formato (código · nombre) · Archivo actual · Archivo nuevo |
| 16 | Reemplazar el PET del asistente | Subir PET | El asistente usará esta normativa desde ahora, para todos los roles; el PET anterior no se guarda. | PET actual · Archivo nuevo |
| P | Registrar el pronunciamiento | Registrar pronunciamiento | El pronunciamiento no se puede cambiar una vez registrado. | Código · Ítem · Pronunciamiento |
| R | Revocar el acceso | Revocar acceso | La persona ya no podrá ingresar al sistema. | Nombre · Roles |

Fila 9 (v0.14): **9a** cuando el resultado exige solicitudes (`APROBADO_CON_CONDICION`; en ese caso la pantalla no permite reemplazar); **9b** sin solicitudes y sin carta vigente; **9c** sin solicitudes y con carta vigente. Las tres usan la variante `decision`.

Si al implementar un punto el dato de un par no está cargado en la pantalla, el par no se agrega (no se pide al backend) y se anota en `tasks.md`.

### D22 — La confirmación en dos pasos se queda en su componente

`otorgar-prorroga.dialog.ts` y `editar-parametro.dialog.ts` repiten el mismo patrón: un formulario («editar») y después la confirmación del valor («confirmar»), dentro del mismo `app-dialog`. **Decisión: no se generaliza como variante del servicio; cada uno sigue siendo un componente de su pantalla**, que adopta las piezas comunes:
- `busy` de `Dialog` en lugar de simular el envío con `confirmDisabled` (D20); `confirmDisabled` queda para el paso «editar» con datos inválidos;
- `ConfirmationBodyComponent` en el paso «confirmar» (D21);
- sin variante (`tone = null`), porque no están entre las 15.

**Por qué:** (1) el primer paso es un formulario propio de cada dominio (días y motivo de la prórroga; valor, unidad y límites del parámetro, con su validación), y para alojarlo el servicio tendría que recibir componentes arbitrarios, es decir, volverse otro `MatDialog`; (2) son 2 usos con la misma forma, y una abstracción de dos pasos solo los serviría a ellos; (3) ninguno está entre las 15 acciones, así que generalizarlos no protege ningún punto nuevo. Si aparece un tercer uso igual, se revisa esta decisión.

### D23 — Retiro del mecanismo anterior

- `user-management.page.ts` (revocar acceso) pasa a `ConfirmationService` y deja de importar `ConfirmDialogComponent`.
- **`user-list.component.ts` se borra** (decisión de la usuaria, 25/12/2026): no tiene ruta ni selector que lo use (`git grep "app-user-list\|UserListComponent"` solo da su propio archivo) y era la única llamada a `NotificationService.confirm()`. No tiene archivo de pruebas.
- Se retiran `NotificationService.confirm()`, su inyección de `MatDialog` y sus pruebas; `notify()` no cambia.
- Se borra `src/shared/components/confirm-dialog/confirm-dialog.component.ts` (no tiene archivo de pruebas propio) cuando `git grep` confirme que no queda ninguna referencia. **La hoja `src/styles/confirm-dialog.component.scss` se queda:** la usa `conflict-dialog.component.ts:66`.
- Con esto se cierra T14d de `plan.md` §10.

### D24 — Prueba intermitente de foco de `Dialog`

- **Hechos:** «DialogComponent al abrir, el foco entra al diálogo y queda atrapado» (`dialog.component.spec.ts:79`, `Expected false to be true`) falló en 2 de 3 corridas completas en `444c49f` (F00 `tasks.md`, nota del 19/11/2026), en 1 corrida de la línea base de F11 y en 1 de las del Paso 0 de T14d. **Sola** (`npx ng test --watch=false --include src/shared/ui/dialog/dialog.component.spec.ts`) pasó 8 de 8 veces: 3 en el Paso 0 y 5 el 25/12/2026, siempre `TOTAL: 8 SUCCESS`.
- **Cómo se mueve el foco:** `cdkTrapFocusAutoCapture` guarda el elemento enfocado y llama a `focusInitialElementWhenReady()`, que enfoca el primer elemento tabulable dentro de `afterNextRender` (`@angular/cdk` 20.2.14, `a11y-module.mjs:326` y `:505-508`); «tabulable» depende de que el elemento sea visible para `InteractivityChecker`.
- **Hipótesis sin confirmar:** (H1) depende del orden de la suite: otra prueba deja estado global (nodos en `body`, un elemento con foco, una superposición del CDK o estilos) y el foco no entra; (H2) depende del tiempo real: el render que dispara `afterNextRender` llega después de `fixture.whenStable()`.
- **La corrección se decide con evidencia, en T14d-0** (`tasks.md`), antes de tocar el componente. No vale reintentar, alargar esperas, marcar la prueba como pendiente ni quitar la comprobación del foco. Criterio 21.
- La otra prueba intermitente de foco anotada el 19/11/2026 (`nuevo-protocolo.page.spec.ts`, el ⓘ) queda fuera de T14d. Si T14d-0 muestra que tiene la misma causa, se anota en `tasks.md`, sin corregirla aquí.
