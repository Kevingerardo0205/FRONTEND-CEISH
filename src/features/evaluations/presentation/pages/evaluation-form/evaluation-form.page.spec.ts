import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { MatSnackBar } from '@angular/material/snack-bar';
import { of } from 'rxjs';

import { EvaluationFormPage } from './evaluation-form.page';
import { SubmitEvaluationUseCase } from '../../../application/submit-evaluation.use-case';
import { GetMyAssignmentsUseCase } from '../../../application/get-my-assignments.use-case';
import { GetEvaluationChecklistDetailsUseCase } from '../../../application/get-evaluation-checklist-details.use-case';
import { DownloadEvaluationDocumentUseCase } from '../../../application/download-evaluation-document.use-case';
import { LoadProtocolByIdUseCase } from '../../../../protocols/application/use-cases/load-protocol-by-id.use-case';
import { GetProtocolDocumentHistoryUseCase } from '../../../../protocols/application/use-cases/get-protocol-document-history.use-case';
import { ProtocolEntity } from '@domain/entities/protocol.entity';
import { S3StorageService } from '@infrastructure/services/s3-storage.service';
import { ConfirmationService } from '@shared/ui/confirmation/confirmation.service';

/**
 * F00 T14d (spec-ui §11 D17 fila 12): enviar el dictamen final pasa por la confirmación.
 * Sin plantilla ni ngOnInit: solo la acción, con el resto de la página simulado.
 */
describe('EvaluationFormPage — confirmación del dictamen final (F00 T14d)', () => {
  let submit: jasmine.Spy;
  let page: EvaluationFormPage;

  beforeEach(async () => {
    submit = jasmine.createSpy('submitEvaluation').and.returnValue(of({ id: 77 }));
    await TestBed.configureTestingModule({
      imports: [EvaluationFormPage, NoopAnimationsModule],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { params: { id: '12' } } } },
        { provide: SubmitEvaluationUseCase, useValue: { execute: submit } },
        { provide: GetMyAssignmentsUseCase, useValue: {} },
        { provide: GetEvaluationChecklistDetailsUseCase, useValue: {} },
        { provide: DownloadEvaluationDocumentUseCase, useValue: {} },
        { provide: LoadProtocolByIdUseCase, useValue: {} },
        { provide: GetProtocolDocumentHistoryUseCase, useValue: {} },
        { provide: S3StorageService, useValue: {} },
      ],
    })
      .overrideComponent(EvaluationFormPage, { set: { template: '' } })
      .compileComponents();

    const fixture = TestBed.createComponent(EvaluationFormPage);
    page = fixture.componentInstance;
    spyOn(fixture.debugElement.injector.get(MatSnackBar), 'open');
    page.evaluationId = '12';
    page.protocolInfo.set({ id: 9, code: 'ZZ_TEST-001' } as unknown as ProtocolEntity);
    spyOn(page, 'canSubmit').and.returnValue(true);
  });

  it('Enviar abre la confirmación «envio» con el código y el dictamen, sin llamar al backend', () => {
    page.onSubmit();

    expect(TestBed.inject(ConfirmationService).current()).toEqual(
      jasmine.objectContaining({
        kind: 'envio',
        heading: 'Enviar el dictamen final',
        consequence: 'Su dictamen quedará enviado y ya no podrá editarlo.',
        confirmLabel: 'Enviar dictamen',
        summary: [
          { label: 'Código', value: 'ZZ_TEST-001' },
          { label: 'Dictamen', value: 'Aprobado' },
        ],
      }),
    );
    expect(submit).not.toHaveBeenCalled();
    expect(page.isSubmitting()).toBeFalse();
  });

  it('Cancelar no envía', () => {
    page.onSubmit();
    TestBed.inject(ConfirmationService).cancel();

    expect(submit).not.toHaveBeenCalled();
    expect(page.isSubmitting()).toBeFalse();
    expect(page.isSubmittedSuccessfully()).toBeFalse();
  });

  it('Enviar dictamen llama una vez al caso de uso y marca el envío como hecho', () => {
    page.onSubmit();
    TestBed.inject(ConfirmationService).accept();

    expect(submit).toHaveBeenCalledTimes(1);
    expect(submit.calls.mostRecent().args[0]).toEqual(
      jasmine.objectContaining({ assignmentId: 12, isDraft: false }),
    );
    expect(page.isSubmittedSuccessfully()).toBeTrue();
  });

  it('sin poder enviar no abre la confirmación', () => {
    (page.canSubmit as jasmine.Spy).and.returnValue(false);

    page.onSubmit();

    expect(TestBed.inject(ConfirmationService).current()).toBeNull();
  });
});
