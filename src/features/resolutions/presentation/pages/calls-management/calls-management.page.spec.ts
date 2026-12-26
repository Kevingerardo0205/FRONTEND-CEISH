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
  PendingRenewalRequest,
} from '@domain/entities/meeting.entity';
import { AuthFacade } from '@features/auth/facades/auth.facade';
import { CallsManagementPage } from './calls-management.page';
import { ConfirmationService } from '@shared/ui/confirmation/confirmation.service';
import { fechaHoraEcuador } from '@shared/utils/fecha-ecuador.util';

/** F00 T14d (spec-ui §11 D17): acepta la confirmación abierta, si la hay. */
function confirmar(): void {
  TestBed.inject(ConfirmationService).accept();
}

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

const RENEWALS: PendingRenewalRequest[] = [
  {
    solicitudRenovacionId: 9,
    protocolId: 61,
    ceishCode: 'CEISH-2026-061',
    title: 'Estudio E',
    investigatorName: 'Investigadora de prueba',
    estado: 'SOLICITADA',
    fechaSolicitud: '2026-12-15T14:00:00.000Z',
    fechaVencimientoAprobacion: '2027-01-20',
    fechaVencimientoEfectiva: '2027-02-01',
  },
  {
    solicitudRenovacionId: 12,
    protocolId: 62,
    ceishCode: null,
    title: null,
    investigatorName: null,
    estado: 'APLAZADA',
    fechaSolicitud: null,
    fechaVencimientoAprobacion: '2027-03-10',
    fechaVencimientoEfectiva: '2027-03-10',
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
    solicitudRenovacionId: null,
    tipoHito: null,
    numeroSecuencia: null,
    revisionesResumen: null,
    convocatoriaProtocoloId: null,
    pronunciamiento: null,
    fechaPronunciamiento: null,
    observacionesPleno: null,
    ...extra,
  };
}

