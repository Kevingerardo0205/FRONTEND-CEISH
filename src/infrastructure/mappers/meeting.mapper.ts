import {
  CreatedMeeting,
  EstadoRenovacionAgendable,
  ESTADOS_RENOVACION_AGENDABLE,
  Meeting,
  MeetingContractError,
  MeetingDetail,
  MeetingItemTipo,
  MEETING_ITEM_TIPOS,
  MeetingPlace,
  MeetingPlaceOption,
  MeetingProtocol,
  MeetingSessionType,
  MEETING_SESSION_TYPES,
  NextMeeting,
  NextMeetingPlace,
  OmittedEvaluatorReason,
  OMITTED_EVALUATOR_REASONS,
  OmittedInformeReviewer,
  PaginatedMeetings,
  PaginationMeta,
  PendingFollowUpReport,
  PendingProtocol,
  PendingRenewalRequest,
  PronunciamientoPleno,
  PRONUNCIAMIENTOS_PLENO,
  RevisionesResumen,
} from '@domain/entities/meeting.entity';
import { TipoHito, TIPOS_HITO } from '@domain/value-objects/tipo-hito.vo';
import { safeHttpUrl } from '@infrastructure/mappers/contract-readers';

type Raw = Record<string, unknown>;

/**
 * Mapper determinista 1:1 del contrato `/api/evaluations/meetings`.
 * No hay alias ni valores por defecto: un campo requerido ausente o con otro tipo
 * lanza `MeetingContractError` indicando la ruta del campo.
 */
export class MeetingMapper {
  static unwrapData(envelope: unknown, path = 'response'): unknown {
    const obj = asObject(envelope, path);
    if (!('data' in obj)) throw new MeetingContractError(`${path}.data`, 'presente');
    return obj['data'];
  }

  static toPaginated(envelope: unknown): PaginatedMeetings {
    const data = MeetingMapper.unwrapData(envelope);
    const meta = asObject((envelope as Raw)['meta'], 'response.meta');
    return {
      items: asArray(data, 'data').map((m, i) => MeetingMapper.toMeeting(m, `data[${i}]`)),
      meta: MeetingMapper.toMeta(meta),
    };
  }

  static toMeta(raw: Raw): PaginationMeta {
    return {
      total: num(raw, 'total', 'meta'),
      page: num(raw, 'page', 'meta'),
      limit: num(raw, 'limit', 'meta'),
    };
  }

  static toMeeting(value: unknown, path = 'data'): Meeting {
    const raw = asObject(value, path);
    return {
      id: str(raw, 'id', path),
      meetingNumber: str(raw, 'meetingNumber', path),
      academicYear: nullableNum(raw, 'academicYear', path),
      sessionType: sessionType(raw, path),
      meetingDate: nullableStr(raw, 'meetingDate', path),
      evalSubmissionDeadline: nullableStr(raw, 'evalSubmissionDeadline', path),
      status: str(raw, 'status', path),
      place: raw['place'] === null ? null : MeetingMapper.toPlace(raw['place'], `${path}.place`),
      agendaPdfUrl: str(raw, 'agendaPdfUrl', path),
      protocolCount: num(raw, 'protocolCount', path),
      // TSK-016-SG08e: ausente en respuestas anteriores → 0 (F04 spec-ui D9); si viene, se valida.
      informesCount: raw['informesCount'] === undefined ? 0 : num(raw, 'informesCount', path),
    };
  }

  static toDetail(value: unknown, path = 'data'): MeetingDetail {
    const raw = asObject(value, path);
    return {
      ...MeetingMapper.toMeeting(raw, path),
      protocols: asArray(raw['protocols'], `${path}.protocols`).map((p, i) =>
        MeetingMapper.toMeetingProtocol(p, `${path}.protocols[${i}]`),
      ),
    };
  }

