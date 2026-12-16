import { Injectable, inject } from '@angular/core';
import { Observable, defer, mergeMap, of, throwError } from 'rxjs';
import { validarArchivoInforme } from '@shared/utils/archivo-informe.util';
import { IRevisionInformePort } from '../domain/revision-informe.port';
import {
  MENSAJE_OBSERVACIONES_OBLIGATORIAS,
  RecomendacionRevision,
  observacionesObligatorias,
} from '../domain/revision-informe.vo';

export type EventoEntrega =
  | { readonly tipo: 'progreso'; readonly porcentaje: number }
  | { readonly tipo: 'completado' };

export interface EntregarRevisionInput {
  readonly asignacionId: number;
  readonly recomendacion: RecomendacionRevision | null;
  readonly observaciones: string;
  readonly archivo: File | null;
}

export const MENSAJE_RECOMENDACION_OBLIGATORIA = 'Elija una recomendación.';
export const MENSAJE_ARCHIVO_OBLIGATORIO = 'Adjunte el Anexo 19 firmado en PDF.';

/**
 * F12 D6: valida la revisión y la entrega en tres pasos: `upload-url` → PUT a S3 → `submit`
 * (spec-003 v1.7.38 RF-15.2 «Revisión del evaluador»). Un error de validación no hace peticiones.
 */
@Injectable()
export class EntregarRevisionInformeUseCase {
  private readonly port = inject(IRevisionInformePort);

  execute(input: EntregarRevisionInput): Observable<EventoEntrega> {
    const recomendacion = input.recomendacion;
    if (recomendacion === null) {
      return throwError(() => new Error(MENSAJE_RECOMENDACION_OBLIGATORIA));
    }
    const observaciones = input.observaciones.trim();
    if (observacionesObligatorias(recomendacion) && observaciones === '') {
      return throwError(() => new Error(MENSAJE_OBSERVACIONES_OBLIGATORIAS));
    }
    const archivo = input.archivo;
    if (archivo === null) {
      return throwError(() => new Error(MENSAJE_ARCHIVO_OBLIGATORIO));
    }
    const errorArchivo = validarArchivoInforme(archivo);
    if (errorArchivo !== null) {
      return throwError(() => new Error(errorArchivo));
    }

    return defer(() => this.port.solicitarSubida(input.asignacionId)).pipe(
      mergeMap((solicitud) =>
        this.port.subirArchivo(solicitud.uploadUrl, archivo).pipe(
          mergeMap((evento) => {
            if (!evento.success) {
              return of({ tipo: 'progreso' as const, porcentaje: evento.progress });
            }
            return this.port
              .entregarRevision(input.asignacionId, {
                claveArchivo: solicitud.claveArchivo,
                recomendacion,
                ...(observaciones !== '' ? { observaciones } : {}),
              })
              .pipe(mergeMap(() => of({ tipo: 'completado' as const })));
          }),
        ),
      ),
    );
  }
}
