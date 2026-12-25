# F07 · Renovación: solicitud del investigador en el espacio del protocolo — spec-ui

**Versión:** 0.3 · **Fecha:** 25/12/2026 · **Rama:** `feat/F07-T01-renovacion-etapa`
**Historial:**
- 0.3 (25/12/2026, después del código `9611954`) desvíos de la implementación, aceptados por la
  usuaria el 25/12/2026: D5 (caso de uso de la consulta en la raíz), D11 (`GET` tras cualquier
  `409`) y la entrada de `VENCIDO_SIN_RENOVACION` en `protocol-ui.util.ts`. Ver §2.1.
- 0.2 (24/12/2026) la usuaria confirma D5 a D8, D11, D13 y D14 (D5 con `SOLICITADA`) y fija el
  diseño de §3 (D15). D11 precisa el orden tras el `409` de duplicada: primero el `GET`, después el
  error. §6: el envoltorio sale de `ResponseInterceptor` del backend (`{ data, statusCode, message }`).
- 0.1 (24/12/2026, F07-T01) primer borrador desde los dos Paso 0 de la tarea (frontend `dev`
  `b10fc7c`; backend `dev` `35acc64`, leído en el repo) y las decisiones de la usuaria del
  24/12/2026 (D1 a D4, D9, D10 y D12). D5 a D8, D11, D13 y D14 los propone el Paso 1 (mecanismo de
  la etapa sin barra, ubicación del puerto, subida y estados); quedan sujetas a la confirmación de
  la usuaria antes del Paso 2.

**Cubre:** spec-003 RF-16.1 **v1.7.58** (decisiones 124, 128, 132, 141, 145 y 147): solicitud de
renovación del aval por el investigador principal y estado de la solicitud. No cubre RF-16.2
(agenda del pleno, hecho en F04-T04), RF-16.3 (pronunciamiento del pleno, EP10) ni RF-16.4
(prórroga de la solicitud aplazada).
**Depende de:** F00 (tokens, `LoadingState`, `ErrorState`, `StatusChip`), F06 (patrón de etapa del
espacio, commit `8cc6dbf`), F11 EP2c (barra de etapas, `ep2c.md` §3.4 y §3.8, que esta tarea
actualiza).

---

## 1. Alcance y roles

Solicitar la renovación del aval ético (Anexo 25) desde la etapa **Renovación** del espacio del
protocolo, y ver el estado de la solicitud en trámite o de la última.

**Ruta:** `/dashboard/protocols/workspace/:id/renewal` (ya registrada en `protocols/routes.ts:123-131`
con el marcador genérico; esta tarea le pone su página). `:id` es el id numérico del protocolo.

**Roles** (los de la ruta, `WORKSPACE_TAB_ROLES.info`, sin cambios):
- `INVESTIGADOR` (investigador principal): ve el estado y, si corresponde (§4), envía la solicitud.
- `SECRETARIA` y `PRESIDENTE`: ven el estado en solo lectura (el `GET` les responde por
  `RESOLUCION_HISTORIAL`; el `POST` es solo de `INVESTIGADOR`).
- `EVALUADOR`: la ruta lo lleva a «Mis evaluaciones» (`redirectEvaluatorToMyEvaluations`, sin cambio).
- Quien no es el investigador principal ni tiene `RESOLUCION_HISTORIAL` recibe `404` del `GET`.

**No incluye:**
- Validar en el frontend la ventana de 60 días ni la duración mayor a 12 meses (D2).
- El pronunciamiento del pleno (RF-16.3, EP10) ni la prórroga (RF-16.4).
- Descargar el Anexo 25 ya enviado.
- Decidir si `detalle-protocolo.page.ts` sigue viva (D9).
- El diseño visual de la pantalla (§3): se acuerda con la usuaria antes del Paso 2.

---

## 2. Decisiones

