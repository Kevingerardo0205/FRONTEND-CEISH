import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { IResolucionContextoPort } from '@domain/ports/IResolucionContextoPort';
import {
  RegistroCartaError,
  SubidaArchivoError,
  ValidacionResolucionError,
} from '@domain/entities/resolucion-contexto.entity';
import {
  MENSAJE_SOLICITUDES_MINIMAS,
  SubirCartaEntrada,
  SubirCartaFirmadaUseCase,
  TAMANO_MAXIMO_CARTA_BYTES,
  validarArchivoCarta,
} from './subir-carta-firmada.use-case';

const CONV = '11111111-1111-4111-8111-111111111111';
const CP = '22222222-2222-4222-8222-222222222222';

function pdf(nombre = 'carta.pdf', tamano = 1024): File {
  const archivo = new File(['x'], nombre, { type: 'application/pdf' });
  Object.defineProperty(archivo, 'size', { value: tamano });
  return archivo;
}

function entrada(overrides: Partial<SubirCartaEntrada> = {}): SubirCartaEntrada {
  return {
    convocatoriaId: CONV,
    convocatoriaProtocoloId: CP,
    archivo: pdf(),
    hayCartaVigente: false,
    resultado: 'APROBADO_DEFINITIVO',
    ...overrides,
  };
}

describe('validarArchivoCarta', () => {
  it('acepta PDF de hasta 10 MB exactos', () => {
    expect(validarArchivoCarta(pdf('a.pdf', TAMANO_MAXIMO_CARTA_BYTES))).toBeNull();
  });

  it('rechaza lo que no es PDF', () => {
    const png = new File(['x'], 'firma.png', { type: 'image/png' });
    expect(validarArchivoCarta(png)).toBe('Solo se admiten archivos PDF.');
  });

  it('acepta un archivo sin tipo MIME si la extensión es .pdf', () => {
    const sinTipo = new File(['x'], 'carta.PDF', { type: '' });
    expect(validarArchivoCarta(sinTipo)).toBeNull();
  });

  it('rechaza más de 10 MB', () => {
    expect(validarArchivoCarta(pdf('grande.pdf', TAMANO_MAXIMO_CARTA_BYTES + 1))).toBe(
      'El archivo no puede superar 10 MB.',
    );
  });
});

