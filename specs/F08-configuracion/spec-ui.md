# F08 · Configuración — spec-ui

**Versión:** 0.3 · **Fecha:** 19/12/2026 · **Rama:** `feat/SIS01-F-parametros-sistema`
**Historial:**
- 0.1 (17/11/2026) Paso 0 de CF1 (frontend `dev` `685914a`, con C5 de F09 mergeada; backend en solo lectura, `dev` `e0c5dec`, leído con `git show dev:<ruta>`) y decisiones de la usuaria del 17/11/2026: D1 (ruta `/configuracion/formatos` y la vieja redirige), D2 (`ButtonGroup` `Usuarios · Formatos`), D3 (nombre y subtítulo), D4 (lista de formatos), D5 (subir o cambiar el archivo), D6 (descargar con la función compartida), D7 (nuevo formato y código repetido), D8 (lo que se quita), D9 (la descarga de `subsanacion`), D10 (lo que espera al backend). La tarea CF1 venía anotada en `specs/F09-investigador-borrador-envio/tasks.md` (Paso 0 de C5) y pasa a esta spec.
- 0.2 (17/11/2026) CF1 hecha. Ajustes del `code-review` dentro de D2, D5 y D7: el botón de secciones vuelve a la página abierta si la navegación no se completa; después de subir o crear, la fila cambia en la lista a la vista antes de la recarga; el cursor del código no se mueve al pasar a mayúsculas.
- 0.3 (19/12/2026) Sección Parámetros del Sistema (TSK-SIS01-F / CF2): decisiones de la usuaria del 19/12/2026 (P-D1 a P-D7): ruta `/configuracion/parametros` con `CONFIG_PARAMETROS`, pestaña `Parámetros` en `ConfigSeccionesComponent` visible solo con el permiso `CONFIG_PARAMETROS`, feature `src/features/parametros-sistema/` con página delgada en `dashboard/presentation/pages/parametros-sistema/`, 4 grupos y 10 parámetros con tarjetas, `StatusChip` de alcance y de valor no válido, `fechaHoraEcuador`, edición con `app-dialog` y paso de confirmación `A → B` + alcance, `PUT /api/sistema/parametros/:clave`, recarga tras éxito, `200 «El valor no cambió.»` y errores 400/403/404 dentro del diálogo (`role="alert"`).

**Cubre:** la sección `Configuración` de la Secretaría (`specs/README.md` §4, F08): `Formatos` (CF1) y `Parámetros` (CF2 / TSK-SIS01-F). Reportes queda para otra tarea.
**Depende de:** F00 (tokens, `AppShell`, `PageHeader`, `ButtonGroup`, `StatusChip`, estados) y F10 (menú por rol: `Configuración` ya está en el menú de la SECRETARIA).
**Canvas:** el canvas `Configuracion` del proyecto solo trae, en `Listas`, la entrada `Plantillas de cartas y oficios` con su cantidad; no hay diseño de la pantalla por dentro. No está en el repo. La referencia es la descripción de D4 a D8.

---

## 1. Alcance y roles

Que la Secretaría encuentre los formatos desde `Configuración`, vea cuáles tienen archivo, suba o cambie el `.docx` de cada uno, lo descargue con la sesión iniciada y registre un formato nuevo.

**Solo rol activo `SECRETARIA` con el permiso `CONFIG_PLANTILLAS`** (el backend se lo da solo a la SECRETARIA: `1880000000000-FixedRolesMatrix.ts:123`; el PRESIDENTE no tiene ningún `CONFIG_*`). Se trabaja sobre la pantalla que ya existe (`TemplateManagementPage`, `src/features/dashboard/presentation/pages/template-management/`), sin crear una sección nueva en `src/features/`.

**No incluye:**
- activar o desactivar un formato: el backend no tiene endpoint (D10);
- validar en el backend el tipo, el tamaño o el código repetido (D10, tarea del backend en `tasks.md`);
- un límite de tamaño en el frontend (decisión de la usuaria: el backend no tiene);
- plazos, reportes y el rediseño de `Usuarios` (solo recibe el `ButtonGroup` de D2).

## 2. Decisiones de esta spec