  static toMeetingProtocol(value: unknown, path: string): MeetingProtocol {
    const raw = asObject(value, path);
    return {
      order: num(raw, 'order', path),
      protocolId: nullableId(raw, 'protocolId', path),
      versionId: nullableNum(raw, 'versionId', path),
      versionNumber: nullableNum(raw, 'versionNumber', path),
      ceishCode: nullableStr(raw, 'ceishCode', path),
      title: nullableStr(raw, 'title', path),
      studyType: nullableStr(raw, 'studyType', path),
      investigatorName: nullableStr(raw, 'investigatorName', path),
      normativeDeadline: nullableStr(raw, 'normativeDeadline', path),
      // TSK-016-SG08b: ausentes en respuestas anteriores a SG08b → null; si vienen, se validan.
      itemTipo: nullableItemTipo(raw, path),
      informeEntregadoId: absentAsNull(raw, 'informeEntregadoId', path, nullableNum),
      // TSK-016-SG14b: ausente (respuesta anterior) → null; si viene, se valida.
      solicitudRenovacionId: absentAsNull(raw, 'solicitudRenovacionId', path, nullableNum),
      tipoHito:
        raw['tipoHito'] === null || raw['tipoHito'] === undefined ? null : tipoHito(raw, path),
      numeroSecuencia: absentAsNull(raw, 'numeroSecuencia', path, nullableNum),
      // TSK-016-SG08e: ausente (respuesta anterior) o null → null; si viene, se valida.
      revisionesResumen: absentAsNull(raw, 'revisionesResumen', path, nullableRevisionesResumen),
      // TSK-016-SG09b/SG09c: ausentes (respuesta anterior) → null; si vienen, se validan.
      convocatoriaProtocoloId: absentAsNull(raw, 'convocatoriaProtocoloId', path, nullableStr),
      pronunciamiento: absentAsNull(raw, 'pronunciamiento', path, nullablePronunciamiento),
      fechaPronunciamiento: absentAsNull(raw, 'fechaPronunciamiento', path, nullableStr),
      observacionesPleno: absentAsNull(raw, 'observacionesPleno', path, nullableStr),
    };
  }

  static toPlace(value: unknown, path: string): MeetingPlace {
    const raw = asObject(value, path);
    return {
      id: str(raw, 'id', path),
      name: str(raw, 'name', path),
      address: nullableStr(raw, 'address', path),
      isVirtual: bool(raw, 'isVirtual', path),
      meetingLink: nullableStr(raw, 'meetingLink', path),
    };
  }

  static toPlaceOption(value: unknown, path: string): MeetingPlaceOption {
    const raw = asObject(value, path);
    return { ...MeetingMapper.toPlace(raw, path), isActive: bool(raw, 'isActive', path) };
  }

  static toPlaces(envelope: unknown): MeetingPlaceOption[] {
    return asArray(MeetingMapper.unwrapData(envelope), 'data').map((p, i) =>
      MeetingMapper.toPlaceOption(p, `data[${i}]`),
    );
  }

  static toPendingProtocol(value: unknown, path: string): PendingProtocol {
    const raw = asObject(value, path);
    const protocolId = nullableId(raw, 'protocolId', path);
    if (protocolId === null)
      throw new MeetingContractError(`${path}.protocolId`, 'string o number');
    return {
      protocolId,
      versionId: num(raw, 'versionId', path),
      versionNumber: nullableNum(raw, 'versionNumber', path),
      ceishCode: nullableStr(raw, 'ceishCode', path),
      title: nullableStr(raw, 'title', path),
      studyType: nullableStr(raw, 'studyType', path),
      investigatorName: nullableStr(raw, 'investigatorName', path),
      receptionDate: nullableStr(raw, 'receptionDate', path),
      deadline: nullableStr(raw, 'deadline', path),
    };
  }

  static toPendingProtocols(envelope: unknown): PendingProtocol[] {
    return asArray(MeetingMapper.unwrapData(envelope), 'data').map((p, i) =>
      MeetingMapper.toPendingProtocol(p, `data[${i}]`),
    );
  }

