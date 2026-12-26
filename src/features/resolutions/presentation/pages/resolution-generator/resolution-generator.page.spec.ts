import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { of } from 'rxjs';
import { provideRouter } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatDialog } from '@angular/material/dialog';
import { ResolutionGeneratorPage } from './resolution-generator.page';
import { LoadPendingResolutionsUseCase } from '../../../application/load-pending-resolutions.use-case';
import { LoadProtocolByIdUseCase } from '../../../../protocols/application/use-cases/load-protocol-by-id.use-case';
import { LoadResolutionInsumosUseCase } from '../../../application/load-resolution-insumos.use-case';
import { GenerateAndSubmitResolutionUseCase } from '../../../application/generate-and-submit-resolution.use-case';
import { ProtocolEntity } from '@domain/entities/protocol.entity';
import { EvaluationEntity } from '@domain/entities/evaluation.entity';
import { ProtocolStatus } from '@domain/enums/protocol-status.enum';
import { AuthFacade } from '@features/auth/facades/auth.facade';
import { EmitResolutionEvent } from '../../components/resolution-form/resolution-form.component';
import { throwError } from 'rxjs';
import { IResolucionContextoPort } from '@domain/ports/IResolucionContextoPort';
import { ConvocatoriaContexto } from '@domain/entities/resolucion-contexto.entity';
import { ConfirmationService } from '@shared/ui/confirmation/confirmation.service';

