import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { IAgendaFollowUpPort } from '../domain/ports/IAgendaFollowUpPort';
import { OtorgarProrrogaUseCase } from './otorgar-prorroga.use-case';

describe('OtorgarProrrogaUseCase', () => {
  let useCase: OtorgarProrrogaUseCase;
  let portSpy: jasmine.SpyObj<IAgendaFollowUpPort>;

  beforeEach(() => {
    portSpy = jasmine.createSpyObj<IAgendaFollowUpPort>('IAgendaFollowUpPort', ['otorgarProrroga']);
    portSpy.otorgarProrroga.and.returnValue(of(undefined));

    TestBed.configureTestingModule({
      providers: [
        OtorgarProrrogaUseCase,
        { provide: IAgendaFollowUpPort, useValue: portSpy },
      ],
    });

    useCase = TestBed.inject(OtorgarProrrogaUseCase);
  });

  it('delega en el puerto con protocolId, hitoId y body', () => {
    useCase.execute('proto-1', 'hito-1', { dias: 15, motivo: 'Justificado' }).subscribe();

    expect(portSpy.otorgarProrroga).toHaveBeenCalledWith('proto-1', 'hito-1', {
      dias: 15,
      motivo: 'Justificado',
    });
  });
});
