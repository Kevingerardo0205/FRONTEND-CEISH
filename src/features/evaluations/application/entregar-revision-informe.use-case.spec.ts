import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { TAMANO_MAXIMO_INFORME_BYTES } from '@shared/utils/archivo-informe.util';
import { IRevisionInformePort } from '../domain/revision-informe.port';
import { MENSAJE_OBSERVACIONES_OBLIGATORIAS } from '../domain/revision-informe.vo';
import {
  EntregarRevisionInformeUseCase,
  EntregarRevisionInput,
  EventoEntrega,
  MENSAJE_ARCHIVO_OBLIGATORIO,
  MENSAJE_RECOMENDACION_OBLIGATORIA,
} from './entregar-revision-informe.use-case';

function pdf(size = 1024): File {
  return new File([new Uint8Array(size)], 'anexo19.pdf', { type: 'application/pdf' });
}

class PortFalso extends IRevisionInformePort {
  listarAsignaciones = jasmine.createSpy('listarAsignaciones');
  solicitarSubida = jasmine
    .createSpy('solicitarSubida')
    .and.returnValue(
      of({ uploadUrl: 'https://s3.example.com/put', claveArchivo: 'protocols/42/follow-up/7/reviews/11.pdf' }),
    );
  subirArchivo = jasmine
    .createSpy('subirArchivo')
    .and.returnValue(of({ progress: 40, success: false }, { progress: 100, success: true }));
  entregarRevision = jasmine.createSpy('entregarRevision').and.returnValue(of(undefined));
  urlDescarga = jasmine.createSpy('urlDescarga');
}

describe('EntregarRevisionInformeUseCase (F12 D6)', () => {
  let useCase: EntregarRevisionInformeUseCase;
  let port: PortFalso;

  const base: EntregarRevisionInput = {
    asignacionId: 11,
    recomendacion: 'APROBADO',
    observaciones: '',
    archivo: pdf(),
  };

  function errorDe(input: EntregarRevisionInput): string {
    let mensaje = '';
    useCase.execute(input).subscribe({ error: (e: Error) => (mensaje = e.message) });
    return mensaje;
  }

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [EntregarRevisionInformeUseCase, { provide: IRevisionInformePort, useClass: PortFalso }],
    });
    useCase = TestBed.inject(EntregarRevisionInformeUseCase);
    port = TestBed.inject(IRevisionInformePort) as unknown as PortFalso;
  });

  it('flujo completo: upload-url → PUT → submit, emite progreso y completado', () => {
    const eventos: EventoEntrega[] = [];
    useCase
      .execute({ ...base, recomendacion: 'OBSERVADO', observaciones: '  Falta el cronograma.  ' })
      .subscribe((e) => eventos.push(e));

    expect(eventos).toEqual([{ tipo: 'progreso', porcentaje: 40 }, { tipo: 'completado' }]);
    expect(port.solicitarSubida).toHaveBeenCalledOnceWith(11);
    expect(port.entregarRevision).toHaveBeenCalledOnceWith(11, {
      claveArchivo: 'protocols/42/follow-up/7/reviews/11.pdf',
      recomendacion: 'OBSERVADO',
      observaciones: 'Falta el cronograma.',
    });
  });

  it('APROBADO sin observaciones: no envía el campo observaciones', () => {
    useCase.execute(base).subscribe();
    expect(port.entregarRevision).toHaveBeenCalledOnceWith(11, {
      claveArchivo: 'protocols/42/follow-up/7/reviews/11.pdf',
      recomendacion: 'APROBADO',
    });
  });

  it('OBSERVADO sin observaciones: error y ninguna petición', () => {
    expect(errorDe({ ...base, recomendacion: 'OBSERVADO', observaciones: '   ' })).toBe(
      MENSAJE_OBSERVACIONES_OBLIGATORIAS,
    );
    expect(port.solicitarSubida).not.toHaveBeenCalled();
  });

  it('CIERRE_DEFINITIVO sin observaciones: error y ninguna petición', () => {
    expect(errorDe({ ...base, recomendacion: 'CIERRE_DEFINITIVO' })).toBe(
      MENSAJE_OBSERVACIONES_OBLIGATORIAS,
    );
    expect(port.solicitarSubida).not.toHaveBeenCalled();
  });

  it('sin recomendación: error y ninguna petición', () => {
    expect(errorDe({ ...base, recomendacion: null })).toBe(MENSAJE_RECOMENDACION_OBLIGATORIA);
    expect(port.solicitarSubida).not.toHaveBeenCalled();
  });

  it('sin archivo: error y ninguna petición', () => {
    expect(errorDe({ ...base, archivo: null })).toBe(MENSAJE_ARCHIVO_OBLIGATORIO);
    expect(port.solicitarSubida).not.toHaveBeenCalled();
  });

  it('PDF de más de 10 MB: error y ninguna petición', () => {
    expect(errorDe({ ...base, archivo: pdf(TAMANO_MAXIMO_INFORME_BYTES + 1) })).toContain('10 MB');
    expect(port.solicitarSubida).not.toHaveBeenCalled();
  });

  it('archivo que no es PDF: error y ninguna petición', () => {
    const docx = new File(['x'], 'anexo19.docx', { type: 'application/msword' });
    expect(errorDe({ ...base, archivo: docx })).toContain('Solo se aceptan archivos PDF');
    expect(port.solicitarSubida).not.toHaveBeenCalled();
  });

  it('error en upload-url (409): no sube ni entrega', () => {
    port.solicitarSubida.and.returnValue(
      throwError(() => new Error('La revisión de este informe ya fue entregada.')),
    );
    expect(errorDe(base)).toBe('La revisión de este informe ya fue entregada.');
    expect(port.subirArchivo).not.toHaveBeenCalled();
    expect(port.entregarRevision).not.toHaveBeenCalled();
  });
});
