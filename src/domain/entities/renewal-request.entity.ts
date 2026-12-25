/**
 * Solicitud de renovación del aval (spec-003 RF-16.1 v1.7.58, decisión 147; F07-T01).
 * `GET /follow-up/protocols/:id/renewal-request` devuelve la solicitud viva o la última.
 */
export type EstadoSolicitudRenovacion =
  | 'SOLICITADA'
  | 'EN_PLENO'
  | 'APLAZADA'
  | 'APROBADA'
  | 'RECHAZADA';

export const ESTADOS_SOLICITUD_RENOVACION: readonly EstadoSolicitudRenovacion[] = [
  'SOLICITADA',
  'EN_PLENO',
  'APLAZADA',
  'APROBADA',
  'RECHAZADA',
];

/** La solicitud en trámite (`ESTADOS_SOLICITUD_VIVA` del backend): impide otra solicitud. */
export const ESTADOS_SOLICITUD_VIVA: readonly EstadoSolicitudRenovacion[] = [
  'SOLICITADA',
  'EN_PLENO',
  'APLAZADA',
];

export function esSolicitudViva(estado: EstadoSolicitudRenovacion): boolean {
  return ESTADOS_SOLICITUD_VIVA.includes(estado);
}

export interface ProrrogaRenovacion {
  readonly numeroProrroga: number;
  readonly diasOtorgados: number;
  /** Fecha de calendario `YYYY-MM-DD`. */
  readonly fechaInicio: string;
  /** Fecha de calendario `YYYY-MM-DD`. */
  readonly fechaFin: string;
  readonly motivo: string | null;
}

export interface SolicitudRenovacion {
  readonly id: number;
  readonly protocoloId: number;
  readonly versionId: number;
  readonly estado: EstadoSolicitudRenovacion;
  /** Instante ISO. */
  readonly fechaSolicitud: string;
  /** Fecha de calendario `YYYY-MM-DD`. */
  readonly fechaVencimientoAprobacion: string;
  /** La mayor entre el vencimiento y el fin de sus prórrogas (decisión 135). `YYYY-MM-DD`. */
  readonly fechaVencimientoEfectiva: string;
  readonly archivoAnexo25Clave: string;
  readonly convocatoriaId: string | null;
  readonly numeroConvocatoria: string | null;
  /** Instante ISO. */
  readonly fechaReunion: string | null;
  readonly pronunciamientoMotivo: string | null;
  /** Instante ISO. */
  readonly fechaPronunciamiento: string | null;
  readonly prorrogas: readonly ProrrogaRenovacion[];
}

/** URL firmada para subir el Anexo 25 (`POST /storage/upload-url`). */
export interface SubidaAnexo25 {
  readonly uploadUrl: string;
  readonly clave: string;
}

/**
 * Clave del Anexo 25 (regla `ANEXO_25` del backend, `storage-key.ts`):
 * `protocols/{id}/renewal/{uuid}.pdf`.
 */
export function claveAnexo25(protocolId: string, uuid: string): string {
  return `protocols/${protocolId}/renewal/${uuid}.pdf`;
}
