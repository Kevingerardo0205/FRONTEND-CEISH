import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ApiClientService } from '@infrastructure/api/api-client.service';
import { ENDPOINTS } from '@infrastructure/api/endpoints.constant';
import { S3StorageService } from '@infrastructure/services/s3-storage.service';
import { stripTransportEnvelope, unwrapData } from '@infrastructure/mappers/contract-readers';
import { AsignacionInformeSeguimiento } from '../domain/asignacion-informe.entity';
import {
  EntregaRevision,
  IRevisionInformePort,
  SolicitudSubidaRevision,
} from '../domain/revision-informe.port';
import { AsignacionInformeMapper } from './asignacion-informe.mapper';

/** `{ data: T }` del ResponseInterceptor; si llega sin envoltorio, tal cual. */
function desenvolver<T>(res: unknown): T {
  const cuerpo = stripTransportEnvelope(res);
  if (typeof cuerpo === 'object' && cuerpo !== null && 'data' in cuerpo) {
    return (cuerpo as { data: T }).data;
  }
  return cuerpo as T;
}

/** Adapter HTTP de la bandeja de informes de seguimiento del evaluador (F12). */
@Injectable()
export class RevisionInformeHttpAdapter extends IRevisionInformePort {
  private readonly api = inject(ApiClientService);
  private readonly s3 = inject(S3StorageService);

  listarAsignaciones(): Observable<AsignacionInformeSeguimiento[]> {
    return this.api
      .get<unknown>(ENDPOINTS.EVALUATIONS.FOLLOW_UP_ASSIGNMENTS.MY)
      .pipe(
        map((res) => AsignacionInformeMapper.toAsignaciones(unwrapData(stripTransportEnvelope(res)))),
      );
  }

  solicitarSubida(asignacionId: number): Observable<SolicitudSubidaRevision> {
    return this.api
      .post<unknown>(ENDPOINTS.EVALUATIONS.FOLLOW_UP_ASSIGNMENTS.UPLOAD_URL(asignacionId), {})
      .pipe(map((res) => desenvolver<SolicitudSubidaRevision>(res)));
  }

  subirArchivo(
    uploadUrl: string,
    archivo: File,
  ): Observable<{ progress: number; success: boolean }> {
    return this.s3.uploadFileToS3(uploadUrl, archivo);
  }

  entregarRevision(asignacionId: number, entrega: EntregaRevision): Observable<void> {
    return this.api
      .post<unknown>(ENDPOINTS.EVALUATIONS.FOLLOW_UP_ASSIGNMENTS.SUBMIT(asignacionId), entrega)
      .pipe(map(() => undefined));
  }

  urlDescarga(clave: string): Observable<{ downloadUrl: string }> {
    return this.api
      .post<unknown>(ENDPOINTS.AI_ASSISTANT_ADMIN.STORAGE.DOWNLOAD_URL, { key: clave })
      .pipe(map((res) => desenvolver<{ downloadUrl: string }>(res)));
  }
}
