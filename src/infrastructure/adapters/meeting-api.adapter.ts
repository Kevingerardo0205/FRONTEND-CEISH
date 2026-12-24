import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, OperatorFunction, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { IMeetingRepositoryPort } from '@domain/ports/IMeetingRepositoryPort';
import {
  CreatedMeeting,
  CreateMeetingDto,
  MeetingApiError,
  MeetingContractError,
  MeetingDetail,
  MeetingErrorCode,
  MeetingListParams,
  MeetingPlaceOption,
  NextMeeting,
  PaginatedMeetings,
  PendingFollowUpReport,
  PendingProtocol,
  PendingRenewalRequest,
  RegistrarPronunciamientoDto,
} from '@domain/entities/meeting.entity';
import { ApiClientService } from '@infrastructure/api/api-client.service';
import { ENDPOINTS } from '@infrastructure/api/endpoints.constant';
import { MeetingMapper } from '@infrastructure/mappers/meeting.mapper';
import { environment } from 'src/environments/environment';

const KNOWN_CODES: MeetingErrorCode[] = [
  'VERSIONES_DUPLICADAS',
  'REPORTES_DUPLICADOS',
  'INFORME_NO_ENCONTRADO',
  'INFORME_NO_PRESENTADO',
  'INFORME_YA_AGENDADO',
  'ORDEN_DEL_DIA_VACIO',
  'SOLICITUDES_DUPLICADAS',
  'SOLICITUD_RENOVACION_NO_ENCONTRADA',
  'SOLICITUD_RENOVACION_NO_AGENDABLE',
  'SOLICITUD_RENOVACION_INFORMES_VENCIDOS',
  'SESION_POSTERIOR_AL_VENCIMIENTO',
];

@Injectable({
  providedIn: 'root',
})
export class MeetingApiAdapter extends IMeetingRepositoryPort {
  private apiClient = inject(ApiClientService);
  private http = inject(HttpClient);

  list(params: MeetingListParams = {}): Observable<PaginatedMeetings> {
    return this.apiClient.get<unknown>(ENDPOINTS.MEETINGS.BASE, { ...params }).pipe(
      map((res) => MeetingMapper.toPaginated(stripTransportEnvelope(res))),
      toMeetingError(),
    );
  }

  getById(id: string): Observable<MeetingDetail> {
    return this.apiClient.get<unknown>(ENDPOINTS.MEETINGS.BY_ID(id)).pipe(
      map((res) => MeetingMapper.toDetail(MeetingMapper.unwrapData(stripTransportEnvelope(res)))),
      toMeetingError(),
    );
  }

  getPendingProtocols(): Observable<PendingProtocol[]> {
    return this.apiClient.get<unknown>(ENDPOINTS.MEETINGS.PENDING_PROTOCOLS).pipe(
      map((res) => MeetingMapper.toPendingProtocols(stripTransportEnvelope(res))),
      toMeetingError(),
    );
  }

  /** GET /meetings/pending-follow-up-reports (TSK-016-SG08b). */
  getPendingFollowUpReports(): Observable<PendingFollowUpReport[]> {
    return this.apiClient.get<unknown>(ENDPOINTS.MEETINGS.PENDING_FOLLOW_UP_REPORTS).pipe(
      map((res) => MeetingMapper.toPendingFollowUpReports(stripTransportEnvelope(res))),
      toMeetingError(),
    );
  }

  /** GET /meetings/pending-renewal-requests (TSK-016-SG14b). */
  getPendingRenewalRequests(): Observable<PendingRenewalRequest[]> {
    return this.apiClient.get<unknown>(ENDPOINTS.MEETINGS.PENDING_RENEWAL_REQUESTS).pipe(
      map((res) => MeetingMapper.toPendingRenewalRequests(stripTransportEnvelope(res))),
      toMeetingError(),
    );
  }

  /** Sin parámetros: el backend devuelve solo lugares activos. */
  getPlaces(): Observable<MeetingPlaceOption[]> {
    return this.apiClient.get<unknown>(ENDPOINTS.MEETINGS.PLACES).pipe(
      map((res) => MeetingMapper.toPlaces(stripTransportEnvelope(res))),
      toMeetingError(),
    );
  }

  create(dto: CreateMeetingDto): Observable<CreatedMeeting> {
    const body: CreateMeetingDto = {
      sessionType: dto.sessionType,
      meetingDate: dto.meetingDate,
    };
    if (dto.evalSubmissionDeadline !== undefined) {
      body.evalSubmissionDeadline = dto.evalSubmissionDeadline;
    }
    if (dto.locationId !== undefined) body.locationId = dto.locationId;
    if (dto.protocolVersionIds !== undefined) body.protocolVersionIds = dto.protocolVersionIds;
    if (dto.followUpReportIds !== undefined) body.followUpReportIds = dto.followUpReportIds;
    if (dto.renewalRequestIds !== undefined) body.renewalRequestIds = dto.renewalRequestIds;

    return this.apiClient.post<unknown>(ENDPOINTS.MEETINGS.BASE, body).pipe(
      map((res) => MeetingMapper.toCreated(stripTransportEnvelope(res))),
      toMeetingError(),
    );
  }

