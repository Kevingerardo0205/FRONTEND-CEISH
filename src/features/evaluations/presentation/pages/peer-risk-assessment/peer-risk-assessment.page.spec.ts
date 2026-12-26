import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter, Router } from '@angular/router';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { MatSnackBar } from '@angular/material/snack-bar';
import { of } from 'rxjs';

import { PeerRiskAssessmentPage } from './peer-risk-assessment.page';
import { LoadPendingPeerAssignmentsUseCase } from '../../../application/load-pending-peer-assignments.use-case';
import { SubmitPeerRiskAssessmentUseCase } from '../../../application/submit-peer-risk-assessment.use-case';
import { LoadRiskLevelsUseCase } from '../../../../protocols/application/use-cases/load-risk-levels.use-case';
import { GetProtocolDocumentHistoryUseCase } from '../../../../protocols/application/use-cases/get-protocol-document-history.use-case';
import { PET_RISK_LEVELS, PeerAssignmentEntity } from '@domain/entities/peer-evaluation.entity';
import { S3StorageService } from '@infrastructure/services/s3-storage.service';
import { ConfirmationService } from '@shared/ui/confirmation/confirmation.service';

/**
 * F00 T14d (spec-ui §11 D17 fila 13): enviar la propuesta de riesgo pasa por la confirmación.
 * Sin plantilla ni ngOnInit: solo la acción, con el resto de la página simulado.
 */
describe('PeerRiskAssessmentPage — confirmación de la propuesta de riesgo (F00 T14d)', () => {
  let submit: jasmine.Spy;
  let getUploadUrl: jasmine.Spy;
  let page: PeerRiskAssessmentPage;
  const nivel = PET_RISK_LEVELS[0];
  const archivo = new File(['zz'], 'zz-test-informe-riesgo.pdf', { type: 'application/pdf' });

  beforeEach(async () => {
    submit = jasmine.createSpy('submitPeerRisk').and.returnValue(of({}));
    getUploadUrl = jasmine
      .createSpy('getUploadUrl')
      .and.returnValue(of({ uploadUrl: 'https://zz-test/subida', key: 'zz/clave.pdf' }));
    await TestBed.configureTestingModule({
      imports: [PeerRiskAssessmentPage, NoopAnimationsModule],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { params: { id: '31' } } } },
        { provide: LoadPendingPeerAssignmentsUseCase, useValue: {} },
        { provide: SubmitPeerRiskAssessmentUseCase, useValue: { execute: submit } },
        { provide: LoadRiskLevelsUseCase, useValue: {} },
        { provide: GetProtocolDocumentHistoryUseCase, useValue: {} },
        {
          provide: S3StorageService,
          useValue: { getUploadUrl, uploadFileToS3: () => of({ success: true }) },
        },
      ],
    })
      .overrideComponent(PeerRiskAssessmentPage, { set: { template: '' } })
      .compileComponents();

    const fixture = TestBed.createComponent(PeerRiskAssessmentPage);
    page = fixture.componentInstance;
    spyOn(fixture.debugElement.injector.get(MatSnackBar), 'open');
    spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
    (page as unknown as { initForm(): void }).initForm();
    page.assignmentId = '31';
    page.assignment.set({
      protocolId: 9,
      protocol: { id: 9, ceishCode: 'ZZ_TEST-001' },
    } as unknown as PeerAssignmentEntity);
    page.assessmentForm.setValue({
      riskLevelId: nivel.id,
      observations: 'ZZ_TEST observaciones de la propuesta de riesgo de prueba',
    });
    page.selectedFiles.set([archivo]);
  });

  it('Enviar abre la confirmación «decision» con código, nivel y archivo, sin subir nada', () => {
    page.onSubmit();

    expect(TestBed.inject(ConfirmationService).current()).toEqual(
      jasmine.objectContaining({
        kind: 'decision',
        heading: 'Enviar la propuesta de riesgo',
        consequence:
          'Su propuesta queda registrada en la bitácora del protocolo y cuenta para fijar el nivel de riesgo. No podrá cambiarla.',
        confirmLabel: 'Enviar propuesta',
        summary: [
          { label: 'Código', value: 'ZZ_TEST-001' },
          { label: 'Nivel propuesto', value: nivel.name },
          { label: 'Archivo', value: 'zz-test-informe-riesgo.pdf' },
        ],
      }),
    );
    expect(getUploadUrl).not.toHaveBeenCalled();
    expect(submit).not.toHaveBeenCalled();
    expect(page.isSubmitting()).toBeFalse();
  });

  it('Cancelar no sube el informe ni envía la propuesta', () => {
    page.onSubmit();
    TestBed.inject(ConfirmationService).cancel();

    expect(getUploadUrl).not.toHaveBeenCalled();
    expect(submit).not.toHaveBeenCalled();
  });

  it('Enviar propuesta sube el informe y envía una vez con el nivel elegido', () => {
    page.onSubmit();
    TestBed.inject(ConfirmationService).accept();

    expect(submit).toHaveBeenCalledOnceWith('31', {
      riskLevelId: nivel.id,
      observations: 'ZZ_TEST observaciones de la propuesta de riesgo de prueba',
      reportPath: 'zz/clave.pdf',
    });
    expect(TestBed.inject(Router).navigate).toHaveBeenCalledWith(['/dashboard/evaluations/list']);
    expect(page.isSubmitting()).toBeFalse();
  });

  it('con el formulario inválido no abre la confirmación', () => {
    page.assessmentForm.controls['observations'].setValue('corta');

    page.onSubmit();

    expect(TestBed.inject(ConfirmationService).current()).toBeNull();
  });
});