| # | Decisión | Estado |
|---|---|---|
| D1 | **Ruta.** `/configuracion/formatos`, hija de `configuracion` (`app.routes.ts`), con `canActivate: [RoleGuard, AuthGuard]` y `data: { roles: ['SECRETARIA'], permissions: ['CONFIG_PLANTILLAS'] }`, como `/configuracion/usuarios`. `/dashboard/admin/templates` redirige a `/configuracion/formatos`. `/configuracion` sigue redirigiendo a `/configuracion/usuarios`. El menú no cambia: `Configuración` sigue siendo una sola entrada | Decidida (usuaria, 17/11/2026) |
| D2 | **Secciones.** Un `ButtonGroup` `Usuarios · Formatos` (`aria-label` `Secciones de Configuración`) arriba de las dos páginas (`UserManagementPage` incluida); el botón de la página abierta queda activo y el otro navega a su ruta. En `UserManagementPage` no cambia nada más | Decidida (usuaria, 17/11/2026) |
| D3 | **Nombre.** `PageHeader` con el título `Formatos` y el subtítulo `Documentos que el investigador descarga desde su lista de requisitos.` | Decidida (usuaria, 17/11/2026) |
| D4 | **Lista de formatos** (`GET /documents/templates`, solo los activos). Tabla con encabezados de columna `Código`, `Nombre`, `Archivo` y `Acciones`. `Archivo`: `StatusChip` verde `Con archivo` si el formato trae `filePath`, gris `Sin archivo` si no. **Estados:** cargando → `LoadingState` `Cargando los formatos…`; error → `ErrorState` `No pudimos cargar los formatos.` con `Reintentar`; vacía → `EmptyState` `Todavía no hay formatos.`. Después de subir un archivo o crear un formato la lista se vuelve a pedir sin quitar la que está a la vista | Decidida (usuaria, 17/11/2026) |
| D5 | **Subir o cambiar el archivo.** Botón `Subir archivo` (sin archivo) o `Cambiar archivo` (con archivo), con `aria-label` `Subir archivo de {nombre}` / `Cambiar archivo de {nombre}`; mientras sube dice `Subiendo…` y queda deshabilitado. Solo se acepta un nombre que termina en `.docx` (sin importar mayúsculas); si no, `El archivo debe estar en formato Word (.docx).` en la fila, sin ninguna petición. La subida usa `UploadTemplateFileUseCase` (URL firmada, `PUT` al almacenamiento y `POST /documents/templates/:code/file`). Si falla, o termina sin respuesta: `No pudimos subir el archivo. Intente de nuevo.`. Si sale bien: `Archivo de {nombre} actualizado.` en un `role="status"`. Los errores de la fila van en un `role="alert"` unido al botón con `aria-describedby`. Sin límite de tamaño | Decidida (usuaria, 17/11/2026) |
| D6 | **Descargar.** Botón `Descargar` solo si el formato tiene archivo (`aria-label` `Descargar {nombre}`), con `Descargando…` mientras espera. Usa la función compartida `abrirEnPestana` (`src/shared/utils/descarga-en-pestana.util.ts`) con `IDocumentRepositoryPort.downloadTemplate`: la misma técnica de F09 D28 (pestaña abierta en el clic antes de pedir la URL, `opener = null`, solo `https:` o `http:` con `localhost`/`127.0.0.1`, la pestaña se cierra si falla la petición o la comprobación, la URL nunca se guarda). Textos: 404 → `Este formato no está disponible.`; cualquier otro error, una URL que no pasa la comprobación o una pestaña que el navegador no abre → `No pudimos descargar el formato. Intente de nuevo.`. No se muestra el mensaje del backend. **La función compartida** reemplaza el código de C5 en `nuevo-protocolo` (F09 D28), que pasa a usarla sin cambiar lo que comprueban sus pruebas. Se quitan los dos `window.open` al backend sin token | Decidida (usuaria, 17/11/2026) |
| D7 | **Nuevo formato.** Botón `Nuevo formato` (con `aria-expanded`) que abre un formulario debajo de la lista, sin modal: `Código` (obligatorio, solo `A-Z`, `0-9` y `_`, se pasa a mayúsculas; ayuda `Solo mayúsculas, números y guion bajo (_).`; máximo 100 caracteres, el largo de la columna `codigo`), `Nombre` (obligatorio, máximo 200, la columna `nombre`) y `Archivo (.docx, opcional)`. Botones `Guardar formato` (`Guardando…` mientras guarda) y `Cancelar` (cierra y vacía el formulario). Errores de los campos: `El código es obligatorio.`, `Solo mayúsculas, números y guion bajo (_).`, `El nombre es obligatorio.`, `El archivo debe estar en formato Word (.docx).`. **Código repetido:** antes de llamar al backend se compara con la lista cargada; si ya existe, `Ya existe un formato con el código {código}.` y no se hace ninguna petición (el backend cambiaría el nombre sin avisar, `documents.service.ts:108-119`). Se crea con `CreateTemplateUseCase` (solo los metadatos) y, si se eligió archivo, se sube después con `UploadTemplateFileUseCase`. Éxito: `Formato {nombre} guardado.` (`role="status"`); error al crear: `No pudimos guardar el formato. Intente de nuevo.`; creado pero falla la subida: `Guardamos el formato {nombre}, pero no pudimos subir el archivo. Súbalo desde la lista.` (los dos últimos textos de éxito y de subida fallida son propuesta de Claude dentro de D7) | Decidida (usuaria, 17/11/2026) |
| D8 | **Se quita:** las 3 tarjetas de números, el buscador, la columna de la ruta interna del archivo, el arrastrar y soltar, la miga propia (`Administración / Plantillas`), la mención a Cloudflare R2, los snackbars con emoji, los gradientes, las animaciones, los colores fijos, Bootstrap y los estilos en línea. La página pasa a `.html` y `.scss` propios con `OnPush` y solo los tokens de F00 | Decidida (usuaria, 17/11/2026) |
| D9 | **Subsanación** (`subsanacion.page.ts`): el `<div (click)>` de `Formato de Respuestas a Evaluadores` pasa a `<button type="button">` con la descarga de D6 (código `RESPUESTA_OBSERVACIONES`) y su error en la misma tarjeta (`role="alert"` unido al botón). No cambia nada más de esa página | Decidida (usuaria, 17/11/2026) |
| D10 | **Espera al backend** (tarea `Por hacer` en `tasks.md`): DTO de validación al crear formatos (hoy `{ code, name }` sin validar), 409 por código repetido, tipo `.docx` y tamaño máximo al subir (`POST /storage/upload-url` solo pide `key` y `contentType`), y activar o desactivar un formato (el campo `activo` existe, sin endpoint) | Decidida (usuaria, 17/11/2026) |

