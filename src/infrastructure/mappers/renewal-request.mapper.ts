import {
  ESTADOS_SOLICITUD_RENOVACION,
  ProrrogaRenovacion,
  SolicitudRenovacion,
} from '@domain/entities/renewal-request.entity';
import {
  ContractError,
  Raw,
  asArray,
  asObject,
  nullableStr,
  num,
  oneOf,
  str,
  stripTransportEnvelope,
  unwrapData,
} from './contract-readers';

/**
 * Contrato de `GET /follow-up/protocols/:id/renewal-request` (spec-003 v1.7.58, decisión 147;
 * F07-T01 spec-ui §6). El cuerpo llega envuelto por el `ResponseInterceptor` del backend:
 * `{ statusCode, message, data: { solicitud } }`. Un campo con otro tipo lanza `ContractError`.
 */
export class RenewalRequestMapper {
  static toSolicitud(body: unknown): SolicitudRenovacion | null {
    const data = asObject(unwrapData(stripTransportEnvelope(body)), 'data');
    if (!('solicitud' in data)) throw new ContractError('data.solicitud', 'presente');
    const raw = data['solicitud'];
    if (raw === null) return null;
    const s = asObject(raw, 'data.solicitud');
    const path = 'data.solicitud';
    return {
      id: num(s, 'id', path),
      protocoloId: num(s, 'protocoloId', path),
      versionId: num(s, 'versionId', path),
      estado: oneOf(s, 'estado', path, ESTADOS_SOLICITUD_RENOVACION),
      fechaSolicitud: str(s, 'fechaSolicitud', path),
      fechaVencimientoAprobacion: str(s, 'fechaVencimientoAprobacion', path),
      fechaVencimientoEfectiva: str(s, 'fechaVencimientoEfectiva', path),
      archivoAnexo25Clave: str(s, 'archivoAnexo25Clave', path),
      convocatoriaId: nullableStr(s, 'convocatoriaId', path),
      numeroConvocatoria: nullableStr(s, 'numeroConvocatoria', path),
      fechaReunion: nullableStr(s, 'fechaReunion', path),
      pronunciamientoMotivo: nullableStr(s, 'pronunciamientoMotivo', path),
      fechaPronunciamiento: nullableStr(s, 'fechaPronunciamiento', path),
      prorrogas: asArray(s['prorrogas'], `${path}.prorrogas`).map((p, i) =>
        toProrroga(asObject(p, `${path}.prorrogas[${i}]`), `${path}.prorrogas[${i}]`),
      ),
    };
  }
}

function toProrroga(p: Raw, path: string): ProrrogaRenovacion {
  return {
    numeroProrroga: num(p, 'numeroProrroga', path),
    diasOtorgados: num(p, 'diasOtorgados', path),
    fechaInicio: str(p, 'fechaInicio', path),
    fechaFin: str(p, 'fechaFin', path),
    motivo: nullableStr(p, 'motivo', path),
  };
}
