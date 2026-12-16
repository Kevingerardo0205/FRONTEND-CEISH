import { TipoHito } from '@domain/value-objects/tipo-hito.vo';
import { RecomendacionRevision } from './revision-informe.vo';

/**
 * Fila de GET /evaluations/my-follow-up-assignments (spec-003 v1.7.38 RF-15.2, TSK-016-SG08c/d).
 * `rutaInformePdf` es la clave de la revisión del propio evaluador (Anexo 19, `REVISION_INFORME`),
 * `null` mientras no se entrega. `rutaInformeInvestigador` es la clave del informe del
 * investigador (`INFORME_SEGUIMIENTO`); depende de TSK-016-SG08f.
 */
export interface AsignacionInformeSeguimiento {
  readonly id: number;
  readonly informeEntregadoId: number;
  readonly convocatoriaId: string;
  readonly numeroConvocatoria: string;
  readonly codigoCeish: string | null;
  readonly titulo: string | null;
  readonly tipoHito: TipoHito;
  readonly numeroSecuencia: number;
  /** Día calendario `YYYY-MM-DD`. */
  readonly fechaLimite: string;
  readonly entregado: boolean;
  readonly recomendacion: RecomendacionRevision | null;
  readonly fechaEntregaRevision: string | null;
  readonly rutaInformePdf: string | null;
  readonly rutaInformeInvestigador: string;
  readonly daysRemaining: number | null;
  readonly isUrgent: boolean;
  readonly isExpired: boolean;
}

/** Revisiones por entregar: las filas con `entregado = false` (F12 D2). */
export function contarPendientes(asignaciones: readonly AsignacionInformeSeguimiento[]): number {
  return asignaciones.filter((a) => !a.entregado).length;
}
