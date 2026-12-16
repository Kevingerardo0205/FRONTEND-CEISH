import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { MatSnackBar } from '@angular/material/snack-bar';
import { of, throwError } from 'rxjs';
import { IMeetingRepositoryPort } from '@domain/ports/IMeetingRepositoryPort';
import {
  CreatedMeeting,
  Meeting,
  MeetingApiError,
  MeetingPlaceOption,
  MeetingProtocol,
  PendingFollowUpReport,
  PendingProtocol,
} from '@domain/entities/meeting.entity';
import { CallsManagementPage } from './calls-management.page';

function meeting(id: string, meetingDate: string | null, meetingNumber = `N-${id}`): Meeting {
  return {
    id,
    meetingNumber,
    academicYear: 2026,
    sessionType: 'ORDINARIA',
    meetingDate,
    evalSubmissionDeadline: null,
    status: 'PROGRAMADA',
    place: null,
    agendaPdfUrl: `/api/evaluations/meetings/${id}/pdf`,
    protocolCount: 0,
    informesCount: 0,
  };
}

const PLACE: MeetingPlaceOption = {
  id: '9a8b7c6d-0000-4000-8000-000000000001',
  name: 'Sala de Sesiones del Rectorado',
  address: 'Panamericana Sur km 1 1/2',
  isVirtual: false,
  meetingLink: null,
  isActive: true,
};

const PENDING: PendingProtocol[] = [
  {
    protocolId: 'c0ffee00-0000-4000-8000-000000000015',
    versionId: 87,
    versionNumber: 2,
    ceishCode: 'CEISH-2026-021',
    title: 'Estudio B',
    studyType: null,
    investigatorName: 'Luis Andrade',
    receptionDate: null,
    deadline: null,
  },
  {
    protocolId: 15,
    versionId: 42,
    versionNumber: 1,
    ceishCode: 'CEISH-2026-015',
    title: 'Estudio A',
    studyType: null,
    investigatorName: null,
    receptionDate: null,
    deadline: null,
  },
];

const REPORTS: PendingFollowUpReport[] = [
  {
    informeEntregadoId: 7,
    ceishCode: 'CEISH-2026-042',
    title: 'Estudio C',
    tipoHito: 'INFORME_AVANCE',
    numeroSecuencia: 2,
    fechaEntrega: '2026-12-10T12:00:00.000Z',
    investigatorName: 'Investigadora de prueba',
  },
  {
    informeEntregadoId: 9,
    ceishCode: 'CEISH-2026-050',
    title: 'Estudio D',
    tipoHito: 'INFORME_FINAL',
    numeroSecuencia: 1,
    fechaEntrega: null,
    investigatorName: null,
  },
];

const CREATED: CreatedMeeting = {
  id: '22222222-3333-4444-8555-666666666666',
  meetingNumber: 'CEISH-ORD-004-2026',
  sessionType: 'ORDINARIA',
  meetingDate: '2026-11-18T14:00:00.000Z',
  evalSubmissionDeadline: '2026-11-11T23:59:00.000Z',
  agendaPdfUrl: '/api/evaluations/meetings/22222222-3333-4444-8555-666666666666/pdf',
  omittedInformeReviewers: [],
  informesSinRevisores: [],
};

function item(order: number, extra: Partial<MeetingProtocol>): MeetingProtocol {
  return {
    order,
    protocolId: null,
    versionId: null,
    versionNumber: null,
    ceishCode: null,
    title: null,
    studyType: null,
    investigatorName: null,
    normativeDeadline: null,
    itemTipo: 'PROTOCOLO',
    informeEntregadoId: null,
    tipoHito: null,
    numeroSecuencia: null,
    revisionesResumen: null,
    ...extra,
  };
}

