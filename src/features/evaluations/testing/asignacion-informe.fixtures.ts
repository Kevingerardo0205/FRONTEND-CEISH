import { AsignacionInformeSeguimiento } from '../domain/asignacion-informe.entity';

/** Fila pendiente de GET /evaluations/my-follow-up-assignments, con SG08f (datos ficticios). */
export const FILA_PENDIENTE_DTO = {
  id: 11,
  informeEntregadoId: 501,
  convocatoriaId: '5b1f9a3e-0000-4000-8000-000000000001',
  numeroConvocatoria: 'CEISH-CONV-2026-010',
  codigoCeish: 'CEISH-2026-0042',
  titulo: 'Estudio de prueba ZZ_TEST',
  tipoHito: 'INFORME_AVANCE',
  numeroSecuencia: 2,
  fechaLimite: '2026-12-20',
  entregado: false,
  recomendacion: null,
  fechaEntregaRevision: null,
  rutaInformePdf: null,
  rutaInformeInvestigador: 'protocols/42/follow-up/7/0f8e2c1a-1111-4222-8333-444455556666.pdf',
  daysRemaining: 4,
  isUrgent: false,
  isExpired: false,
};

/** Fila entregada (COMPLETADA, SG08d). */
export const FILA_ENTREGADA_DTO = {
  ...FILA_PENDIENTE_DTO,
  id: 12,
  informeEntregadoId: 502,
  tipoHito: 'INFORME_FINAL',
  numeroSecuencia: 1,
  entregado: true,
  recomendacion: 'OBSERVADO',
  fechaEntregaRevision: '2026-12-10T15:30:00.000Z',
  rutaInformePdf: 'protocols/42/follow-up/8/reviews/12.pdf',
  rutaInformeInvestigador: 'protocols/42/follow-up/8/9a8b7c6d-1111-4222-8333-444455556666.pdf',
  daysRemaining: null,
};

export const ASIGNACION_PENDIENTE: AsignacionInformeSeguimiento = {
  ...FILA_PENDIENTE_DTO,
  tipoHito: 'INFORME_AVANCE',
  recomendacion: null,
};

export const ASIGNACION_ENTREGADA: AsignacionInformeSeguimiento = {
  ...FILA_ENTREGADA_DTO,
  tipoHito: 'INFORME_FINAL',
  recomendacion: 'OBSERVADO',
};
