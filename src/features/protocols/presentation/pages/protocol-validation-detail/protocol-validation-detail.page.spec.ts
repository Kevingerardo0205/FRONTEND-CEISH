import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { ActivatedRoute, provideRouter, Router } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { of, throwError } from 'rxjs';

import { ProtocolValidationDetailPage } from './protocol-validation-detail.page';
import { LoadValidationDetailUseCase } from '../../../application/use-cases/load-validation-detail.use-case';
import { ValidateChecklistItemUseCase } from '../../../application/use-cases/validate-checklist-item.use-case';
import { FinalizeDocumentaryValidationUseCase } from '../../../application/use-cases/finalize-documentary-validation.use-case';
import { DownloadProtocolDocumentUseCase } from '../../../application/use-cases/download-protocol-document.use-case';
import { ProtocolWorkspaceService } from '../../../application/services/protocol-workspace.service';
import { ValidationDetailResponse } from '@domain/entities/protocol.entity';
import { IEvaluationRepositoryPort } from '@domain/ports/IEvaluationRepositoryPort';
import { IProtocolRepositoryPort } from '@domain/ports/IProtocolRepositoryPort';
import { ProtocolApiAdapter } from '@infrastructure/adapters/protocol-api.adapter';
import { LoadActiveAssignmentsUseCase } from '@features/evaluations/application/load-active-assignments.use-case';
import { ProtocolHeaderPort } from '../../../domain/protocol-header';
import { RoleCode } from '@domain/value-objects/role.vo';
import { S3StorageService } from '@infrastructure/services/s3-storage.service';
import { AuthFacade } from '@features/auth/facades/auth.facade';
import { ActiveRoleFacade } from '@features/shell/application/active-role.facade';
import { ProtocoloService } from '@features/investigador/application/services/protocolo.service';
import { ConfirmationService } from '@shared/ui/confirmation/confirmation.service';

/**
 * F10 S-1e (D17 (4), EARS 45): la pestaña Validación del espacio elige la vista con el rol activo
 * (`WORKSPACE_ACTION_ROLES.SUBMIT_CORRECTIONS`). Plantilla real, dentro del espacio.
 *
 * Dato de prueba: el campo antiguo `currentUser().rol` lleva un rol distinto del rol activo, solo
 * para asegurar que se usa el rol activo (si el código volviera a `.rol`, la prueba fallaría).
 * Esas cuentas no existen: el rol INVESTIGADOR es exclusivo (D17 (1)). La página ya no usa
 * `AuthFacade`; el simulado se da para que una vuelta a `.rol` falle por la comprobación y no por
 * el inyector.
 * EVALUADOR no abre la pestaña (guard D10, `workspace-routes.spec.ts`); PRESIDENTE la abre en
 * solo lectura desde F11 EP2 (bloque de abajo).
 */
