import { inject, Injectable } from '@angular/core';
import { Observable, defer, mergeMap, of, throwError } from 'rxjs';
import { IAgendaFollowUpPort } from '../domain/ports/IAgendaFollowUpPort';
import { EstadoHito, esSubible } from '../domain/value-objects/estado-hito.vo';
import { validarArchivoInforme } from '@shared/utils/archivo-informe.util';

export type EventoSubida =
  | { readonly tipo: 'progreso'; readonly porcentaje: number }
  | { readonly tipo: 'completado' };

export interface SubirInformeInput {
  readonly protocolId: string;
  readonly hitoId: string;
  readonly estado: EstadoHito;
  readonly archivo: File;
}

@Injectable()
export class SubirInformeHitoUseCase {
  private readonly port = inject(IAgendaFollowUpPort);

  execute(input: SubirInformeInput): Observable<EventoSubida> {
    if (!esSubible(input.estado)) {
      return throwError(
        () => new Error('El hito no admite entrega en su estado actual.'),
      );
    }
    const errorValidacion = validarArchivoInforme(input.archivo);
    if (errorValidacion !== null) {
      return throwError(() => new Error(errorValidacion));
    }

    return defer(() =>
      this.port.solicitarSubidaInforme(input.protocolId, input.hitoId),
    ).pipe(
      mergeMap((solicitud) =>
        this.port.subirArchivo(solicitud.uploadUrl, input.archivo).pipe(
          mergeMap((evento) => {
            if (evento.success) {
              return this.port
                .enviarInforme(input.protocolId, input.hitoId, solicitud.claveArchivo)
                .pipe(mergeMap(() => of({ tipo: 'completado' as const })));
            }
            return of({ tipo: 'progreso' as const, porcentaje: evento.progress });
          }),
        ),
      ),
    );
  }
}