## 3. Pantallas y navegación

- `/configuracion` → `/configuracion/usuarios` (`UserManagementPage`, `USUARIOS_VER`), sin cambios salvo el `ButtonGroup` de D2.
- `/configuracion/formatos` → `TemplateManagementPage` (`CONFIG_PLANTILLAS`), D1 a D8.
- `/configuracion/parametros` → `ParametrosSistemaDashboardPage` (`CONFIG_PARAMETROS`), que envuelve `ParametrosSistemaPage` con `ConfigSeccionesComponent`.
- `/dashboard/admin/templates` → redirige a `/configuracion/formatos`.

### 3.1 Parámetros del Sistema (TSK-SIS01-F / CF2 — decisiones del 19/12/2026)

| # | Decisión | Estado |
|---|---|---|
| P-D1 | **Ruta y pestaña.** Sección `Parámetros` en `ConfigSeccionesComponent`, ruta `/configuracion/parametros` con `canActivate: [RoleGuard, AuthGuard]` y `data: { roles: ['SECRETARIA'], permissions: ['CONFIG_PARAMETROS'] }`. La pestaña `Parámetros` solo se muestra a quien tiene el permiso `CONFIG_PARAMETROS`. El menú lateral no cambia | Decidida (usuaria, 19/12/2026) |
| P-D2 | **Arquitectura.** Feature propia `src/features/parametros-sistema/` con `domain` (modelo y port abstracto), `infrastructure` (adapter HTTP y mapper con `stripTransportEnvelope` y `unwrapData`), `presentation` (página y diálogo) y `parametros-sistema.providers.ts`, con `f01Layers('parametros-sistema')` en `eslint.config.js`. Página delgada en `src/features/dashboard/presentation/pages/parametros-sistema/` para mostrar `ConfigSeccionesComponent` y el componente de la feature sin romper la regla de capas | Decidida (usuaria, 19/12/2026) |
| P-D3 | **Tarjetas y campos.** 4 grupos con título; cada parámetro es una tarjeta con: nombre legible (diccionario por clave; para una clave desconocida usa `descripcion` del backend), valor actual grande con su unidad (`15 días calendario`), rango discreto (`entre 1 y 365`), chip de alcance con `StatusChip` (`FUTURO`: `Afecta solo lo que se calcule después`; `INMEDIATO`: `Se aplica de inmediato`), última edición con `fechaHoraEcuador` (nunca `DatePipe` con zona) y el nombre `actualizadoPor` (o `Sin cambios desde la instalación` si es `null`), y botón `Editar`. Si `valido` es `false`, chip rojo `Valor no válido; el sistema usa el respaldo` | Decidida (usuaria, 19/12/2026) |
| P-D4 | **Agrupación y nombres.** **Subsanación y condiciones:** `plazo_subsanacion_documental_dias` (`Plazo para subsanar documentación incompleta`), `plazo_condicion_dias` (`Plazo para cumplir las condiciones de una aprobación condicionada`). **Revisión y entrega de evaluaciones:** `plazo_revision_oficio_dias` (`Días mínimos de revisión antes de la reunión del pleno`), `entrega_evaluacion_dias_habiles_tras_reunion` (`Plazo para entregar la evaluación tras la reunión`), `evaluador_urgente_umbral_dias` (`Días restantes para marcar una evaluación como urgente`). **Alertas por falta de convocatoria:** `dias_max_sin_convocatoria` (`Días máximos sin convocatoria antes de alertar`), `dias_alerta_normativo_sin_convocatoria` (`Días restantes del plazo normativo para alertar`). **Seguimiento:** `plazo_observaciones_seguimiento_dias` (`Plazo para corregir un informe de seguimiento observado`), `aviso_hito_seguimiento_offset_1_dias` (`Primer aviso al investigador antes de la fecha límite de un informe`), `aviso_hito_seguimiento_offset_2_dias` (`Segundo aviso al investigador antes de la fecha límite de un informe`, con la ayuda `El primer aviso debe ser mayor que el segundo`) | Decidida (usuaria, 19/12/2026) |
| P-D5 | **Edición.** `Editar` abre un `app-dialog` con input numérico entero (`min` y `max` del backend; la rueda del mouse no cambia el valor) y, al aceptar, un paso de confirmación: `¿Cambiar {nombre} de {A} a {B}?` más el texto del alcance. Al confirmar: `PUT /api/sistema/parametros/:clave` con `{ valor }` (entero). Éxito con cambio: cerrar diálogo y volver a pedir el GET (no usar `actualizadoPor` numérico del PUT). Respuesta 200 `El valor no cambió.`: cerrar diálogo sin error ni recarga. Errores 400/403/404: mostrar el mensaje del servidor tal cual (`role="alert"`) dentro del diálogo sin cerrarlo; si no hay mensaje, texto genérico. No duplicar reglas del servidor más allá de entero y rango | Decidida (usuaria, 19/12/2026) |
| P-D6 | **Estados.** Cargando: `LoadingState` `Cargando los parámetros…`; error: `ErrorState` `No pudimos cargar los parámetros.` con botón `Reintentar`; listo: la lista agrupada | Decidida (usuaria, 19/12/2026) |

