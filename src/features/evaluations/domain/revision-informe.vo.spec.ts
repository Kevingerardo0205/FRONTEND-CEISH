import {
  RECOMENDACIONES_REVISION,
  labelRecomendacion,
  observacionesObligatorias,
} from './revision-informe.vo';

describe('RecomendacionRevision (F12)', () => {
  it('lista las tres recomendaciones del backend', () => {
    expect(RECOMENDACIONES_REVISION).toEqual(['APROBADO', 'OBSERVADO', 'CIERRE_DEFINITIVO']);
  });

  it('labelRecomendacion devuelve la etiqueta de cada una', () => {
    expect(labelRecomendacion('APROBADO')).toBe('Aprobado');
    expect(labelRecomendacion('OBSERVADO')).toBe('Observado');
    expect(labelRecomendacion('CIERRE_DEFINITIVO')).toBe('Cierre definitivo');
  });

  it('observaciones obligatorias con OBSERVADO y CIERRE_DEFINITIVO, opcionales con APROBADO', () => {
    expect(observacionesObligatorias('OBSERVADO')).toBeTrue();
    expect(observacionesObligatorias('CIERRE_DEFINITIVO')).toBeTrue();
    expect(observacionesObligatorias('APROBADO')).toBeFalse();
  });
});
