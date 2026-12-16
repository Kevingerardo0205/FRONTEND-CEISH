import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { of } from 'rxjs';
import { environment } from 'src/environments/environment';
import { ApiClientService } from '@infrastructure/api/api-client.service';
import { S3StorageService } from '@infrastructure/services/s3-storage.service';
import { IRevisionInformePort } from '../domain/revision-informe.port';
import { AsignacionInformeSeguimiento } from '../domain/asignacion-informe.entity';
import { FILA_ENTREGADA_DTO, FILA_PENDIENTE_DTO } from '../testing/asignacion-informe.fixtures';
import { RevisionInformeHttpAdapter } from './revision-informe-http.adapter';

const BASE = environment.apiUrl;

describe('RevisionInformeHttpAdapter (F12)', () => {
  let adapter: IRevisionInformePort;
  let http: HttpTestingController;
  let s3: jasmine.SpyObj<S3StorageService>;

  beforeEach(() => {
    s3 = jasmine.createSpyObj<S3StorageService>('S3StorageService', ['uploadFileToS3']);
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        ApiClientService,
        { provide: S3StorageService, useValue: s3 },
        { provide: IRevisionInformePort, useClass: RevisionInformeHttpAdapter },
      ],
    });
    adapter = TestBed.inject(IRevisionInformePort);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('listarAsignaciones: GET my-follow-up-assignments, desenvuelve data y trae rutaInformeInvestigador (SG08f)', () => {
    let filas: AsignacionInformeSeguimiento[] = [];
    adapter.listarAsignaciones().subscribe((r) => (filas = r));

    const req = http.expectOne(`${BASE}/evaluations/my-follow-up-assignments`);
    expect(req.request.method).toBe('GET');
    req.flush({ statusCode: 200, message: 'OK', data: [FILA_PENDIENTE_DTO, FILA_ENTREGADA_DTO] });

    expect(filas.length).toBe(2);
    expect(filas[0].rutaInformeInvestigador).toBe(FILA_PENDIENTE_DTO.rutaInformeInvestigador);
    expect(filas[0].rutaInformePdf).toBeNull();
    expect(filas[1].rutaInformePdf).toBe(FILA_ENTREGADA_DTO.rutaInformePdf);
    expect(filas[1].entregado).toBeTrue();
  });

  it('listarAsignaciones: respuesta sin rutaInformeInvestigador → error de contrato', () => {
    const { rutaInformeInvestigador: _omitida, ...sinRuta } = FILA_PENDIENTE_DTO;
    let error: unknown = null;
    adapter.listarAsignaciones().subscribe({ error: (e) => (error = e) });

    http.expectOne(`${BASE}/evaluations/my-follow-up-assignments`).flush({ data: [sinRuta] });

    expect(error).toEqual(jasmine.any(Error));
    expect((error as Error).message).toContain('rutaInformeInvestigador');
  });

  it('solicitarSubida: POST upload-url sin cuerpo útil ({}) y desenvuelve { uploadUrl, claveArchivo }', () => {
    let res: unknown = null;
    adapter.solicitarSubida(11).subscribe((r) => (res = r));

    const req = http.expectOne(`${BASE}/evaluations/follow-up-assignments/11/upload-url`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({});
    req.flush({
      data: { uploadUrl: 'https://s3.example.com/put', claveArchivo: 'protocols/42/follow-up/7/reviews/11.pdf' },
    });

    expect(res).toEqual({
      uploadUrl: 'https://s3.example.com/put',
      claveArchivo: 'protocols/42/follow-up/7/reviews/11.pdf',
    });
  });

  it('subirArchivo delega en S3StorageService.uploadFileToS3', () => {
    const archivo = new File(['%PDF-'], 'anexo19.pdf', { type: 'application/pdf' });
    s3.uploadFileToS3.and.returnValue(of({ progress: 100, success: true }));
    adapter.subirArchivo('https://s3.example.com/put', archivo).subscribe();
    expect(s3.uploadFileToS3).toHaveBeenCalledOnceWith('https://s3.example.com/put', archivo);
  });

  it('entregarRevision: POST submit con claveArchivo, recomendacion y observaciones', () => {
    let completo = false;
    adapter
      .entregarRevision(11, {
        claveArchivo: 'protocols/42/follow-up/7/reviews/11.pdf',
        recomendacion: 'OBSERVADO',
        observaciones: 'Falta el cronograma.',
      })
      .subscribe({ complete: () => (completo = true) });

    const req = http.expectOne(`${BASE}/evaluations/follow-up-assignments/11/submit`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({
      claveArchivo: 'protocols/42/follow-up/7/reviews/11.pdf',
      recomendacion: 'OBSERVADO',
      observaciones: 'Falta el cronograma.',
    });
    req.flush({ data: { id: 11, estado: 'COMPLETED' } }, { status: 201, statusText: 'Created' });
    expect(completo).toBeTrue();
  });

  it('urlDescarga: POST /storage/download-url con { key } y devuelve downloadUrl', () => {
    let res: unknown = null;
    adapter.urlDescarga(FILA_PENDIENTE_DTO.rutaInformeInvestigador).subscribe((r) => (res = r));

    const req = http.expectOne(`${BASE}/storage/download-url`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ key: FILA_PENDIENTE_DTO.rutaInformeInvestigador });
    req.flush({ data: { downloadUrl: 'https://s3.example.com/get' } });

    expect(res).toEqual({ downloadUrl: 'https://s3.example.com/get' });
  });
});