describe('ProtocolValidationDetailPage - vista por rol activo (F10 D17)', () => {
  const SECRETARIA_ACTION = 'NOTIFICAR OBSERVACIONES AL INVESTIGADOR';
  const INVESTIGADOR_ACTION = 'ENVIAR SUBSANACIÓN';

  const DETAIL: ValidationDetailResponse = {
    header: {
      id: 5,
      ceishCode: 'TRÁMITE EN PROCESO',
      title: 'Estudio de prueba del investigador',
      submissionDate: '2026-11-10',
      investigator: 'Usuario Prueba',
      studyType: 'INVESTIGACION',
    },
    checklist: [
      {
        id: 1,
        code: 'DOC_1',
        name: 'Documento de prueba',
        status: 'RECHAZADO',
        observations: 'Falta la firma',
        attachedDocument: null,
      },
    ],
    globalStatus: {
      isComplete: false,
      status: 'REQUIERE_SUBSANACION_DOC',
      hasMissingItems: true,
      missingItemsList: 'Documento de prueba',
      submissionDeadline: null,
    },
  };

  async function render(
    active: RoleCode,
    legacyRol: string,
    status = 'REQUIERE_SUBSANACION_DOC',
  ): Promise<{ page: ProtocolValidationDetailPage; el: HTMLElement }> {
    await TestBed.configureTestingModule({
      imports: [ProtocolValidationDetailPage, NoopAnimationsModule],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { params: { id: '5' } }, parent: null } },
        {
          provide: LoadValidationDetailUseCase,
          useValue: { execute: jasmine.createSpy('execute').and.returnValue(of(DETAIL)) },
        },
        { provide: ValidateChecklistItemUseCase, useValue: {} },
        { provide: FinalizeDocumentaryValidationUseCase, useValue: {} },
        { provide: DownloadProtocolDocumentUseCase, useValue: {} },
        { provide: S3StorageService, useValue: {} },
        { provide: ProtocoloService, useValue: {} },
        {
          provide: ProtocolWorkspaceService,
          useValue: { protocol: signal({ id: '5', status }) },
        },
        { provide: ActiveRoleFacade, useValue: { activeRole: signal<RoleCode | null>(active) } },
        { provide: AuthFacade, useValue: { currentUser: () => ({ rol: legacyRol }) } },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(ProtocolValidationDetailPage);
    fixture.detectChanges();
    return { page: fixture.componentInstance, el: fixture.nativeElement as HTMLElement };
  }

  it('con SECRETARIA activa muestra la vista de la Secretaría, sin "Enviar subsanación"', async () => {
    // Dato de prueba (cuenta que no existe): campo antiguo INVESTIGADOR, rol activo SECRETARIA.
    const { page, el } = await render('SECRETARIA', 'INVESTIGADOR');

    expect(page.isInvestigador()).toBeFalse();
    expect(el.textContent).toContain(SECRETARIA_ACTION);
    expect(el.textContent).not.toContain(INVESTIGADOR_ACTION);
  });

  it('con INVESTIGADOR activo y el protocolo por subsanar muestra "Enviar subsanación", sin la acción de la Secretaría', async () => {
    // Dato de prueba (cuenta que no existe): campo antiguo SECRETARIA, rol activo INVESTIGADOR.
    const { page, el } = await render('INVESTIGADOR', 'SECRETARIA');

    expect(page.isInvestigador()).toBeTrue();
    expect(page.isSubsanacionMode()).toBeTrue();
    expect(el.textContent).toContain(INVESTIGADOR_ACTION);
    expect(el.textContent).not.toContain(SECRETARIA_ACTION);
  });

  it('con INVESTIGADOR activo y el protocolo en evaluación queda solo lectura, sin ninguna de las dos acciones', async () => {
    // Dato de prueba (cuenta que no existe): campo antiguo SECRETARIA, rol activo INVESTIGADOR.
    const { page, el } = await render('INVESTIGADOR', 'SECRETARIA', 'EN_EVALUACION');

    expect(page.isReadOnlyMode()).toBeTrue();
    expect(el.textContent).not.toContain(INVESTIGADOR_ACTION);
    expect(el.textContent).not.toContain(SECRETARIA_ACTION);
  });

  for (const active of ['PRESIDENTE', 'EVALUADOR'] as RoleCode[]) {
    it(`con ${active} activo no da la vista de subsanación`, async () => {
      // Dato de prueba (cuenta que no existe): campo antiguo INVESTIGADOR.
      const { page } = await render(active, 'INVESTIGADOR');

      expect(page.isInvestigador()).toBeFalse();
      expect(page.isSubsanacionMode()).toBeFalse();
    });
  }
});

/**
 * F11 EP2 (spec-ui §4, EARS F11-2 a F11-7): con PRESIDENTE activa la pestaña Validación es de solo
 * lectura; con la recepción ya validada (`isFinalized`) el cuadro de observaciones generales de la
 * SECRETARIA queda deshabilitado (V9). Plantilla real, dentro del espacio. Datos de prueba ficticios.
 */
