import { TestBed } from '@angular/core/testing';
import { Observable, of, throwError } from 'rxjs';
import { IRenewalRequestPort } from '@domain/ports/IRenewalRequestPort';
import {
  ESTADOS_SOLICITUD_RENOVACION,
  EstadoSolicitudRenovacion,
  SolicitudRenovacion,
} from '@domain/entities/renewal-request.entity';
import { DetectarRenovacionVivaUseCase } from './detectar-renovacion-viva.use-case';

function solicitud(estado: EstadoSolicitudRenovacion): SolicitudRenovacion {
  return {
    id: 1,
    protocoloId: 42,
    versionId: 3,
    estado,
    fechaSolicitud: '2026-12-01T15:30:00.000Z',
    fechaVencimientoAprobacion: '2027-01-15',
    fechaVencimientoEfectiva: '2027-01-15',
    archivoAnexo25Clave: 'protocols/42/renewal/x.pdf',
    convocatoriaId: null,
    numeroConvocatoria: null,
    fechaReunion: null,
    pronunciamientoMotivo: null,
    fechaPronunciamiento: null,
    prorrogas: [],
  };
}

describe('DetectarRenovacionVivaUseCase (F07-T01, spec-ui D5)', () => {
  function run(respuesta: Observable<SolicitudRenovacion | null>): boolean | undefined {
    TestBed.configureTestingModule({
      providers: [{ provide: IRenewalRequestPort, useValue: { obtener: () => respuesta } }],
    });
    let result: boolean | undefined;
    TestBed.inject(DetectarRenovacionVivaUseCase)
      .execute('42')
      .subscribe((v) => (result = v));
    return result;
  }

  for (const estado of ESTADOS_SOLICITUD_RENOVACION) {
    const viva = estado === 'SOLICITADA' || estado === 'EN_PLENO' || estado === 'APLAZADA';
    it(`${estado} → ${viva}`, () => {
      expect(run(of(solicitud(estado)))).toBe(viva);
    });
  }

  it('sin solicitud → false', () => {
    expect(run(of(null))).toBeFalse();
  });

  it('un error (404 u otro) → false, sin propagarlo', () => {
    expect(run(throwError(() => ({ status: 404 })))).toBeFalse();
  });
});