describe('SubirCartaFirmadaUseCase', () => {
  let useCase: SubirCartaFirmadaUseCase;
  let port: jasmine.SpyObj<IResolucionContextoPort>;

  beforeEach(() => {
    port = jasmine.createSpyObj<IResolucionContextoPort>('IResolucionContextoPort', [
      'solicitarSubida',
      'subirArchivo',
      'registrarCarta',
    ]);
    port.solicitarSubida.and.returnValue(
      of({ uploadUrl: 'https://s3/x', claveArchivo: 'cartas/7/v1/x.pdf', anexoCodigo: 'ANEXO_13', numeroVersion: 1 }),
    );
    port.subirArchivo.and.returnValue(of(undefined));
    port.registrarCarta.and.returnValue(of(undefined));

    TestBed.configureTestingModule({ providers: [{ provide: IResolucionContextoPort, useValue: port }] });
    useCase = TestBed.inject(SubirCartaFirmadaUseCase);
  });

  it('ejecuta upload-url, PUT y registro, en ese orden, con la clave emitida', () => {
    const orden: string[] = [];
    port.solicitarSubida.and.callFake(() => {
      orden.push('upload-url');
      return of({ uploadUrl: 'https://s3/x', claveArchivo: 'cartas/7/v1/x.pdf', anexoCodigo: 'ANEXO_13', numeroVersion: 1 });
    });
    port.subirArchivo.and.callFake(() => {
      orden.push('put');
      return of(undefined);
    });
    port.registrarCarta.and.callFake(() => {
      orden.push('registro');
      return of(undefined);
    });

    useCase.execute(entrada()).subscribe();

    expect(orden).toEqual(['upload-url', 'put', 'registro']);
    expect(port.subirArchivo).toHaveBeenCalledWith('https://s3/x', jasmine.any(File));
    expect(port.registrarCarta).toHaveBeenCalledWith(CONV, CP, { claveArchivo: 'cartas/7/v1/x.pdf' });
  });

  it('no envía anexo: upload-url sin anexo y registro sin anexoCodigo ni motivo si no hay carta vigente', () => {
    useCase.execute(entrada()).subscribe();
    expect(port.solicitarSubida).toHaveBeenCalledWith(CONV, CP);
    const cuerpo = port.registrarCarta.calls.mostRecent().args[2];
    expect('anexoCodigo' in cuerpo).toBeFalse();
    expect('motivoReemplazo' in cuerpo).toBeFalse();
  });

  it('con carta vigente envía el motivo de reemplazo y sigue sin anexoCodigo', () => {
    useCase.execute(entrada({ hayCartaVigente: true, motivoReemplazo: '  Firma nueva  ' })).subscribe();
    expect(port.registrarCarta).toHaveBeenCalledWith(CONV, CP, {
      claveArchivo: 'cartas/7/v1/x.pdf',
      motivoReemplazo: 'Firma nueva',
    });
  });

  it('con carta vigente y sin motivo no llama a nada', () => {
    let error: unknown;
    useCase.execute(entrada({ hayCartaVigente: true, motivoReemplazo: '   ' })).subscribe({ error: (e) => (error = e) });
    expect(error).toEqual(jasmine.any(ValidacionResolucionError));
    expect(port.solicitarSubida).not.toHaveBeenCalled();
    expect(port.subirArchivo).not.toHaveBeenCalled();
    expect(port.registrarCarta).not.toHaveBeenCalled();
  });

  it('no-PDF corta antes de cualquier llamada', () => {
    let mensaje = '';
    useCase
      .execute(entrada({ archivo: new File(['x'], 'a.docx', { type: 'application/msword' }) }))
      .subscribe({ error: (e: Error) => (mensaje = e.message) });
    expect(mensaje).toBe('Solo se admiten archivos PDF.');
    expect(port.solicitarSubida).not.toHaveBeenCalled();
  });

  it('más de 10 MB corta antes de cualquier llamada', () => {
    let mensaje = '';
    useCase
      .execute(entrada({ archivo: pdf('grande.pdf', TAMANO_MAXIMO_CARTA_BYTES + 1) }))
      .subscribe({ error: (e: Error) => (mensaje = e.message) });
    expect(mensaje).toBe('El archivo no puede superar 10 MB.');
    expect(port.solicitarSubida).not.toHaveBeenCalled();
  });

  it('si upload-url falla no hace el PUT ni el registro', () => {
    port.solicitarSubida.and.returnValue(throwError(() => ({ status: 409 })));
    let error: unknown;
    useCase.execute(entrada()).subscribe({ error: (e) => (error = e) });
    expect(error).toEqual({ status: 409 });
    expect(port.subirArchivo).not.toHaveBeenCalled();
    expect(port.registrarCarta).not.toHaveBeenCalled();
  });

  it('si el PUT falla no registra la carta y lo marca como fallo de subida, con su causa', () => {
    const causa = new HttpErrorResponse({ status: 403 });
    port.subirArchivo.and.returnValue(throwError(() => causa));
    let error: unknown;
    useCase.execute(entrada()).subscribe({ error: (e) => (error = e) });
    expect(error).toEqual(jasmine.any(SubidaArchivoError));
    expect((error as SubidaArchivoError).causa).toBe(causa);
    expect(port.registrarCarta).not.toHaveBeenCalled();
  });

  it('si el registro falla lo marca como fallo de registro, con su causa, distinto del fallo de subida', () => {
    const causa = Object.assign(new Error('La convocatoria fue cancelada.'), { status: 409 });
    port.registrarCarta.and.returnValue(throwError(() => causa));
    let error: unknown;
    useCase.execute(entrada()).subscribe({ error: (e) => (error = e) });
    expect(error).toEqual(jasmine.any(RegistroCartaError));
    expect(error).not.toEqual(jasmine.any(SubidaArchivoError));
    expect((error as RegistroCartaError).causa).toBe(causa);
  });

  it('un reintento tras el fallo del registro repite los tres pasos', () => {
    port.registrarCarta.and.returnValues(throwError(() => ({ status: 500 })), of(undefined));
    const subida = useCase.execute(entrada());
    subida.subscribe({ error: () => undefined });
    subida.subscribe();
    expect(port.solicitarSubida).toHaveBeenCalledTimes(2);
    expect(port.subirArchivo).toHaveBeenCalledTimes(2);
    expect(port.registrarCarta).toHaveBeenCalledTimes(2);
  });

  it('con condición y sin solicitudes no llama a nada', () => {
    for (const solicitudes of [undefined, []]) {
      let error: unknown;
      useCase
        .execute(entrada({ resultado: 'APROBADO_CON_CONDICION', solicitudes }))
        .subscribe({ error: (e) => (error = e) });
      expect(error).toEqual(jasmine.any(ValidacionResolucionError));
      expect((error as Error).message).toBe(MENSAJE_SOLICITUDES_MINIMAS);
    }
    expect(port.solicitarSubida).not.toHaveBeenCalled();
    expect(port.subirArchivo).not.toHaveBeenCalled();
    expect(port.registrarCarta).not.toHaveBeenCalled();
  });

  it('con condición envía el cuerpo exacto: cada id en la clave de su tipo y ninguna otra', () => {
    useCase
      .execute(
        entrada({
          resultado: 'APROBADO_CON_CONDICION',
          solicitudes: [
            { tipo: 'CORREGIR', id: 11 },
            { tipo: 'AGREGAR', id: 4 },
          ],
        }),
      )
      .subscribe();
    const cuerpo = port.registrarCarta.calls.mostRecent().args[2];
    // JSON: es lo que viaja. Una clave sobrante con undefined o null también se detecta con toEqual.
    expect(JSON.parse(JSON.stringify(cuerpo))).toEqual({
      claveArchivo: 'cartas/7/v1/x.pdf',
      solicitudes: [
        { tipo: 'CORREGIR', requisitoId: 11 },
        { tipo: 'AGREGAR', tipoDocumentoId: 4 },
      ],
    });
    expect(Object.keys(cuerpo.solicitudes![0])).toEqual(['tipo', 'requisitoId']);
    expect(Object.keys(cuerpo.solicitudes![1])).toEqual(['tipo', 'tipoDocumentoId']);
  });

  it('con otro resultado no envía la clave solicitudes, aunque haya marcas', () => {
    for (const resultado of ['APROBADO_DEFINITIVO', 'NO_APROBADO', null] as const) {
      useCase.execute(entrada({ resultado, solicitudes: [{ tipo: 'CORREGIR', id: 11 }] })).subscribe();
      expect('solicitudes' in port.registrarCarta.calls.mostRecent().args[2]).toBeFalse();
    }
    expect(port.registrarCarta).toHaveBeenCalledTimes(3);
  });

  // TSK-016-SG03c — duración del proyecto y frecuencia manual opcional
  it('SG01b-UC-01: APROBADO_DEFINITIVO con projectDurationMonths y followUpPeriodDays envía ambos campos', () => {
    useCase
      .execute(entrada({ resultado: 'APROBADO_DEFINITIVO', projectDurationMonths: 14, followUpPeriodDays: 180 }))
      .subscribe();
    const cuerpo = port.registrarCarta.calls.mostRecent().args[2];
    expect(cuerpo['projectDurationMonths']).toBe(14);
    expect(cuerpo['followUpPeriodDays']).toBe(180);
  });

  it('SG01b-UC-02: APROBADO_DEFINITIVO sin followUpPeriodDays envía projectDurationMonths y NO envía followUpPeriodDays', () => {
    useCase
      .execute(entrada({ resultado: 'APROBADO_DEFINITIVO', projectDurationMonths: 8, followUpPeriodDays: null }))
      .subscribe();
    const cuerpo = port.registrarCarta.calls.mostRecent().args[2];
    expect(cuerpo['projectDurationMonths']).toBe(8);
    expect('followUpPeriodDays' in cuerpo).toBeFalse();
  });

  it('SG01b-UC-03: NO_APROBADO NO envía projectDurationMonths ni followUpPeriodDays aunque vengan en la entrada', () => {
    useCase
      .execute(entrada({ resultado: 'NO_APROBADO', projectDurationMonths: 12, followUpPeriodDays: 90 }))
      .subscribe();
    const cuerpo = port.registrarCarta.calls.mostRecent().args[2];
    expect('projectDurationMonths' in cuerpo).toBeFalse();
    expect('followUpPeriodDays' in cuerpo).toBeFalse();
  });
});
