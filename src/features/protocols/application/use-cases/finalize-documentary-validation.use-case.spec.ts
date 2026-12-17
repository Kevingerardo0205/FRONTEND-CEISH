import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { FinalizeDocumentaryValidationUseCase } from './finalize-documentary-validation.use-case';
import { IProtocolRepositoryPort } from '@domain/ports/IProtocolRepositoryPort';

describe('FinalizeDocumentaryValidationUseCase', () => {
  let useCase: FinalizeDocumentaryValidationUseCase;
  let repo: jasmine.SpyObj<IProtocolRepositoryPort>;

  beforeEach(() => {
    repo = jasmine.createSpyObj('IProtocolRepositoryPort', [
      'verifyProtocol',
      'finalizeValidation',
    ]);
    repo.verifyProtocol.and.returnValue(of({ message: 'ok' }));
    repo.finalizeValidation.and.returnValue(of({ message: 'ok' }));

    TestBed.configureTestingModule({
      providers: [{ provide: IProtocolRepositoryPort, useValue: repo }],
    });

    useCase = TestBed.inject(FinalizeDocumentaryValidationUseCase);
  });

  it('cierra la recepción con una sola llamada a finalize, sin verify (E19)', (done) => {
    useCase.execute('123').subscribe({
      next: (res) => {
        expect(repo.finalizeValidation).toHaveBeenCalledOnceWith('123');
        expect(repo.verifyProtocol).not.toHaveBeenCalled();
        expect(res.message).toBe('ok');
        done();
      },
      error: done.fail,
    });
  });

  it('entrega el error de finalize sin otra llamada', (done) => {
    repo.finalizeValidation.and.returnValue(throwError(() => new Error('Fallo de prueba')));

    useCase.execute('123').subscribe({
      next: () => done.fail('no debía completar'),
      error: (err: Error) => {
        expect(err.message).toBe('Fallo de prueba');
        expect(repo.finalizeValidation).toHaveBeenCalledTimes(1);
        expect(repo.verifyProtocol).not.toHaveBeenCalled();
        done();
      },
    });
  });
});
