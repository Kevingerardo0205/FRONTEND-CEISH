import { inject, Injectable } from '@angular/core';
import { Observable, catchError, map, of } from 'rxjs';
import { esSolicitudViva } from '@domain/entities/renewal-request.entity';
import { IRenewalRequestPort } from '@domain/ports/IRenewalRequestPort';

/**
 * F07-T01 (spec-ui D5): `true` solo si el protocolo tiene una solicitud de renovación viva
 * (`SOLICITADA`, `EN_PLENO` o `APLAZADA`). Con `null`, `APROBADA`, `RECHAZADA` o un error devuelve
 * `false`: el espacio no muestra nada ni avisa.
 */
@Injectable({ providedIn: 'root' })
export class DetectarRenovacionVivaUseCase {
  private readonly port = inject(IRenewalRequestPort);

  execute(protocolId: string): Observable<boolean> {
    return this.port.obtener(protocolId).pipe(
      map((solicitud) => solicitud !== null && esSolicitudViva(solicitud.estado)),
      catchError(() => of(false)),
    );
  }
}
