import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import {
  CreatedMeeting,
  MeetingApiError,
  MeetingContractError,
} from '@domain/entities/meeting.entity';
import { MeetingApiAdapter, normalizeMeetingError } from './meeting-api.adapter';

const MEETING = {
  id: '6f1c2a10-1b2c-4d3e-8f90-0a1b2c3d4e5f',
  meetingNumber: 'CEISH-ORD-003-2026',
  academicYear: 2026,
  sessionType: 'ORDINARIA',
  meetingDate: '2026-11-04T14:00:00.000Z',
  evalSubmissionDeadline: null,
  status: 'PROGRAMADA',
  place: null,
  agendaPdfUrl: '/api/evaluations/meetings/6f1c2a10-1b2c-4d3e-8f90-0a1b2c3d4e5f/pdf',
  protocolCount: 1,
  informesCount: 0,
};

describe('MeetingApiAdapter', () => {
  let adapter: MeetingApiAdapter;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    adapter = TestBed.inject(MeetingApiAdapter);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('list() envía page/limit/status como query params y desenvuelve data/meta', () => {
    let result: unknown;
    adapter.list({ page: 2, limit: 20, status: 'PROGRAMADA' }).subscribe((r) => (result = r));

    const req = httpMock.expectOne((r) => r.url === '/api/evaluations/meetings');
    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('page')).toBe('2');
    expect(req.request.params.get('limit')).toBe('20');
    expect(req.request.params.get('status')).toBe('PROGRAMADA');
    expect(req.request.params.keys().length).toBe(3);
    req.flush({
      statusCode: 200,
      message: 'OK',
      data: [MEETING],
      meta: { total: 21, page: 2, limit: 20 },
    });

    expect(result).toEqual({
      items: [{ ...MEETING, sessionType: 'ORDINARIA' }],
      meta: { total: 21, page: 2, limit: 20 },
    });
  });

  it('list() sin parámetros no envía query params', () => {
    adapter.list().subscribe();
    const req = httpMock.expectOne('/api/evaluations/meetings');
    expect(req.request.params.keys()).toEqual([]);
    req.flush({ statusCode: 200, message: 'OK', data: [], meta: { total: 0, page: 1, limit: 10 } });
  });

  it('getById() usa el uuid string en la URL y mapea el detalle', () => {
    let protocolsLength = -1;
    adapter.getById(MEETING.id).subscribe((d) => (protocolsLength = d.protocols.length));

    const req = httpMock.expectOne(`/api/evaluations/meetings/${MEETING.id}`);
    expect(req.request.method).toBe('GET');
    req.flush({
      statusCode: 200,
      message: 'OK',
      data: {
        ...MEETING,
        protocols: [
          {
            order: 1,
            protocolId: null,
            versionId: 42,
            versionNumber: 1,
            ceishCode: 'CEISH-2026-015',
            title: 'Estudio A',
            studyType: null,
            investigatorName: null,
            normativeDeadline: null,
            itemTipo: 'PROTOCOLO',
            informeEntregadoId: null,
            tipoHito: null,
            numeroSecuencia: null,
            tipoPuntoAgenda: null,
          },
        ],
      },
    });
    expect(protocolsLength).toBe(1);
  });

  it('getPendingProtocols() llama a /meetings/pending-protocols', () => {
    let versionIds: number[] = [];
    adapter.getPendingProtocols().subscribe((list) => (versionIds = list.map((p) => p.versionId)));

    const req = httpMock.expectOne('/api/evaluations/meetings/pending-protocols');
    req.flush({
      statusCode: 200,
      message: 'OK',
      data: [
        {
          protocolId: 'c0ffee00-0000-4000-8000-000000000015',
          versionId: 87,
          versionNumber: 3,
          ceishCode: 'CEISH-2026-021',
          title: 'Estudio B',
          studyType: 'EXPERIMENTAL',
          investigatorName: 'Luis Andrade',
          receptionDate: '2026-10-01T00:00:00.000Z',
          deadline: null,
        },
      ],
    });
    expect(versionIds).toEqual([87]);
  });

  it('getPendingFollowUpReports() llama a /meetings/pending-follow-up-reports', () => {
    let ids: number[] = [];
    adapter
      .getPendingFollowUpReports()
      .subscribe((list) => (ids = list.map((r) => r.informeEntregadoId)));

    const req = httpMock.expectOne('/api/evaluations/meetings/pending-follow-up-reports');
    expect(req.request.method).toBe('GET');
    expect(req.request.params.keys()).toEqual([]);
    req.flush({
      statusCode: 200,
      message: 'OK',
      data: [
        {
          informeEntregadoId: 7,
          ceishCode: 'CEISH-2026-042',
          title: 'Estudio C',
          tipoHito: 'INFORME_AVANCE',
          numeroSecuencia: 2,
          fechaEntrega: '2026-12-10T00:00:00.000Z',
          investigatorName: null,
        },
      ],
    });
    expect(ids).toEqual([7]);
  });

  it('getPendingRenewalRequests() llama a /meetings/pending-renewal-requests (F04-T04)', () => {
    let ids: number[] = [];
    adapter
      .getPendingRenewalRequests()
      .subscribe((l) => (ids = l.map((s) => s.solicitudRenovacionId)));
    const req = httpMock.expectOne('/api/evaluations/meetings/pending-renewal-requests');
    expect(req.request.method).toBe('GET');
    req.flush({
      statusCode: 200,
      message: 'OK',
      data: [
        {
          solicitudRenovacionId: 9,
          protocolId: 61,
          ceishCode: 'CEISH-2026-061',
          title: 'Estudio E',
          investigatorName: null,
          estado: 'SOLICITADA',
          fechaSolicitud: null,
          fechaVencimientoAprobacion: '2027-01-20',
          fechaVencimientoEfectiva: '2027-02-01',
        },
      ],
    });
    expect(ids).toEqual([9]);
  });

  it('create() envía renewalRequestIds separado de followUpReportIds (F04-T04)', () => {
    adapter
      .create({
        sessionType: 'ORDINARIA',
        meetingDate: '2026-11-18T14:00:00.000Z',
        followUpReportIds: [3],
        renewalRequestIds: [9, 12],
      })
      .subscribe({ error: () => undefined });
    const req = httpMock.expectOne('/api/evaluations/meetings');
    expect(req.request.body).toEqual({
      sessionType: 'ORDINARIA',
      meetingDate: '2026-11-18T14:00:00.000Z',
      followUpReportIds: [3],
      renewalRequestIds: [9, 12],
    });
    req.flush({}, { status: 500, statusText: 'Error' });
  });

  it('getPlaces() hace GET /meetings/places SIN query params (sin includeInactive)', () => {
    let names: string[] = [];
    adapter.getPlaces().subscribe((list) => (names = list.map((p) => p.name)));

    const req = httpMock.expectOne((r) => r.url === '/api/evaluations/meetings/places');
    expect(req.request.method).toBe('GET');
    expect(req.request.urlWithParams).toBe('/api/evaluations/meetings/places');
    expect(req.request.params.has('includeInactive')).toBeFalse();
    req.flush({
      statusCode: 200,
      message: 'OK',
      data: [
        {
          id: '9a8b7c6d-0000-4000-8000-000000000001',
          name: 'Sala de Sesiones del Rectorado',
          address: null,
          isVirtual: false,
          meetingLink: null,
          isActive: true,
        },
      ],
    });
    expect(names).toEqual(['Sala de Sesiones del Rectorado']);
  });

  it('create() envía exactamente el cuerpo permitido por el contrato', () => {
    let meetingNumber = '';
    adapter
      .create({
        sessionType: 'ORDINARIA',
        meetingDate: '2026-11-18T14:00:00.000Z',
        evalSubmissionDeadline: '2026-11-11T23:59:00.000Z',
        locationId: '9a8b7c6d-0000-4000-8000-000000000001',
        protocolVersionIds: [87, 42],
      })
      .subscribe((c) => (meetingNumber = c.meetingNumber));

    const req = httpMock.expectOne('/api/evaluations/meetings');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({
      sessionType: 'ORDINARIA',
      meetingDate: '2026-11-18T14:00:00.000Z',
      evalSubmissionDeadline: '2026-11-11T23:59:00.000Z',
      locationId: '9a8b7c6d-0000-4000-8000-000000000001',
      protocolVersionIds: [87, 42],
    });
    for (const forbidden of ['callNumber', 'meetingNumber', 'agenda', 'meetingPlace']) {
      expect(Object.keys(req.request.body)).not.toContain(forbidden);
    }
    req.flush({
      statusCode: 201,
      message: 'Reunión creada',
      data: {
        id: '22222222-3333-4444-8555-666666666666',
        meetingNumber: 'CEISH-ORD-004-2026',
        sessionType: 'ORDINARIA',
        meetingDate: '2026-11-18T14:00:00.000Z',
        evalSubmissionDeadline: '2026-11-11T23:59:00.000Z',
        agendaPdfUrl: '/api/evaluations/meetings/22222222-3333-4444-8555-666666666666/pdf',
      },
    });
    expect(meetingNumber).toBe('CEISH-ORD-004-2026');
  });

  it('create() envía followUpReportIds junto a protocolVersionIds', () => {
    let created: CreatedMeeting | undefined;
    let error: unknown;
    adapter
      .create({
        sessionType: 'ORDINARIA',
        meetingDate: '2026-11-18T14:00:00.000Z',
        protocolVersionIds: [87],
        followUpReportIds: [3, 7],
      })
      .subscribe({ next: (c) => (created = c), error: (e) => (error = e) });
    const req = httpMock.expectOne('/api/evaluations/meetings');
    expect(req.request.body).toEqual({
      sessionType: 'ORDINARIA',
      meetingDate: '2026-11-18T14:00:00.000Z',
      protocolVersionIds: [87],
      followUpReportIds: [3, 7],
    });
    req.flush({
      statusCode: 201,
      message: 'OK',
      data: {
        id: '44444444-3333-4444-8555-666666666666',
        meetingNumber: 'CEISH-ORD-005-2026',
        sessionType: 'ORDINARIA',
        meetingDate: '2026-11-18T14:00:00.000Z',
        evalSubmissionDeadline: null,
        agendaPdfUrl: '/api/evaluations/meetings/44444444-3333-4444-8555-666666666666/pdf',
        omittedInformeReviewers: [],
      },
      advertencias: [],
    });
    expect(error).toBeUndefined();
    expect(created?.omittedInformeReviewers).toEqual([]);
  });

  it('create() traduce 400 ORDEN_DEL_DIA_VACIO a MeetingApiError tipado', () => {
    let error: MeetingApiError | undefined;
    adapter
      .create({ sessionType: 'ORDINARIA', meetingDate: '2026-11-18T14:00:00.000Z' })
      .subscribe({ error: (e) => (error = e) });
    httpMock.expectOne('/api/evaluations/meetings').flush(
      {
        statusCode: 400,
        message:
          'ORDEN_DEL_DIA_VACIO: La convocatoria debe incluir al menos un punto en el orden del día.',
        error: 'Bad Request',
      },
      { status: 400, statusText: 'Bad Request' },
    );
    expect(error?.code).toBe('ORDEN_DEL_DIA_VACIO');
    expect(error?.status).toBe(400);
  });

  it('create() traduce 409 INFORME_YA_AGENDADO a MeetingApiError tipado', () => {
    let error: MeetingApiError | undefined;
    adapter
      .create({
        sessionType: 'ORDINARIA',
        meetingDate: '2026-11-18T14:00:00.000Z',
        followUpReportIds: [7],
      })
      .subscribe({ error: (e) => (error = e) });
    httpMock.expectOne('/api/evaluations/meetings').flush(
      {
        statusCode: 409,
        message:
          'INFORME_YA_AGENDADO: El informe con ID 7 ya está incluido en una convocatoria activa.',
        error: 'Conflict',
      },
      { status: 409, statusText: 'Conflict' },
    );
    expect(error?.code).toBe('INFORME_YA_AGENDADO');
    expect(error?.status).toBe(409);
  });

  it('create() omite los opcionales no informados', () => {
    adapter
      .create({ sessionType: 'EXTRAORDINARIA', meetingDate: '2026-12-01T15:00:00.000Z' })
      .subscribe();
    const req = httpMock.expectOne('/api/evaluations/meetings');
    expect(req.request.body).toEqual({
      sessionType: 'EXTRAORDINARIA',
      meetingDate: '2026-12-01T15:00:00.000Z',
    });
    req.flush({
      statusCode: 201,
      message: 'OK',
      data: {
        id: '33333333-3333-4444-8555-666666666666',
        meetingNumber: 'CEISH-EXT-002-2026',
        sessionType: 'EXTRAORDINARIA',
        meetingDate: '2026-12-01T15:00:00.000Z',
        evalSubmissionDeadline: null,
        agendaPdfUrl: '/api/evaluations/meetings/33333333-3333-4444-8555-666666666666/pdf',
      },
    });
  });

  it('create() traduce 400 VERSIONES_DUPLICADAS a MeetingApiError tipado', () => {
    let error: unknown;
    adapter
      .create({
        sessionType: 'ORDINARIA',
        meetingDate: '2026-11-18T14:00:00.000Z',
        protocolVersionIds: [87, 87],
      })
      .subscribe({ error: (e) => (error = e) });

    httpMock.expectOne('/api/evaluations/meetings').flush(
      {
        statusCode: 400,
        message: 'VERSIONES_DUPLICADAS: la versión 87 está repetida',
        error: 'Bad Request',
      },
      { status: 400, statusText: 'Bad Request' },
    );

    expect(error instanceof MeetingApiError).toBeTrue();
    expect((error as MeetingApiError).code).toBe('VERSIONES_DUPLICADAS');
    expect((error as MeetingApiError).status).toBe(400);
    expect((error as MeetingApiError).message).toBe(
      'VERSIONES_DUPLICADAS: la versión 87 está repetida',
    );
  });

  it('create() traduce errores de validación del DTO (message array) a VALIDACION', () => {
    let error: MeetingApiError | undefined;
    adapter
      .create({ sessionType: 'ORDINARIA', meetingDate: 'no-es-fecha' })
      .subscribe({ error: (e) => (error = e) });

    httpMock.expectOne('/api/evaluations/meetings').flush(
      {
        statusCode: 400,
        message: ['meetingDate must be a valid ISO 8601 date string'],
        error: 'Bad Request',
      },
      { status: 400, statusText: 'Bad Request' },
    );

    expect(error?.code).toBe('VALIDACION');
    expect(error?.message).toBe('meetingDate must be a valid ISO 8601 date string');
  });

  it('calculateEvalDate() envía {meetingDate} y devuelve suggestedEvalSubmissionDeadline', () => {
    let suggested = '';
    adapter.calculateEvalDate('2026-11-18T14:00:00.000Z').subscribe((s) => (suggested = s));

    const req = httpMock.expectOne('/api/evaluations/meetings/calculate-eval-date');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ meetingDate: '2026-11-18T14:00:00.000Z' });
    req.flush({
      statusCode: 200,
      message: 'OK',
      data: { suggestedEvalSubmissionDeadline: '2026-11-11T23:59:00.000Z' },
    });
    expect(suggested).toBe('2026-11-11T23:59:00.000Z');
  });

  it('downloadPdf() pide GET /meetings/:id/pdf como blob', () => {
    let size = -1;
    adapter.downloadPdf(MEETING.id).subscribe((b) => (size = b.size));

    const req = httpMock.expectOne(`/api/evaluations/meetings/${MEETING.id}/pdf`);
    expect(req.request.method).toBe('GET');
    expect(req.request.responseType).toBe('blob');
    req.flush(new Blob(['%PDF-1.7'], { type: 'application/pdf' }));
    expect(size).toBe(8);
  });

  it('propaga MeetingContractError cuando la respuesta no cumple el contrato', () => {
    let error: unknown;
    adapter.list().subscribe({ error: (e) => (error = e) });
    httpMock
      .expectOne('/api/evaluations/meetings')
      .flush({ statusCode: 200, message: 'OK', data: [MEETING] });
    expect(error instanceof MeetingContractError).toBeTrue();
    expect((error as MeetingContractError).path).toBe('response.meta');
  });

  describe('registrarPronunciamiento() (F04-T03, TSK-016-SG09)', () => {
    const CONV = '6f1c2a10-1b2c-4d3e-8f90-0a1b2c3d4e5f';
    const CP = '5d1f0c2e-7a3b-4c8d-9e0f-1a2b3c4d5e6f';
    const URL = `/api/follow-up/meetings/${CONV}/informes/${CP}/pronunciamiento`;

    it('hace PATCH a la ruta del contrato con pronunciamiento y observaciones', () => {
      let done = false;
      adapter
        .registrarPronunciamiento(CONV, CP, {
          pronunciamiento: 'OBSERVADO',
          observaciones: 'Falta el consentimiento.',
        })
        .subscribe({ complete: () => (done = true) });
      const req = httpMock.expectOne(URL);
      expect(req.request.method).toBe('PATCH');
      expect(req.request.body).toEqual({
        pronunciamiento: 'OBSERVADO',
        observaciones: 'Falta el consentimiento.',
      });
      req.flush({ statusCode: 200, message: 'OK', data: { pronunciamiento: 'OBSERVADO' } });
      expect(done).toBeTrue();
    });

    it('sin observaciones no envía la clave', () => {
      adapter.registrarPronunciamiento(CONV, CP, { pronunciamiento: 'APROBADO' }).subscribe();
      const req = httpMock.expectOne(URL);
      expect(req.request.body).toEqual({ pronunciamiento: 'APROBADO' });
      expect(Object.keys(req.request.body)).not.toContain('observaciones');
      req.flush({ statusCode: 200, message: 'OK', data: {} });
    });

    it('un 409 llega como MeetingApiError con status 409 y el mensaje del backend', () => {
      let error: unknown;
      adapter
        .registrarPronunciamiento(CONV, CP, { pronunciamiento: 'APROBADO' })
        .subscribe({ error: (e) => (error = e) });
      httpMock
        .expectOne(URL)
        .flush(
          { statusCode: 409, message: 'Este informe ya tiene pronunciamiento.' },
          { status: 409, statusText: 'Conflict' },
        );
      expect(error instanceof MeetingApiError).toBeTrue();
      expect((error as MeetingApiError).status).toBe(409);
      expect((error as MeetingApiError).message).toBe('Este informe ya tiene pronunciamiento.');
    });
  });
});

