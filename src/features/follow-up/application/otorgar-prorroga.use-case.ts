import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import {
  IAgendaFollowUpPort,
  OtorgarProrrogaRequest,
} from '../domain/ports/IAgendaFollowUpPort';

@Injectable()
export class OtorgarProrrogaUseCase {
  private readonly port = inject(IAgendaFollowUpPort);

  execute(
    protocolId: string,
    hitoId: string,
    body: OtorgarProrrogaRequest,
  ): Observable<void> {
    return this.port.otorgarProrroga(protocolId, hitoId, body);
  }
}
