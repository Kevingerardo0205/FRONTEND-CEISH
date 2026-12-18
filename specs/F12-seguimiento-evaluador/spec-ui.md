# F12 · Seguimiento: bandeja de informes del evaluador — spec-ui

**Versión:** 0.2 · **Fecha:** 17/12/2026 · **Rama:** `feat/pronunciamiento-informe-seguimiento`
**Historial:**
- 0.2 (17/12/2026, F04-T03) `fechaEntregaRevision` en hora de America/Guayaquil (D7). Decisión
  D6 de la usuaria del 17/12/2026; las demás pantallas con la misma deuda quedan en
  `specs/F04-convocatoria-y-sesion/tasks.md` §3.
- 0.1 (16/12/2026) primer borrador desde el Paso 0 de F12-T01 (frontend `dev` `8fcca36`; backend
  leído en solo lectura: `evaluations.controller.ts`, `evaluation.typeorm.repository.ts`
  `findFollowUpAssignmentsByEvaluatorId`, `storage-key-access.policy.ts`; decisiones de la usuaria
  del 16/12/2026: P1, P2, P3, ruta propia con enlace, `rutaInformeInvestigador` en TSK-016-SG08f).

**Cubre:** spec-003 v1.7.39 RF-15.2 «Revisores del informe» (v1.7.37, TSK-016-SG08c) y
«Revisión del evaluador — Anexo 19» (v1.7.38, TSK-016-SG08d). No copia sus reglas: las cita.
**Depende de:** F00 (guards, `LoadingState`, `EmptyState`, `ErrorState`, `StatusChip`),
F06 (`TipoHito`, `validarArchivoInforme`, que esta tarea mueve a una ubicación compartida),
**TSK-016-SG08f** del backend (campo `rutaInformeInvestigador`, ver §6).

---

## 1. Alcance y roles

El evaluador ve los informes de seguimiento que le asignaron para revisar, descarga el informe
del investigador y entrega su revisión (Anexo 19): recomendación, observaciones y PDF firmado.
Las revisiones ya entregadas se ven en solo lectura.

**Rol:** `EVALUADOR` (rol activo). Los tres endpoints exigen `@Roles('EVALUADOR')` en el backend.

**Ruta:** `/dashboard/evaluations/follow-up-reports` (ruta propia, D1), con un enlace desde la
bandeja actual `/dashboard/evaluations/list` (D2).

**No incluye:**
- Pronunciamiento del pleno (SG09).
- Corrección de una revisión entregada: el backend no la admite (409, RF-15.2 v1.7.38).
- Ver las observaciones ya entregadas: la bandeja no las devuelve.
- Alerta de incumplimiento RF-09.3 para estas asignaciones (SG10).

---

## 2. Decisiones

