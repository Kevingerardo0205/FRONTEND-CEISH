import { Observable } from 'rxjs';
import { AgendaProtocolo } from '../entities/agenda-protocolo.entity';

export interface SolicitudSubidaInforme {
  readonly uploadUrl: string;
  readonly claveArchivo: string;
  readonly tipoDocumento: string;
}

export abstract class IAgendaFollowUpPort {
  abstract obtenerAgenda(protocolId: string): Observable<AgendaProtocolo>;
  abstract solicitarSubidaInforme(
    protocolId: string,
    hitoId: string,
  ): Observable<SolicitudSubidaInforme>;
  abstract subirArchivo(
    uploadUrl: string,
    file: File,
  ): Observable<{ progress: number; success: boolean }>;
  abstract enviarInforme(
    protocolId: string,
    hitoId: string,
    claveArchivo: string,
  ): Observable<void>;
}
