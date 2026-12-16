/**
 * Recomendación del evaluador en la revisión de un informe de seguimiento (Anexo 19).
 * spec-003 v1.7.38 RF-15.2 «Revisión del evaluador», Paso 2.
 */
export type RecomendacionRevision = 'APROBADO' | 'OBSERVADO' | 'CIERRE_DEFINITIVO';

export const RECOMENDACIONES_REVISION: readonly RecomendacionRevision[] = [
  'APROBADO',
  'OBSERVADO',
  'CIERRE_DEFINITIVO',
];

export function labelRecomendacion(recomendacion: RecomendacionRevision): string {
  switch (recomendacion) {
    case 'APROBADO':
      return 'Aprobado';
    case 'OBSERVADO':
      return 'Observado';
    case 'CIERRE_DEFINITIVO':
      return 'Cierre definitivo';
  }
}

/** Las observaciones son obligatorias con OBSERVADO o CIERRE_DEFINITIVO (RF-15.2 v1.7.38). */
export function observacionesObligatorias(recomendacion: RecomendacionRevision): boolean {
  return recomendacion !== 'APROBADO';
}

export const MENSAJE_OBSERVACIONES_OBLIGATORIAS =
  'Las observaciones son obligatorias cuando la recomendación es Observado o Cierre definitivo.';
