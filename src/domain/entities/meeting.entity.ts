/**
 * Entidades del contrato estable `/api/evaluations/meetings`.
 * Los campos replican 1:1 el contrato del backend (camelCase, fechas ISO 8601).
 */
import { TipoHito, labelTipoHito } from '../value-objects/tipo-hito.vo';

export type MeetingSessionType = 'ORDINARIA' | 'EXTRAORDINARIA';

export const MEETING_SESSION_TYPES: readonly MeetingSessionType[] = ['ORDINARIA', 'EXTRAORDINARIA'];

/** Lugar embebido en una reunión. */
export interface MeetingPlace {
  id: string;
  name: string;
  address: string | null;
  isVirtual: boolean;
  meetingLink: string | null;
}

/** Lugar devuelto por GET /meetings/places. */
export interface MeetingPlaceOption extends MeetingPlace {
  isActive: boolean;
}

/**
 * Lugar de GET /meetings/next (F01 T01-4, spec-003 RF-ALR.f.7). Tipo propio con las claves del
 * contrato: no es `MeetingPlace` (`name`, `isVirtual`, `meetingLink`).
 * `enlaceReunion` ya viene validado por el mapper: solo `http:`/`https:`; si no, `null`.
 */
export interface NextMeetingPlace {
  nombre: string;
  esVirtual: boolean;
  enlaceReunion: string | null;
}

/**
 * `data` de GET /meetings/next cuando hay reunión. `protocolosATratar` cuenta solo protocolos e
 * `informesATratar` los informes de seguimiento (TSK-016-SG08e; F01 spec-ui v0.6 §4 B).
 */
export interface NextMeeting {
  id: string;
  numeroConvocatoria: string;
  tipoSesion: MeetingSessionType;
  fechaReunion: string;
  lugar: NextMeetingPlace | null;
  protocolosATratar: number;
  informesATratar: number;
}

/** Elemento de GET /meetings. */
export interface Meeting {
  id: string;
  meetingNumber: string;
  academicYear: number | null;
  sessionType: MeetingSessionType;
  meetingDate: string | null;
  evalSubmissionDeadline: string | null;
  status: string;
  place: MeetingPlace | null;
  agendaPdfUrl: string;
  /** Solo ítems PROTOCOLO (TSK-016-SG08e). */
  protocolCount: number;
  /** Ítems INFORME_SEGUIMIENTO; 0 si el backend no lo envía (F04 spec-ui D9). */
  informesCount: number;
}

/**
 * Resumen de las revisiones de un informe de seguimiento en el detalle (TSK-016-SG08e,
 * decisión 63). Solo llega a quien tiene EVALUACION_INFORMES; si no, `null` (F04 spec-ui D10).
 */
export interface RevisionesResumen {
  total: number;
  entregadas: number;
  recomendaciones: {
    APROBADO: number;
    OBSERVADO: number;
    CIERRE_DEFINITIVO: number;
  };
}

/** Etiqueta de un informe: «Informe de avance n.º 2» (F04 spec-ui D4). */
export function labelInformeSeguimiento(tipoHito: TipoHito, numeroSecuencia: number): string {
  return `${labelTipoHito(tipoHito)} n.º ${numeroSecuencia}`;
}

/** Tipo de punto del orden del día. `null` en convocatorias anteriores a SG08b. */
export type MeetingItemTipo = 'PROTOCOLO' | 'INFORME_SEGUIMIENTO';

export const MEETING_ITEM_TIPOS: readonly MeetingItemTipo[] = ['PROTOCOLO', 'INFORME_SEGUIMIENTO'];

/** Pronunciamiento del pleno sobre un informe de seguimiento (spec-003 RF-15.3). */
export type PronunciamientoPleno = 'APROBADO' | 'OBSERVADO' | 'CIERRE_DEFINITIVO';

export const PRONUNCIAMIENTOS_PLENO: readonly PronunciamientoPleno[] = [
  'APROBADO',
  'OBSERVADO',
  'CIERRE_DEFINITIVO',
];

/** Cuerpo de PATCH …/pronunciamiento (TSK-016-SG09). Sin observaciones, la clave no se envía. */
export interface RegistrarPronunciamientoDto {
  pronunciamiento: PronunciamientoPleno;
  observaciones?: string;
}

/**
 * Punto del orden del día en el detalle de una reunión (ordenado por `order` ASC).
 * En los protocolos, los campos de informe vienen en `null`. `tipoPuntoAgenda` no se modela
 * (F04 spec-ui D4).
 */
