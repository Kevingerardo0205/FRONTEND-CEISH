import { Observable } from 'rxjs';
import { SolicitudRenovacion, SubidaAnexo25 } from '../entities/renewal-request.entity';

/**
 * Solicitud de renovación del aval (F07-T01, spec-ui D6). Global porque la usan el espacio del
 * protocolo (D5) y la etapa Renovación (D13).
 */
export abstract class IRenewalRequestPort {
  /** GET /follow-up/protocols/:id/renewal-request: la solicitud viva o la última; `null` si nunca hubo. */
  abstract obtener(protocolId: string): Observable<SolicitudRenovacion | null>;
  /** POST /storage/upload-url con la clave del Anexo 25 y `application/pdf`. */
  abstract solicitarSubida(clave: string): Observable<SubidaAnexo25>;
  /** PUT a la URL firmada, con el progreso de la carga. */
  abstract subirArchivo(
    uploadUrl: string,
    archivo: File,
  ): Observable<{ progress: number; success: boolean }>;
  /** POST /follow-up/protocols/:id/renewal-request con `{ archivoClave }`. */
  abstract registrar(protocolId: string, archivoClave: string): Observable<void>;
}
