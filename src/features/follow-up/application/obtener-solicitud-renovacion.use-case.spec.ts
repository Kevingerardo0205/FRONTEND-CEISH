import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { IRenewalRequestPort } from '@domain/ports/IRenewalRequestPort';
import { ObtenerSolicitudRenovacionUseCase } from './obtener-solicitud-renovacion.use-case';

describe('ObtenerSolicitudRenovacionUseCase (F07-T01)', () => {
  it('pide el estado del protocolo al puerto', (done) => {
    const obtener = jasmine.createSpy('obtener').and.returnValue(of(null));
    TestBed.configureTestingModule({
      providers: [
        ObtenerSolicitudRenovacionUseCase,
        { provide: IRenewalRequestPort, useValue: { obtener } },
      ],
    });
    TestBed.inject(ObtenerSolicitudRenovacionUseCase)
      .execute('42')
      .subscribe((s) => {
        expect(obtener).toHaveBeenCalledOnceWith('42');
        expect(s).toBeNull();
        done();
      });
  });
});
