import { Observable } from 'rxjs';
import {
  CreatedMeeting,
  CreateMeetingDto,
  MeetingDetail,
  MeetingListParams,
  MeetingPlaceOption,
  NextMeeting,
  PaginatedMeetings,
  PendingFollowUpReport,
  PendingProtocol,
  PendingRenewalRequest,
  RegistrarPronunciamientoDto,
} from '@domain/entities/meeting.entity';

export abstract class IMeetingRepositoryPort {
  abstract list(params?: MeetingListParams): Observable<PaginatedMeetings>;
  abstract getById(id: string): Observable<MeetingDetail>;
  abstract getPendingProtocols(): Observable<PendingProtocol[]>;
  /** GET /meetings/pending-follow-up-reports (TSK-016-SG08b). */
  abstract getPendingFollowUpReports(): Observable<PendingFollowUpReport[]>;
  /** GET /meetings/pending-renewal-requests (TSK-016-SG14b). */
  abstract getPendingRenewalRequests(): Observable<PendingRenewalRequest[]>;
  abstract getPlaces(): Observable<MeetingPlaceOption[]>;
  abstract create(dto: CreateMeetingDto): Observable<CreatedMeeting>;
  /** Devuelve la fecha límite sugerida (ISO 8601) para la entrega de evaluaciones. */
  abstract calculateEvalDate(meetingDate: string): Observable<string>;
  /** Descarga autenticada de GET /meetings/:id/pdf. */
  abstract downloadPdf(id: string): Observable<Blob>;
  /** GET /meetings/next (RF-ALR.f.7): la próxima reunión, o `null` si no hay ninguna. */
  abstract next(): Observable<NextMeeting | null>;
  /** PATCH /follow-up/meetings/:convocatoriaId/informes/:convocatoriaProtocoloId/pronunciamiento (RF-15.3). */
  abstract registrarPronunciamiento(
    convocatoriaId: string,
    convocatoriaProtocoloId: string,
    dto: RegistrarPronunciamientoDto,
  ): Observable<void>;
}