const NEXT = {
  id: '7a1b2c3d-0000-4000-8000-0000000000aa',
  numeroConvocatoria: '001-2026',
  tipoSesion: 'EXTRAORDINARIA',
  fechaReunion: '2026-11-10T14:00:00.000Z',
  lugar: {
    nombre: 'Sala virtual',
    esVirtual: true,
    enlaceReunion: 'https://meet.example.test/ceish',
  },
  protocolosATratar: 2,
  informesATratar: 1,
};

describe('MeetingApiAdapter.next() (F01 T01-4)', () => {
  let adapter: MeetingApiAdapter;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    adapter = TestBed.inject(MeetingApiAdapter);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('hace GET /evaluations/meetings/next sin query params y mapea data', () => {
    let result: unknown;
    let error: unknown = null;
    adapter.next().subscribe({ next: (r) => (result = r), error: (e) => (error = e) });
    const req = httpMock.expectOne('/api/evaluations/meetings/next');
    expect(req.request.method).toBe('GET');
    expect(req.request.params.keys()).toEqual([]);
    req.flush({ statusCode: 200, message: 'OK', data: NEXT });
    expect(error).toBeNull();
    expect(result).toEqual({
      id: NEXT.id,
      numeroConvocatoria: '001-2026',
      tipoSesion: 'EXTRAORDINARIA',
      fechaReunion: '2026-11-10T14:00:00.000Z',
      lugar: {
        nombre: 'Sala virtual',
        esVirtual: true,
        enlaceReunion: 'https://meet.example.test/ceish',
      },
      protocolosATratar: 2,
      informesATratar: 1,
    });
  });

  it('data: null → emite null (no hay reunión)', () => {
    const emitted: unknown[] = [];
    let error: unknown = null;
    adapter.next().subscribe({ next: (r) => emitted.push(r), error: (e) => (error = e) });
    httpMock
      .expectOne('/api/evaluations/meetings/next')
      .flush({ statusCode: 200, message: 'Sin reunión', data: null });
    expect(error).toBeNull();
    expect(emitted).toEqual([null]);
  });

  it('con envoltorio de transporte doble y data null también emite null', () => {
    const emitted: unknown[] = [];
    let error: unknown = null;
    adapter.next().subscribe({ next: (r) => emitted.push(r), error: (e) => (error = e) });
    httpMock.expectOne('/api/evaluations/meetings/next').flush({
      statusCode: 200,
      message: 'OK',
      data: { statusCode: 200, message: 'Sin reunión', data: null },
    });
    expect(error).toBeNull();
    expect(emitted).toEqual([null]);
  });

  it('un 403 llega normalizado (MeetingApiError con status 403) al suscriptor', () => {
    let error: unknown;
    let emitted = false;
    adapter.next().subscribe({ next: () => (emitted = true), error: (e) => (error = e) });
    httpMock
      .expectOne('/api/evaluations/meetings/next')
      .flush(
        { statusCode: 403, message: 'Forbidden resource' },
        { status: 403, statusText: 'Forbidden' },
      );
    expect(emitted).toBeFalse();
    expect(error instanceof MeetingApiError).toBeTrue();
    expect((error as MeetingApiError).status).toBe(403);
    expect((error as MeetingApiError).message).toBe('Forbidden resource');
  });

  it('una respuesta fuera de contrato llega como MeetingContractError', () => {
    let error: unknown;
    adapter.next().subscribe({ error: (e) => (error = e) });
    httpMock
      .expectOne('/api/evaluations/meetings/next')
      .flush({ statusCode: 200, message: 'OK', data: { ...NEXT, tipoSesion: 'ESPECIAL' } });
    expect(error instanceof MeetingContractError).toBeTrue();
    expect((error as MeetingContractError).path).toBe('data.tipoSesion');
  });
});

