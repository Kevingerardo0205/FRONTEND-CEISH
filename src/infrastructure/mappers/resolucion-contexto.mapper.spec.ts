import { HttpErrorResponse } from '@angular/common/http';
import {
  ConvocatoriaApi,
  MENSAJE_INESPERADO,
  MENSAJE_SIN_PERMISO,
  MENSAJE_REGISTRO_SIN_CONFIRMAR,
  PREFIJO_REGISTRO_FALLIDO,
  desenvolver,
  mapConvocatoriasContexto,
  mensajeDeErrorResolucion,
} from './resolucion-contexto.mapper';
import {
  EstadoResultado,
  MENSAJE_SUBIDA_ARCHIVO,
  RegistroCartaError,
  SubidaArchivoError,
  ValidacionResolucionError,
} from '@domain/entities/resolucion-contexto.entity';
import { cuerpoErrorBackend } from '@features/resolutions/testing/api-error.testing';

const convocatoriaBase: ConvocatoriaApi = {
  convocatoriaId: '11111111-1111-4111-8111-111111111111',
  convocatoriaProtocoloId: '22222222-2222-4222-8222-222222222222',
  numeroConvocatoria: 'C-2026-01',
  fechaReunion: '2026-11-20T15:00:00.000Z',
  versionEvaluada: 2,
  resultado: 'APROBADO_CON_CONDICION',
  anexoEsperado: 'ANEXO_13',
  cartaVigente: {
    numeroVersion: 1,
    anexoCodigo: 'ANEXO_13',
    subidoEn: '2026-11-21T10:00:00.000Z',
    claveArchivo: 'cartas/7/v1/clave.pdf',
  },
  puedeSubirCarta: true,
  estadoResultado: 'CONGELADO',
  resultadoCalculado: 'APROBADO_CON_CONDICION',
  resolucionAnterior: null,
  resueltoEnConvocatoria: null,
};

describe('mapConvocatoriasContexto', () => {
  it('copia la lista en el mismo orden y conserva los flags del backend', () => {
    const segunda: ConvocatoriaApi = { ...convocatoriaBase, convocatoriaId: 'otra', numeroConvocatoria: 'C-2025-09' };
    const resultado = mapConvocatoriasContexto([convocatoriaBase, segunda]);

    expect(resultado.map((c) => c.numeroConvocatoria)).toEqual(['C-2026-01', 'C-2025-09']);
    expect(resultado[0].puedeSubirCarta).toBeTrue();
    expect(resultado[0].cartaVigente?.claveArchivo).toBe('cartas/7/v1/clave.pdf');
  });

  it('sin carta vigente devuelve cartaVigente null', () => {
    const [c] = mapConvocatoriasContexto([{ ...convocatoriaBase, cartaVigente: null, anexoEsperado: null }]);
    expect(c.cartaVigente).toBeNull();
    expect(c.anexoEsperado).toBeNull();
  });

  it('motivo y observaciones solo existen si el backend los envía', () => {
    const sinCampos = mapConvocatoriasContexto([convocatoriaBase])[0];
    expect('motivo' in sinCampos).toBeFalse();
    expect('observaciones' in sinCampos).toBeFalse();

    const conCampos = mapConvocatoriasContexto([
      { ...convocatoriaBase, motivo: null, observaciones: 'Revisar anexo' },
    ])[0];
    expect(conCampos.motivo).toBeNull();
    expect(conCampos.observaciones).toBe('Revisar anexo');
  });

  it('no inventa valores: un flag ausente queda en false', () => {
    const raw = { ...convocatoriaBase } as Partial<ConvocatoriaApi>;
    delete raw.puedeSubirCarta;
    const [c] = mapConvocatoriasContexto([raw as ConvocatoriaApi]);
    expect(c.puedeSubirCarta).toBeFalse();
  });

  it('lista vacía devuelve lista vacía', () => {
    expect(mapConvocatoriasContexto([])).toEqual([]);
  });

  it('copia los cuatro estados del resultado tal como los entrega el backend', () => {
    const estados: EstadoResultado[] = ['PENDIENTE', 'CALCULADO', 'CONGELADO', 'RESUELTO_LEGACY'];
    const mapeados = mapConvocatoriasContexto(estados.map((estadoResultado) => ({ ...convocatoriaBase, estadoResultado })));
    expect(mapeados.map((c) => c.estadoResultado)).toEqual(estados);
  });

  it('sin resumenDictamenes no agrega la propiedad; con conteos los copia tal cual', () => {
    const [sin] = mapConvocatoriasContexto([convocatoriaBase]);
    expect('resumenDictamenes' in sin).toBeFalse();

    const conteos = { aprobado: 2, conCondicion: 1, noAprobado: 0, pendientes: 0 };
    const [con] = mapConvocatoriasContexto([{ ...convocatoriaBase, resumenDictamenes: conteos }]);
    expect(con.resumenDictamenes).toEqual(conteos);
  });

  it('resolucionAnterior conserva tipoResolucionId null y resueltoEnConvocatoria llega tal cual', () => {
    const [c] = mapConvocatoriasContexto([
      { ...convocatoriaBase, resolucionAnterior: { tipoResolucionId: null }, resueltoEnConvocatoria: 'C-2025-09' },
    ]);
    expect(c.resolucionAnterior).toEqual({ tipoResolucionId: null });
    expect(c.resueltoEnConvocatoria).toBe('C-2025-09');
  });
});

