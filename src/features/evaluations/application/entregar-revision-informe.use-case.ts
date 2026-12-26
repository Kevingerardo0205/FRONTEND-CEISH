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

  /**
   * El primer error de validación de la revisión, o `null` si se puede entregar. La pantalla lo
   * usa antes de pedir la confirmación (F00 T14d); `execute` vuelve a validar.
   */
  validar(input: EntregarRevisionInput): string | null {
    if (input.recomendacion === null) return MENSAJE_RECOMENDACION_OBLIGATORIA;
    if (observacionesObligatorias(input.recomendacion) && input.observaciones.trim() === '') {
      return MENSAJE_OBSERVACIONES_OBLIGATORIAS;
    }
    if (input.archivo === null) return MENSAJE_ARCHIVO_OBLIGATORIO;
    return validarArchivoInforme(input.archivo);
  }

  execute(input: EntregarRevisionInput): Observable<EventoEntrega> {
    const error = this.validar(input);
    if (error !== null) {
      return throwError(() => new Error(error));
    }
    // `validar` ya descartó la recomendación y el archivo nulos.
    const recomendacion = input.recomendacion as RecomendacionRevision;
    const archivo = input.archivo as File;
    const observaciones = input.observaciones.trim();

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
