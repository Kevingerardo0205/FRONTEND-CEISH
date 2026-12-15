import { inject, Injectable } from '@angular/core';
import { Observable, defer, mergeMap, of, throwError } from 'rxjs';
import { IAgendaFollowUpPort } from '../domain/ports/IAgendaFollowUpPort';
import { EstadoHito, esSubible } from '../domain/value-objects/estado-hito.vo';

export type EventoSubida =
  | { readonly tipo: 'progreso'; readonly porcentaje: number }
  | { readonly tipo: 'completado' };

export interface SubirInformeInput {
  readonly protocolId: string;
  readonly hitoId: string;
  readonly estado: EstadoHito;
  readonly archivo: File;
}

export const TAMANO_MAXIMO_INFORME_BYTES = 10 * 1024 * 1024;

export function validarArchivoInforme(archivo: File): string | null {
  const esPdf =
    archivo.type === 'application/pdf' || archivo.name.toLowerCase().endsWith('.pdf');
  if (!esPdf) {
    return 'Solo se aceptan archivos PDF.';
  }
  if (archivo.size > TAMANO_MAXIMO_INFORME_BYTES) {
    const mb = (archivo.size / 1024 / 1024).toFixed(1);
    return `El archivo no debe superar 10 MB. Tamaño actual: ${mb} MB.`;
  }
  return null;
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
