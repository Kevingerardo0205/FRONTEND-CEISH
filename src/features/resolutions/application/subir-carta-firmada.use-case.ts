import { Injectable, inject } from '@angular/core';
import { catchError, defer, Observable, switchMap, throwError } from 'rxjs';
import {
  MINIMO_SOLICITUDES_CONDICION,
  MarcaSolicitud,
  RegistroCartaError,
  ResultadoPleno,
  SubidaArchivoError,
  ValidacionResolucionError,
  exigeSolicitudes,
  solicitudDeMarca,
} from '@domain/entities/resolucion-contexto.entity';
import { IResolucionContextoPort } from '@domain/ports/IResolucionContextoPort';

/** Tamaño máximo de la carta: 10 MB (ayuda del cliente; el backend decide). */
export const TAMANO_MAXIMO_CARTA_BYTES = 10 * 1024 * 1024;

/** Mismo texto que el 409 del backend (`carta-firmada-rules.ts`). */
export const MENSAJE_SOLICITUDES_MINIMAS = `La carta «aprobado con condición» exige al menos ${MINIMO_SOLICITUDES_CONDICION} solicitud de documento (corregir o agregar).`;

export interface SubirCartaEntrada {
  convocatoriaId: string;
  convocatoriaProtocoloId: string;
  archivo: File;
  /** true si la convocatoria ya tiene carta vigente: el reemplazo exige motivo. */
  hayCartaVigente: boolean;
  motivoReemplazo?: string;
  /** Resultado del pleno que entrega el backend: decide si la carta lleva solicitudes y la periodicidad. */
  resultado: ResultadoPleno | null;
  /** Marcas de la Secretaría; solo se envían con «aprobado con condición». */
  solicitudes?: readonly MarcaSolicitud[];
  /** TSK-016-SG03c: duración del proyecto en meses (3 a 120). Solo se envía con APROBADO_DEFINITIVO. */
  projectDurationMonths?: number | null;
  /** TSK-016-SG03c: frecuencia manual de seguimiento en días (1 a 365). Solo se envía con APROBADO_DEFINITIVO si está marcada. */
  followUpPeriodDays?: number | null;
}

/** Ayuda de validación del archivo: solo PDF y como máximo 10 MB. Devuelve el mensaje o null. */
export function validarArchivoCarta(archivo: Pick<File, 'name' | 'type' | 'size'>): string | null {
  const esPdf =
    archivo.type === 'application/pdf' || (archivo.type === '' && /\.pdf$/i.test(archivo.name));
  if (!esPdf) return 'Solo se admiten archivos PDF.';
  if (archivo.size > TAMANO_MAXIMO_CARTA_BYTES) return 'El archivo no puede superar 10 MB.';
  return null;
}

/** Ayuda de validación de las solicitudes. Devuelve el mensaje o null. */
/** Reemplazar la carta vigente exige un motivo (la pantalla lo avisa antes de confirmar, F00 T14d). */
export const MENSAJE_MOTIVO_REEMPLAZO = 'Debe indicar el motivo del reemplazo de la carta vigente.';

export function validarSolicitudesCarta(
  resultado: ResultadoPleno | null,
  cantidad: number,
): string | null {
  return exigeSolicitudes(resultado) && cantidad < MINIMO_SOLICITUDES_CONDICION
    ? MENSAJE_SOLICITUDES_MINIMAS
    : null;
}

/**
 * Subida de la carta en tres pasos: upload-url → PUT a S3 → POST cartas.
 * Si un paso falla, los siguientes no se ejecutan (nada se registra sin el archivo subido).
 * Un reintento repite los tres pasos. El fallo del PUT y el del registro se distinguen por la clase
 * del error.
 */
@Injectable({ providedIn: 'root' })
export class SubirCartaFirmadaUseCase {
  private readonly port = inject(IResolucionContextoPort);

  execute(entrada: SubirCartaEntrada): Observable<void> {
    return defer(() => {
      const errorArchivo = validarArchivoCarta(entrada.archivo);
      if (errorArchivo) return throwError(() => new ValidacionResolucionError(errorArchivo));

      const motivo = (entrada.motivoReemplazo ?? '').trim();
      if (entrada.hayCartaVigente && motivo === '') {
        return throwError(
          () => new ValidacionResolucionError(MENSAJE_MOTIVO_REEMPLAZO),
        );
      }

      const marcas = entrada.solicitudes ?? [];
      const errorSolicitudes = validarSolicitudesCarta(entrada.resultado, marcas.length);
      if (errorSolicitudes) {
        return throwError(() => new ValidacionResolucionError(errorSolicitudes));
      }

      const { convocatoriaId, convocatoriaProtocoloId, archivo } = entrada;
      return this.port.solicitarSubida(convocatoriaId, convocatoriaProtocoloId).pipe(
        switchMap((subida) =>
          this.port.subirArchivo(subida.uploadUrl, archivo).pipe(
            catchError((causa: unknown) => throwError(() => new SubidaArchivoError(causa))),
            switchMap(() =>
              this.port
                .registrarCarta(convocatoriaId, convocatoriaProtocoloId, {
                  claveArchivo: subida.claveArchivo,
                  ...(entrada.hayCartaVigente ? { motivoReemplazo: motivo } : {}),
                  ...(exigeSolicitudes(entrada.resultado)
                    ? { solicitudes: marcas.map(solicitudDeMarca) }
                    : {}),
                  // TSK-016-SG03c: con APROBADO_DEFINITIVO, projectDurationMonths siempre y followUpPeriodDays solo si viene definido.
                  ...(entrada.resultado === 'APROBADO_DEFINITIVO' &&
                  entrada.projectDurationMonths !== null &&
                  entrada.projectDurationMonths !== undefined
                    ? { projectDurationMonths: entrada.projectDurationMonths }
                    : {}),
                  ...(entrada.resultado === 'APROBADO_DEFINITIVO' &&
                  entrada.followUpPeriodDays !== null &&
                  entrada.followUpPeriodDays !== undefined
                    ? { followUpPeriodDays: entrada.followUpPeriodDays }
                    : {}),
                })
                .pipe(
                  catchError((causa: unknown) => throwError(() => new RegistroCartaError(causa))),
                ),
            ),
          ),
        ),
      );
    });
  }
}
