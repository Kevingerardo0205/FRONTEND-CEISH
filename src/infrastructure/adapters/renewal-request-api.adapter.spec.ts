import { TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideHttpClient } from '@angular/common/http';
import { of } from 'rxjs';
import { environment } from 'src/environments/environment';
import { ApiClientService } from '@infrastructure/api/api-client.service';
import { S3StorageService } from '@infrastructure/services/s3-storage.service';
import { IRenewalRequestPort } from '@domain/ports/IRenewalRequestPort';
import { RenewalRequestApiAdapter } from './renewal-request-api.adapter';

const BASE = environment.apiUrl;

describe('RenewalRequestApiAdapter (F07-T01)', () => {
  let adapter: IRenewalRequestPort;
  let httpMock: HttpTestingController;
  let s3: jasmine.SpyObj<S3StorageService>;

  beforeEach(() => {
    s3 = jasmine.createSpyObj<S3StorageService>('S3StorageService', ['getUploadUrl', 'uploadFileToS3']);
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        ApiClientService,
        { provide: S3StorageService, useValue: s3 },
        { provide: IRenewalRequestPort, useClass: RenewalRequestApiAdapter },
      ],
    });
    adapter = TestBed.inject(IRenewalRequestPort);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('obtener() hace GET a /follow-up/protocols/:id/renewal-request y lee { solicitud: null }', (done) => {
    adapter.obtener('42').subscribe((s) => {
      expect(s).toBeNull();
      done();
    });
    const req = httpMock.expectOne(`${BASE}/follow-up/protocols/42/renewal-request`);
    expect(req.request.method).toBe('GET');
    req.flush({ statusCode: 200, message: 'OK', data: { solicitud: null } });
  });

  it('registrar() hace POST con el cuerpo exacto { archivoClave }, sin otras propiedades', (done) => {
    const clave = 'protocols/42/renewal/11111111-2222-4333-8444-555555555555.pdf';
    adapter.registrar('42', clave).subscribe(() => done());
    const req = httpMock.expectOne(`${BASE}/follow-up/protocols/42/renewal-request`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ archivoClave: clave });
    req.flush({ statusCode: 201, message: 'OK', data: { id: 1 } });
  });

  it('solicitarSubida() pide la URL firmada con la clave y application/pdf', (done) => {
    const clave = 'protocols/42/renewal/x.pdf';
    s3.getUploadUrl.and.returnValue(of({ uploadUrl: 'https://r2.test/put', key: clave }));
    adapter.solicitarSubida(clave).subscribe((subida) => {
      expect(s3.getUploadUrl).toHaveBeenCalledOnceWith(clave, 'application/pdf');
      expect(subida).toEqual({ uploadUrl: 'https://r2.test/put', clave });
      done();
    });
  });

  it('subirArchivo() delega en S3StorageService.uploadFileToS3', (done) => {
    const file = new File(['x'], 'a.pdf', { type: 'application/pdf' });
    s3.uploadFileToS3.and.returnValue(of({ progress: 100, success: true }));
    adapter.subirArchivo('https://r2.test/put', file).subscribe((ev) => {
      expect(s3.uploadFileToS3).toHaveBeenCalledOnceWith('https://r2.test/put', file);
      expect(ev.success).toBeTrue();
      done();
    });
  });
});