| # | Decisión |
|---|---|
| D1 | (usuaria, 24/12/2026) La solicitud vive en la etapa `workspace/:id/renewal` del espacio, no en una pantalla aparte. Se retiran `investigador/renovacion/:id` y `dashboard/renewals/request` en esta misma tarea (`specs/README.md` §3.5). |
| D2 | (usuaria, 24/12/2026) **Apertura de RENOVACION:** la etapa se puede abrir cuando la etapa actual del protocolo (`header.stage`) es `SEGUIMIENTO` o posterior. El frontend **no** valida duración ni ventana: lo decide el backend con sus `409` al enviar. No se hace ninguna llamada adicional (resolución) solo para decidir el enlace. |
| D3 | (usuaria, 24/12/2026) **Mecanismo de D2 en el dominio:** se elimina `UNAVAILABLE_STAGE_CODES` (`workspace-stage-state.vo.ts:64`, hoy `['RENOVACION']`) y su rama en `deriveStageStates`. RENOVACION sigue la regla general (anteriores `COMPLETADA`, actual `EN_CURSO`, posteriores `PENDIENTE`; protocolo cerrado: `NO_APLICA`). `isStageNotReached` agrega una sola excepción: **RENOVACION no está «sin alcanzar» cuando la etapa actual es SEGUIMIENTO**. Con SEGUIMIENTO actual, la barra muestra «Renovación» como `pendiente` **con enlace**; antes de SEGUIMIENTO, `pendiente` sin enlace y con el aviso «aún no llega» de §3.8 (en lugar de «no disponible»). La barra y el espacio siguen usando la misma regla (`isStageNotReached`), así que no hay lógica nueva en `StageBarComponent` ni en el efecto `redirectNotReachedStage`. El tipo `{ kind: 'unavailable' }` y `unavailableStageState()` se conservan: los usan la información de las páginas y `StageBarComponent` con estados explícitos. |
| D4 | (usuaria, 24/12/2026) **`VENCIDO_SIN_RENOVACION` (id 22):** el backend lo sembró sin `etapa` (`2000000000021-SeedEstadoVencidoSinRenovacion.ts:21-27`), así que `header.stage` es `null` y no hay barra. Si el protocolo tiene una solicitud **viva**, se expone igual la etapa Renovación; si no, queda como hoy. Mecanismo en D5. |
| D5 | (propuesta del Paso 1; confirmada 24/12/2026) **Mecanismo de D4, sin tocar `deriveStageStates`:** (a) se agrega el estado `VENCIDO_SIN_RENOVACION` (id 22) al catálogo del frontend (`estado.catalog.ts`; hoy falta y el espacio lo muestra como «Estado no reconocido») con la etiqueta «Vencido sin renovación»; (b) el espacio, **solo** cuando el encabezado ya cargó con `stage === null` y el estado canónico es `VENCIDO_SIN_RENOVACION`, pide una vez por `:id` el estado de la solicitud (`GET …/renewal-request`); (c) si `solicitud.estado` es `SOLICITADA`, `EN_PLENO` o `APLAZADA` (la lista viva del backend, `ESTADOS_SOLICITUD_VIVA`), el encabezado muestra una acción «Ver solicitud de renovación» que navega a `renewal` (en la ranura `protocolHeaderAction`, como «Volver a la lista de asignación»); (d) con `solicitud: null`, `APROBADA`, `RECHAZADA`, `404` o error, no se muestra nada ni se avisa. No hace falta habilitar la ruta: con `stage === null` el efecto `redirectNotReachedStage` no bloquea (`protocol-workspace.component.ts:672-675`). Se incluye `SOLICITADA` además de `APLAZADA` y `EN_PLENO`: el cron de RF-16.4 vence el protocolo sin mirar si la solicitud está `SOLICITADA`, así que también puede quedar viva. |
| D6 | (propuesta del Paso 1; confirmada 24/12/2026) **Puerto global:** el estado de la solicitud lo consultan dos secciones (el espacio, D5, y la página de la etapa), así que el puerto y la entidad van en `src/domain` y el adapter en `src/infrastructure`, registrado en `app.config.ts`. Precedente: `IResolucionContextoPort` (`app.config.ts:28, 70`), que usa `ResolutionStagePage`. Así ninguna sección importa el interior de otra (`specs/README.md` §2.2, regla 5). Esto se aparta del precedente de F06 (puerto en `features/follow-up` y providers en la ruta) solo por D5. |
| D7 | (usuaria, 24/12/2026; detalle del Paso 1 confirmado el 24/12/2026) **Subida del Anexo 25:** flujo real, no el componente `app-upload-documentos` (no sube ni devuelve una clave). (1) `validarArchivoInforme` (`shared/utils/archivo-informe.util.ts:8`: PDF, de 1 byte a 10 MB); (2) clave armada en el cliente `protocols/{id}/renewal/{uuid}.pdf`, con `uuid` de `crypto.randomUUID()` (regla `ANEXO_25` del backend, `storage-key.ts:130-141`, y la E2E `follow-up-renewal.e2e-spec.ts:195`); (3) `POST /storage/upload-url` `{ key, contentType: 'application/pdf' }` (`S3StorageService.getUploadUrl`); (4) `PUT` a la URL firmada (`S3StorageService.uploadFileToS3`, con progreso); (5) `POST …/renewal-request` `{ archivoClave }`. Si falla (3), (4) o (5) no se crea la solicitud; el archivo subido sin solicitud queda huérfano en el almacenamiento, como en F06. |
| D8 | (propuesta del Paso 1; confirmada 24/12/2026) **Formulario solo para quien puede enviarlo:** el formulario aparece solo con el rol activo `INVESTIGADOR`, después de que el `GET` respondió (si responde, la persona es la investigadora principal o tiene `RESOLUCION_HISTORIAL`, que el investigador no tiene) y sin solicitud viva. Así se evita el `403` del `POST` (`request-renewal.use-case.ts:139`), que el `ErrorInterceptor` convierte en una redirección al inicio del rol (`error.interceptor.ts:107-126`). |
| D9 | (usuaria, 24/12/2026) El botón «Renovar Aprobación» de `detalle-protocolo.page.ts:220-227` navega a `['/dashboard/protocols/workspace', protocolo.id, 'renewal']`. Su condición de habilitado (`APROBADO_DEFINITIVO`) no cambia. Si la pantalla sigue viva queda fuera de alcance. |
| D10 | (usuaria, 24/12/2026) Se retiran en esta tarea: `investigador/renovacion/:id` (`renovaciones.page.ts` completa, sin `.spec.ts`), `dashboard/renewals/request` (carpeta `features/renewals` completa, sin pruebas) y la entrada `'investigador\|renovacion/:id'` de `route-roles.spec.ts:81`. El menú no las referencia. |
| D11 | (propuesta del Paso 1; confirmada 24/12/2026) **Errores del envío:** se muestran en la página, junto al formulario, con el texto del backend (`extractApiErrorMessage`): `409` (fuera de ventana, informes vencidos, duración de 12 meses o menos, solicitud duplicada, sin resolución vigente; texto plano sin código, `solicitud-renovacion.enums.ts:47-56`), `400` (clave o archivo inválido) y `404`. Tras un `409` de duplicada se vuelve a pedir el `GET` **antes** de mostrar el error (por si otra sesión ya la registró o la agendó): la tarjeta se actualiza y el error se muestra después, si el formulario sigue a la vista. Un error de validación del archivo (D7, paso 1) se muestra sin llamar al backend. |
| D12 | (usuaria, 24/12/2026) `specs/F11-vista-por-rol/ep2c.md` (EP2c-RF-11, §3.4, §3.6, §3.8 y criterio 26) deja de fijar «RENOVACION siempre no disponible». |
| D13 | (propuesta del Paso 1; confirmada 24/12/2026) **Página de la etapa en la sección `follow-up`** (el módulo del backend es `follow-up`, igual que F06): `src/features/follow-up/presentation/pages/renewal-stage/renewal-stage.page.ts`, con sus casos de uso en `features/follow-up/application` y registrados en los `providers` de la ruta `renewal`. Toma el `:id` de `route.parent.paramMap` y el rol de `ActiveRoleFacade`. No usa `ProtocolWorkspaceService`. |
| D14 | (propuesta del Paso 1; confirmada 24/12/2026) Las fechas de calendario (`YYYY-MM-DD`: `fechaVencimientoAprobacion`, `fechaVencimientoEfectiva`, prórrogas) se muestran como `dd/MM/yyyy` sin pasar por zona horaria. Los instantes (`fechaSolicitud`, `fechaReunion`, `fechaPronunciamiento`) se muestran en hora de Ecuador con la utilidad de F04 (`fecha-ecuador.util.ts`, spec-ui F04 D17). |
| D15 | (usuaria, 24/12/2026) Diseño de §3: formulario de un campo con el estilo de formularios existente (el de la tarjeta de hito de F06); tarjeta de estado con el `StatusChip`; prórrogas con la misma tabla de F06 (`hito-card__prorrogas`); banda de error con el estilo `hito-card__error` de F06. No se inventa un patrón visual nuevo. |

