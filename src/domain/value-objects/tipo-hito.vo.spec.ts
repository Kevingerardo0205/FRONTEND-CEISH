import { TIPOS_HITO, labelTipoHito } from './tipo-hito.vo';

describe('TipoHito (labelTipoHito)', () => {
  it('devuelve la etiqueta de cada tipo', () => {
    expect(labelTipoHito('INFORME_INICIO')).toBe('Informe de inicio');
    expect(labelTipoHito('INFORME_AVANCE')).toBe('Informe de avance');
    expect(labelTipoHito('INFORME_FINAL')).toBe('Informe final');
  });

  it('TIPOS_HITO lista los tres tipos', () => {
    expect(TIPOS_HITO).toEqual(['INFORME_INICIO', 'INFORME_AVANCE', 'INFORME_FINAL']);
  });
});