| # | Decisión |
|---|---|
| D1 | Ruta propia `follow-up-reports` en `features/evaluations/routes.ts`. Mismo guard que `list` (`AuthGuard`) más `RoleGuard` con `roles: ['EVALUADOR']`, que copia el `@Roles('EVALUADOR')` de `GET my-follow-up-assignments`, `POST follow-up-assignments/:id/upload-url` y `POST follow-up-assignments/:id/submit` (P1). |
| D2 | La bandeja `list` muestra, con el rol activo `EVALUADOR`, el enlace «Informes de seguimiento (N pendientes)», donde N = filas con `entregado = false`. Si la petición falla, el enlace queda sin cifra: «Informes de seguimiento». Con otro rol activo no se muestra ni se pide nada. |
| D3 | `TipoHito`, `TIPOS_HITO` y `labelTipoHito` viven en `src/domain/value-objects/tipo-hito.vo.ts`; `validarArchivoInforme` y `TAMANO_MAXIMO_INFORME_BYTES` en `src/shared/utils/archivo-informe.util.ts`. F06, `meeting.entity.ts` (F04) y F12 los importan de allí. Se elimina el duplicado de F04 sin cambiar comportamiento (P2). |
| D4 | «Descargar informe del investigador» usa `rutaInformeInvestigador` con `POST /storage/download-url` y abre la URL en una pestaña nueva (`abrirEnPestana`). La lectura de la clave `INFORME_SEGUIMIENTO` por el revisor ya la permite el backend (RF-15.2 v1.7.37, «Almacenamiento»). |
| D5 | «Descargar mi Anexo 19» usa `rutaInformePdf` con `POST /storage/download-url`; solo en las filas entregadas (P3). |
| D6 | Fila con `entregado = false`: formulario con recomendación (`APROBADO`, `OBSERVADO`, `CIERRE_DEFINITIVO`), observaciones y PDF. Las observaciones son obligatorias con `OBSERVADO` o `CIERRE_DEFINITIVO` (regla de RF-15.2 v1.7.38, Paso 2); el PDF se valida con `validarArchivoInforme` (PDF, ≤ 10 MB). Flujo: `upload-url` → `PUT` a S3 con progreso → `submit`. Tras el éxito se recarga la bandeja. |
| D7 | Fila con `entregado = true`: solo lectura, sin formulario: «Revisión entregada el {fechaEntregaRevision}», la recomendación y «Descargar mi Anexo 19». Desde 0.2, `fechaEntregaRevision` en hora de Ecuador con `fechaHoraEcuador` (`dd/MM/yyyy, HH:mm`), no con `DatePipe` sin zona. |
| D8 | Contrato: el mapper rechaza (error de contrato → `ErrorState`) una fila sin `rutaInformeInvestigador` de texto no vacío o con `tipoHito` fuera de `TIPOS_HITO`. Hasta que TSK-016-SG08f llegue a `dev` del backend, la pantalla muestra el error de carga y el enlace de la bandeja queda sin cifra. |
| D9 | Errores del backend (400, 404, 409) se muestran con `role="alert"` en la tarjeta, por interpolación (`extractApiErrorMessage`); el botón vuelve a habilitarse. |

---

## 3. Pantalla: informes de seguimiento asignados

**Cabecera:** `h1` «Informes de seguimiento» + texto «Informes de seguimiento asignados para su
revisión (Anexo 19).» y enlace «Volver a la bandeja» a `/dashboard/evaluations/list`.

**Lista:** una tarjeta (`article`) por asignación, en el orden del backend (primero las
pendientes por `fechaLimite`, luego las entregadas).

### 3.1 Tarjeta

- **Título:** `labelTipoHito(tipoHito)` + ` n.º {numeroSecuencia}` (p. ej. «Informe de avance n.º 2»).
- **Protocolo:** `codigoCeish` (si existe) y `titulo`.
- **Convocatoria:** «Convocatoria {numeroConvocatoria}».
- **Chip de estado:**

| Condición | Chip | Texto |
|---|---|---|
| `entregado` | verde | `Entregada` |
| `isExpired` | rojo | `Vencida` |
| `isUrgent` | ámbar | `Urgente` |
| resto | azul | `Pendiente` |

- **Plazo** (solo pendientes): «Fecha límite: dd/MM/yyyy» y, si `daysRemaining` no es `null`,
  «Quedan N días» / «Vence hoy» / «Vencida hace N días».
- **Botón** «Descargar informe del investigador» (D4), en todas las filas.
- Pendiente → formulario (D6). Entregada → solo lectura (D7).

### 3.2 Formulario de revisión

| Campo | Control | Regla |
|---|---|---|
| Recomendación | grupo de radio (`Aprobado`, `Observado`, `Cierre definitivo`) | obligatoria |
| Observaciones | `textarea` | obligatoria con `OBSERVADO` o `CIERRE_DEFINITIVO` |
| Anexo 19 firmado | `input type="file" accept=".pdf"` | PDF, ≤ 10 MB |

Botón «Entregar revisión»; durante la subida, barra `role="progressbar"` y botón deshabilitado
«Entregando…». Un error de validación no hace ninguna petición.

---

## 4. Estados de la pantalla

| Estado | Qué muestra |
|---|---|
| Cargando | `LoadingState` «Cargando los informes asignados…» |
| Vacío | `EmptyState` «No tiene informes de seguimiento asignados.» |
| Error | `ErrorState` «No pudimos cargar los informes asignados.» con «Reintentar» |
| Entrega: progreso | barra `role="progressbar"`, botón deshabilitado «Entregando…» |
| Entrega: error | `role="alert"` en la tarjeta; el botón vuelve a habilitarse |
| Entrega: éxito | recarga de la bandeja; la fila pasa a solo lectura |
| Descarga: error | `role="alert"` en la tarjeta: «No se pudo abrir el archivo.» / «El archivo no está disponible.» / «El navegador bloqueó la ventana…» |

