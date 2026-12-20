import { ParametrosMapper } from './parametros.mapper';

describe('ParametrosMapper', () => {
  const itemBase = {
    clave: 'plazo_subsanacion_documental_dias',
    valor: 15,
    descripcion: 'Plazo documental',
    tipoDato: 'INT',
    unidad: 'días calendario',
    minimo: 1,
    maximo: 365,
    alcance: 'FUTURO',
    actualizadoPor: 'Secretaria CEISH',
    fechaActualizacion: '2026-12-19T15:30:00.000Z',
    valido: true,
  };

  it('mapea una respuesta con doble envoltura de transporte', () => {
    const dobleEnvoltura = {
      statusCode: 200,
      message: 'OK',
      data: {
        statusCode: 200,
        message: 'OK',
        data: [itemBase],
      },
    };

    const resultado = ParametrosMapper.toLista(dobleEnvoltura);
    expect(resultado.length).toBe(1);
    expect(resultado[0]).toEqual({
      clave: 'plazo_subsanacion_documental_dias',
      valor: 15,
      descripcion: 'Plazo documental',
      tipoDato: 'INT',
      unidad: 'días calendario',
      minimo: 1,
      maximo: 365,
      alcance: 'FUTURO',
      actualizadoPor: 'Secretaria CEISH',
      fechaActualizacion: '2026-12-19T15:30:00.000Z',
      valido: true,
    });
  });

  it('acepta null en actualizadoPor y en fechaActualizacion', () => {
    const raw = {
      statusCode: 200,
      message: 'OK',
      data: [
        {
          ...itemBase,
          actualizadoPor: null,
          fechaActualizacion: null,
        },
      ],
    };

    const resultado = ParametrosMapper.toLista(raw);
    expect(resultado.length).toBe(1);
    expect(resultado[0].actualizadoPor).toBeNull();
    expect(resultado[0].fechaActualizacion).toBeNull();
  });

  it('devuelve lista vacía cuando data es null', () => {
    const resultado = ParametrosMapper.toLista({ statusCode: 200, message: 'OK', data: null });
    expect(resultado).toEqual([]);
  });

  it('detecta respuesta 200 sin cambio y con cambio en PUT', () => {
    expect(
      ParametrosMapper.toActualizarResultado({
        statusCode: 200,
        message: 'El valor no cambió.',
        data: { clave: 'plazo_condicion_dias', valorAnterior: 30, valor: 30 },
      }),
    ).toEqual({ cambio: false });

    expect(
      ParametrosMapper.toActualizarResultado({
        statusCode: 200,
        message: 'OK',
        data: {
          clave: 'plazo_condicion_dias',
          valorAnterior: 30,
          valor: 45,
          unidad: 'días calendario',
          alcance: 'FUTURO',
          actualizadoPor: 7,
          fechaActualizacion: '2026-12-19T16:00:00.000Z',
        },
      }),
    ).toEqual({ cambio: true });
  });
});
