import { inject, Injectable, InjectionToken } from '@angular/core';
import { Observable, defer, mergeMap, of, throwError } from 'rxjs';
import { claveAnexo25 } from '@domain/entities/renewal-request.entity';
import { IRenewalRequestPort } from '@domain/ports/IRenewalRequestPort';
import { validarArchivoInforme } from '@shared/utils/archivo-informe.util';

/** Genera el uuid de la clave del Anexo 25; la prueba lo reemplaza para fijar la clave. */
export const RENEWAL_UUID = new InjectionToken<() => string>('RENEWAL_UUID', {
  providedIn: 'root',
  factory: () => () => crypto.randomUUID(),
});

export type EventoSolicitudRenovacion =
  | { readonly tipo: 'progreso'; readonly porcentaje: number }
  | { readonly tipo: 'completado' };

/**
 * F07-T01 (spec-ui D7): valida el PDF, arma la clave `protocols/{id}/renewal/{uuid}.pdf`, pide la
 * URL firmada, sube el archivo y registra la solicitud con `{ archivoClave }`. Un error en un paso
 * corta los siguientes.
 */
@Injectable()
export class SolicitarRenovacionUseCase {
  private readonly port = inject(IRenewalRequestPort);
  private readonly nuevoUuid = inject(RENEWAL_UUID);

  execute(protocolId: string, archivo: File): Observable<EventoSolicitudRenovacion> {
    const errorValidacion = validarArchivoInforme(archivo);
    if (errorValidacion !== null) {
      return throwError(() => new Error(errorValidacion));
    }

    return defer(() => this.port.solicitarSubida(claveAnexo25(protocolId, this.nuevoUuid()))).pipe(
      mergeMap((subida) =>
        this.port.subirArchivo(subida.uploadUrl, archivo).pipe(
          mergeMap((evento) => {
            if (evento.success) {
              return this.port
                .registrar(protocolId, subida.clave)
                .pipe(mergeMap(() => of({ tipo: 'completado' as const })));
            }
            return of({ tipo: 'progreso' as const, porcentaje: evento.progress });
          }),
        ),
      ),
    );
  }
}
