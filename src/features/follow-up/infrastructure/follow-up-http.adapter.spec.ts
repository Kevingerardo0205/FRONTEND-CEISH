import { TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideHttpClient } from '@angular/common/http';
import { environment } from 'src/environments/environment';
import { ApiClientService } from '@infrastructure/api/api-client.service';
import { S3StorageService } from '@infrastructure/services/s3-storage.service';
import { ENDPOINTS } from '@infrastructure/api/endpoints.constant';
import { IAgendaFollowUpPort } from '../domain/ports/IAgendaFollowUpPort';
import { FollowUpHttpAdapter } from './follow-up-http.adapter';
import { of } from 'rxjs';

const BASE = environment.apiUrl;

const agendaDto = {
  protocolId: 'proto-1',
  codigoCeish: 'CEISH-2026-001',
  titulo: 'Estudio A',
  fechaAprobacion: '2025-12-01',
  fechaVencimientoAprobacion: '2027-12-01',
  periodoSeguimientoDias: 90,
  hitos: [],
};

describe('FollowUpHttpAdapter', () => {
  let adapter: FollowUpHttpAdapter;
  let httpMock: HttpTestingController;
  let s3Spy: jasmine.SpyObj<S3StorageService>;

  beforeEach(() => {
    s3Spy = jasmine.createSpyObj<S3StorageService>('S3StorageService', ['uploadFileToS3']);

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        ApiClientService,
        { provide: S3StorageService, useValue: s3Spy },
        { provide: IAgendaFollowUpPort, useClass: FollowUpHttpAdapter },
      ],
    });

    adapter = TestBed.inject(IAgendaFollowUpPort) as FollowUpHttpAdapter;
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('obtenerAgenda hace GET al endpoint correcto y mapea la respuesta', (done) => {
    adapter.obtenerAgenda('proto-1').subscribe((agenda) => {
      expect(agenda.protocolId).toBe('proto-1');
      expect(agenda.hitos.length).toBe(0);
      done();
    });

    const req = httpMock.expectOne(`${BASE}${ENDPOINTS.FOLLOW_UP.SCHEDULE('proto-1')}`);
    expect(req.request.method).toBe('GET');
    req.flush({ data: agendaDto });
  });

  it('solicitarSubidaInforme hace POST al endpoint correcto', (done) => {
    const responseDto = {
      uploadUrl: 'https://s3.example.com/presigned',
      claveArchivo: 'protocols/1/informe.pdf',
      tipoDocumento: 'INFORME_INICIO',
    };

    adapter.solicitarSubidaInforme('proto-1', 'hito-1').subscribe((solicitud) => {
      expect(solicitud.uploadUrl).toBe(responseDto.uploadUrl);
      expect(solicitud.claveArchivo).toBe(responseDto.claveArchivo);
      done();
    });

    const req = httpMock.expectOne(
      `${BASE}${ENDPOINTS.FOLLOW_UP.UPLOAD_URL('proto-1', 'hito-1')}`,
    );
    expect(req.request.method).toBe('POST');
    req.flush({ data: responseDto });
  });

  it('subirArchivo delega en S3StorageService.uploadFileToS3', () => {
    const file = new File([''], 'informe.pdf', { type: 'application/pdf' });
    s3Spy.uploadFileToS3.and.returnValue(of({ progress: 100, success: true }));

    adapter.subirArchivo('https://s3.example.com', file).subscribe();

    expect(s3Spy.uploadFileToS3).toHaveBeenCalledOnceWith('https://s3.example.com', file);
  });

  it('enviarInforme hace POST al endpoint correcto con claveArchivo', (done) => {
    adapter.enviarInforme('proto-1', 'hito-1', 'protocols/1/informe.pdf').subscribe(() => {
      done();
    });

    const req = httpMock.expectOne(
      `${BASE}${ENDPOINTS.FOLLOW_UP.SUBMIT('proto-1', 'hito-1')}`,
    );
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ claveArchivo: 'protocols/1/informe.pdf' });
    req.flush(null, { status: 201, statusText: 'Created' });
  });
});