---

### 2.1 Desvíos de la implementación (25/12/2026)

| Decisión | Spec | Implementación | Motivo |
|---|---|---|---|
| D5 | El caso de uso que consulta si hay solicitud viva va en los `providers` de `workspace/:id` (plan §4). | `DetectarRenovacionVivaUseCase` es `@Injectable({ providedIn: 'root' })`. | Lo inyecta el componente del espacio, y sus pruebas reemplazan los `providers` del componente; en la raíz no depende de la configuración de la ruta. |
| D11 | Se vuelve a pedir el `GET` antes del error tras el `409` de duplicada. | Se vuelve a pedir el `GET` antes del error tras **cualquier** `409`. | El backend responde `409` con texto plano y sin código (`solicitud-renovacion.enums.ts:47-56`), así que el frontend no distingue la duplicada de las demás. El texto del backend se muestra igual. |
| D5 (a) | Solo catálogo y etiqueta del espacio. | Además, `VENCIDO_SIN_RENOVACION: { label: 'Vencido sin renovación', cssClass: 'rejected' }` en `src/shared/utils/protocol-ui.util.ts`. | `EstadoUIMap` es `Record<EstadoCatalogKey, …>` (exhaustivo): `tsc` falla (TS2741) si falta la clave nueva del catálogo. |