describe('CallsManagementPage', () => {
  let fixture: ComponentFixture<CallsManagementPage>;
  let page: CallsManagementPage;
  let repo: jasmine.SpyObj<IMeetingRepositoryPort>;
  let snackBar: jasmine.SpyObj<MatSnackBar>;
  let authFacade: jasmine.SpyObj<AuthFacade>;

  function setup(
    opts: {
      meetings?: Meeting[];
      total?: number;
      places?: MeetingPlaceOption[];
      reports?: PendingFollowUpReport[];
      renewals?: PendingRenewalRequest[];
      /** Permisos del usuario simulado (F04-T03). */
      permisos?: string[];
    } = {},
  ) {
    const meetings = opts.meetings ?? [];
    repo = jasmine.createSpyObj<IMeetingRepositoryPort>('IMeetingRepositoryPort', [
      'list',
      'getById',
      'getPendingProtocols',
      'getPendingFollowUpReports',
      'getPendingRenewalRequests',
      'getPlaces',
      'create',
      'calculateEvalDate',
      'downloadPdf',
      'registrarPronunciamiento',
    ]);
    const permisos = opts.permisos ?? [];
    authFacade = jasmine.createSpyObj<AuthFacade>('AuthFacade', ['hasPermission']);
    authFacade.hasPermission.and.callFake((p: string) => permisos.includes(p));
    repo.list.and.returnValue(
      of({ items: meetings, meta: { total: opts.total ?? meetings.length, page: 1, limit: 10 } }),
    );
    repo.getPendingProtocols.and.returnValue(of(PENDING));
    repo.getPendingFollowUpReports.and.returnValue(of(opts.reports ?? REPORTS));
    repo.getPendingRenewalRequests.and.returnValue(of(opts.renewals ?? RENEWALS));
    repo.getPlaces.and.returnValue(of(opts.places ?? [PLACE]));
    repo.calculateEvalDate.and.returnValue(of('2026-11-11T23:59:00.000Z'));
    repo.registrarPronunciamiento.and.returnValue(of(undefined));
    snackBar = jasmine.createSpyObj<MatSnackBar>('MatSnackBar', ['open']);

    TestBed.configureTestingModule({
      imports: [CallsManagementPage],
      providers: [
        provideNoopAnimations(),
        { provide: IMeetingRepositoryPort, useValue: repo },
        { provide: MatSnackBar, useValue: snackBar },
        { provide: AuthFacade, useValue: authFacade },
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

  describe('confirmación de «Agendar y notificar» (F00 T14d, spec-ui §11 D17 fila 8)', () => {
    function prepararSesion(): void {
      setup();
      repo.create.and.returnValue(of(CREATED));
      page.toggleCreateForm(true);
      page.callForm.patchValue({ meetingDate: '2026-11-18T09:00', locationId: PLACE.id });
      page.onToggleProtocol(87);
      page.onToggleProtocol(42);
    }

    it('abre la confirmación «envio» con tipo, fecha, lugar y cantidades, sin crear la sesión', () => {
      prepararSesion();

      page.onSubmitCall();

      expect(TestBed.inject(ConfirmationService).current()).toEqual(
        jasmine.objectContaining({
          kind: 'envio',
          heading: 'Agendar y notificar la sesión',
          consequence:
            'Se creará la sesión y se enviará la convocatoria. El aviso enviado no se puede retirar.',
          confirmLabel: 'Agendar y notificar',
          summary: [
            { label: 'Tipo', value: 'ORDINARIA' },
            {
              label: 'Fecha y hora',
              value: fechaHoraEcuador(new Date('2026-11-18T09:00').toISOString()),
            },
            { label: 'Lugar', value: PLACE.name },
            { label: 'Protocolos', value: '2' },
            { label: 'Informes', value: '0' },
            { label: 'Renovaciones', value: '0' },
          ],
        }),
      );
      expect(repo.create).not.toHaveBeenCalled();
      TestBed.inject(ConfirmationService).cancel();
    });

    it('Cancelar no crea la sesión y conserva el formulario y la selección', () => {
      prepararSesion();

      page.onSubmitCall();
      TestBed.inject(ConfirmationService).cancel();

      expect(repo.create).not.toHaveBeenCalled();
      expect(page.isSubmitting()).toBeFalse();
      expect(page.selectedVersionIds()).toEqual([87, 42]);
    });
  });

  it('crea la reunión enviando locationId y protocolVersionIds desde versionId', () => {
    setup();
    repo.create.and.returnValue(of(CREATED));

    page.toggleCreateForm(true);
    page.callForm.patchValue({ meetingDate: '2026-11-18T09:00', locationId: PLACE.id });
    page.onToggleProtocol(87);
    page.onToggleProtocol(42);
    page.onSubmitCall();
    confirmar();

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
    confirmar();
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

  describe('solicitudes de renovación (F04-T04)', () => {
    const root = () => fixture.nativeElement as HTMLElement;
    const submitButton = () => root().querySelector<HTMLButtonElement>('button[type="submit"]')!;
    const rows = () =>
      Array.from(
        root().querySelectorAll('[data-testid="pending-renewal-requests"] .minimal-protocol-row'),
      ).map((r) => r.textContent?.replace(/\s+/g, ' ').trim() ?? '');

    function openForm(renewals?: PendingRenewalRequest[]) {
      setup({ renewals });
      page.toggleCreateForm(true);
      page.callForm.patchValue({ meetingDate: '2026-11-18T09:00' });
      fixture.detectChanges();
    }

    it('lista cada solicitud con código, título, estado, vencimiento efectivo e investigador', () => {
      openForm();
      expect(repo.getPendingRenewalRequests).toHaveBeenCalledTimes(1);
      expect(rows()).toEqual([
        'CEISH-2026-061 — Estudio E Solicitada · Vence: 01/02/2027 · IP: Investigadora de prueba',
        'Sin código — Sin título Aplazada · Vence: 10/03/2027 · IP: No registrado',
      ]);
    });

    it('sin solicitudes muestra la frase vacía', () => {
      openForm([]);
      expect(text('[data-testid="pending-renewal-requests"]')).toBe(
        'No hay solicitudes de renovación listas para agendar.',
      );
    });

    it('la casilla suma al contador y a la vista previa, y al repetir la quita', () => {
      openForm();
      expect(text('[data-testid="renewals-title"]')).toContain('(0 seleccionadas)');
      expect(text('[data-testid="preview-renewals"]')).toBe('(Ninguna solicitud de renovación)');

      const row = root().querySelector<HTMLElement>(
        '[data-testid="pending-renewal-requests"] .minimal-protocol-row',
      )!;
      row.click();
      fixture.detectChanges();
      expect(text('[data-testid="renewals-title"]')).toBe(
        '4. Solicitudes de renovación (1 seleccionadas)',
      );
      expect(text('[data-testid="preview-renewals"]')).toBe('CEISH-2026-061: Estudio E');

      row.click();
      fixture.detectChanges();
      expect(page.selectedRenewalIds()).toEqual([]);
    });

    it('solo con renovaciones habilita el envío y manda únicamente renewalRequestIds', () => {
      openForm();
      repo.create.and.returnValue(of(CREATED));
      page.onToggleRenewal(9);
      fixture.detectChanges();
      expect(submitButton().disabled).toBeFalse();

      page.onSubmitCall();
      confirmar();
      const dto = repo.create.calls.mostRecent().args[0];
      expect(dto.renewalRequestIds).toEqual([9]);
      expect(Object.keys(dto)).not.toContain('followUpReportIds');
      expect(Object.keys(dto)).not.toContain('protocolVersionIds');
    });

    it('informes y renovaciones viajan en listas separadas; sin renovaciones no viaja la clave', () => {
      openForm();
      repo.create.and.returnValue(of(CREATED));
      page.onToggleReport(9);
      page.onToggleRenewal(12);
      page.onSubmitCall();
      confirmar();
      const dto = repo.create.calls.mostRecent().args[0];
      expect(dto.followUpReportIds).toEqual([9]);
      expect(dto.renewalRequestIds).toEqual([12]);

      page.toggleCreateForm(true);
      page.callForm.patchValue({ meetingDate: '2026-11-18T09:00' });
      page.onToggleReport(9);
      page.onSubmitCall();
      confirmar();
      expect(Object.keys(repo.create.calls.mostRecent().args[0])).not.toContain(
        'renewalRequestIds',
      );
    });

    it('tras crear limpia la selección y recarga las solicitudes pendientes', () => {
      openForm();
      repo.create.and.returnValue(of(CREATED));
      page.onToggleRenewal(9);
      page.onSubmitCall();
      confirmar();
      expect(page.selectedRenewalIds()).toEqual([]);
      expect(repo.getPendingRenewalRequests).toHaveBeenCalledTimes(2);
    });

    it('sesión posterior al vencimiento: se envía sin aviso y el 409 sale con el texto de la API, sin el código (D19)', () => {
      openForm();
      const mensaje =
        'La sesión del 02/02/2027 es posterior al vencimiento del aval (01/02/2027) de la solicitud de renovación con ID 9; elija una fecha de sesión anterior.';
      repo.create.and.returnValue(
        throwError(
          () =>
            new MeetingApiError(
              'SESION_POSTERIOR_AL_VENCIMIENTO',
              `SESION_POSTERIOR_AL_VENCIMIENTO: ${mensaje}`,
              409,
            ),
        ),
      );
      page.callForm.patchValue({ meetingDate: '2027-02-02T09:00' });
      page.onToggleRenewal(9);
      fixture.detectChanges();
      expect(submitButton().disabled).toBeFalse();
      expect(root().querySelector('[data-testid="meeting-error"]')).toBeNull();

      page.onSubmitCall();
      confirmar();
      fixture.detectChanges();
      expect(repo.create).toHaveBeenCalledTimes(1);
      expect(text('[data-testid="meeting-error"] span')).toBe(mensaje);
      expect(snackBar.open).toHaveBeenCalledWith(`❌ ${mensaje}`, 'Cerrar', { duration: 6000 });
      expect(page.showCreateForm()).toBeTrue();
      expect(page.selectedRenewalIds()).toEqual([9]);
    });

    it('los otros errores de renovación llevan texto propio y el detalle de la API', () => {
      openForm();
      const casos: [MeetingApiError['code'], string][] = [
        ['SOLICITUDES_DUPLICADAS', 'Hay solicitudes de renovación repetidas en la selección.'],
        [
          'SOLICITUD_RENOVACION_NO_ENCONTRADA',
          'Una o más solicitudes de renovación no fueron encontradas.',
        ],
        [
          'SOLICITUD_RENOVACION_NO_AGENDABLE',
          'Solo se pueden agendar solicitudes de renovación solicitadas o aplazadas.',
        ],
        [
          'SOLICITUD_RENOVACION_INFORMES_VENCIDOS',
          'El protocolo tiene informes de seguimiento vencidos; no se puede agendar su renovación.',
        ],
      ];
      page.onToggleRenewal(9);
      for (const [code, base] of casos) {
        repo.create.and.returnValue(
          throwError(() => new MeetingApiError(code, `${code}: detalle`, 409)),
        );
        page.onSubmitCall();
        confirmar();
        expect(page.errorMessage()).toBe(`${base} Detalle: ${code}: detalle`);
      }
    });

    describe('detalle: Sección III con dos tablas (D20, D23)', () => {
      const PROTOCOLO = item(1, { ceishCode: 'CEISH-2026-015' });
      const INFORME = item(2, {
        itemTipo: 'INFORME_SEGUIMIENTO',
        informeEntregadoId: 7,
        ceishCode: 'CEISH-2026-042',
        tipoHito: 'INFORME_AVANCE',
        numeroSecuencia: 2,
      });
      const RENOVACION = item(3, {
        itemTipo: 'SOLICITUD_RENOVACION',
        solicitudRenovacionId: 9,
        ceishCode: 'CEISH-2026-061',
        title: 'Estudio E',
        investigatorName: 'Investigadora de prueba',
      });

      function openDetail(protocols: MeetingProtocol[]) {
        setup({
          meetings: [meeting('m1', null)],
          permisos: ['PLENO_RESULTADO_REGISTRAR'],
        });
        repo.getById.and.returnValue(of({ ...meeting('m1', null), protocols }));
        page.onViewCall(page.meetings()[0]);
        fixture.detectChanges();
      }

      const codes = (testid: string) =>
        Array.from(root().querySelectorAll(`[data-testid="${testid}"] tbody tr`)).map(
          (tr) => tr.querySelectorAll('td')[1]?.textContent?.trim() ?? null,
        );

      it('cada tipo aparece solo en su tabla; `itemTipo` null va a la Sección II', () => {
        openDetail([
          PROTOCOLO,
          INFORME,
          RENOVACION,
          item(4, { itemTipo: null, ceishCode: 'CEISH-2025-001' }),
        ]);
        expect(codes('detail-protocols')).toEqual(['CEISH-2026-015', 'CEISH-2025-001']);
        expect(codes('detail-reports')).toEqual(['CEISH-2026-042']);
        expect(codes('detail-renewals')).toEqual(['CEISH-2026-061']);
        expect(text('[data-testid="meeting-detail"]')).toContain(
          'Solicitudes de renovación del aval (Anexo 25)',
        );
      });

      it('solo con renovaciones: hay Sección III, sin tabla de informes ni pronunciamiento', () => {
        openDetail([RENOVACION]);
        expect(text('[data-testid="detail-section-3"]')).toBe(
          'III. Informes de seguimiento y solicitudes de renovación',
        );
        expect(root().querySelector('[data-testid="detail-reports"]')).toBeNull();
        expect(root().querySelector('[data-testid="pronunciamiento-form"]')).toBeNull();
        const celdas = Array.from(
          root().querySelectorAll('[data-testid="detail-renewals"] tbody td'),
        ).map((td) => td.textContent?.trim());
        expect(celdas).toEqual(['3', 'CEISH-2026-061', 'Estudio E', 'Investigadora de prueba']);
      });

      it('solo con informes: hay Sección III, sin tabla de renovaciones', () => {
        openDetail([INFORME]);
        expect(root().querySelector('[data-testid="detail-section-3"]')).not.toBeNull();
        expect(root().querySelector('[data-testid="detail-renewals"]')).toBeNull();
      });

      it('sin informes ni renovaciones no hay Sección III', () => {
        openDetail([PROTOCOLO]);
        expect(root().querySelector('[data-testid="detail-section-3"]')).toBeNull();
        expect(root().querySelector('[data-testid="detail-renewals"]')).toBeNull();
      });
    });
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
      confirmar();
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
      confirmar();
      expect(repo.create).not.toHaveBeenCalled();
      expect(snackBar.open).toHaveBeenCalledWith(
        '⚠️ Debe seleccionar al menos un protocolo, informe de seguimiento o solicitud de renovación.',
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
      confirmar();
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
      confirmar();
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
      confirmar();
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
      confirmar();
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

    describe('pronunciamiento del pleno (F04-T03)', () => {
      const CP = '5d1f0c2e-7a3b-4c8d-9e0f-1a2b3c4d5e6f';
      const PERMISO = 'PLENO_RESULTADO_REGISTRAR';
      const informe = (extra: Partial<MeetingProtocol> = {}) =>
        item(2, {
          itemTipo: 'INFORME_SEGUIMIENTO',
          informeEntregadoId: 7,
          ceishCode: 'CEISH-2026-042',
          tipoHito: 'INFORME_AVANCE',
          numeroSecuencia: 2,
          convocatoriaProtocoloId: CP,
          ...extra,
        });

      function openWith(protocols: MeetingProtocol[], permisos: string[]) {
        setup({ meetings: [meeting('m1', null, 'CEISH-ORD-003-2026')], permisos });
        repo.getById.and.returnValue(
          of({ ...meeting('m1', null, 'CEISH-ORD-003-2026'), protocols }),
        );
        page.onViewCall(page.meetings()[0]);
        fixture.detectChanges();
      }

      const form = () => root().querySelector('[data-testid="pronunciamiento-form"]');
      const registrar = () =>
        root().querySelector<HTMLButtonElement>('[data-testid="pronunciamiento-registrar"]');
      const dialogo = () => TestBed.inject(ConfirmationService).current();

      function elegir(valor: string, observaciones?: string) {
        const radio = root().querySelector<HTMLInputElement>(
          `[data-testid="pronunciamiento-form"] input[type="radio"][value="${valor}"]`,
        );
        if (!radio) throw new Error(`sin opción ${valor}`);
        radio.checked = true;
        radio.dispatchEvent(new Event('change'));
        if (observaciones !== undefined) {
          const area = root().querySelector<HTMLTextAreaElement>(
            '[data-testid="pronunciamiento-form"] textarea',
          );
          if (!area) throw new Error('sin observaciones');
          area.value = observaciones;
          area.dispatchEvent(new Event('input'));
        }
        fixture.detectChanges();
      }

      it('con el permiso y sin pronunciamiento muestra el formulario con los tres valores', () => {
        openWith([informe()], [PERMISO]);
        expect(form()).not.toBeNull();
        const opciones = Array.from(
          root().querySelectorAll('[data-testid="pronunciamiento-form"] .pron-opcion'),
        ).map((o) => o.textContent?.trim());
        expect(opciones).toEqual(['Aprobado', 'Observado', 'Cierre definitivo']);
        expect(registrar()?.disabled).toBeTrue();
      });

      it('sin el permiso (Presidencia) no hay formulario: «Sin pronunciamiento»', () => {
        openWith([informe()], ['EVALUACION_INFORMES']);
        expect(form()).toBeNull();
        expect(text('[data-testid="pronunciamiento-pendiente"]')).toBe('Sin pronunciamiento');
        expect(authFacade.hasPermission).toHaveBeenCalledWith(PERMISO);
      });

      it('informe pronunciado: chip con valor y fecha en hora de Ecuador y observaciones, sin formulario', () => {
        openWith(
          [
            informe({
              pronunciamiento: 'OBSERVADO',
              // 03:30 UTC del 17 = 22:30 del 16 en Ecuador
              fechaPronunciamiento: '2026-12-17T03:30:00.000Z',
              observacionesPleno: 'Falta el consentimiento firmado.',
            }),
          ],
          [PERMISO],
        );
        expect(form()).toBeNull();
        expect(text('[data-testid="pronunciamiento-chip"]')).toBe('Observado · 16/12/2026, 22:30');
        expect(text('[data-testid="pronunciamiento-observaciones"]')).toBe(
          'Observaciones: Falta el consentimiento firmado.',
        );
      });

      it('informe pronunciado sin observaciones: solo el chip', () => {
        openWith(
          [
            informe({
              pronunciamiento: 'APROBADO',
              fechaPronunciamiento: '2026-12-17T15:00:00.000Z',
            }),
          ],
          [PERMISO],
        );
        expect(text('[data-testid="pronunciamiento-chip"]')).toBe('Aprobado · 17/12/2026, 10:00');
        expect(root().querySelector('[data-testid="pronunciamiento-observaciones"]')).toBeNull();
      });

      it('«Observado» sin observaciones (o solo espacios) no se puede enviar', () => {
        openWith([informe()], [PERMISO]);
        elegir('OBSERVADO', '   ');
        expect(registrar()?.disabled).toBeTrue();
        expect(text('[data-testid="pronunciamiento-aviso"]')).toBe(
          'Con «Observado» las observaciones son obligatorias.',
        );
        page.onRegistrarPronunciamiento(page.detailReports()[0]);
        fixture.detectChanges();
        expect(dialogo()).toBeNull();
        expect(repo.registrarPronunciamiento).not.toHaveBeenCalled();

        elegir('OBSERVADO', 'Falta el consentimiento.');
        expect(registrar()?.disabled).toBeFalse();
        expect(root().querySelector('[data-testid="pronunciamiento-aviso"]')).toBeNull();
      });

      it('«Aprobado» sin observaciones sí se puede enviar (opcionales)', () => {
        openWith([informe()], [PERMISO]);
        elegir('APROBADO');
        expect(registrar()?.disabled).toBeFalse();
      });

      it('pide confirmación antes del PATCH y, al confirmar, envía y recarga el detalle', () => {
        openWith([informe()], [PERMISO]);
        repo.registrarPronunciamiento.and.returnValue(of(undefined));
        elegir('OBSERVADO', '  Falta el consentimiento.  ');
        registrar()?.click();
        fixture.detectChanges();

        expect(repo.registrarPronunciamiento).not.toHaveBeenCalled();
        expect(dialogo()).toEqual(
          jasmine.objectContaining({
            kind: 'decision',
            heading: 'Registrar el pronunciamiento',
            consequence: 'El pronunciamiento no se puede cambiar una vez registrado.',
            confirmLabel: 'Registrar pronunciamiento',
            summary: [
              { label: 'Código', value: jasmine.anything() },
              { label: 'Ítem', value: page.itemReportLabel(page.detailReports()[0]) },
              { label: 'Pronunciamiento', value: 'Observado' },
            ],
          }),
        );

        confirmar();
        fixture.detectChanges();

        expect(repo.registrarPronunciamiento).toHaveBeenCalledOnceWith('m1', CP, {
          pronunciamiento: 'OBSERVADO',
          observaciones: 'Falta el consentimiento.',
        });
        expect(repo.getById).toHaveBeenCalledTimes(2);
        expect(dialogo()).toBeNull();
      });

      it('cancelar el diálogo no envía nada', () => {
        openWith([informe()], [PERMISO]);
        elegir('CIERRE_DEFINITIVO');
        registrar()?.click();
        fixture.detectChanges();
        TestBed.inject(ConfirmationService).cancel();
        fixture.detectChanges();
        expect(dialogo()).toBeNull();
        expect(repo.registrarPronunciamiento).not.toHaveBeenCalled();
      });

      it('409: muestra el mensaje del backend en la fila y recarga el detalle', () => {
        openWith([informe()], [PERMISO]);
        repo.registrarPronunciamiento.and.returnValue(
          throwError(
            () =>
              new MeetingApiError(
                'DESCONOCIDO',
                'La reunión de esta convocatoria aún no se ha realizado.',
                409,
              ),
          ),
        );
        elegir('APROBADO');
        registrar()?.click();
        fixture.detectChanges();
        confirmar();
        fixture.detectChanges();

        expect(text('[data-testid="pronunciamiento-error"]')).toBe(
          'La reunión de esta convocatoria aún no se ha realizado.',
        );
        expect(repo.getById).toHaveBeenCalledTimes(2);
      });

      it('otro error: mensaje legible en la fila, sin recarga', () => {
        openWith([informe()], [PERMISO]);
        repo.registrarPronunciamiento.and.returnValue(
          throwError(() => new MeetingApiError('VALIDACION', 'VALIDACION', 400)),
        );
        elegir('APROBADO');
        page.onRegistrarPronunciamiento(page.detailReports()[0]);
        confirmar();
        fixture.detectChanges();
        expect(text('[data-testid="pronunciamiento-error"]')).toBe(
          'Los datos enviados no son válidos.',
        );
        expect(repo.getById).toHaveBeenCalledTimes(1);
      });

      it('la columna Revisiones sigue visible junto al formulario', () => {
        openWith(
          [
            informe({
              revisionesResumen: {
                total: 2,
                entregadas: 1,
                recomendaciones: { APROBADO: 0, OBSERVADO: 1, CIERRE_DEFINITIVO: 0 },
              },
            }),
          ],
          [PERMISO],
        );
        expect(form()).not.toBeNull();
        expect(text('[data-testid="detail-report-reviews"]')).toBe(
          '2 revisores · 1 entregó · 1 Observado',
        );
      });

      it('sin convocatoriaProtocoloId (backend anterior) no hay formulario', () => {
        openWith([informe({ convocatoriaProtocoloId: null })], [PERMISO]);
        expect(form()).toBeNull();
      });
    });
  });

  describe('fechas en hora de Ecuador (F04-T03, D17)', () => {
    /**
     * El navegador de las pruebas corre en la zona del equipo (UTC-5 en el de desarrollo, igual
     * que Ecuador), así que el valor solo no distingue «sin zona» de «zona de Ecuador». Como en
     * `fecha-ecuador.util.spec.ts`, se comprueba además la zona con la que se formatea.
     */
    /** Instantes (ISO) que se formatearon con `timeZone: 'America/Guayaquil'`. */
    function espiarInstantesEnEcuador(): Set<string> {
      const Original = Intl.DateTimeFormat;
      const enEcuador = new Set<string>();
      // `function` (no flecha): el espía se invoca con `new`.
      spyOn(Intl, 'DateTimeFormat').and.callFake(function (
        locales?: string | string[],
        options?: Intl.DateTimeFormatOptions,
      ) {
        const formato = new Original(locales, options);
        const partes = formato.formatToParts.bind(formato);
        formato.formatToParts = (fecha?: Date | number) => {
          if (options?.timeZone === 'America/Guayaquil' && fecha !== undefined) {
            enEcuador.add(new Date(fecha).toISOString());
          }
          return partes(fecha);
        };
        return formato;
      } as typeof Intl.DateTimeFormat);
      return enEcuador;
    }

    it('lista: meetingDate en UTC del día siguiente sale con el día y la hora de Ecuador', () => {
      const enEcuador = espiarInstantesEnEcuador();
      // 03:30 UTC del 18 = 22:30 del 17 en Ecuador
      setup({ meetings: [meeting('m1', '2026-12-18T03:30:00.000Z')] });
      expect(text('[data-testid="list-meeting-date"]')).toBe('17/12/2026, 22:30');
      expect(enEcuador.has('2026-12-18T03:30:00.000Z')).toBeTrue();
    });

    it('detalle: meetingDate y evalSubmissionDeadline en hora de Ecuador', () => {
      const enEcuador = espiarInstantesEnEcuador();
      setup({ meetings: [meeting('m1', null)] });
      repo.getById.and.returnValue(
        of({
          // 02:15 UTC del 19 = 21:15 del 18; 04:59 UTC del 11 = 23:59 del 10 (Ecuador)
          ...meeting('m1', '2026-12-19T02:15:00.000Z'),
          evalSubmissionDeadline: '2026-12-11T04:59:00.000Z',
          protocols: [],
        }),
      );
      page.onViewCall(page.meetings()[0]);
      fixture.detectChanges();
      expect(text('[data-testid="detail-meeting-date"]')).toBe('18/12/2026, 21:15');
      expect(text('[data-testid="detail-eval-deadline"]')).toBe(
        '· Entrega de evaluaciones: 10/12/2026, 23:59',
      );
      expect(enEcuador.has('2026-12-19T02:15:00.000Z')).toBeTrue();
      expect(enEcuador.has('2026-12-11T04:59:00.000Z')).toBeTrue();
    });
  });
});
