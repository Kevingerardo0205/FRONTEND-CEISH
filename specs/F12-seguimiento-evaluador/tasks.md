# F12 · Seguimiento del evaluador — tareas

**Versión:** 0.1 · **Fecha:** 16/12/2026
**Referencia:** `spec-ui.md` v0.1, `plan.md` v0.1.

---

## §1 Tareas activas

### F12-T01 · Bandeja de informes de seguimiento del evaluador

**Capa:** domain → application → infrastructure → presentation, más piezas compartidas (D3).
**Rama:** `feat/F12-bandeja-informes-evaluador`
**Backend:** TSK-016-SG08c y SG08d (spec-003 v1.7.37–v1.7.38). `rutaInformeInvestigador`
**depende de TSK-016-SG08f** (en paralelo).
**Estado:** en curso.

**Alcance:** ruta `follow-up-reports` (D1); enlace con contador en la bandeja (D2); mover
`TipoHito`, `labelTipoHito`, `validarArchivoInforme` y `TAMANO_MAXIMO_INFORME_BYTES` a una
ubicación compartida (D3) y eliminar el duplicado de `meeting.entity.ts`; descargas del informe
del investigador y del Anexo 19 propio (D4, D5); formulario de revisión (D6) y solo lectura (D7).

**Archivos:** los de `plan.md` §1 a §3.

**Pruebas nuevas (mínimo):** VO compartidos; `observacionesObligatorias`; mapper con
`rutaInformeInvestigador` y su ausencia → error; adapter (`HttpTestingController`) de los 4
endpoints; casos de uso; página: estados, tarjeta pendiente con formulario, entregada sin
formulario, descargas con la clave correcta, validaciones sin peticiones, error con `role="alert"`;
bandeja: enlace con contador; rutas: guards y rol.

**Mutaciones:**
- M1 el mapper no lee `rutaInformeInvestigador`;
- M2 observaciones no obligatorias con `OBSERVADO`;
- M3 `validarArchivoInforme` sin límite de tamaño;
- M4 la ruta sin `roles: ['EVALUADOR']`;
- M5 descargar con `rutaInformePdf` en lugar de `rutaInformeInvestigador`;
- M6 formulario visible con `entregado = true`;
- M7 enlace de la bandeja sin contador.

**Criterio de terminado:** `tsc --noEmit` (app y spec) sin errores; `ng test` 0 fallos; `npx eslint`
sin errores en los archivos tocados; build prod exitoso; las 7 mutaciones detectadas. Dos rondas.

---

## §2 Resultados

(Se completa en el commit de resultados.)

---

## §3 Deuda

| Deuda | Acción |
|---|---|
| — | — |