## 4. Estados de cada pantalla

| Pantalla | Cargando | Vacío | Error | Éxito |
|---|---|---|---|---|
| Formatos, lista (D4) | `LoadingState` `Cargando los formatos…` (solo si todavía no hay lista) | `EmptyState` `Todavía no hay formatos.` | `ErrorState` `No pudimos cargar los formatos.` con `Reintentar` | la tabla |
| Formatos, fila (D5, D6) | `Subiendo…` / `Descargando…` | — | `role="alert"` en la fila | `Archivo de {nombre} actualizado.` (`role="status"`) |
| Formatos, nuevo (D7) | `Guardando…` | — | errores de los campos; `Ya existe un formato con el código {código}.`; `No pudimos guardar el formato. Intente de nuevo.` | `Formato {nombre} guardado.` |
| Subsanación, formato de respuesta (D9) | `Descargando…` | — | `role="alert"` en la tarjeta | la pestaña con el archivo |

## 5. Interacciones y acción principal

- Acción principal: `Subir archivo` / `Cambiar archivo` de cada fila; `Nuevo formato` abre el formulario.
- La descarga abre la pestaña en el mismo clic (D6); el navegador no la bloquea.
- Un segundo clic mientras sube, descarga o guarda no hace otra petición (botón deshabilitado).

## 6. Endpoints