  calculateEvalDate(meetingDate: string): Observable<string> {
    return this.apiClient
      .post<unknown>(ENDPOINTS.MEETINGS.CALCULATE_EVAL_DATE, { meetingDate })
      .pipe(
        map((res) => MeetingMapper.toSuggestedEvalDate(stripTransportEnvelope(res))),
        toMeetingError(),
      );
  }

  downloadPdf(id: string): Observable<Blob> {
    return this.http
      .get(`${environment.apiUrl}${ENDPOINTS.MEETINGS.PDF(id)}`, { responseType: 'blob' })
      .pipe(toMeetingError());
  }

  /** GET /meetings/next (RF-ALR.f.7). `data: null` → `null`. Los errores se normalizan y se propagan. */
  next(): Observable<NextMeeting | null> {
    return this.apiClient.get<unknown>(ENDPOINTS.MEETINGS.NEXT).pipe(
      map((res) =>
        MeetingMapper.toNextMeeting(MeetingMapper.unwrapData(stripTransportEnvelope(res))),
      ),
      toMeetingError(),
    );
  }

  /**
   * PATCH …/pronunciamiento (TSK-016-SG09). La respuesta 200 no se lee: la pantalla recarga el
   * detalle. `observaciones` solo viaja si la pantalla la envía.
   */
  registrarPronunciamiento(
    convocatoriaId: string,
    convocatoriaProtocoloId: string,
    dto: RegistrarPronunciamientoDto,
  ): Observable<void> {
    const body: RegistrarPronunciamientoDto = { pronunciamiento: dto.pronunciamiento };
    if (dto.observaciones !== undefined) body.observaciones = dto.observaciones;
    return this.apiClient
      .patch<unknown>(
        ENDPOINTS.FOLLOW_UP.PRONUNCIAMIENTO(convocatoriaId, convocatoriaProtocoloId),
        body,
      )
      .pipe(
        map(() => undefined),
        toMeetingError(),
      );
  }
}

/**
 * Quita SOLO la capa externa que añade el ResponseInterceptor del backend
 * ({data: INTERNA, statusCode, message}). Si el cuerpo no tiene esa forma
 * (p. ej. el interceptor ya no envuelve), se devuelve intacto.
 */
function stripTransportEnvelope(body: unknown): unknown {
  if (!isPlainObject(body)) return body;
  if (typeof body['statusCode'] !== 'number' || typeof body['message'] !== 'string') return body;
  const inner = body['data'];
  if (!isPlainObject(inner) || typeof inner['statusCode'] !== 'number' || !('data' in inner)) {
    return body;
  }
  return inner;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function toMeetingError<T>(): OperatorFunction<T, T> {
  return catchError((err: unknown) => throwError(() => normalizeMeetingError(err)));
}

/**
 * Normaliza errores HTTP del backend. Acepta tanto `HttpErrorResponse` como el `Error`
 * que re-lanza el ErrorInterceptor global (que solo conserva `error.message`).
 */
export function normalizeMeetingError(err: unknown): Error {
  if (err instanceof MeetingContractError || err instanceof MeetingApiError) return err;

  let status: number | null = null;
  let messages: string[] = [];
  const codeHints: string[] = [];
  let isValidationList = false;

  if (err instanceof HttpErrorResponse) {
    status = err.status;
    const body = (typeof err.error === 'object' && err.error !== null ? err.error : {}) as Record<
      string,
      unknown
    >;
    const message = body['message'];
    if (Array.isArray(message)) {
      isValidationList = true;
      messages = message.map(String);
    } else if (typeof message === 'string') {
      messages = [message];
    }
    for (const key of ['code', 'error']) {
      if (typeof body[key] === 'string') codeHints.push(body[key] as string);
    }
    if (messages.length === 0) messages = [err.message];
  } else if (err instanceof Error) {
    messages = [err.message];
  } else if (
    isPlainObject(err) &&
    typeof err['status'] === 'number' &&
    typeof err['message'] === 'string'
  ) {
    // 409 del ErrorInterceptor: { type: 'CONCURRENCY_ERROR', status: 409, message } (F04 spec-ui §6.4).
    status = err['status'];
    messages = [err['message']];
  } else {
    messages = [String(err)];
  }

  const haystack = [...messages, ...codeHints].join(' | ');
  const code =
    KNOWN_CODES.find((c) => haystack.includes(c)) ??
    (isValidationList || status === 400 ? 'VALIDACION' : 'DESCONOCIDO');
  return new MeetingApiError(code, messages.join('; '), status);
}
