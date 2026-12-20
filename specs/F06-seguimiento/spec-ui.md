# F06 · Seguimiento: agenda del investigador — spec-ui

**Versión:** 0.4 · **Fecha:** 20/12/2026 · **Rama:** `feat/SG03c-F-duracion-proyecto`
**Historial:**
- 0.4 (20/12/2026, SG03c-F) duración del proyecto en meses (`projectDurationMonths`, entero 3–120,
  obligatorio en la UI para `APROBADO_DEFINITIVO`) y casilla opcional «El comité fija una frecuencia
  manual de seguimiento» (`followUpPeriodDays`, entero 1–365) en `ResolutionStageComponent`. En
  `FollowUpStageComponent`, `GET …/schedule` incluye `duracionProyectoMeses: number | null`, mostrado
  en la cabecera como «Duración: N meses · » cuando no es `null`.
- 0.3 (17/12/2026, F04-T03) observaciones del pleno en el recuadro ámbar: el backend las devuelve
  en `informe.observacionesPleno` de `GET …/schedule` (spec-003 v1.7.45, decisión 83, TSK-016-SG09b).
  Se corrige el nombre provisional `pronunciamientoTexto` de §8 por el del backend. Decisión D5 de
  la usuaria del 17/12/2026.
- 0.1 (14/12/2026) primer borrador desde el Paso 0 de F06-T01 (frontend `dev` `1cec323`; contrato
  del backend del prompt de la usuaria, no verificado en el repo; decisiones de la usuaria
  del 14/12/2026 D1–D7).
- 0.2 (15/12/2026) los cuatro endpoints de §6 ya existen en `dev` del backend, según la usuaria:
  TSK-016-SG04 (`GET …/schedule`) y TSK-016-SG07 (`POST …/upload-url` y `POST …/submit`).
  Se quita la marca FALTA. El repo del backend no se leyó en esta sesión.

**Cubre:** spec-003 v1.5.x seguimiento (tabla de hitos y subida de informes).
**Depende de:** F00 (tokens, guards, `LoadingState`, `EmptyState`, `ErrorState`), F05 (resolución
aprobada), F11 (vista por rol, `WORKSPACE_TAB_ROLES`).

---

## 1. Alcance y roles

Ver la agenda de entregables de un protocolo aprobado y subir el informe de cada hito.

**Roles:**
- `INVESTIGADOR` (investigador principal) → ve la agenda y puede subir informes.
- `SECRETARIA` y `PRESIDENTE` → ven la misma pantalla en solo lectura sin botón "Subir".
- El resto recibe 404 del backend.

**Ruta:** `/dashboard/protocols/workspace/:id/follow-up`
(pestaña "Seguimiento" del workspace, ya registrada en `protocols/routes.ts`).

**No incluye:**
- Botón "Subir" para la SECRETARIA ni la PRESIDENCIA (D3).
- Eventos adversos ni renovaciones.
- ~~Texto del motivo de observación (llega con SG09, ver §8).~~ Desde 0.3 se muestra
  `observacionesPleno` (D8).

---

## 2. Decisiones

