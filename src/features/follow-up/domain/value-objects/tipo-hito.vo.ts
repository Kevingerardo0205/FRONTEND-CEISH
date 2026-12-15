export type TipoHito = 'INFORME_INICIO' | 'INFORME_AVANCE' | 'INFORME_FINAL';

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
