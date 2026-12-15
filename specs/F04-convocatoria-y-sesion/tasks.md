# F04 · Convocatoria y sesión — tareas

**Versión:** 0.1 · **Fecha:** 15/12/2026
**Referencia:** `spec-ui.md` v0.1, `plan.md` v0.1.

---

## §1 Tareas activas

### F04-T01 · Informes de seguimiento en la creación y el detalle de la convocatoria

**Capa:** domain → infrastructure → presentation (sin archivos nuevos de código).
**Rama:** `feat/F04-convocatoria-informes`
**Estado:** en curso.

**Archivos editados:**
- `src/domain/entities/meeting.entity.ts`
- `src/domain/ports/IMeetingRepositoryPort.ts`
- `src/infrastructure/api/endpoints.constant.ts`
- `src/infrastructure/mappers/meeting.mapper.ts` (+ spec)
- `src/infrastructure/adapters/meeting-api.adapter.ts` (+ spec)
- `src/infrastructure/adapters/meeting-contract.spec.ts`
- `src/features/resolutions/presentation/pages/calls-management/calls-management.page.ts` (+ spec)

**Criterio de terminado:**
- `tsc --noEmit` (app y spec) sin errores.
- `ng test` ≥ 1975 (línea base) + pruebas nuevas, 0 fallos.
- `npx eslint` sin errores en los archivos tocados.
- Build prod exitoso.
- 7 mutaciones verificadas (M1–M5 del Paso 0 y M6–M7 pedidas por la usuaria).

---

## §2 Resultados (a completar tras el Paso 6)

---

## §3 Deuda

| Deuda | Acción |
|---|---|
| `TipoHito` duplicado: `src/domain/entities/meeting.entity.ts` y `src/features/follow-up/domain/value-objects/tipo-hito.vo.ts` (también la etiqueta: `labelTipoHito`). | Mover `TipoHito` y `labelTipoHito` a `src/domain/` y que F06 los reutilice, en una tarea aparte. |
