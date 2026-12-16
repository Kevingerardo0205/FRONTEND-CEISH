import { Observable } from 'rxjs';
import { AsignacionInformeSeguimiento } from './asignacion-informe.entity';
import { RecomendacionRevision } from './revision-informe.vo';

export interface SolicitudSubidaRevision {
  readonly uploadUrl: string;
  readonly claveArchivo: string;
}

export interface EntregaRevision {
  readonly claveArchivo: string;
  readonly recomendacion: RecomendacionRevision;
  readonly observaciones?: string;
}

/** Port de la bandeja de informes de seguimiento del evaluador (F12). */
export abstract class IRevisionInformePort {
  abstract listarAsignaciones(): Observable<AsignacionInformeSeguimiento[]>;
  abstract solicitarSubida(asignacionId: number): Observable<SolicitudSubidaRevision>;
  abstract subirArchivo(
    uploadUrl: string,
    archivo: File,
  ): Observable<{ progress: number; success: boolean }>;
  abstract entregarRevision(asignacionId: number, entrega: EntregaRevision): Observable<void>;
  /** POST /storage/download-url con la clave. */
  abstract urlDescarga(clave: string): Observable<{ downloadUrl: string }>;
}
