import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { IAgendaFollowUpPort } from '../domain/ports/IAgendaFollowUpPort';
import { AgendaProtocolo } from '../domain/entities/agenda-protocolo.entity';

@Injectable()
export class ObtenerAgendaUseCase {
  private readonly port = inject(IAgendaFollowUpPort);

  execute(protocolId: string): Observable<AgendaProtocolo> {
    return this.port.obtenerAgenda(protocolId);
  }
}