  /** GET /meetings/pending-follow-up-reports (TSK-016-SG08b). */
  static toPendingFollowUpReport(value: unknown, path: string): PendingFollowUpReport {
    const raw = asObject(value, path);
    return {
      informeEntregadoId: num(raw, 'informeEntregadoId', path),
      ceishCode: nullableStr(raw, 'ceishCode', path),
      title: nullableStr(raw, 'title', path),
      tipoHito: tipoHito(raw, path),
      numeroSecuencia: num(raw, 'numeroSecuencia', path),
      fechaEntrega: nullableStr(raw, 'fechaEntrega', path),
      investigatorName: nullableStr(raw, 'investigatorName', path),
    };
  }

  static toPendingFollowUpReports(envelope: unknown): PendingFollowUpReport[] {
    return asArray(MeetingMapper.unwrapData(envelope), 'data').map((r, i) =>
      MeetingMapper.toPendingFollowUpReport(r, `data[${i}]`),
    );
  }

  /** GET /meetings/pending-renewal-requests (TSK-016-SG14b). */
  static toPendingRenewalRequest(value: unknown, path: string): PendingRenewalRequest {
    const raw = asObject(value, path);
    return {
      solicitudRenovacionId: num(raw, 'solicitudRenovacionId', path),
      protocolId: num(raw, 'protocolId', path),
      ceishCode: nullableStr(raw, 'ceishCode', path),
      title: nullableStr(raw, 'title', path),
      investigatorName: nullableStr(raw, 'investigatorName', path),
      estado: estadoRenovacion(raw, path),
      fechaSolicitud: nullableStr(raw, 'fechaSolicitud', path),
      fechaVencimientoAprobacion: str(raw, 'fechaVencimientoAprobacion', path),
      fechaVencimientoEfectiva: str(raw, 'fechaVencimientoEfectiva', path),
    };
  }

  static toPendingRenewalRequests(envelope: unknown): PendingRenewalRequest[] {
    return asArray(MeetingMapper.unwrapData(envelope), 'data').map((r, i) =>
      MeetingMapper.toPendingRenewalRequest(r, `data[${i}]`),
    );
  }

  /**
   * `data.omittedInformeReviewers` es una lista (TSK-016-SG08c, spec-ui F04 §6.3); ausente → `[]`.
   * Los informes con 0 revisores salen de `advertencias` (`INFORME_SIN_REVISORES: … ID {id} …`).
   */
  static toCreated(envelope: unknown): CreatedMeeting {
    const raw = asObject(MeetingMapper.unwrapData(envelope), 'data');
    const omitted =
      raw['omittedInformeReviewers'] === undefined
        ? []
        : asArray(raw['omittedInformeReviewers'], 'data.omittedInformeReviewers').map((o, i) =>
            toOmittedReviewer(o, `data.omittedInformeReviewers[${i}]`),
          );
    return {
      id: str(raw, 'id', 'data'),
      meetingNumber: str(raw, 'meetingNumber', 'data'),
      sessionType: sessionType(raw, 'data'),
      meetingDate: nullableStr(raw, 'meetingDate', 'data'),
      evalSubmissionDeadline: nullableStr(raw, 'evalSubmissionDeadline', 'data'),
      agendaPdfUrl: str(raw, 'agendaPdfUrl', 'data'),
      omittedInformeReviewers: omitted,
      informesSinRevisores: informesSinRevisores((envelope as Raw)['advertencias']),
    };
  }

  static toSuggestedEvalDate(envelope: unknown): string {
    const raw = asObject(MeetingMapper.unwrapData(envelope), 'data');
    return str(raw, 'suggestedEvalSubmissionDeadline', 'data');
  }