describe('CallsManagementPage', () => {
  let fixture: ComponentFixture<CallsManagementPage>;
  let page: CallsManagementPage;
  let repo: jasmine.SpyObj<IMeetingRepositoryPort>;
  let snackBar: jasmine.SpyObj<MatSnackBar>;

  function setup(
    opts: {
      meetings?: Meeting[];
      total?: number;
      places?: MeetingPlaceOption[];
      reports?: PendingFollowUpReport[];
    } = {},
  ) {
    const meetings = opts.meetings ?? [];
    repo = jasmine.createSpyObj<IMeetingRepositoryPort>('IMeetingRepositoryPort', [
      'list',
      'getById',
      'getPendingProtocols',
      'getPendingFollowUpReports',
      'getPlaces',
      'create',
      'calculateEvalDate',
      'downloadPdf',
    ]);
    repo.list.and.returnValue(
      of({ items: meetings, meta: { total: opts.total ?? meetings.length, page: 1, limit: 10 } }),
    );
    repo.getPendingProtocols.and.returnValue(of(PENDING));
    repo.getPendingFollowUpReports.and.returnValue(of(opts.reports ?? REPORTS));
    repo.getPlaces.and.returnValue(of(opts.places ?? [PLACE]));
    repo.calculateEvalDate.and.returnValue(of('2026-11-11T23:59:00.000Z'));
    snackBar = jasmine.createSpyObj<MatSnackBar>('MatSnackBar', ['open']);

    TestBed.configureTestingModule({
      imports: [CallsManagementPage],
      providers: [
        provideNoopAnimations(),
        { provide: IMeetingRepositoryPort, useValue: repo },
        { provide: MatSnackBar, useValue: snackBar },
      ],
    });
    TestBed.overrideProvider(MatSnackBar, { useValue: snackBar });
    fixture = TestBed.createComponent(CallsManagementPage);
    page = fixture.componentInstance;
    fixture.detectChanges();
  }

  const text = (selector: string) =>
    (fixture.nativeElement as HTMLElement).querySelector(selector)?.textContent?.trim() ?? null;

  it('carga la primera página con limit 10 y lugares sin parámetros', () => {
    setup();
    expect(repo.list).toHaveBeenCalledOnceWith({ page: 1, limit: 10 });
    expect(repo.getPlaces).toHaveBeenCalledOnceWith();
  });

  it('crea la reunión enviando locationId y protocolVersionIds desde versionId', () => {
    setup();
    repo.create.and.returnValue(of(CREATED));

    page.toggleCreateForm(true);
    page.callForm.patchValue({ meetingDate: '2026-11-18T09:00', locationId: PLACE.id });
    page.onToggleProtocol(87);
    page.onToggleProtocol(42);
    page.onSubmitCall();

    expect(repo.create).toHaveBeenCalledTimes(1);
    const dto = repo.create.calls.mostRecent().args[0];
    expect(dto).toEqual({
      sessionType: 'ORDINARIA',
      meetingDate: new Date('2026-11-18T09:00').toISOString(),
      evalSubmissionDeadline: '2026-11-11T23:59:00.000Z',
      locationId: '9a8b7c6d-0000-4000-8000-000000000001',
      protocolVersionIds: [87, 42],
    });
    expect(Object.keys(dto)).not.toContain('callNumber');
    expect(Object.keys(dto)).not.toContain('agenda');
    expect(Object.keys(dto)).not.toContain('followUpReportIds');

    fixture.detectChanges();
    expect(page.lastCreated()?.meetingNumber).toBe('CEISH-ORD-004-2026');
    expect(text('[data-testid="meeting-created"]')).toContain('CEISH-ORD-004-2026');
    expect(repo.list).toHaveBeenCalledTimes(2);
  });

  it('sugiere la fecha límite con calculate-eval-date y respeta la edición manual', () => {
    setup();
    page.toggleCreateForm(true);
    page.callForm.get('meetingDate')!.setValue('2026-11-18T09:00');

    expect(repo.calculateEvalDate).toHaveBeenCalledOnceWith(
      new Date('2026-11-18T09:00').toISOString(),
    );
    const suggestedLocal = page.callForm.get('evalSubmissionDeadline')!.value as string;
    expect(suggestedLocal).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);
    expect(new Date(suggestedLocal).toISOString()).toBe('2026-11-11T23:59:00.000Z');

    const deadline = page.callForm.get('evalSubmissionDeadline')!;
    deadline.setValue('2026-11-12T10:00');
    deadline.markAsDirty();
    page.callForm.get('meetingDate')!.setValue('2026-11-25T09:00');
    expect(repo.calculateEvalDate).toHaveBeenCalledTimes(1);
    expect(deadline.value).toBe('2026-11-12T10:00');
  });

  it('próxima sesión = fecha futura mínima, ignorando null y pasadas (orden DESC del backend)', () => {
    const now = Date.now();
    const day = 24 * 60 * 60 * 1000;
    const far = new Date(now + 30 * day).toISOString();
    const near = new Date(now + 3 * day).toISOString();
    const past = new Date(now - 2 * day).toISOString();
    setup({
      meetings: [meeting('a', far), meeting('b', null), meeting('c', near), meeting('d', past)],
    });

    expect(page.nextSession()?.id).toBe('c');
    expect(text('[data-testid="next-session"]')).toBe(
      new Date(near).toLocaleDateString('es-EC', { day: '2-digit', month: 'short' }),
    );
  });

  it('muestra "Ninguna próxima" si solo hay fechas nulas o pasadas y "Sin fecha" en la tabla', () => {
    setup({ meetings: [meeting('b', null), meeting('d', '2020-01-01T10:00:00.000Z')] });
    expect(text('[data-testid="next-session"]')).toBe('Ninguna próxima');
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Sin fecha');
  });

  it('muestra el aviso cuando la lista de lugares está vacía (sin lugares hardcodeados)', () => {
    setup({ places: [] });
    page.toggleCreateForm(true);
    fixture.detectChanges();

    expect(text('[data-testid="no-places"] span')).toBe('No hay lugares activos configurados');
    expect((fixture.nativeElement as HTMLElement).querySelector('#locationId')).toBeNull();
    expect((fixture.nativeElement as HTMLElement).textContent).not.toContain('Salón Dorado');
  });

  it('el selector muestra name y address de cada lugar con value = id', () => {
    setup();
    page.toggleCreateForm(true);
    fixture.detectChanges();
    const options = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLOptionElement>(
        '#locationId option',
      ),
    );
    expect(options.map((o) => o.value)).toEqual(['', PLACE.id]);
    expect(options[1].textContent?.trim()).toBe(
      'Sala de Sesiones del Rectorado — Panamericana Sur km 1 1/2',
    );
  });

  it('muestra el error 400 del backend de forma legible', () => {
    setup();
    repo.create.and.returnValue(
      throwError(
        () =>
          new MeetingApiError(
            'VERSIONES_DUPLICADAS',
            'VERSIONES_DUPLICADAS: la versión 87 está repetida',
            400,
          ),
      ),
    );
    page.toggleCreateForm(true);
    page.callForm.patchValue({ meetingDate: '2026-11-18T09:00' });
    page.onToggleProtocol(87);
    page.onSubmitCall();
    fixture.detectChanges();

    const expected =
      'Hay versiones de protocolo repetidas en la selección. Detalle: VERSIONES_DUPLICADAS: la versión 87 está repetida';
    expect(text('[data-testid="meeting-error"] span')).toBe(expected);
    expect(snackBar.open).toHaveBeenCalledWith(`❌ ${expected}`, 'Cerrar', { duration: 6000 });
    expect(page.isSubmitting()).toBeFalse();
  });

  it('pagina con meta.total/page/limit', () => {
    setup({ meetings: [meeting('a', null)], total: 25 });
    fixture.detectChanges();
    expect(page.totalPages()).toBe(3);
    expect(text('[data-testid="pagination"]')).toContain('Página 1 de 3 · 25 convocatorias');

    page.goToPage(2);
    expect(repo.list).toHaveBeenCalledWith({ page: 2, limit: 10 });
  });

  it('abre el detalle con getById(id string)', () => {
    setup({
      meetings: [meeting('6f1c2a10-1b2c-4d3e-8f90-0a1b2c3d4e5f', null, 'CEISH-ORD-003-2026')],
    });
    repo.getById.and.returnValue(
      of({
        ...meeting('6f1c2a10-1b2c-4d3e-8f90-0a1b2c3d4e5f', null, 'CEISH-ORD-003-2026'),
        protocols: [],
      }),
    );
    page.onViewCall(page.meetings()[0]);
    fixture.detectChanges();

    expect(repo.getById).toHaveBeenCalledOnceWith('6f1c2a10-1b2c-4d3e-8f90-0a1b2c3d4e5f');
    expect(text('[data-testid="meeting-detail"]')).toContain('Convocatoria CEISH-ORD-003-2026');
  });

  describe('informes de seguimiento (F04-T01)', () => {
    const root = () => fixture.nativeElement as HTMLElement;
    const submitButton = () => root().querySelector<HTMLButtonElement>('button[type="submit"]')!;

    it('lista los informes pendientes con su etiqueta, fecha de entrega e investigador', () => {
      setup();
      page.toggleCreateForm(true);
      fixture.detectChanges();
      const list = text('[data-testid="pending-follow-up-reports"]') ?? '';
      expect(repo.getPendingFollowUpReports).toHaveBeenCalledTimes(1);
      expect(list).toContain('CEISH-2026-042 — Estudio C');
      expect(list).toContain('Informe de avance n.º 2');
      expect(list).toContain('Entregado: 10/12/2026');
      expect(list).toContain('IP: Investigadora de prueba');
      expect(list).toContain('Informe final n.º 1');
    });

    it('sin informes muestra la frase vacía', () => {
      setup({ reports: [] });
      page.toggleCreateForm(true);
      fixture.detectChanges();
      expect(text('[data-testid="pending-follow-up-reports"]')).toBe(
        'No hay informes de seguimiento listos para agendar.',
      );
    });

    it('con solo informes habilita el envío y manda followUpReportIds sin protocolVersionIds', () => {
      setup();
      repo.create.and.returnValue(of(CREATED));
      page.toggleCreateForm(true);
      page.callForm.patchValue({ meetingDate: '2026-11-18T09:00' });
      page.onToggleReport(7);
      fixture.detectChanges();
      expect(submitButton().disabled).toBeFalse();
      expect(root().textContent).toContain('CEISH-2026-042: Informe de avance n.º 2');

      page.onSubmitCall();
      const dto = repo.create.calls.mostRecent().args[0];
      expect(dto.followUpReportIds).toEqual([7]);
      expect(Object.keys(dto)).not.toContain('protocolVersionIds');
    });

    it('sin protocolos ni informes el botón queda deshabilitado y no se envía', () => {
      setup();
      page.toggleCreateForm(true);
      page.callForm.patchValue({ meetingDate: '2026-11-18T09:00' });
      fixture.detectChanges();
      expect(submitButton().disabled).toBeTrue();

      page.onSubmitCall();
      expect(repo.create).not.toHaveBeenCalled();
      expect(snackBar.open).toHaveBeenCalledWith(
        '⚠️ Debe seleccionar al menos un protocolo o informe de seguimiento.',
        'Cerrar',
        { duration: 4000 },
      );
    });

    it('tras crear recarga los protocolos pendientes y los informes pendientes', () => {
      setup();
      repo.create.and.returnValue(of(CREATED));
      page.toggleCreateForm(true);
      page.callForm.patchValue({ meetingDate: '2026-11-18T09:00' });
      page.onToggleReport(7);
      page.onSubmitCall();
      expect(repo.getPendingProtocols).toHaveBeenCalledTimes(2);
      expect(repo.getPendingFollowUpReports).toHaveBeenCalledTimes(2);
    });

    it('con revisores omitidos muestra el aviso ámbar dentro del banner de éxito', () => {
      setup();
      repo.create.and.returnValue(
        of({
          ...CREATED,
          omittedInformeReviewers: [
            { informeEntregadoId: 7, evaluatorId: 31, reason: 'USUARIO_INACTIVO' },
            { informeEntregadoId: 7, evaluatorId: 32, reason: 'PERFIL_INACTIVO' },
          ],
          informesSinRevisores: [9],
        }),
      );
      page.toggleCreateForm(true);
      page.callForm.patchValue({ meetingDate: '2026-11-18T09:00' });
      page.onToggleReport(7);
      page.onToggleReport(9);
      page.onSubmitCall();
      fixture.detectChanges();

      const notice = root().querySelector(
        '[data-testid="meeting-created"] [data-testid="informe-reviewers-notice"]',
      );
      expect(notice).not.toBeNull();
      const items = Array.from(notice!.querySelectorAll('li')).map((li) => li.textContent?.trim());
      expect(items).toEqual([
        '2 evaluador(es) no se asignaron a los informes por estar inactivos. La Secretaría recibió el detalle por correo.',
        'Informe CEISH-2026-042 Informe de avance n.º 2: 2 evaluador(es) omitido(s).',
        'El informe CEISH-2026-050 Informe final n.º 1 quedó sin revisores activos.',
      ]);
      expect(notice!.textContent).not.toContain('no fueron notificados');
    });

    it('sin omitidos no muestra el aviso ámbar', () => {
      setup();
      repo.create.and.returnValue(of(CREATED));
      page.toggleCreateForm(true);
      page.callForm.patchValue({ meetingDate: '2026-11-18T09:00' });
      page.onToggleProtocol(87);
      page.onSubmitCall();
      fixture.detectChanges();
      expect(text('[data-testid="meeting-created"]')).toContain('CEISH-ORD-004-2026');
      expect(root().querySelector('[data-testid="informe-reviewers-notice"]')).toBeNull();
    });

    it('muestra el error INFORME_YA_AGENDADO con su texto', () => {
      setup();
      repo.create.and.returnValue(
        throwError(() => new MeetingApiError('INFORME_YA_AGENDADO', 'INFORME_YA_AGENDADO', 409)),
      );
      page.toggleCreateForm(true);
      page.callForm.patchValue({ meetingDate: '2026-11-18T09:00' });
      page.onToggleReport(7);
      page.onSubmitCall();
      fixture.detectChanges();
      expect(text('[data-testid="meeting-error"] span')).toBe(
        'Uno o más informes de seguimiento ya están agendados en otra convocatoria.',
      );
    });

    function openDetail(protocols: MeetingProtocol[]) {
      setup({ meetings: [meeting('m1', null, 'CEISH-ORD-003-2026')] });
      repo.getById.and.returnValue(of({ ...meeting('m1', null, 'CEISH-ORD-003-2026'), protocols }));
      page.onViewCall(page.meetings()[0]);
      fixture.detectChanges();
    }

    it('detalle: los informes van en la Sección III con «Informe de avance n.º 2»', () => {
      openDetail([
        item(1, { ceishCode: 'CEISH-2026-015', title: 'Estudio A' }),
        item(2, {
          itemTipo: 'INFORME_SEGUIMIENTO',
          informeEntregadoId: 7,
          ceishCode: 'CEISH-2026-042',
          title: 'Estudio C',
          tipoHito: 'INFORME_AVANCE',
          numeroSecuencia: 2,
        }),
      ]);
      const reports = text('[data-testid="detail-reports"] tbody') ?? '';
      expect(text('[data-testid="meeting-detail"]')).toContain('III. Informes de seguimiento');
      expect(reports).toContain('CEISH-2026-042');
      expect(reports).toContain('Informe de avance n.º 2');
      expect(reports).not.toContain('CEISH-2026-015');
    });

    it('detalle: la Sección II solo tiene protocolos y la III no aparece si no hay informes', () => {
      openDetail([
        item(1, { ceishCode: 'CEISH-2026-015', title: 'Estudio A' }),
        item(2, { itemTipo: null, ceishCode: 'CEISH-2025-001', title: 'Estudio antiguo' }),
      ]);
      const protocols = text('[data-testid="detail-protocols"] tbody') ?? '';
      expect(protocols).toContain('CEISH-2026-015');
      expect(protocols).toContain('CEISH-2025-001');
      expect(root().querySelector('[data-testid="detail-reports"]')).toBeNull();
    });

    it('detalle mixto: el informe no aparece en la Sección II', () => {
      openDetail([
        item(1, { ceishCode: 'CEISH-2026-015', title: 'Estudio A' }),
        item(2, {
          itemTipo: 'INFORME_SEGUIMIENTO',
          informeEntregadoId: 7,
          ceishCode: 'CEISH-2026-042',
          tipoHito: 'INFORME_AVANCE',
          numeroSecuencia: 2,
        }),
      ]);
      const protocols = text('[data-testid="detail-protocols"] tbody') ?? '';
      expect(protocols).toContain('CEISH-2026-015');
      expect(protocols).not.toContain('CEISH-2026-042');
    });

    describe('contadores y revisiones (F04b)', () => {
      const informe = (order: number, extra: Partial<MeetingProtocol> = {}) =>
        item(order, {
          itemTipo: 'INFORME_SEGUIMIENTO',
          informeEntregadoId: order,
          ceishCode: `CEISH-2026-0${order}0`,
          tipoHito: 'INFORME_AVANCE',
          numeroSecuencia: 2,
          ...extra,
        });
      const RESUMEN = {
        total: 2,
        entregadas: 1,
        recomendaciones: { APROBADO: 0, OBSERVADO: 1, CIERRE_DEFINITIVO: 0 },
      };

      it('Expedientes: dos cifras separadas «3 protocolos» y «2 informes», sin sumarlas', () => {
        setup({ meetings: [{ ...meeting('m1', null), protocolCount: 3, informesCount: 2 }] });
        expect(text('[data-testid="count-protocols"]')).toBe('3 protocolos');
        expect(text('[data-testid="count-reports"]')).toBe('2 informes');
        expect(text('table.minimal-table tbody tr td.text-center')).not.toContain('5');
      });

      it('Expedientes: singular «1 protocolo» y «1 informe»; 0 informes también se muestra', () => {
        setup({ meetings: [{ ...meeting('m1', null), protocolCount: 1, informesCount: 1 }] });
        expect(text('[data-testid="count-protocols"]')).toBe('1 protocolo');
        expect(text('[data-testid="count-reports"]')).toBe('1 informe');
      });

      it('Sección III: muestra el resumen cuando revisionesResumen != null', () => {
        openDetail([informe(2, { revisionesResumen: RESUMEN })]);
        expect(
          root().querySelector('[data-testid="detail-reports-reviews-header"]'),
        ).not.toBeNull();
        expect(text('[data-testid="detail-report-reviews"]')).toBe(
          '2 revisores · 1 entregó · 1 Observado',
        );
      });

      it('Sección III: solo las recomendaciones con valor > 0, en plural «entregaron»', () => {
        openDetail([
          informe(2, {
            revisionesResumen: {
              total: 3,
              entregadas: 3,
              recomendaciones: { APROBADO: 2, OBSERVADO: 0, CIERRE_DEFINITIVO: 1 },
            },
          }),
        ]);
        expect(text('[data-testid="detail-report-reviews"]')).toBe(
          '3 revisores · 3 entregaron · 2 Aprobado · 1 Cierre definitivo',
        );
      });

      it("Sección III: celda '—' cuando revisionesResumen null y otro informe sí trae resumen", () => {
        openDetail([informe(2, { revisionesResumen: RESUMEN }), informe(3)]);
        const celdas = Array.from(
          root().querySelectorAll('[data-testid="detail-report-reviews"]'),
        ).map((c) => c.textContent?.trim());
        expect(celdas).toEqual(['2 revisores · 1 entregó · 1 Observado', '—']);
      });

      it('Sección III: la columna Revisiones no aparece cuando todos los resúmenes son null', () => {
        openDetail([informe(2), informe(3)]);
        expect(root().querySelector('[data-testid="detail-reports"]')).not.toBeNull();
        expect(root().querySelector('[data-testid="detail-reports-reviews-header"]')).toBeNull();
        expect(root().querySelector('[data-testid="detail-report-reviews"]')).toBeNull();
        expect(text('[data-testid="detail-reports"] thead') ?? '').not.toContain('Revisiones');
      });
    });
  });
});
