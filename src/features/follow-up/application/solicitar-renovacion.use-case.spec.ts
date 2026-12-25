import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { IRenewalRequestPort } from '@domain/ports/IRenewalRequestPort';
import { RENEWAL_UUID, SolicitarRenovacionUseCase } from './solicitar-renovacion.use-case';

const UUID = '11111111-2222-4333-8444-555555555555';
const CLAVE = `protocols/42/renewal/${UUID}.pdf`;

function makeFile(name: string, type: string, size = 1024): File {
  return new File([new Blob([new Uint8Array(size)], { type })], name, { type });
}

class MockPort extends IRenewalRequestPort {
  obtener = jasmine.createSpy('obtener');
  solicitarSubida = jasmine
    .createSpy('solicitarSubida')
    .and.callFake((clave: string) => of({ uploadUrl: 'https://r2.test/put', clave }));
  subirArchivo = jasmine.createSpy('subirArchivo').and.returnValue(of({ progress: 100, success: true }));
  registrar = jasmine.createSpy('registrar').and.returnValue(of(undefined));
}

describe('SolicitarRenovacionUseCase (F07-T01, spec-ui D7)', () => {
  let useCase: SolicitarRenovacionUseCase;
  let port: MockPort;
  const pdf = makeFile('anexo25.pdf', 'application/pdf');

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        SolicitarRenovacionUseCase,
        { provide: IRenewalRequestPort, useClass: MockPort },
        { provide: RENEWAL_UUID, useValue: () => UUID },
      ],
    });
    useCase = TestBed.inject(SolicitarRenovacionUseCase);
    port = TestBed.inject(IRenewalRequestPort) as unknown as MockPort;
  });

  it('pide la URL con la clave protocols/{id}/renewal/{uuid}.pdf, sube y registra con esa misma clave', (done) => {
    port.subirArchivo.and.returnValue(of({ progress: 40, success: false }, { progress: 100, success: true }));
    const eventos: string[] = [];
    useCase.execute('42', pdf).subscribe({
      next: (ev) => eventos.push(ev.tipo === 'progreso' ? `progreso:${ev.porcentaje}` : ev.tipo),
      complete: () => {
        expect(port.solicitarSubida).toHaveBeenCalledOnceWith(CLAVE);
        expect(port.subirArchivo).toHaveBeenCalledOnceWith('https://r2.test/put', pdf);
        expect(port.registrar).toHaveBeenCalledOnceWith('42', CLAVE);
        expect(eventos).toEqual(['progreso:40', 'completado']);
        done();
      },
    });
  });

  it('registra con la clave que devuelve el almacenamiento, no con otra', (done) => {
    port.solicitarSubida.and.returnValue(of({ uploadUrl: 'https://r2.test/put', clave: CLAVE }));
    useCase.execute('42', pdf).subscribe({
      complete: () => {
        expect(port.registrar.calls.mostRecent().args).toEqual(['42', CLAVE]);
        done();
      },
    });
  });

  it('un archivo que no es PDF falla sin llamar al backend', (done) => {
    useCase.execute('42', makeFile('anexo.docx', 'application/msword')).subscribe({
      error: (err: Error) => {
        expect(err.message).toBeTruthy();
        expect(port.solicitarSubida).not.toHaveBeenCalled();
        expect(port.registrar).not.toHaveBeenCalled();
        done();
      },
    });
  });

  it('un PDF de más de 10 MB falla sin llamar al backend', (done) => {
    useCase.execute('42', makeFile('grande.pdf', 'application/pdf', 10 * 1024 * 1024 + 1)).subscribe({
      error: () => {
        expect(port.solicitarSubida).not.toHaveBeenCalled();
        done();
      },
    });
  });

  it('si falla la subida no registra la solicitud', (done) => {
    port.subirArchivo.and.returnValue(throwError(() => new Error('PUT falló')));
    useCase.execute('42', pdf).subscribe({
      error: () => {
        expect(port.registrar).not.toHaveBeenCalled();
        done();
      },
    });
  });

  it('el error del POST (409) llega al suscriptor', (done) => {
    port.registrar.and.returnValue(throwError(() => ({ status: 409, message: 'Fuera de ventana.' })));
    useCase.execute('42', pdf).subscribe({
      error: (err: { status: number }) => {
        expect(err.status).toBe(409);
        done();
      },
    });
  });
});