describe('ProtocolValidationDetailPage - solo lectura de la PRESIDENTE (F11 EP2)', () => {
  const GENERAL_OBSERVATIONS = 'Falta la firma del tutor en el anexo de prueba';

  function detail(finalized: boolean): ValidationDetailResponse {
    return {
      header: {
        id: 7,
        ceishCode: finalized ? 'CEISH-PRUEBA-001' : 'CEISH-PRUEBA-002',
        title: 'Estudio de prueba para la lectura',
        submissionDate: '2026-11-10',
        investigator: 'Usuario Prueba',
        studyType: 'INVESTIGACION',
      },
      checklist: [
        {
          id: 11,
          code: 'DOC_1',
          name: 'Documento de prueba',
          status: finalized ? 'APROBADO' : 'RECHAZADO',
          observations: finalized ? null : 'Página ilegible',
          attachedDocument: {
            id: 99,
            fileName: 'documento-prueba.pdf',
            path: 'protocols/7/documento-prueba.pdf',
            isValidated: finalized,
            uploadedAt: '2026-11-10',
            originalPageCount: 4,
            pageCount: 3,
          },
        },
      ],
      globalStatus: {
        // Como responde el backend: nunca refleja la recepción cerrada (TSK-F02-13).
        isComplete: false,
        status: 'PENDIENTE_SUBSANACION',
        hasMissingItems: !finalized,
        missingItemsList: GENERAL_OBSERVATIONS,
        submissionDeadline: null,
      },
    };
  }

  let validateItem: jasmine.Spy;
  let finalize: jasmine.Spy;
  let downloadUrl: jasmine.Spy;

  async function render(
    active: RoleCode,
    finalized: boolean,
  ): Promise<{ page: ProtocolValidationDetailPage; el: HTMLElement }> {
    validateItem = jasmine.createSpy('validateItem').and.returnValue(of({}));
    finalize = jasmine.createSpy('finalize').and.returnValue(of({}));
    downloadUrl = jasmine
      .createSpy('getDocumentDownloadUrl')
      .and.returnValue(of({ downloadUrl: 'https://ejemplo.invalid/documento-prueba.pdf' }));
    const status = finalized ? 'COMPLETO' : 'EN_REVISION_SECRETARIA';
    await TestBed.configureTestingModule({
      imports: [ProtocolValidationDetailPage, NoopAnimationsModule],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { params: { id: '7' } }, parent: null } },
        {
          provide: LoadValidationDetailUseCase,
          useValue: { execute: jasmine.createSpy('execute').and.returnValue(of(detail(finalized))) },
        },
        { provide: ValidateChecklistItemUseCase, useValue: { execute: validateItem } },
        { provide: FinalizeDocumentaryValidationUseCase, useValue: { execute: finalize } },
        { provide: DownloadProtocolDocumentUseCase, useValue: {} },
        { provide: S3StorageService, useValue: { getDocumentDownloadUrl: downloadUrl } },
        { provide: ProtocoloService, useValue: {} },
        {
          provide: ProtocolWorkspaceService,
          useValue: { protocol: signal({ id: '7', status }) },
        },
        { provide: ActiveRoleFacade, useValue: { activeRole: signal<RoleCode | null>(active) } },
        { provide: AuthFacade, useValue: { currentUser: () => ({ rol: active }) } },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(ProtocolValidationDetailPage);
    fixture.detectChanges();
    // El `[disabled]` de ngModel se aplica después de un ciclo.
    await fixture.whenStable();
    fixture.detectChanges();
    return { page: fixture.componentInstance, el: fixture.nativeElement as HTMLElement };
  }

  for (const finalized of [false, true]) {
    const label = finalized ? 'con la recepción validada' : 'en revisión de la Secretaría';

    it(`PRESIDENTE ${label}: sin Aprobar ni Rechazar ni campos de páginas u observación (F11-2)`, async () => {
      const { el } = await render('PRESIDENTE', finalized);

      expect(el.querySelectorAll('.btn-group-validation').length).toBe(0);
      expect(el.querySelectorAll('input.pages-input').length).toBe(0);
      expect(el.querySelectorAll('input.mini-input').length).toBe(0);
    });

    it(`PRESIDENTE ${label}: sin el cuadro de observaciones generales (F11-2)`, async () => {
      const { el } = await render('PRESIDENTE', finalized);

      expect(el.querySelectorAll('textarea').length).toBe(0);
    });

    it(`PRESIDENTE ${label}: sin Finalizar, sin constancia y sin aviso legal (F11-2, V8)`, async () => {
      const { el } = await render('PRESIDENTE', finalized);

      expect(el.querySelectorAll('.btn-finalize').length).toBe(0);
      expect(el.querySelectorAll('.btn-cert').length).toBe(0);
      expect(el.querySelectorAll('.legal-disclaimer').length).toBe(0);
    });

    it(`PRESIDENTE ${label}: ve estado, páginas, observaciones y progreso en lectura (F11-3)`, async () => {
      const { page, el } = await render('PRESIDENTE', finalized);

      expect(page.canValidate()).toBeFalse();
      expect(page.isReadOnlyMode()).toBeTrue();
      const badge = el.querySelector('.badge-status-simple');
      expect(badge?.textContent?.trim()).toBe(finalized ? 'APROBADO' : 'RECHAZADO');
      expect(el.textContent).toContain('Decl: 4');
      expect(el.textContent).toContain('Validadas: 3');
      expect(el.textContent).toContain('Observaciones de la Secretaría');
      expect(el.textContent).toContain(GENERAL_OBSERVATIONS);
      expect(el.querySelector('.progress-container')?.textContent).toContain(
        'Progreso de validación',
      );
      if (!finalized) {
        expect(el.querySelector('.observations-display-box')?.textContent).toContain(
          'Página ilegible',
        );
      }
    });
  }

  it('PRESIDENTE abre el documento con «Ver documento cargado» (F11-4)', async () => {
    const open = spyOn(window, 'open');
    const { el } = await render('PRESIDENTE', false);

    const button = el.querySelector<HTMLButtonElement>('td button[mat-icon-button]');
    button?.click();

    expect(downloadUrl).toHaveBeenCalledOnceWith(99);
    expect(open).toHaveBeenCalledOnceWith('https://ejemplo.invalid/documento-prueba.pdf', '_blank');
  });

  it('PRESIDENTE: validar, cambiar páginas y finalizar no llaman al backend (F11-5)', async () => {
    const { page } = await render('PRESIDENTE', false);
    const item = page.checklist()[0];

    page.onValidateItem(item, 1);
    page.onChangePageCount(item);
    page.onFinalize();

    expect(validateItem).not.toHaveBeenCalled();
    expect(finalize).not.toHaveBeenCalled();
  });

  it('SECRETARIA con la recepción validada: el cuadro de observaciones generales está deshabilitado (F11-6, V9)', async () => {
    const { page, el } = await render('SECRETARIA', true);

    expect(page.isFinalized()).toBeTrue();
    expect(el.querySelector('textarea')?.disabled).toBeTrue();
  });

  it('SECRETARIA en revisión: conserva el cuadro editable y sus controles (F11-7)', async () => {
    const { page, el } = await render('SECRETARIA', false);

    expect(page.canValidate()).toBeTrue();
    expect(el.querySelector('textarea')?.disabled).toBeFalse();
    expect(el.querySelectorAll('.btn-group-validation').length).toBe(1);
    expect(el.querySelectorAll('.btn-finalize').length).toBe(1);
    expect(el.querySelectorAll('.btn-cert').length).toBe(1);
  });

  describe('aviso «Consulta en solo lectura» (d5ed5bb, condición !canValidate() && !isInvestigador())', () => {
    const BANNER = '.president-readonly-banner';

    it('la PRESIDENTE lo ve, con su texto', async () => {
      const { el } = await render('PRESIDENTE', false);

      const banner = el.querySelector(BANNER);
      expect(banner).not.toBeNull();
      expect(banner?.textContent).toContain('Consulta en solo lectura');
      expect(banner?.textContent).toContain('esta vista no permite modificarlos');
    });

    for (const finalized of [false, true]) {
      it(`la SECRETARIA no lo ve (${finalized ? 'con la recepción validada' : 'en revisión'})`, async () => {
        const { el } = await render('SECRETARIA', finalized);

        expect(el.querySelector(BANNER)).toBeNull();
      });
    }

    it('el INVESTIGADOR no lo ve', async () => {
      const { el } = await render('INVESTIGADOR', false);

      expect(el.querySelector(BANNER)).toBeNull();
    });
  });
});