describe('ResolutionGeneratorPage', () => {
  let component: ResolutionGeneratorPage;
  let fixture: ComponentFixture<ResolutionGeneratorPage>;
  let mockAuthFacade: jasmine.SpyObj<AuthFacade>;
  let mockLoadPendingResolutions: jasmine.SpyObj<LoadPendingResolutionsUseCase>;
  let mockLoadProtocolById: jasmine.SpyObj<LoadProtocolByIdUseCase>;
  let mockLoadResolutionInsumos: jasmine.SpyObj<LoadResolutionInsumosUseCase>;
  let mockGenerateResolution: jasmine.SpyObj<GenerateAndSubmitResolutionUseCase>;
  let mockSnackBar: jasmine.SpyObj<MatSnackBar>;
  let mockDialog: jasmine.SpyObj<MatDialog>;
  let mockContexto: jasmine.SpyObj<IResolucionContextoPort>;

  const mockProtocols: ProtocolEntity[] = [
    {
      id: '1',
      title: 'Estudio de Nutrición',
      code: 'PRT-2026-001',
      submissionDate: new Date(),
      status: ProtocolStatus.EVALUADO,
      currentVersion: 1,
      principalInvestigator: 'Dr. Marco Ramos',
    } as unknown as ProtocolEntity,
  ];

  const mockEvaluations: EvaluationEntity[] = [
    {
      id: '101',
      protocolId: '1',
      evaluatorId: '201',
      evaluatorName: 'Dr. Evaluador Metodológico',
      status: 'APPROVED',
      comments: 'Excelente diseño experimental',
    } as unknown as EvaluationEntity,
  ];

  beforeEach(async () => {
    mockLoadPendingResolutions = jasmine.createSpyObj<LoadPendingResolutionsUseCase>(
      'LoadPendingResolutionsUseCase',
      ['execute'],
    );
    mockLoadProtocolById = jasmine.createSpyObj<LoadProtocolByIdUseCase>(
      'LoadProtocolByIdUseCase',
      ['execute'],
    );
    mockLoadResolutionInsumos = jasmine.createSpyObj<LoadResolutionInsumosUseCase>(
      'LoadResolutionInsumosUseCase',
      ['execute', 'downloadPdf', 'downloadDocx'],
    );
    mockGenerateResolution = jasmine.createSpyObj<GenerateAndSubmitResolutionUseCase>(
      'GenerateAndSubmitResolutionUseCase',
      ['execute'],
    );
    mockSnackBar = jasmine.createSpyObj<MatSnackBar>('MatSnackBar', ['open']);
    mockDialog = jasmine.createSpyObj<MatDialog>('MatDialog', ['open']);
    mockAuthFacade = jasmine.createSpyObj<AuthFacade>('AuthFacade', ['hasPermission']);
    mockAuthFacade.hasPermission.and.returnValue(true);

    mockContexto = jasmine.createSpyObj<IResolucionContextoPort>('IResolucionContextoPort', ['obtenerContexto']);
    mockContexto.obtenerContexto.and.returnValue(of([]));
    mockLoadPendingResolutions.execute.and.returnValue(of(mockProtocols));
    mockLoadProtocolById.execute.and.returnValue(of(mockProtocols[0]));
    mockLoadResolutionInsumos.execute.and.returnValue(of(mockEvaluations));

    await TestBed.configureTestingModule({
      imports: [ResolutionGeneratorPage, NoopAnimationsModule],
      providers: [
        provideRouter([]),
        { provide: LoadPendingResolutionsUseCase, useValue: mockLoadPendingResolutions },
        { provide: LoadProtocolByIdUseCase, useValue: mockLoadProtocolById },
        { provide: LoadResolutionInsumosUseCase, useValue: mockLoadResolutionInsumos },
        { provide: GenerateAndSubmitResolutionUseCase, useValue: mockGenerateResolution },
        { provide: MatSnackBar, useValue: mockSnackBar },
        { provide: MatDialog, useValue: mockDialog },
        { provide: AuthFacade, useValue: mockAuthFacade },
        { provide: IResolucionContextoPort, useValue: mockContexto },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ResolutionGeneratorPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create and load pending protocols', () => {
    expect(component).toBeTruthy();
    expect(component.pendingProtocols().length).toBe(1);
    expect(mockLoadPendingResolutions.execute).toHaveBeenCalled();
  });

  it('should select protocol and load insumos', () => {
    component.onSelectProtocol(mockProtocols[0]);

    expect(component.selectedProtocol()).toEqual(mockProtocols[0]);
    expect(mockLoadResolutionInsumos.execute).toHaveBeenCalledWith('1');
    expect(component.evaluationsList().length).toBe(1);
  });

  it('should clear selection', () => {
    component.onSelectProtocol(mockProtocols[0]);
    expect(component.selectedProtocol()).not.toBeNull();

    component.onClearSelection();
    expect(component.selectedProtocol()).toBeNull();
    expect(component.evaluationsList().length).toBe(0);
  });

  it('should show the emit button when the user has RESOLUCION_CREAR', () => {
    expect(mockAuthFacade.hasPermission).toHaveBeenCalledWith('RESOLUCION_CREAR');
    const button = fixture.nativeElement.querySelector('.emit-action-btn');
    expect(button).not.toBeNull();
  });

  it('should hide the emit button when the user lacks RESOLUCION_CREAR', () => {
    mockAuthFacade.hasPermission.and.returnValue(false);
    const readonlyFixture = TestBed.createComponent(ResolutionGeneratorPage);
    readonlyFixture.detectChanges();

    expect(readonlyFixture.nativeElement.querySelector('.emit-action-btn')).toBeNull();
  });

  it('should show a Spanish permission message when the backend answers 403', () => {
    component.onSelectProtocol(mockProtocols[0]);
    mockGenerateResolution.execute.and.returnValue(throwError(() => ({ status: 403 })));

    component.onGenerate({
      formValue: {
        resolutionTypeId: 1,
        validityYears: 1,
        followUpPeriodDays: 180,
        observations: 'x',
        majorObservations: '',
        minorObservations: '',
        correctionProcedure: '',
      },
      file: null,
    } as unknown as EmitResolutionEvent);
    TestBed.inject(ConfirmationService).accept();

    expect(mockSnackBar.open).toHaveBeenCalledWith(
      'No cuenta con permiso para emitir resoluciones. Si lo necesita, comuníquese con la Secretaría.',
      'Cerrar',
      jasmine.any(Object),
    );
  });

  describe('confirmación de «Generar y enviar» (F00 T14d, spec-ui §11 D17 fila 11)', () => {
    const evento = {
      formValue: {
        resolutionTypeId: 2,
        validityYears: 1,
        followUpPeriodDays: 180,
        observations: 'x',
        majorObservations: '',
        minorObservations: '',
        correctionProcedure: '',
      },
      file: null,
    } as unknown as EmitResolutionEvent;

    it('abre la confirmación «envio» con código y tipo de resolución, sin generar', () => {
      component.onSelectProtocol(mockProtocols[0]);

      component.onGenerate(evento);

      expect(TestBed.inject(ConfirmationService).current()).toEqual(
        jasmine.objectContaining({
          kind: 'envio',
          heading: 'Generar y enviar la resolución',
          consequence: 'Se generará la resolución oficial y se enviará. El envío no se puede retirar.',
          confirmLabel: 'Generar y enviar',
          summary: [
            { label: 'Código', value: 'PRT-2026-001' },
            { label: 'Tipo de resolución', value: 'Aprobado con Observaciones' },
          ],
        }),
      );
      expect(mockGenerateResolution.execute).not.toHaveBeenCalled();
      expect(component.isSubmitting()).toBeFalse();
      TestBed.inject(ConfirmationService).cancel();
    });

    it('Cancelar no genera nada', () => {
      component.onSelectProtocol(mockProtocols[0]);

      component.onGenerate(evento);
      TestBed.inject(ConfirmationService).cancel();

      expect(mockGenerateResolution.execute).not.toHaveBeenCalled();
      expect(component.isSubmitting()).toBeFalse();
    });
  });

  it('should format profile labels correctly', () => {
    expect(component.getProfileLabel('METODOLOGIA')).toBe('Metodológico');
    expect(component.getProfileLabel('BIOETICA')).toBe('de Bioética');
    expect(component.getProfileLabel('LEGAL')).toBe('de Aspectos Jurídicos');
    expect(component.getProfileLabel('CUSTOM')).toBe('CUSTOM');
  });

  it('con resultado del pleno no muestra el formulario y remite a la etapa Resolución', () => {
    mockContexto.obtenerContexto.and.returnValue(of([{ estadoResultado: 'CONGELADO' } as unknown as ConvocatoriaContexto]));
    component.onSelectProtocol(mockProtocols[0]);
    fixture.detectChanges();

    expect(component.resueltoEnEtapa()).toBeTrue();
    expect(fixture.nativeElement.querySelector('app-resolution-form')).toBeNull();
    expect(fixture.nativeElement.textContent).toContain(
      'Este protocolo se resuelve desde la etapa Resolución del espacio de trabajo.',
    );
  });

  it('solo RESUELTO_LEGACY: muestra el formulario del flujo viejo', () => {
    mockContexto.obtenerContexto.and.returnValue(of([{ estadoResultado: 'RESUELTO_LEGACY' } as unknown as ConvocatoriaContexto]));
    component.onSelectProtocol(mockProtocols[0]);
    fixture.detectChanges();

    expect(component.resueltoEnEtapa()).toBeFalse();
    expect(fixture.nativeElement.querySelector('app-resolution-form')).not.toBeNull();
  });
});
