import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { SolicitudRenovacion } from '@domain/entities/renewal-request.entity';
import { IRenewalRequestPort } from '@domain/ports/IRenewalRequestPort';

/** F07-T01: estado de la solicitud de renovación (la viva o la última; `null` si nunca hubo). */
@Injectable()
export class ObtenerSolicitudRenovacionUseCase {
  private readonly port = inject(IRenewalRequestPort);

  execute(protocolId: string): Observable<SolicitudRenovacion | null> {
    return this.port.obtener(protocolId);
  }
}