---

## 5. Interacciones

- Las dos descargas abren una pestaña nueva dentro del clic (`abrirEnPestana`); la URL firmada no
  se guarda.
- El formulario valida antes de llamar al backend: recomendación elegida, observaciones con
  `OBSERVADO`/`CIERRE_DEFINITIVO`, PDF válido.
- Los mensajes de error van por interpolación, nunca como HTML.

---

## 6. Endpoints

| Endpoint | Estado |
|---|---|
| `GET /evaluations/my-follow-up-assignments` | existe (TSK-016-SG08c/SG08d). Campo `rutaInformeInvestigador`: **depende de TSK-016-SG08f** (en curso en el backend) |
| `POST /evaluations/follow-up-assignments/:id/upload-url` | existe (TSK-016-SG08d); cuerpo `{}`; responde `{ uploadUrl, claveArchivo }` |
| `PUT {uploadUrl}` (S3 prefirmado, `application/pdf`) | URL de `upload-url` |
| `POST /evaluations/follow-up-assignments/:id/submit` | existe (TSK-016-SG08d); cuerpo `{ claveArchivo, recomendacion, observaciones? }` |
| `POST /storage/download-url` | existe; cuerpo `{ key }`; responde `{ downloadUrl }` |

Fila de la bandeja (envuelta en `{ data: [...] }`):
`id`, `informeEntregadoId`, `convocatoriaId`, `numeroConvocatoria`, `codigoCeish`, `titulo`,
`tipoHito`, `numeroSecuencia`, `fechaLimite`, `entregado`, `recomendacion`,
`fechaEntregaRevision`, `rutaInformePdf` (clave de la revisión del evaluador, `REVISION_INFORME`),
`daysRemaining`, `isUrgent`, `isExpired` y, con SG08f, `rutaInformeInvestigador` (string, nunca
nulo; clave `INFORME_SEGUIMIENTO` del informe del investigador).

> El adaptador se prueba con `HttpTestingController`.

---

## 7. Criterios de aceptación (EARS)

1. **F12-1:** La ruta `follow-up-reports` debe exigir `AuthGuard` y `RoleGuard` con `roles: ['EVALUADOR']`.
2. **F12-2:** Con el rol activo `EVALUADOR`, la bandeja `list` debe mostrar «Informes de seguimiento (N pendientes)», con N = filas no entregadas.
3. **F12-3:** La pantalla debe mostrar una tarjeta por asignación con tipo y número del hito, protocolo, convocatoria y chip de estado.
4. **F12-4:** «Descargar informe del investigador» debe pedir `POST /storage/download-url` con `rutaInformeInvestigador`.
5. **F12-5:** Con `entregado = true` no debe mostrarse el formulario; debe mostrarse la fecha de entrega, la recomendación y «Descargar mi Anexo 19», que pide la URL con `rutaInformePdf`.
6. **F12-6:** Con `OBSERVADO` o `CIERRE_DEFINITIVO` y sin observaciones, la entrega no debe hacer ninguna petición y debe mostrar el error.
7. **F12-7:** Un PDF inválido (otro tipo o > 10 MB) no debe hacer ninguna petición.
8. **F12-8:** La entrega debe llamar a `upload-url`, subir el PDF y llamar a `submit` con `claveArchivo`, `recomendacion` y `observaciones`; tras el éxito, recargar la bandeja.
9. **F12-9:** Un error del backend debe mostrarse con `role="alert"` y el botón debe volver a habilitarse.
10. **F12-10:** F06 y F04 deben seguir verdes tras mover `TipoHito`, `labelTipoHito` y `validarArchivoInforme`.

---

## 8. Pendientes

- **TSK-016-SG08f** (backend): `rutaInformeInvestigador` en la bandeja. Sin él, D8.
- Ver las observaciones entregadas, si el backend las agrega a la bandeja.
- Entrada en el menú lateral (F10) para la pantalla, si la usuaria lo pide.
