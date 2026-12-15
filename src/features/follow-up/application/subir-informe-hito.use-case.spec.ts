import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { IAgendaFollowUpPort, SolicitudSubidaInforme } from '../domain/ports/IAgendaFollowUpPort';
import {
  SubirInformeHitoUseCase,
  SubirInformeInput,
  TAMANO_MAXIMO_INFORME_BYTES,
  validarArchivoInforme,
} from './subir-informe-hito.use-case';

const solicitudFixture: SolicitudSubidaInforme = {
  uploadUrl: 'https://s3.example.com/presigned',
  claveArchivo: 'protocols/1/informe.pdf',
  tipoDocumento: 'INFORME_INICIO',
};

function makeFile(name: string, type: string, size = 1024): File {
  const blob = new Blob([new Uint8Array(size)], { type });
  return new File([blob], name, { type });
}

class MockPort extends IAgendaFollowUpPort {
  obtenerAgenda = jasmine.createSpy('obtenerAgenda');
  solicitarSubidaInforme = jasmine
    .createSpy('solicitarSubidaInforme')
    .and.returnValue(of(solicitudFixture));
  subirArchivo = jasmine
    .createSpy('subirArchivo')
    .and.returnValue(of({ progress: 100, success: true }));
  enviarInforme = jasmine.createSpy('enviarInforme').and.returnValue(of(undefined));
}

describe('validarArchivoInforme', () => {
  it('devuelve null para un PDF válido dentro del límite', () => {
    const pdf = makeFile('informe.pdf', 'application/pdf', 1024);
    expect(validarArchivoInforme(pdf)).toBeNull();
  });

  it('devuelve error para un archivo no-PDF (tipo MIME)', () => {
    const docx = makeFile('informe.docx', 'application/vnd.openxmlformats', 1024);
    expect(validarArchivoInforme(docx)).toContain('Solo se aceptan archivos PDF');
  });

  it('acepta archivo con extensión .pdf aunque el tipo MIME sea vacío', () => {
    const pdf = makeFile('informe.pdf', '', 1024);
    expect(validarArchivoInforme(pdf)).toBeNull();
  });

  it('devuelve error cuando el archivo supera 10 MB', () => {
    const grande = makeFile('grande.pdf', 'application/pdf', TAMANO_MAXIMO_INFORME_BYTES + 1);
    const error = validarArchivoInforme(grande);
    expect(error).toContain('10 MB');
  });
});

describe('SubirInformeHitoUseCase', () => {
  let useCase: SubirInformeHitoUseCase;
  let port: MockPort;

  const inputBase: SubirInformeInput = {
    protocolId: 'proto-1',
    hitoId: 'hito-1',
    estado: 'PENDIENTE',
    archivo: makeFile('informe.pdf', 'application/pdf'),
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        SubirInformeHitoUseCase,
        { provide: IAgendaFollowUpPort, useClass: MockPort },
      ],
    });
    useCase = TestBed.inject(SubirInformeHitoUseCase);
    port = TestBed.inject(IAgendaFollowUpPort) as unknown as MockPort;
  });

  it('flujo exitoso: emite completado y llama a enviarInforme tras el PUT', (done) => {
    port.subirArchivo.and.returnValue(
      of({ progress: 50, success: false }, { progress: 100, success: true }),
    );

    const eventos: string[] = [];
    useCase.execute(inputBase).subscribe({
      next: (ev) => eventos.push(ev.tipo),
      complete: () => {
        expect(eventos).toEqual(['progreso', 'completado']);
        expect(port.solicitarSubidaInforme).toHaveBeenCalledOnceWith('proto-1', 'hito-1');
        expect(port.subirArchivo).toHaveBeenCalledOnceWith(
          solicitudFixture.uploadUrl,
          inputBase.archivo,
        );
        expect(port.enviarInforme).toHaveBeenCalledOnceWith(
          'proto-1',
          'hito-1',
          solicitudFixture.claveArchivo,
        );
        done();
      },
    });
  });

  it('falla con estado PRESENTADO antes de llamar al backend', (done) => {
    const input: SubirInformeInput = { ...inputBase, estado: 'PRESENTADO' };
    useCase.execute(input).subscribe({
      next: () => fail('no debería emitir'),
      error: (err: Error) => {
        expect(err.message).toContain('no admite entrega');
        expect(port.solicitarSubidaInforme).not.toHaveBeenCalled();
        done();
      },
    });
  });

  it('falla con estado OBSERVADO si validarArchivoInforme rechaza el archivo', (done) => {
    const docx = makeFile('informe.docx', 'application/vnd.openxmlformats', 1024);
    const input: SubirInformeInput = { ...inputBase, estado: 'OBSERVADO', archivo: docx };
    useCase.execute(input).subscribe({
      next: () => fail('no debería emitir'),
      error: (err: Error) => {
        expect(err.message).toContain('Solo se aceptan archivos PDF');
        expect(port.solicitarSubidaInforme).not.toHaveBeenCalled();
        done();
      },
    });
  });

  it('error en upload-url no llama a enviarInforme', (done) => {
    port.solicitarSubidaInforme.and.returnValue(
      throwError(() => new Error('409 en revisión')),
    );

    useCase.execute(inputBase).subscribe({
      next: () => fail('no debería emitir'),
      error: () => {
        expect(port.enviarInforme).not.toHaveBeenCalled();
        done();
      },
    });
  });

  it('acepta estado OBSERVADO como subible', (done) => {
    const input: SubirInformeInput = { ...inputBase, estado: 'OBSERVADO' };

    useCase.execute(input).subscribe({
      complete: () => {
        expect(port.solicitarSubidaInforme).toHaveBeenCalled();
        done();
      },
    });
  });
});
