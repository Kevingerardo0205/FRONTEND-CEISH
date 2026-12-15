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
| `tsc --noEmit` | — |
| Pruebas (1ª vez) | — |
| Pruebas (2ª vez) | — |
| `eslint` | — |
| Build prod | — |

### Mutaciones

| Mutación | Regla rota | Prueba que falla | Tests X/Y |
|---|---|---|---|
| Quitar `OBSERVADO` de `esSubible` | Solo `PENDIENTE` y `OBSERVADO` habilitan subida | `subir-informe-hito: falla con estado OBSERVADO` | — |
| Eliminar `validarArchivoInforme` antes de llamar al backend | PDF y ≤10 MB antes de cualquier petición | `subir-informe-hito: no lanza error con archivo no-PDF` | — |
| Quitar el `switchMap` del PUT (pasar directo a `enviarInforme`) | 3 pasos en orden sin saltar el PUT | `subir-informe-hito: flujo exitoso llama a enviarInforme tras el PUT` | — |
| Hacer fallar `solicitarSubidaInforme` | Error en paso 1 no llama a `enviarInforme` | `subir-informe-hito: error en upload-url no llama a submit` | — |
| Mostrar botón Subir con rol SECRETARIA | Solo el INVESTIGADOR puede subir (D3) | `follow-up-stage: no muestra botón Subir con rol SECRETARIA` | — |
| No recargar la agenda tras subir | Agenda se recarga tras subida exitosa (D5) | `follow-up-stage: recarga la agenda tras subida exitosa` | — |

---

## §3 Tareas pendientes (bloqueadas)

| Tarea | Bloqueado por |
|---|---|
| F06-T02 · Verificar endpoints en el repo backend | backend no disponible en modo lectura en esta sesión |
| F06-T03 · Texto de motivo de observación (SG09) | TSK-SG09 del backend |
| F06-T04 · Secretaría puede subir como apoyo | decisión pendiente de la usuaria |
| Retiro de `detalle-protocolo.page.ts` (datos inventados) | tarea de retiro aparte (F11 §8) |