| # | Decisión |
|---|---|
| D1 | La pantalla es la pestaña `follow-up` del workspace, no una ruta propia en `investigador.routes.ts` (mismas piezas, V1 de F11). |
| D2 | `informe.pronunciamiento` es un código: `APROBADO|OBSERVADO|CIERRE_DEFINITIVO`. Con estado `OBSERVADO` en el hito y `pronunciamiento = 'OBSERVADO'` en el informe: recuadro ámbar `Observado el {fechaPronunciamiento}` + botón `Subir corrección`. Sin texto de motivos (llega con SG09). |
| D3 | El botón "Subir" / "Subir corrección" solo se muestra cuando el rol activo es `INVESTIGADOR` y `esSubible(estado)` es `true` (`PENDIENTE` o `OBSERVADO`). La SECRETARIA y la PRESIDENCIA ven la misma pantalla sin ese botón. |
| D4 | La subida del PDF reutiliza `S3StorageService.uploadFileToS3` (con barra de progreso). El JWT interceptor solo agrega el token a URLs que empiezan por `/` o `environment.apiUrl`, no a URLs prefirmadas externas de S3. |
| D5 | Tras una subida exitosa, la página recarga la agenda completa. El hito pasa a `PRESENTADO` ("En revisión"). No hay estado de "éxito" intermedio; el cambio lo confirma la recarga. |
| D6 | Errores 409 del backend (`hito vencido`, `ya hay un informe en revisión`, `hito cerrado`) y errores de validación (PDF, tamaño) se muestran con `role="alert"` en la tarjeta del hito. Los botones vuelven a habilitarse tras el error. |
| D7 | Quitar `'SEGUIMIENTO'` de `UNAVAILABLE_STAGE_CODES` en `workspace-stage-state.vo.ts` para que la barra de etapas muestre "Seguimiento" como `EN_CURSO` cuando el protocolo está en esa etapa. `'RENOVACION'` queda en la lista. |
| D8 | (0.3) `informe.observacionesPleno` (`string \| null`; ausente en un backend anterior a SG09b → `null`). En el recuadro ámbar de D2, debajo de `Observado el {fechaPronunciamiento}`, va `Observaciones del pleno: {observacionesPleno}` si no es `null`. La nueva fecha límite es la `fechaVencimiento` del hito, que el backend ya actualiza (spec-003 RF-15.3, decisión 76); la pantalla no la calcula. |

---

## 3. Pantalla: agenda de hitos

**Cabecera:** `h2` "Seguimiento" + `p` descriptivo con `codigoCeish` (si existe) y `titulo`.
**Metadatos del protocolo:** `periodoSeguimientoDias` días, aprobado el `fechaAprobacion`,
vence el `fechaVencimientoAprobacion`.

**Lista de hitos:** una tarjeta (`article`) por hito, en orden de `numeroSecuencia`.

### 3.1 Tarjeta de hito

- **Nombre del hito:** `labelTipoHito(tipoHito)`:
  `INFORME_INICIO` → `Informe de inicio`,
  `INFORME_AVANCE` → `Informe de avance`,
  `INFORME_FINAL` → `Informe final`.
- **Fecha de vencimiento:** `fechaVencimiento` formateada (dd/MM/yyyy).
- **Chip de estado** y texto de `diasRestantes` (§3.2).
- **Recuadro ámbar de observación** (D2): solo si `estado = OBSERVADO` e
  `informe.pronunciamiento = 'OBSERVADO'`.
  Contenido: `Observado el {fechaPronunciamiento}` y, desde 0.3, `Observaciones del pleno:
  {observacionesPleno}` si no es `null` (D8).
- **Botón** `Subir` / `Subir corrección` (D3): solo con rol `INVESTIGADOR` y
  `esSubible(estado)`.
  - Durante la subida: barra de progreso `role="progressbar"` + botón deshabilitado "Subiendo…"
  - Error: `role="alert"` debajo del botón.
- **Informe presentado:** si `informe !== null`, fecha de entrega en `--c-text-2`.

### 3.2 Tabla de estados y `diasRestantes`

| `estado` | `diasRestantes` | Chip / tono | Texto en `--c-text-2` |
|---|---|---|---|
| `PENDIENTE` | > 1 | verde-suave | `Vence en N días` |
| `PENDIENTE` | 1 | ámbar | `Vence mañana` |
| `PENDIENTE` | 0 | ámbar | `Vence hoy` |
| `PENDIENTE` | < 0 | rojo | `Atrasado N día(s)` |
| `VENCIDO` | — | gris | `Vencido` |
| `PRESENTADO` | — | azul | `En revisión` |
| `APROBADO` | — | verde | `Aprobado` |
| `OBSERVADO` | — | ámbar | `Con observaciones` |
| `CIERRE_DEFINITIVO` | — | gris | `Cerrado` |

---

## 4. Estados de la pantalla