| Endpoint | Estado | Evidencia (backend `dev` `e0c5dec`) |
|---|---|---|
| `GET /documents/templates` | existe | `documents.controller.ts:38-42`; solo sesión; solo los activos (`documents.service.ts:48-50`); campos `id`, `code`, `name`, `filePath`, `isActive`, `createdAt`, `updatedAt` (`document-template.entity.orm.ts`) |
| `POST /documents/templates` | existe, sin validación | `documents.controller.ts:59-66`, `CONFIG_PLANTILLAS`; `{ code, name }` sin DTO; con un código que ya existe cambia el nombre (`documents.service.ts:108-119`); columnas de 100 y 200 caracteres |
| `POST /storage/upload-url` | existe, sin validación de tipo ni tamaño | `storage.controller.ts:23-44`; solo sesión; pide `key` y `contentType` |
| `POST /documents/templates/:code/file` | existe | `documents.controller.ts:69-79`, `CONFIG_PLANTILLAS`; 404 si el formato no existe o está inactivo |
| `GET /documents/templates/:code/download` | existe | `documents.controller.ts:44-57`; `{ downloadUrl }` (900 s) dentro de `{ data }`; 404 sin archivo |
| activar o desactivar | **FALTA** | sin endpoint (D10) |
| `GET /api/sistema/parametros` | existe | Backend SIS01 en `dev`: lista de `{ clave, valor, descripcion, tipoDato, unidad, minimo, maximo, alcance, actualizadoPor, fechaActualizacion, valido }` |
| `PUT /api/sistema/parametros/:clave` | existe | Backend SIS01 en `dev`: body `{ valor }`; devuelve `{ clave, valorAnterior, valor, unidad, alcance, actualizadoPor, fechaActualizacion }` o `200` con mensaje `El valor no cambió.`; errores `400`, `403`, `404` |

## 7. Criterios de aceptación (EARS)

- **F08-1 (D1, D2):** **cuando** la SECRETARIA con `CONFIG_PLANTILLAS` abra `/configuracion/formatos`, la pantalla **debe** mostrar `Formatos` con el `ButtonGroup` `Usuarios · Formatos`; **si** no tiene `CONFIG_PLANTILLAS`, **no debe** entrar; `/dashboard/admin/templates` **debe** llevar a `/configuracion/formatos`.
- **F08-2 (D4):** cada formato **debe** mostrar su código, su nombre y `Con archivo` o `Sin archivo`; la pantalla **no debe** mostrar la ruta interna del archivo.
- **F08-3 (D5):** **si** el archivo elegido no termina en `.docx`, la pantalla **no debe** hacer ninguna petición y **debe** mostrar `El archivo debe estar en formato Word (.docx).` en la fila.
- **F08-4 (D6):** `Descargar` **debe** abrir la pestaña en el clic antes de pedir la URL, con `opener` en `null`, y llevarla solo a una URL `https:` (o `http:` local); **si** falla, **debe** cerrar la pestaña y mostrar el texto de D6. Ninguna pantalla **debe** abrir `/documents/templates/{code}/download` sin la sesión.
- **F08-5 (D7):** **si** el código ya está en la lista, la pantalla **debe** mostrar `Ya existe un formato con el código {código}.` y **no debe** llamar al backend.
- **F08-6 (D9):** en Subsanación, `Formato de Respuestas a Evaluadores` **debe** ser un `<button type="button">` que descarga con D6.
- **F08-7 (P-D1):** **cuando** la SECRETARIA con `CONFIG_PARAMETROS` abra `/configuracion/parametros`, la pantalla **debe** mostrar la pestaña `Parámetros` activa; **si** el usuario no tiene `CONFIG_PARAMETROS`, la pestaña **no debe** mostrarse y la ruta **no debe** permitir el acceso.
- **F08-8 (P-D3, P-D4):** los 10 parámetros **deben** mostrarse agrupados en las 4 secciones con su nombre legible, valor + unidad, rango, chip de alcance, `fechaHoraEcuador` + `actualizadoPor` (o `Sin cambios desde la instalación`) y chip rojo cuando `valido === false`.
- **F08-9 (P-D5):** al editar un parámetro, el diálogo **debe** pedir confirmación mostrando `¿Cambiar {nombre} de {A} a {B}?` y el texto de alcance antes de llamar al `PUT` con entero; tras guardar con cambio, **debe** cerrar el diálogo y recargar el `GET`; si el backend responde `El valor no cambió.`, **debe** cerrar sin error.
- **F08-10 (P-D5):** ante un error 400/403/404 del `PUT`, el diálogo **debe** permanecer abierto y mostrar el mensaje del servidor tal cual en `role="alert"`.
- **F08-11 (P-D6):** mientras carga **debe** mostrarse `Cargando los parámetros…`; si falla el `GET`, `No pudimos cargar los parámetros.` con botón `Reintentar`.

## 8. Pendientes

| # | Qué | Estado |
|---|---|---|
| P1 | Validaciones y activar o desactivar en el backend (D10) | Tarea del backend `Por hacer` en `tasks.md` |
| P2 | Reportes de F08 (plazos cubiertos por CF2 / TSK-SIS01-F) | Sin tarea todavía |