  /**
   * `data` de GET /meetings/next (F01 T01-4, spec-003 RF-ALR.f.7): `null` → `null` (no hay
   * reunión). `informesATratar` es número desde TSK-016-SG08e; null o ausente (backend
   * anterior) → 0 (F01 spec-ui v0.6). `enlaceReunion` debe ser string o null y, además,
   * solo se conserva si es `http:`/`https:` (`safeHttpUrl`, spec-ui §7.3).
   */
  static toNextMeeting(value: unknown, path = 'data'): NextMeeting | null {
    if (value === null) return null;
    const raw = asObject(value, path);
    return {
      id: str(raw, 'id', path),
      numeroConvocatoria: str(raw, 'numeroConvocatoria', path),
      tipoSesion: tipoSesion(raw, path),
      fechaReunion: str(raw, 'fechaReunion', path),
      lugar:
        raw['lugar'] === null
          ? null
          : MeetingMapper.toNextMeetingPlace(raw['lugar'], `${path}.lugar`),
      protocolosATratar: num(raw, 'protocolosATratar', path),
      informesATratar: absentAsNull(raw, 'informesATratar', path, nullableNum) ?? 0,
    };
  }

  static toNextMeetingPlace(value: unknown, path: string): NextMeetingPlace {
    const raw = asObject(value, path);
    return {
      nombre: str(raw, 'nombre', path),
      esVirtual: bool(raw, 'esVirtual', path),
      enlaceReunion: safeHttpUrl(nullableStr(raw, 'enlaceReunion', path)),
    };
  }
}

function toOmittedReviewer(value: unknown, path: string): OmittedInformeReviewer {
  const raw = asObject(value, path);
  const reason = raw['reason'];
  if (!OMITTED_EVALUATOR_REASONS.includes(reason as OmittedEvaluatorReason)) {
    throw new MeetingContractError(`${path}.reason`, OMITTED_EVALUATOR_REASONS.join(' | '));
  }
  return {
    informeEntregadoId: num(raw, 'informeEntregadoId', path),
    evaluatorId: num(raw, 'evaluatorId', path),
    reason: reason as OmittedEvaluatorReason,
  };
}

const SIN_REVISORES = /^INFORME_SIN_REVISORES:.*?\bID (\d+)\b/;

/** `advertencias` del POST: ausente → `[]`; solo se leen las de `INFORME_SIN_REVISORES`. */
function informesSinRevisores(value: unknown): number[] {
  if (value === undefined) return [];
  const ids: number[] = [];
  for (const [i, w] of asArray(value, 'response.advertencias').entries()) {
    if (typeof w !== 'string')
      throw new MeetingContractError(`response.advertencias[${i}]`, 'string');
    const match = SIN_REVISORES.exec(w);
    if (match) ids.push(Number(match[1]));
  }
  return ids;
}

function tipoHito(raw: Raw, path: string): TipoHito {
  const v = raw['tipoHito'];
  if (!TIPOS_HITO.includes(v as TipoHito)) {
    throw new MeetingContractError(`${path}.tipoHito`, TIPOS_HITO.join(' | '));
  }
  return v as TipoHito;
}

function estadoRenovacion(raw: Raw, path: string): EstadoRenovacionAgendable {
  const v = raw['estado'];
  if (!ESTADOS_RENOVACION_AGENDABLE.includes(v as EstadoRenovacionAgendable)) {
    throw new MeetingContractError(`${path}.estado`, ESTADOS_RENOVACION_AGENDABLE.join(' | '));
  }
  return v as EstadoRenovacionAgendable;
}

function absentAsNull<T>(
  raw: Raw,
  key: string,
  path: string,
  read: (raw: Raw, key: string, path: string) => T | null,
): T | null {
  return raw[key] === undefined ? null : read(raw, key, path);
}

function nullableRevisionesResumen(raw: Raw, key: string, path: string): RevisionesResumen | null {
  const v = raw[key];
  if (v === null) return null;
  const p = `${path}.${key}`;
  const resumen = asObject(v, p);
  const rec = asObject(resumen['recomendaciones'], `${p}.recomendaciones`);
  return {
    total: num(resumen, 'total', p),
    entregadas: num(resumen, 'entregadas', p),
    recomendaciones: {
      APROBADO: num(rec, 'APROBADO', `${p}.recomendaciones`),
      OBSERVADO: num(rec, 'OBSERVADO', `${p}.recomendaciones`),
      CIERRE_DEFINITIVO: num(rec, 'CIERRE_DEFINITIVO', `${p}.recomendaciones`),
    },
  };
}