export interface MeetingProtocol {
  order: number;
  protocolId: string | number | null;
  versionId: number | null;
  versionNumber: number | null;
  ceishCode: string | null;
  title: string | null;
  studyType: string | null;
  investigatorName: string | null;
  normativeDeadline: string | null;
  itemTipo: MeetingItemTipo | null;
  informeEntregadoId: number | null;
  tipoHito: TipoHito | null;
  numeroSecuencia: number | null;
  /** `null` en PROTOCOLO, sin permiso o en respuestas anteriores a SG08e. */
  revisionesResumen: RevisionesResumen | null;
  /** Id de la fila del orden del día (uuid, SG09b); `null` en respuestas anteriores. */
  convocatoriaProtocoloId: string | null;
  /** Pronunciamiento del pleno (SG09c); `null` sin pronunciamiento, en PROTOCOLO o en respuestas anteriores. */
  pronunciamiento: PronunciamientoPleno | null;
  fechaPronunciamiento: string | null;
  observacionesPleno: string | null;
}

/** GET /meetings/:id */
export interface MeetingDetail extends Meeting {
  protocols: MeetingProtocol[];
}

/** GET /meetings/pending-protocols. `versionId` ≠ `protocolId`. */
export interface PendingProtocol {
  protocolId: string | number;
  versionId: number;
  versionNumber: number | null;
  ceishCode: string | null;
  title: string | null;
  studyType: string | null;
  investigatorName: string | null;
  receptionDate: string | null;
  deadline: string | null;
}

/** GET /meetings/pending-follow-up-reports: informe presentado sin agendar. */
export interface PendingFollowUpReport {
  informeEntregadoId: number;
  ceishCode: string | null;
  title: string | null;
  tipoHito: TipoHito;
  numeroSecuencia: number;
  fechaEntrega: string | null;
  investigatorName: string | null;
}

/**
 * Cuerpo de POST /meetings. El backend asigna el número de convocatoria y genera
 * el PDF de agenda: no se envían número ni agenda.
 */
export interface CreateMeetingDto {
  sessionType: MeetingSessionType;
  meetingDate: string;
  evalSubmissionDeadline?: string;
  locationId?: string;
  protocolVersionIds?: number[];
  followUpReportIds?: number[];
}

export type OmittedEvaluatorReason = 'USUARIO_INACTIVO' | 'SIN_ROL_EVALUADOR' | 'PERFIL_INACTIVO';

export const OMITTED_EVALUATOR_REASONS: readonly OmittedEvaluatorReason[] = [
  'USUARIO_INACTIVO',
  'SIN_ROL_EVALUADOR',
  'PERFIL_INACTIVO',
];

/**
 * Evaluador omitido como revisor de un informe (TSK-016-SG08c). Forma verificada en el backend:
 * ver specs/F04-convocatoria-y-sesion/spec-ui.md §6.3.
 */
export interface OmittedInformeReviewer {
  informeEntregadoId: number;
  evaluatorId: number;
  reason: OmittedEvaluatorReason;
}

/** `data` de la respuesta de POST /meetings. */
export interface CreatedMeeting {
  id: string;
  meetingNumber: string;
  sessionType: MeetingSessionType;
  meetingDate: string | null;
  evalSubmissionDeadline: string | null;
  agendaPdfUrl: string;
  /** Revisores de informes omitidos por inactivos; `[]` si no hubo o no vino en la respuesta. */
  omittedInformeReviewers: OmittedInformeReviewer[];
  /** `informeEntregadoId` de los informes que quedaron con 0 revisores (`advertencias`). */
  informesSinRevisores: number[];
}

export interface MeetingListParams {
  page?: number;
  limit?: number;
  status?: string;
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
}

export interface PaginatedMeetings {
  items: Meeting[];
  meta: PaginationMeta;
}

/** Códigos de error de negocio conocidos del contrato. */
export type MeetingErrorCode =
  | 'VERSIONES_DUPLICADAS'
  | 'REPORTES_DUPLICADOS'
  | 'INFORME_NO_ENCONTRADO'
  | 'INFORME_NO_PRESENTADO'
  | 'INFORME_YA_AGENDADO'
  | 'ORDEN_DEL_DIA_VACIO'
  | 'VALIDACION'
  | 'DESCONOCIDO';

/** Error de backend normalizado para la capa de presentación. */
export class MeetingApiError extends Error {
  constructor(
    readonly code: MeetingErrorCode,
    message: string,
    readonly status: number | null,
  ) {
    super(message);
    this.name = 'MeetingApiError';
  }
}

/** La respuesta del backend no cumple el contrato (campo requerido ausente o de otro tipo). */
export class MeetingContractError extends Error {
  constructor(
    readonly path: string,
    readonly expected: string,
  ) {
    super(`Respuesta de reuniones fuera de contrato: "${path}" debe ser ${expected}`);
    this.name = 'MeetingContractError';
  }
}
