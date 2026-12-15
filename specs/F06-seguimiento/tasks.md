# F06 · Seguimiento — tareas

**Versión:** 0.1 · **Fecha:** 14/12/2026
**Referencia:** `spec-ui.md` v0.1, `plan.md` v0.1.

---

## §1 Tareas activas

### F06-T01 · Agenda del investigador y subida de informes

**Capa:** todas (domain → application → infrastructure → presentation + ediciones).
**Rama:** `feat/F06-seguimiento-investigador`
**Estado:** en curso.

**Archivos nuevos:**

Domain:
- `src/features/follow-up/domain/value-objects/tipo-hito.vo.ts`
- `src/features/follow-up/domain/value-objects/estado-hito.vo.ts`
- `src/features/follow-up/domain/entities/agenda-protocolo.entity.ts`
- `src/features/follow-up/domain/ports/IAgendaFollowUpPort.ts`

Application:
- `src/features/follow-up/application/obtener-agenda.use-case.ts`
- `src/features/follow-up/application/subir-informe-hito.use-case.ts`

Infrastructure:
- `src/features/follow-up/infrastructure/follow-up.mapper.ts`
- `src/features/follow-up/infrastructure/follow-up-http.adapter.ts`

Presentation:
- `src/features/follow-up/presentation/pages/follow-up-stage/follow-up-stage.page.ts`

Specs (una por archivo de código):
- `src/features/follow-up/domain/entities/agenda-protocolo.entity.spec.ts`
- `src/features/follow-up/application/obtener-agenda.use-case.spec.ts`
- `src/features/follow-up/application/subir-informe-hito.use-case.spec.ts`
- `src/features/follow-up/infrastructure/follow-up.mapper.spec.ts`
- `src/features/follow-up/infrastructure/follow-up-http.adapter.spec.ts`
- `src/features/follow-up/presentation/pages/follow-up-stage/follow-up-stage.page.spec.ts`

**Archivos editados:**
- `src/infrastructure/api/endpoints.constant.ts`
- `src/features/protocols/routes.ts`
- `src/domain/value-objects/workspace-stage-state.vo.ts`
- `src/features/protocols/domain/workspace-stage-state.spec.ts`

**Criterio de terminado:**
- `tsc --noEmit` sin errores.
- `npx ng test` ≥ 1938 + N pruebas nuevas, 0 fallos.
- `npx eslint` sin errores en los archivos nuevos y editados.
- `npx ng build` exitoso.
- 6 mutaciones verificadas (tabla en §2).

---

## §2 Resultados (a completar tras el Paso 6)

### Totales

| Verificación | Resultado |
|---|---|
| `tsc --noEmit` (app + spec) | 0 errores (2 veces) |
| Pruebas (1ª vez) | 1975 SUCCESS, 0 FAILED (+37 nuevas sobre línea base 1938) |
| Pruebas (2ª vez) | 1975 SUCCESS, 0 FAILED |
| `eslint` | 0 errores (0 warnings tras quitar imports sin usar) |
| Build prod | Exitoso (2 warnings preexistentes de jspdf) |

### Mutaciones

Corridas el 15/12/2026, solo sobre `src/features/follow-up/**/*.spec.ts` (37 pruebas), con
`npx ng test --watch=false --browsers=ChromeHeadless --include=...`. Los nombres salen de las
líneas `… FAILED` de la salida completa. Cada mutación se revirtió editando; `git diff --stat src/`
quedó vacío tras cada una.

| Mutación | Regla rota | Pruebas que fallan (nombre medido) | Tests X/Y |
|---|---|---|---|
| Quitar `OBSERVADO` de `esSubible` | Solo `PENDIENTE` y `OBSERVADO` habilitan subida | `EstadoHito esSubible devuelve true solo para PENDIENTE y OBSERVADO`; `AgendaProtocolo (estructura) el hito con informe y pronunciamiento OBSERVADO es subible`; `SubirInformeHitoUseCase acepta estado OBSERVADO como subible`; `SubirInformeHitoUseCase falla con estado OBSERVADO si validarArchivoInforme rechaza el archivo`; `FollowUpStagePage muestra recuadro ámbar con estado OBSERVADO y pronunciamiento OBSERVADO` | 5 FAILED, 32 SUCCESS |
| Eliminar la llamada a `validarArchivoInforme` en `execute` | PDF y ≤10 MB antes de cualquier petición | `SubirInformeHitoUseCase falla con estado OBSERVADO si validarArchivoInforme rechaza el archivo` | 1 FAILED, 36 SUCCESS |
| Quitar el PUT (`subirArchivo`) e ir directo a `enviarInforme` | 3 pasos en orden sin saltar el PUT | `SubirInformeHitoUseCase flujo exitoso: emite completado y llama a enviarInforme tras el PUT` | 1 FAILED, 36 SUCCESS |
| Absorber el error de `solicitarSubidaInforme` con `catchError` | Error en paso 1 no llama a `enviarInforme` | `SubirInformeHitoUseCase error en upload-url no llama a enviarInforme` | 1 FAILED, 36 SUCCESS |
| Quitar `esInvestigador()` de la condición del botón Subir | Solo el INVESTIGADOR puede subir (D3) | `FollowUpStagePage no muestra el botón Subir con rol SECRETARIA` | 1 FAILED, 36 SUCCESS |
| No llamar `cargarAgenda()` tras subida exitosa | Agenda se recarga tras subida exitosa (D5) | `FollowUpStagePage recarga la agenda tras subida exitosa` | 1 FAILED, 36 SUCCESS |

### Ruta `follow-up` (revisión del 15/12/2026)

- Se quitó `data.stage: 'SEGUIMIENTO'`: solo lo lee `ProtocolWorkspaceStagePage`, que esta ruta ya
  no carga. La barra de etapas toma la etapa de la URL (`stageCodeFromUrl`).
- `data.roles` pasa de `WORKSPACE_TAB_ROLES.info` a `WORKSPACE_TAB_ROLES['follow-up']`: es la misma
  lista (SECRETARIA, PRESIDENTE, INVESTIGADOR), así que ningún rol cambia lo que ve. Así lo espera
  `workspace-routes.spec.ts` (data.roles de cada pestaña = `WORKSPACE_TAB_ROLES[tab]`).

---

## §3 Tareas pendientes (bloqueadas)

| Tarea | Bloqueado por |
|---|---|
| F06-T03 · Texto de motivo de observación (SG09) | TSK-SG09 del backend |
| F06-T04 · Secretaría puede subir como apoyo | decisión pendiente de la usuaria |
| Retiro de `detalle-protocolo.page.ts` (datos inventados) | tarea de retiro aparte (F11 §8) |
