export type EstadoHito =
  | 'PENDIENTE'
  | 'PRESENTADO'
  | 'APROBADO'
  | 'OBSERVADO'
  | 'CIERRE_DEFINITIVO'
  | 'VENCIDO';

export type CodigoPronunciamiento = 'APROBADO' | 'OBSERVADO' | 'CIERRE_DEFINITIVO';

export function esSubible(estado: EstadoHito): boolean {
  return estado === 'PENDIENTE' || estado === 'OBSERVADO';
}

export function labelEstadoHito(estado: EstadoHito): string {
  switch (estado) {
    case 'PENDIENTE':
      return 'Pendiente';
    case 'PRESENTADO':
      return 'En revisión';
    case 'APROBADO':
      return 'Aprobado';
    case 'OBSERVADO':
      return 'Con observaciones';
    case 'CIERRE_DEFINITIVO':
      return 'Cerrado';
    case 'VENCIDO':
      return 'Vencido';
  }
}