describe('desenvolver', () => {
  it('quita la envoltura data cuando existe', () => {
    expect(desenvolver<number[]>({ data: [1, 2] })).toEqual([1, 2]);
  });

  it('devuelve el cuerpo tal cual si no hay envoltura', () => {
    expect(desenvolver<number[]>([3])).toEqual([3]);
  });
});

// Los errores de la API (400, 403, 404, 409, 500 y 0) se prueban con el ErrorInterceptor real en
// resolucion-contexto.adapter.spec.ts. Aquí quedan los errores que no pasan por el interceptor.
describe('mensajeDeErrorResolucion', () => {
  const crudo = (status: number, body: unknown) => new HttpErrorResponse({ status, error: body });

  it('HttpErrorResponse sin procesar: 409 muestra body.error.message y 403 el mensaje de permiso', () => {
    expect(mensajeDeErrorResolucion(crudo(409, cuerpoErrorBackend(409, 'La convocatoria fue cancelada.')))).toBe(
      'La convocatoria fue cancelada.',
    );
    expect(mensajeDeErrorResolucion(crudo(403, cuerpoErrorBackend(403, 'Forbidden resource')))).toBe(
      MENSAJE_SIN_PERMISO,
    );
  });

  it('un 400 sin cuerpo legible, un 500 o un valor vacío caen al mensaje genérico', () => {
    expect(mensajeDeErrorResolucion(crudo(400, null))).toBe(MENSAJE_INESPERADO);
    expect(mensajeDeErrorResolucion(crudo(500, cuerpoErrorBackend(500, 'stack interno')))).toBe(MENSAJE_INESPERADO);
    expect(mensajeDeErrorResolucion(null)).toBe(MENSAJE_INESPERADO);
  });

  it('un fallo del PUT al almacenamiento muestra el mensaje de subida, sea cual sea su código', () => {
    for (const status of [0, 400, 403, 500]) {
      expect(mensajeDeErrorResolucion(new SubidaArchivoError(crudo(status, '<Error/>')))).toBe(
        MENSAJE_SUBIDA_ARCHIVO,
      );
    }
  });

  it('un fallo del registro con 409 antepone que el archivo se subió; con 500 no afirma nada', () => {
    expect(
      mensajeDeErrorResolucion(
        new RegistroCartaError(crudo(409, cuerpoErrorBackend(409, 'La convocatoria fue cancelada.'))),
      ),
    ).toBe(`${PREFIJO_REGISTRO_FALLIDO}La convocatoria fue cancelada.`);
    expect(
      mensajeDeErrorResolucion(new RegistroCartaError(crudo(500, cuerpoErrorBackend(500, 'stack interno')))),
    ).toBe(MENSAJE_REGISTRO_SIN_CONFIRMAR);
    expect(PREFIJO_REGISTRO_FALLIDO).toBe('El archivo se subió, pero la carta no se registró: ');
  });

  it('un error de validación de ayuda muestra su propio mensaje', () => {
    expect(mensajeDeErrorResolucion(new ValidacionResolucionError('Solo se admiten archivos PDF.'))).toBe(
      'Solo se admiten archivos PDF.',
    );
  });
});