## 3. Pantalla: etapa Renovación

Diseño de la usuaria (24/12/2026, D15), sin mockup. Reutiliza los estilos de la agenda de F06.

- **Encabezado:** título «Renovación».
- **Sin solicitud viva** (`null`, `APROBADA`, `RECHAZADA`; solo `INVESTIGADOR`, D8): formulario con un
  texto breve del requisito («El aval se renueva una vez al año. Puede solicitarlo dentro de los 60
  días previos a su vencimiento, con los informes de seguimiento al día (PET 4.7). Adjunte el
  Anexo 25 firmado, en PDF de hasta 10 MB.»), un solo campo de archivo y el botón «Solicitar
  renovación». Mientras sube: barra de progreso y el botón deshabilitado («Enviando…»).
- **Con solicitud viva** (`SOLICITADA`, `EN_PLENO`, `APLAZADA`): una tarjeta de estado con el
  `StatusChip`, la fecha de solicitud y la fecha de vencimiento efectiva; con `EN_PLENO`, la
  convocatoria y la fecha de reunión; con `APLAZADA`, el motivo del pleno; y las prórrogas, si
  tiene, en la misma tabla que la agenda de F06 (#, Período, Días, Motivo). Sin formulario.
- **Última `APROBADA` o `RECHAZADA` (sin viva):** la misma tarjeta (con el motivo del pleno si es
  `RECHAZADA`) y el formulario debajo, para reenviar.
- **Errores del envío (D11):** banda de error junto al botón con el texto del backend.

Textos del `StatusChip`: `SOLICITADA` «Solicitada» (azul), `EN_PLENO` «En el pleno» (azul),
`APLAZADA` «Aplazada» (ámbar), `APROBADA` «Aprobada» (verde), `RECHAZADA` «Rechazada» (rojo).

---

## 4. Estados de la pantalla

| Respuesta de `GET …/renewal-request` | Qué muestra | Formulario (`INVESTIGADOR`) |
|---|---|---|
| Cargando | `LoadingState` | No |
| Error (red, `5xx`) | `ErrorState` con «Reintentar» | No |
| `404` | «No hay información de renovación disponible para este protocolo.» | No |
| `{ solicitud: null }` | «Este protocolo no tiene solicitudes de renovación.» | Sí |
| `SOLICITADA` | Estado «Solicitada» y fechas | No (viva) |
| `EN_PLENO` | Estado «En el pleno», convocatoria y fecha de reunión | No (viva) |
| `APLAZADA` | Estado «Aplazada», motivo, vencimiento efectivo y prórrogas | No (viva) |
| `APROBADA` | Estado «Aprobada» (la última) | Sí: el backend decide con `409` si es el mismo período |
| `RECHAZADA` | Estado «Rechazada» y motivo (la última) | Sí |

`SECRETARIA` y `PRESIDENTE` ven la misma información, sin formulario.

---

## 5. Interacciones y acción principal

1. Elegir el PDF: se valida en el cliente (D7, paso 1); un error se muestra junto al campo.
2. «Solicitar renovación»: deshabilitado sin archivo válido y mientras sube. Muestra el progreso.
3. Éxito (`201`): se vuelve a pedir el `GET` y la pantalla muestra la solicitud `SOLICITADA`, sin
   formulario. Aviso de éxito con `NotificationService`.
4. Error: D11. El formulario conserva el estado para reintentar.

---

## 6. Endpoints

| Endpoint | Uso | Estado |
|---|---|---|
| `GET /api/follow-up/protocols/:id/renewal-request` | `{ solicitud: {...} \| null }` (spec-003 v1.7.58, decisión 147). Campos: `id`, `protocoloId`, `versionId`, `estado`, `fechaSolicitud` (ISO), `fechaVencimientoAprobacion` y `fechaVencimientoEfectiva` (`YYYY-MM-DD`), `archivoAnexo25Clave`, `convocatoriaId` (uuid o `null`), `numeroConvocatoria`, `fechaReunion`, `pronunciamientoMotivo`, `fechaPronunciamiento` (cada uno o `null`) y `prorrogas: { numeroProrroga, diasOtorgados, fechaInicio, fechaFin, motivo }[]`. `404` «Protocolo no encontrado.» | existe (TSK-016-SG14c, `get-renewal-request.use-case.ts`) |
| `POST /api/follow-up/protocols/:id/renewal-request` | Cuerpo `{ archivoClave }` (`RequestRenewalDto`, 1 a 500 caracteres; cualquier otra propiedad → `400`). `201` con `{ id, protocoloId, versionId, fechaVencimientoAprobacion, fechaSolicitud, estado: 'SOLICITADA', archivoAnexo25Clave, solicitadaPor }`. `403` si no es el investigador principal; `404` si no puede leer la clave; `409` en los casos de D11 | existe (TSK-016-SG14, `follow-up.controller.ts:169-198`) |
| `POST /api/storage/upload-url` | `{ key, contentType }` → `{ uploadUrl, key }`. La regla `ANEXO_25` solo deja escribir al investigador principal (`storage-key-access.policy.ts:282-292`) | existe |

Las respuestas llegan envueltas en `{ data, statusCode, message }` (`ResponseInterceptor` del
backend, `src/shared/interceptors/response.interceptor.ts`); el adapter lee `res.data`, como
`FollowUpHttpAdapter`.

---

## 7. Criterios de aceptación (EARS)

- **F07-01** Cuando la etapa actual del protocolo es `SEGUIMIENTO`, la barra mostrará «Renovación» con
  enlace a `workspace/:id/renewal`, y abrirla por URL no redirigirá.
- **F07-02** Cuando la etapa actual es anterior a `SEGUIMIENTO`, «Renovación» será `pendiente` sin
  enlace, el clic mostrará «El protocolo aún no está en la etapa Renovación. Podrá verla cuando
  llegue a ella.» y abrirla por URL llevará a la etapa actual con ese aviso.
- **F07-03** Cuando el protocolo está cerrado (`RECHAZADO`, `ARCHIVADO_VENCIMIENTO`), «Renovación»
  seguirá «no aplica».
- **F07-04** Cuando `header.stage` es `null`, el estado es `VENCIDO_SIN_RENOVACION` y el `GET` devuelve
  una solicitud viva, el encabezado mostrará «Ver solicitud de renovación», que lleva a `renewal`.
- **F07-05** Cuando `header.stage` es `null` y no hay solicitud viva (o el `GET` falla), el espacio no
  mostrará nada nuevo ni aviso; con `stage` no nulo, el espacio no pedirá el `GET`.
- **F07-06** El espacio mostrará `VENCIDO_SIN_RENOVACION` como «Vencido sin renovación».
- **F07-07** Mientras el `GET` carga, falla o responde `404`, la página mostrará el estado de §4
  correspondiente y no el formulario.
- **F07-08** Cuando hay una solicitud viva, la página mostrará su estado y no el formulario.
- **F07-09** El formulario solo aparecerá con el rol activo `INVESTIGADOR`; `SECRETARIA` y `PRESIDENTE`
  verán el estado sin formulario.
- **F07-10** Un archivo que no es PDF o pasa de 10 MB mostrará el error sin llamar al backend.
- **F07-11** Al enviar, la clave tendrá la forma `protocols/{id}/renewal/{uuid}.pdf`, se pedirá la URL
  firmada, se subirá el archivo y el `POST` llevará solo `{ archivoClave }` con esa misma clave.
- **F07-12** Tras un `201`, la página volverá a pedir el `GET` y mostrará la solicitud sin formulario.
- **F07-13** Un `409` del `POST` mostrará el texto del backend junto al formulario; si es el de solicitud
  duplicada, antes volverá a pedir el `GET`.
- **F07-14** Las rutas `investigador/renovacion/:id` y `dashboard/renewals/request` dejarán de existir,
  y «Renovar Aprobación» de `detalle-protocolo` llevará a `workspace/:id/renewal`.

---

## 8. Pendientes y deuda

- **Backend:** `VENCIDO_SIN_RENOVACION` sin `etapa` deja al protocolo sin barra. Si el backend le
  asigna `etapa = 'RENOVACION'` (migración aditiva sobre `catalogos.estados`), D5 sobra y se retira.
  Tarea de backend aparte; no bloquea F07-T01.
- El Anexo 25 ya enviado no se puede descargar desde la etapa (no está en el alcance de esta tarea;
  `POST /storage/download-url` ya admite la clave para el investigador principal y
  `RESOLUCION_HISTORIAL`).
- Pronunciamiento del pleno sobre la renovación: EP10 (`specs/F11-vista-por-rol/tasks.md`) y F04
  `tasks.md` §3 (D21).
- Archivo huérfano en el almacenamiento cuando falla el `POST` después de la subida (D7), igual que
  en F06.
