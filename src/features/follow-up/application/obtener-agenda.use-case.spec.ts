import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { IAgendaFollowUpPort } from '../domain/ports/IAgendaFollowUpPort';
import { AgendaProtocolo } from '../domain/entities/agenda-protocolo.entity';
import { ObtenerAgendaUseCase } from './obtener-agenda.use-case';

const agendaFixture: AgendaProtocolo = {
  protocolId: 'proto-1',
  codigoCeish: 'CEISH-2026-001',
  titulo: 'Estudio A',
  fechaAprobacion: '2025-12-01',
  fechaVencimientoAprobacion: '2027-12-01',
  periodoSeguimientoDias: 90,
  duracionProyectoMeses: 12,
  hitos: [],
};

class MockPort extends IAgendaFollowUpPort {
  obtenerAgenda = jasmine.createSpy('obtenerAgenda').and.returnValue(of(agendaFixture));
  solicitarSubidaInforme = jasmine.createSpy('solicitarSubidaInforme');
  subirArchivo = jasmine.createSpy('subirArchivo');
  enviarInforme = jasmine.createSpy('enviarInforme');
  otorgarProrroga = jasmine.createSpy('otorgarProrroga');
}

describe('ObtenerAgendaUseCase', () => {
  let useCase: ObtenerAgendaUseCase;
  let port: MockPort;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        ObtenerAgendaUseCase,
        { provide: IAgendaFollowUpPort, useClass: MockPort },
      ],
    });
    useCase = TestBed.inject(ObtenerAgendaUseCase);
    port = TestBed.inject(IAgendaFollowUpPort) as unknown as MockPort;
  });

  it('delega en el port y devuelve la agenda', (done) => {
    useCase.execute('proto-1').subscribe((agenda) => {
      expect(agenda).toBe(agendaFixture);
      expect(port.obtenerAgenda).toHaveBeenCalledOnceWith('proto-1');
      done();
    });
  });

  it('propaga el error del port sin modificarlo', (done) => {
    const error = new Error('fallo de red');
    port.obtenerAgenda.and.returnValue(throwError(() => error));

    useCase.execute('proto-1').subscribe({
      next: () => fail('no debería emitir'),
      error: (err) => {
        expect(err).toBe(error);
        done();
      },
    });
  });
});