/**
 * F02 T02-12 (E18, criterios 21 a 24): la recepción está cerrada según el `receptionStatus` de
 * `GET /protocols/:id`. Servicio del espacio, adaptador y caso de uso de carga reales sobre HTTP
 * simulado; `validation-detail` responde como el backend de hoy: su estado nunca es el de la
 * recepción (TSK-F02-13). Datos ficticios.
 */
/** F00 T14d (spec-ui §11 D17 fila 6): «Finalizar revisión» abre la confirmación; se confirma. */
function pulsarYConfirmar(boton: () => HTMLButtonElement): void {
  boton().click();
  TestBed.inject(ConfirmationService).accept();
}

describe('ProtocolValidationDetailPage - recepción cerrada (F02 T02-12)', () => {
  const FINALIZAR = 'FINALIZAR REVISIÓN Y GENERAR CONSTANCIA';
  const FINALIZADA = 'REVISIÓN FINALIZADA';
  const CODIGO = 'CEISH-PRUEBA-009';

  interface Escenario {
    version: 1 | 2;
    receptionStatus: string;
    ceishCode: string | null;
    rol?: RoleCode;
    /** T02-13: estado y documento de la última fila; por defecto, aprobada y con documento. */
    ultimaFila?: { status: string; observations: string | null; conDocumento: boolean };
    /** T02-13: caso de uso real, para ver las peticiones que salen. */
    finalizarReal?: boolean;
  }

  let http: HttpTestingController;
  let finalize: jasmine.Spy;
  let openDialog: jasmine.Spy;
  let openSnackBar: jasmine.Spy;

  const esProtocolo = (r: { method: string; url: string }) =>
    r.method === 'GET' && r.url.endsWith('/protocols/9');
  const esDetalle = (r: { method: string; url: string }) =>
    r.method === 'GET' && r.url.endsWith('/reception/protocol/9/validation-detail');

  const protocolBody = (e: Escenario) => ({
    statusCode: 200,
    message: 'Success',
    data: {
      id: 9,
      ceishCode: e.ceishCode,
      title: 'Estudio ficticio',
      version: `${e.version}.0`,
      receptionStatus: e.receptionStatus,
      statusId: e.version === 2 ? 21 : null,
    },
  });

  const detailBody = (e: Escenario) => ({
    statusCode: 200,
    message: 'Success',
    data: {
      header: {
        id: 9,
        ceishCode: e.ceishCode ?? 'TRÁMITE EN PROCESO',
        title: 'Estudio ficticio',
        submissionDate: '2026-12-10',
        investigator: 'Usuario Prueba',
        studyType: 'Observacional',
      },
      checklist: Array.from({ length: 12 }, (_, i) => ({
        id: i + 1,
        code: `DOC_${i + 1}`,
        name: `Documento ${i + 1}`,
        status: 'APROBADO',
        observations: null,
        attachedDocument: {
          id: 100 + i,
          fileName: `documento-${i + 1}.pdf`,
          path: `protocols/9/documento-${i + 1}.pdf`,
          isValidated: true,
          uploadedAt: '2026-12-10',
          pageCount: e.version === 2 ? 0 : 3,
        },
        ...(i === 11 && e.ultimaFila
          ? {
              status: e.ultimaFila.status,
              observations: e.ultimaFila.observations,
              ...(e.ultimaFila.conDocumento ? {} : { attachedDocument: null }),
            }
          : {}),
      })),
      globalStatus: {
        isComplete: false,
        status: e.version === 2 ? 'EVALUACION_SUBSANACIONES' : 'PENDIENTE_SUBSANACION',
        version: e.version,
        hasMissingItems: false,
        missingItemsList: null,
        submissionDeadline: null,
      },
    },
  });

  async function render(e: Escenario) {
    finalize = jasmine.createSpy('finalize').and.returnValue(of({ ceishCode: CODIGO }));
    await TestBed.configureTestingModule({
      imports: [ProtocolValidationDetailPage, NoopAnimationsModule],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        ProtocolWorkspaceService,
        { provide: IProtocolRepositoryPort, useExisting: ProtocolApiAdapter },
        { provide: IEvaluationRepositoryPort, useValue: {} },
        { provide: ProtocolHeaderPort, useValue: { get: () => of(null) } },
        { provide: LoadActiveAssignmentsUseCase, useValue: {} },
        { provide: ActivatedRoute, useValue: { snapshot: { params: { id: '9' } }, parent: null } },
        { provide: ValidateChecklistItemUseCase, useValue: {} },
        e.finalizarReal
          ? []
          : { provide: FinalizeDocumentaryValidationUseCase, useValue: { execute: finalize } },
        { provide: S3StorageService, useValue: {} },
        { provide: ProtocoloService, useValue: {} },
        {
          provide: ActiveRoleFacade,
          useValue: { activeRole: signal<RoleCode | null>(e.rol ?? 'SECRETARIA') },
        },
      ],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
    // El espacio pide el protocolo antes de mostrar la pestaña.
    TestBed.inject(ProtocolWorkspaceService).loadProtocol('9').subscribe();
    http.expectOne(esProtocolo).flush(protocolBody(e));

    const fixture = TestBed.createComponent(ProtocolValidationDetailPage);
    openDialog = spyOn(
      (fixture.componentInstance as unknown as { dialog: MatDialog }).dialog,
      'open',
    ).and.returnValue({ afterClosed: () => of() } as unknown as ReturnType<MatDialog['open']>);
    openSnackBar = spyOn(
      (fixture.componentInstance as unknown as { snackBar: MatSnackBar }).snackBar,
      'open',
    );
    fixture.detectChanges();
    http.expectOne(esDetalle).flush(detailBody(e));
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const boton = () => el.querySelector<HTMLButtonElement>('.btn-finalize') as HTMLButtonElement;
    return { fixture, el, boton };
  }

  afterEach(() => http.verify());

  const V2_EN_REVISION: Escenario = {
    version: 2,
    receptionStatus: 'EN_REVISION_SECRETARIA',
    ceishCode: CODIGO,
  };

  it('v2 con código CEISH, en revisión y 12/12 aprobados: botón habilitado para finalizar (21)', async () => {
    const { el, boton } = await render(V2_EN_REVISION);

    expect(el.textContent).toContain('12 /');
    expect(boton().disabled).toBeFalse();
    expect(boton().textContent).toContain(FINALIZAR);
  });

  it('v2: pulsar el botón llama a FinalizeDocumentaryValidationUseCase (21)', async () => {
    const { boton } = await render(V2_EN_REVISION);

    pulsarYConfirmar(boton);

    expect(finalize).toHaveBeenCalledOnceWith('9');
    http.expectOne(esProtocolo);
    http.expectOne(esDetalle);
  });

  it('v1 sin código y con todo revisado: botón habilitado (22)', async () => {
    const { boton } = await render({
      version: 1,
      receptionStatus: 'EN_REVISION_SECRETARIA',
      ceishCode: null,
    });

    expect(boton().disabled).toBeFalse();
    expect(boton().textContent).toContain(FINALIZAR);
  });

  for (const version of [1, 2] as const) {
    for (const receptionStatus of ['COMPLETO', 'INCOMPLETO', 'ARCHIVADO']) {
      it(`v${version} con la recepción ${receptionStatus}: deshabilitado y «REVISIÓN FINALIZADA» (23)`, async () => {
        const { boton } = await render({ version, receptionStatus, ceishCode: CODIGO });

        expect(boton().disabled).toBeTrue();
        expect(boton().textContent).toContain(FINALIZADA);
      });
    }
  }

  for (const escenario of [
    V2_EN_REVISION,
    { version: 1, receptionStatus: 'EN_REVISION_SECRETARIA', ceishCode: null } as Escenario,
  ]) {
    it(`v${escenario.version}: al finalizar recarga protocolo y detalle y queda cerrada (24)`, async () => {
      const { fixture, el, boton } = await render(escenario);

      pulsarYConfirmar(boton);
      const cerrado: Escenario = {
        ...escenario,
        receptionStatus: 'COMPLETO',
        ceishCode: CODIGO,
      };
      http.expectOne(esProtocolo).flush(protocolBody(cerrado));
      http.expectOne(esDetalle).flush(detailBody(cerrado));
      fixture.detectChanges();

      expect(openDialog).toHaveBeenCalledTimes(1);
      expect(boton().disabled).toBeTrue();
      expect(boton().textContent).toContain(FINALIZADA);
      expect(el.querySelector('.btn-cert')).not.toBeNull();
    });
  }

  describe('confirmación de «Finalizar revisión» (F00 T14d, spec-ui §11 D17 fila 6)', () => {
    it('abre la confirmación «decision» con título y documentos aprobados, sin llamar al backend', async () => {
      const { boton } = await render(V2_EN_REVISION);

      boton().click();

      expect(TestBed.inject(ConfirmationService).current()).toEqual(
        jasmine.objectContaining({
          kind: 'decision',
          heading: 'Finalizar la revisión de documentos',
          consequence: 'Se generará el código CEISH del protocolo y la recepción quedará cerrada.',
          confirmLabel: 'Finalizar revisión',
          summary: [
            { label: 'Título', value: 'Estudio ficticio' },
            { label: 'Documentos aprobados', value: '12 de 12' },
          ],
        }),
      );
      expect(finalize).not.toHaveBeenCalled();
      TestBed.inject(ConfirmationService).cancel();
    });

    it('Cancelar no finaliza, no recarga y deja el botón habilitado', async () => {
      const { fixture, boton } = await render(V2_EN_REVISION);

      boton().click();
      TestBed.inject(ConfirmationService).cancel();
      fixture.detectChanges();

      expect(finalize).not.toHaveBeenCalled();
      http.expectNone(esProtocolo);
      expect(boton().disabled).toBeFalse();
    });
  });

  it('si finalizar falla no recarga nada y el botón sigue habilitado', async () => {
    const { fixture, boton } = await render(V2_EN_REVISION);
    finalize.and.returnValue(throwError(() => new Error('Fallo de prueba')));

    pulsarYConfirmar(boton);
    fixture.detectChanges();

    http.expectNone(esProtocolo);
    http.expectNone(esDetalle);
    expect(boton().disabled).toBeFalse();
  });

  for (const [receptionStatus, visible] of [
    ['COMPLETO', true],
    ['INCOMPLETO', false],
    ['EN_REVISION_SECRETARIA', false],
  ] as const) {
    it(`INVESTIGADOR en v2 ${receptionStatus}: ${visible ? 've' : 'no ve'} la descarga de la constancia (E18)`, async () => {
      const { el } = await render({
        version: 2,
        receptionStatus,
        ceishCode: CODIGO,
        rol: 'INVESTIGADOR',
      });

      expect(!!el.querySelector('.btn-cert')).toBe(visible);
    });
  }

  /** F02 T02-13 (E19): caso de uso real; `http.verify()` falla si sale cualquier otra petición. */
  describe('una sola llamada de cierre (F02 T02-13)', () => {
    const NOTIFICAR = 'NOTIFICAR OBSERVACIONES AL INVESTIGADOR';
    const AVISO = '.general-observations-hint';
    const ABIERTA: Escenario = {
      version: 1,
      receptionStatus: 'EN_REVISION_SECRETARIA',
      ceishCode: null,
      finalizarReal: true,
    };
    const CERRADA: Escenario = { ...ABIERTA, receptionStatus: 'COMPLETO', ceishCode: CODIGO };

    const esCierre = (r: { method: string; url: string }) =>
      r.method !== 'GET' && r.url.includes('/reception/protocol/9/');

    /** La única petición de cierre: `POST …/finalize` sin datos. */
    const unicoCierre = () => {
      const cierres = http.match(esCierre);
      expect(cierres.map((c) => `${c.request.method} ${c.request.url.split('/').pop()}`)).toEqual([
        'POST finalize',
      ]);
      expect(cierres[0].request.body).toEqual({});
      return cierres[0];
    };

    const recargar = (e: Escenario) => {
      http.expectOne(esProtocolo).flush(protocolBody(e));
      http.expectOne(esDetalle).flush(detailBody(e));
    };

    const conflicto = (message: string) =>
      [
        { statusCode: 409, message },
        { status: 409, statusText: 'Conflict' },
      ] as const;

    it('todo aprobado: solo POST finalize y aparece el diálogo de éxito (25)', async () => {
      const { boton } = await render(ABIERTA);

      pulsarYConfirmar(boton);
      unicoCierre().flush({
        statusCode: 201,
        message: 'Success',
        data: { status: 'COMPLETO', ceishCode: CODIGO },
      });
      recargar(CERRADA);

      expect(openDialog).toHaveBeenCalledTimes(1);
      expect(openSnackBar).not.toHaveBeenCalled();
    });

    it('con un requisito rechazado: la misma y única petición (26)', async () => {
      const { boton } = await render({
        ...ABIERTA,
        ultimaFila: { status: 'RECHAZADO', observations: 'Falta la firma', conDocumento: true },
      });

      expect(boton().textContent).toContain(NOTIFICAR);
      pulsarYConfirmar(boton);
      unicoCierre().flush({ statusCode: 201, message: 'Success', data: { status: 'INCOMPLETO' } });
      recargar({ ...ABIERTA, receptionStatus: 'INCOMPLETO' });
    });

    it('requisito opcional sin documento y obligatorios aprobados: solo POST finalize (27)', async () => {
      const { fixture, boton } = await render({
        ...ABIERTA,
        ultimaFila: { status: 'NO_PRESENTADO', observations: null, conDocumento: false },
      });

      expect(boton().disabled).toBeFalse();
      pulsarYConfirmar(boton);
      unicoCierre().flush({
        statusCode: 201,
        message: 'Success',
        data: { status: 'COMPLETO', ceishCode: CODIGO },
      });
      recargar(CERRADA);
      fixture.detectChanges();

      expect(boton().textContent).toContain(FINALIZADA);
    });

    it('409 de recepción cerrada: recarga sin error y queda «REVISIÓN FINALIZADA» (28)', async () => {
      const { fixture, boton } = await render(ABIERTA);

      pulsarYConfirmar(boton);
      unicoCierre().flush(...conflicto('La recepción de la versión vigente ya está cerrada'));
      recargar(CERRADA);
      fixture.detectChanges();

      expect(openSnackBar).not.toHaveBeenCalled();
      expect(openDialog).not.toHaveBeenCalled();
      expect(boton().disabled).toBeTrue();
      expect(boton().textContent).toContain(FINALIZADA);
    });

    it('409 con la recepción abierta: muestra el mensaje del backend y el botón sigue (28)', async () => {
      const { fixture, boton } = await render(ABIERTA);

      pulsarYConfirmar(boton);
      unicoCierre().flush(...conflicto('Hay requisitos solicitados sin documento'));
      http.expectOne(esProtocolo).flush(protocolBody(ABIERTA));
      fixture.detectChanges();

      expect(openSnackBar.calls.mostRecent().args[0]).toContain(
        'Hay requisitos solicitados sin documento',
      );
      expect(boton().disabled).toBeFalse();
    });

    it('409 y la recarga falla: muestra el mensaje del backend y el botón sigue (28)', async () => {
      const { fixture, boton } = await render(ABIERTA);

      pulsarYConfirmar(boton);
      unicoCierre().flush(...conflicto('La recepción de la versión vigente ya está cerrada'));
      http.expectOne(esProtocolo).flush(null, { status: 500, statusText: 'Error' });
      fixture.detectChanges();

      expect(openSnackBar).toHaveBeenCalledTimes(1);
      expect(boton().disabled).toBeFalse();
    });

    it('avisa de que las observaciones generales no se envían, solo mientras se pueden escribir (29)', async () => {
      const { fixture, el, boton } = await render(ABIERTA);
      expect(el.querySelector(AVISO)?.textContent).toContain('no se guarda ni se envía');

      pulsarYConfirmar(boton);
      unicoCierre().flush({ statusCode: 201, message: 'Success', data: { status: 'COMPLETO' } });
      recargar(CERRADA);
      fixture.detectChanges();

      expect(el.querySelector(AVISO)).toBeNull();
    });
  });
});

/** F00 T14d (spec-ui §11 D17 fila 2): reenviar la subsanación pasa por la confirmación. */
describe('ProtocolValidationDetailPage - confirmación de la subsanación (F00 T14d)', () => {
  const DETAIL: ValidationDetailResponse = {
    header: {
      id: 5,
      ceishCode: 'ZZ_TEST-CEISH-001',
      title: 'ZZ_TEST estudio de prueba',
      submissionDate: '2026-11-10',
      investigator: 'Usuario Prueba',
      studyType: 'INVESTIGACION',
    },
    checklist: [
      {
        id: 1,
        code: 'DOC_1',
        name: 'Documento de prueba',
        status: 'RECHAZADO',
        observations: 'Falta la firma',
        attachedDocument: null,
      },
    ],
    globalStatus: {
      isComplete: false,
      status: 'REQUIERE_SUBSANACION_DOC',
      hasMissingItems: true,
      missingItemsList: 'Documento de prueba',
      submissionDeadline: null,
    },
  };
  let finalizar: jasmine.Spy;

  async function render(): Promise<{ page: ProtocolValidationDetailPage; navigate: jasmine.Spy }> {
    finalizar = jasmine.createSpy('finalizarProtocolo').and.returnValue(of({}));
    await TestBed.configureTestingModule({
      imports: [ProtocolValidationDetailPage, NoopAnimationsModule],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { params: { id: '5' } }, parent: null } },
        {
          provide: LoadValidationDetailUseCase,
          useValue: { execute: jasmine.createSpy('execute').and.returnValue(of(DETAIL)) },
        },
        { provide: ValidateChecklistItemUseCase, useValue: {} },
        { provide: FinalizeDocumentaryValidationUseCase, useValue: {} },
        { provide: DownloadProtocolDocumentUseCase, useValue: {} },
        { provide: S3StorageService, useValue: {} },
        { provide: ProtocoloService, useValue: { finalizarProtocolo: finalizar } },
        {
          provide: ProtocolWorkspaceService,
          useValue: { protocol: signal({ id: '5', status: 'REQUIERE_SUBSANACION_DOC' }) },
        },
        { provide: ActiveRoleFacade, useValue: { activeRole: signal<RoleCode | null>('INVESTIGADOR') } },
      ],
    }).compileComponents();
    const navigate = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
    const fixture = TestBed.createComponent(ProtocolValidationDetailPage);
    fixture.detectChanges();
    return { page: fixture.componentInstance, navigate };
  }

  it('Enviar subsanación abre la confirmación «envio» con código y título, sin llamar al backend', async () => {
    const { page } = await render();

    page.onSubmitSubsanacion();

    expect(TestBed.inject(ConfirmationService).current()).toEqual(
      jasmine.objectContaining({
        kind: 'envio',
        heading: 'Reenviar la subsanación',
        consequence:
          'La Secretaría recibirá los documentos corregidos. Después del envío no podrá cambiarlos.',
        confirmLabel: 'Reenviar',
        summary: [
          { label: 'Código', value: 'ZZ_TEST-CEISH-001' },
          { label: 'Título', value: 'ZZ_TEST estudio de prueba' },
        ],
      }),
    );
    expect(finalizar).not.toHaveBeenCalled();
    expect(page.isProcessing).toBeFalse();
  });

  it('Cancelar no envía', async () => {
    const { page, navigate } = await render();

    page.onSubmitSubsanacion();
    TestBed.inject(ConfirmationService).cancel();

    expect(finalizar).not.toHaveBeenCalled();
    expect(navigate).not.toHaveBeenCalled();
  });

  it('Reenviar llama una vez al backend y vuelve a Mis protocolos', async () => {
    const { page, navigate } = await render();

    page.onSubmitSubsanacion();
    TestBed.inject(ConfirmationService).accept();

    expect(finalizar).toHaveBeenCalledOnceWith(5);
    expect(navigate).toHaveBeenCalledWith(['/dashboard/investigador/mis-protocolos']);
    expect(page.isProcessing).toBeFalse();
  });
});
