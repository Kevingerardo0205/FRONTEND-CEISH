import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { AsignacionInformeSeguimiento } from '../domain/asignacion-informe.entity';
import { IRevisionInformePort } from '../domain/revision-informe.port';

/** F12: bandeja de informes de seguimiento asignados al evaluador. */
@Injectable()
export class ObtenerAsignacionesInformeUseCase {
  private readonly port = inject(IRevisionInformePort);

  execute(): Observable<AsignacionInformeSeguimiento[]> {
    return this.port.listarAsignaciones();
  }
}