function nullablePronunciamiento(raw: Raw, key: string, path: string): PronunciamientoPleno | null {
  const v = raw[key];
  if (v === null) return null;
  if (!PRONUNCIAMIENTOS_PLENO.includes(v as PronunciamientoPleno)) {
    throw new MeetingContractError(
      `${path}.${key}`,
      `${PRONUNCIAMIENTOS_PLENO.join(' | ')} | null`,
    );
  }
  return v as PronunciamientoPleno;
}

function nullableItemTipo(raw: Raw, path: string): MeetingItemTipo | null {
  const v = raw['itemTipo'];
  if (v === null || v === undefined) return null;
  if (!MEETING_ITEM_TIPOS.includes(v as MeetingItemTipo)) {
    throw new MeetingContractError(`${path}.itemTipo`, `${MEETING_ITEM_TIPOS.join(' | ')} | null`);
  }
  return v as MeetingItemTipo;
}

function asObject(value: unknown, path: string): Raw {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new MeetingContractError(path, 'object');
  }
  return value as Raw;
}

function asArray(value: unknown, path: string): unknown[] {
  if (!Array.isArray(value)) throw new MeetingContractError(path, 'array');
  return value;
}

function str(raw: Raw, key: string, path: string): string {
  const v = raw[key];
  if (typeof v !== 'string') throw new MeetingContractError(`${path}.${key}`, 'string');
  return v;
}

function nullableStr(raw: Raw, key: string, path: string): string | null {
  const v = raw[key];
  if (v === null) return null;
  if (typeof v !== 'string') throw new MeetingContractError(`${path}.${key}`, 'string | null');
  return v;
}

function num(raw: Raw, key: string, path: string): number {
  const v = raw[key];
  if (typeof v !== 'number' || !Number.isFinite(v)) {
    throw new MeetingContractError(`${path}.${key}`, 'number');
  }
  return v;
}

function nullableNum(raw: Raw, key: string, path: string): number | null {
  const v = raw[key];
  if (v === null) return null;
  if (typeof v !== 'number' || !Number.isFinite(v)) {
    throw new MeetingContractError(`${path}.${key}`, 'number | null');
  }
  return v;
}

/** El contrato no fija el tipo de `protocolId`: se acepta string o number tal cual llega. */
function nullableId(raw: Raw, key: string, path: string): string | number | null {
  const v = raw[key];
  if (v === null || typeof v === 'string' || (typeof v === 'number' && Number.isFinite(v))) {
    return v;
  }
  throw new MeetingContractError(`${path}.${key}`, 'string | number | null');
}

function bool(raw: Raw, key: string, path: string): boolean {
  const v = raw[key];
  if (typeof v !== 'boolean') throw new MeetingContractError(`${path}.${key}`, 'boolean');
  return v;
}

function sessionType(raw: Raw, path: string): MeetingSessionType {
  const v = raw['sessionType'];
  if (!MEETING_SESSION_TYPES.includes(v as MeetingSessionType)) {
    throw new MeetingContractError(`${path}.sessionType`, "'ORDINARIA' | 'EXTRAORDINARIA'");
  }
  return v as MeetingSessionType;
}

/** `tipoSesion` de GET /meetings/next (claves del contrato en español). */
function tipoSesion(raw: Raw, path: string): MeetingSessionType {
  const v = raw['tipoSesion'];
  if (!MEETING_SESSION_TYPES.includes(v as MeetingSessionType)) {
    throw new MeetingContractError(`${path}.tipoSesion`, "'ORDINARIA' | 'EXTRAORDINARIA'");
  }
  return v as MeetingSessionType;
}
