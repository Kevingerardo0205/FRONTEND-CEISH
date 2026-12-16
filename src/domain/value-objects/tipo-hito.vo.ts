/**
 * Tipo de hito de un informe de seguimiento (spec-003 RF-15). Compartido por F04 (orden del día),
 * F06 (agenda del investigador) y F12 (bandeja del evaluador).
 */
export type TipoHito = 'INFORME_INICIO' | 'INFORME_AVANCE' | 'INFORME_FINAL';

export const TIPOS_HITO: readonly TipoHito[] = [
  'INFORME_INICIO',
  'INFORME_AVANCE',
  'INFORME_FINAL',
];

export function labelTipoHito(tipo: TipoHito): string {
  switch (tipo) {
    case 'INFORME_INICIO':
      return 'Informe de inicio';
    case 'INFORME_AVANCE':
      return 'Informe de avance';
    case 'INFORME_FINAL':
      return 'Informe final';
  }
}