describe('normalizeMeetingError', () => {
  it('reconoce los códigos de informes en el Error re-lanzado por el ErrorInterceptor', () => {
    for (const code of [
      'REPORTES_DUPLICADOS',
      'INFORME_NO_ENCONTRADO',
      'INFORME_NO_PRESENTADO',
      'INFORME_YA_AGENDADO',
      'ORDEN_DEL_DIA_VACIO',
    ]) {
      const err = normalizeMeetingError(new Error(`${code}: detalle`)) as MeetingApiError;
      expect(err.code)
        .withContext(code)
        .toBe(code as MeetingApiError['code']);
      expect(err.status).toBeNull();
    }
  });

  it('reconoce los códigos de renovación y conserva el mensaje de la API (F04-T04)', () => {
    for (const code of [
      'SOLICITUDES_DUPLICADAS',
      'SOLICITUD_RENOVACION_NO_ENCONTRADA',
      'SOLICITUD_RENOVACION_NO_AGENDABLE',
      'SOLICITUD_RENOVACION_INFORMES_VENCIDOS',
      'SESION_POSTERIOR_AL_VENCIMIENTO',
    ]) {
      const err = normalizeMeetingError({
        type: 'CONCURRENCY_ERROR',
        status: 409,
        message: `${code}: detalle`,
      }) as MeetingApiError;
      expect(err.code)
        .withContext(code)
        .toBe(code as MeetingApiError['code']);
      expect(err.message).toBe(`${code}: detalle`);
    }
  });

  it('SEGUIMIENTO_NO_DISPONIBLE ya no es un código conocido', () => {
    const err = normalizeMeetingError(new Error('SEGUIMIENTO_NO_DISPONIBLE')) as MeetingApiError;
    expect(err.code).toBe('DESCONOCIDO');
  });

  it('lee el 409 que deja el ErrorInterceptor ({ type, status, message }) (F04-T03)', () => {
    const err = normalizeMeetingError({
      type: 'CONCURRENCY_ERROR',
      status: 409,
      message: 'La reunión de esta convocatoria aún no se ha realizado.',
    }) as MeetingApiError;
    expect(err instanceof MeetingApiError).toBeTrue();
    expect(err.status).toBe(409);
    expect(err.message).toBe('La reunión de esta convocatoria aún no se ha realizado.');
  });

  it('marca como DESCONOCIDO un Error sin código conocido', () => {
    const err = normalizeMeetingError(new Error('Timeout')) as MeetingApiError;
    expect(err.code).toBe('DESCONOCIDO');
    expect(err.message).toBe('Timeout');
  });
});