| Estado | Qué muestra |
|---|---|
| Cargando | `LoadingState` `Cargando la agenda de seguimiento…` |
| Sin hitos | `EmptyState` `La agenda de seguimiento aún no está disponible para este protocolo.` |
| Error | `ErrorState` `No pudimos cargar la agenda de seguimiento.` con `Reintentar` |
| Subida: progreso | barra `role="progressbar"` en la tarjeta, botón deshabilitado `Subiendo…` |
| Subida: error | `role="alert"` en la tarjeta; botón vuelve a habilitarse |
| Subida: éxito | recarga de la agenda; sin estado de éxito intermedio |

---

## 5. Interacciones y acción principal

- El botón `Subir`/`Subir corrección` abre el selector de archivos del sistema operativo.
- Antes de llamar al backend, la página valida: solo PDF, ≤ 10 MB.
  Un error de validación no hace ninguna petición y el `input` se vacía.
- Durante la subida: barra de progreso en la tarjeta, botón deshabilitado.
- Tras una subida exitosa: recarga de la agenda (D5).
- Los mensajes de error van por interpolación, nunca como HTML (`innerHTML`).

---

## 6. Endpoints

| Endpoint | Estado |
|---|---|
| `GET /follow-up/protocols/:id/schedule` | existe en `dev` del backend (TSK-016-SG04) |
| `POST /follow-up/protocols/:id/deliverables/:hitoId/upload-url` | existe en `dev` del backend (TSK-016-SG07) |
| `PUT {uploadUrl}` (S3 prefirmado, `Content-Type: application/pdf`) | URL que devuelve `upload-url` (TSK-016-SG07) |
| `POST /follow-up/protocols/:id/deliverables/:hitoId/submit` | existe en `dev` del backend (TSK-016-SG07) |

> El adaptador se prueba con `HttpTestingController`.

Respuesta de `upload-url`: `{ uploadUrl, claveArchivo, tipoDocumento }`.
Errores 409: `El hito está vencido y no admite nuevas entregas.`,
`Ya hay un informe en revisión para este hito.`, `El hito ya está cerrado.`.

---

## 7. Criterios de aceptación (EARS)

1. **F06-1:** Con protocolo en etapa SEGUIMIENTO, la barra de etapas debe mostrar "Seguimiento"
   como `EN_CURSO` y el investigador debe poder navegar a la pestaña sin aviso de acceso denegado.
2. **F06-2:** La agenda debe mostrar una tarjeta por hito con nombre, fecha de vencimiento, chip
   de estado y texto de `diasRestantes`.
3. **F06-3:** El botón "Subir"/"Subir corrección" solo debe mostrarse cuando el rol activo es
   `INVESTIGADOR` y `esSubible(estado)` es `true` (`PENDIENTE` o `OBSERVADO`).
4. **F06-4:** Con estado `OBSERVADO` y `pronunciamiento = 'OBSERVADO'`, debe mostrarse el
   recuadro ámbar con la fecha de pronunciamiento y, desde 0.3, las observaciones del pleno si
   las hay (D8).
5. **F06-5:** La subida debe validar PDF y ≤ 10 MB antes de llamar al backend; un archivo inválido
   no hace ninguna petición.
6. **F06-6:** Durante la subida, la tarjeta del hito debe mostrar una barra de progreso
   (`role="progressbar"`) y el botón deshabilitado "Subiendo…".
7. **F06-7:** Tras una subida exitosa, la página debe recargar la agenda completa.
8. **F06-8:** Un error 409 del backend debe mostrarse con `role="alert"` en la tarjeta del hito
   y el botón debe volver a habilitarse.
9. **F06-9:** SECRETARIA y PRESIDENTE deben ver la agenda sin botón "Subir".
10. **F06-10:** Con hitos vacíos (`hitos: []`), la página debe mostrar el `EmptyState`.

---

## 8. Pendientes

- ~~SG09 (texto del motivo de observación): cuando llegue, `InformeHito.pronunciamientoTexto`
  se agrega al recuadro ámbar de D2.~~ Cerrado en 0.3 (F04-T03): el campo es
  `InformeHito.observacionesPleno`, el nombre del backend (D8).
- Decidir si la SECRETARIA puede subir como apoyo (hoy no entra, D3).
- Registrar las reglas de negocio de seguimiento en spec-003 HU-003 del backend
  (README §3, regla 1) cuando se escriba ese spec.
