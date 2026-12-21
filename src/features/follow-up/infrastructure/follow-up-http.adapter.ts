import { inject, Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ApiClientService } from '@infrastructure/api/api-client.service';
import { S3StorageService } from '@infrastructure/services/s3-storage.service';
import { ENDPOINTS } from '@infrastructure/api/endpoints.constant';
import {
  IAgendaFollowUpPort,
  OtorgarProrrogaRequest,
  SolicitudSubidaInforme,
} from '../domain/ports/IAgendaFollowUpPort';
import { AgendaProtocolo } from '../domain/entities/agenda-protocolo.entity';
import { AgendaProtocoloDto, FollowUpMapper } from './follow-up.mapper';

interface UploadUrlResponseDto {
  uploadUrl: string;
  claveArchivo: string;
  tipoDocumento: string;
}

@Injectable()
export class FollowUpHttpAdapter extends IAgendaFollowUpPort {
  private readonly api = inject(ApiClientService);
  private readonly s3 = inject(S3StorageService);

  obtenerAgenda(protocolId: string): Observable<AgendaProtocolo> {
    return this.api
      .get<{ data: AgendaProtocoloDto }>(ENDPOINTS.FOLLOW_UP.SCHEDULE(protocolId))
      .pipe(map((res) => FollowUpMapper.toAgendaProtocolo(res.data)));
  }

  solicitarSubidaInforme(
    protocolId: string,
    hitoId: string,
  ): Observable<SolicitudSubidaInforme> {
    return this.api
      .post<{ data: UploadUrlResponseDto }>(
        ENDPOINTS.FOLLOW_UP.UPLOAD_URL(protocolId, hitoId),
        {},
      )
      .pipe(map((res) => res.data));
  }

  subirArchivo(
    uploadUrl: string,
    file: File,
  ): Observable<{ progress: number; success: boolean }> {
    return this.s3.uploadFileToS3(uploadUrl, file);
  }

  enviarInforme(protocolId: string, hitoId: string, claveArchivo: string): Observable<void> {
    return this.api
      .post<void>(ENDPOINTS.FOLLOW_UP.SUBMIT(protocolId, hitoId), { claveArchivo })
      .pipe(map(() => undefined));
  }

  otorgarProrroga(
    protocolId: string,
    hitoId: string,
    body: OtorgarProrrogaRequest,
  ): Observable<void> {
    return this.api
      .post<void>(ENDPOINTS.FOLLOW_UP.PRORROGA(protocolId, hitoId), body)
      .pipe(map(() => undefined));
  }
}
