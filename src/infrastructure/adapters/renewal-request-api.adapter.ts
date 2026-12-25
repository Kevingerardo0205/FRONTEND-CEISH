import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { SolicitudRenovacion, SubidaAnexo25 } from '@domain/entities/renewal-request.entity';
import { IRenewalRequestPort } from '@domain/ports/IRenewalRequestPort';
import { ApiClientService } from '@infrastructure/api/api-client.service';
import { ENDPOINTS } from '@infrastructure/api/endpoints.constant';
import { S3StorageService } from '@infrastructure/services/s3-storage.service';
import { RenewalRequestMapper } from '@infrastructure/mappers/renewal-request.mapper';

const CONTENT_TYPE_PDF = 'application/pdf';

/** F07-T01 (spec-ui D6, D7): solicitud de renovación y subida del Anexo 25. */
@Injectable({ providedIn: 'root' })
export class RenewalRequestApiAdapter extends IRenewalRequestPort {
  private readonly api = inject(ApiClientService);
  private readonly s3 = inject(S3StorageService);

  obtener(protocolId: string): Observable<SolicitudRenovacion | null> {
    return this.api
      .get<unknown>(ENDPOINTS.FOLLOW_UP.RENEWAL_REQUEST(protocolId))
      .pipe(map((body) => RenewalRequestMapper.toSolicitud(body)));
  }

  solicitarSubida(clave: string): Observable<SubidaAnexo25> {
    return this.s3
      .getUploadUrl(clave, CONTENT_TYPE_PDF)
      .pipe(map((res) => ({ uploadUrl: res.uploadUrl, clave: res.key })));
  }

  subirArchivo(
    uploadUrl: string,
    archivo: File,
  ): Observable<{ progress: number; success: boolean }> {
    return this.s3.uploadFileToS3(uploadUrl, archivo);
  }

  registrar(protocolId: string, archivoClave: string): Observable<void> {
    return this.api
      .post<unknown>(ENDPOINTS.FOLLOW_UP.RENEWAL_REQUEST(protocolId), { archivoClave })
      .pipe(map(() => undefined));
  }
}
