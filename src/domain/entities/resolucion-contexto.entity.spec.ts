import {
  ConvocatoriaContexto,
  EstadoResultado,
  exigeSolicitudes,
  gestionadoPorFlujoNuevo,
  solicitudDeMarca,
} from './resolucion-contexto.entity';

function convocatoriaEn(estadoResultado: EstadoResultado): ConvocatoriaContexto {
  return {
    convocatoriaId: '11111111-1111-4111-8111-111111111111',
    convocatoriaProtocoloId: '22222222-2222-4222-8222-222222222222',
    numeroConvocatoria: 'C-2026-01',
    fechaReunion: null,
    versionEvaluada: 1,
    resultado: null,
    anexoEsperado: null,
    cartaVigente: null,
    puedeSubirCarta: false,
    estadoResultado,
    resultadoCalculado: null,
    resolucionAnterior: null,
    resueltoEnConvocatoria: null,
  };
}

describe('gestionadoPorFlujoNuevo (regla de convivencia con el flujo viejo, EP7)', () => {
  it('lista vacía (sin convocatoria): el flujo viejo sigue visible', () => {
    expect(gestionadoPorFlujoNuevo([])).toBeFalse();
  });

  it('PENDIENTE oculta el flujo viejo', () => {
    expect(gestionadoPorFlujoNuevo([convocatoriaEn('PENDIENTE')])).toBeTrue();
  });

  it('CALCULADO y CONGELADO ocultan el flujo viejo', () => {
    expect(gestionadoPorFlujoNuevo([convocatoriaEn('CALCULADO')])).toBeTrue();
    expect(gestionadoPorFlujoNuevo([convocatoriaEn('CONGELADO')])).toBeTrue();
  });

  it('solo RESUELTO_LEGACY: el flujo viejo sigue visible', () => {
    expect(gestionadoPorFlujoNuevo([convocatoriaEn('RESUELTO_LEGACY')])).toBeFalse();
  });

  it('mezcla de RESUELTO_LEGACY y otro estado: el flujo viejo se oculta', () => {
    expect(
      gestionadoPorFlujoNuevo([convocatoriaEn('RESUELTO_LEGACY'), convocatoriaEn('CALCULADO')]),
    ).toBeTrue();
  });
});

describe('solicitudes de la carta «aprobado con condición» (F-1)', () => {
  it('CORREGIR viaja solo con requisitoId', () => {
    expect(solicitudDeMarca({ tipo: 'CORREGIR', id: 11 })).toEqual({ tipo: 'CORREGIR', requisitoId: 11 });
    expect(Object.keys(solicitudDeMarca({ tipo: 'CORREGIR', id: 11 }))).toEqual(['tipo', 'requisitoId']);
  });

  it('AGREGAR viaja solo con tipoDocumentoId', () => {
    expect(solicitudDeMarca({ tipo: 'AGREGAR', id: 11 })).toEqual({ tipo: 'AGREGAR', tipoDocumentoId: 11 });
    expect(Object.keys(solicitudDeMarca({ tipo: 'AGREGAR', id: 11 }))).toEqual(['tipo', 'tipoDocumentoId']);
  });

  it('solo «aprobado con condición» exige solicitudes', () => {
    expect(exigeSolicitudes('APROBADO_CON_CONDICION')).toBeTrue();
    expect(exigeSolicitudes('APROBADO_DEFINITIVO')).toBeFalse();
    expect(exigeSolicitudes('NO_APROBADO')).toBeFalse();
    expect(exigeSolicitudes(null)).toBeFalse();
  });
});
