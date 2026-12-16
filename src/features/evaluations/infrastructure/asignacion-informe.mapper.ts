import { TIPOS_HITO } from '@domain/value-objects/tipo-hito.vo';
import {
  ContractError,
  Raw,
  asArray,
  asObject,
  bool,
  nullableNum,
  nullableStr,
  num,
  oneOf,
  str,
} from '@infrastructure/mappers/contract-readers';
import { AsignacionInformeSeguimiento } from '../domain/asignacion-informe.entity';
import { RECOMENDACIONES_REVISION, RecomendacionRevision } from '../domain/revision-informe.vo';

/**
 * Mapper estricto de GET /evaluations/my-follow-up-assignments (F12 D8). Un campo ausente o con
 * otro tipo lanza `ContractError` con su ruta. `rutaInformeInvestigador` debe ser texto no vacío
 * (TSK-016-SG08f, string nunca nulo).
 */
export class AsignacionInformeMapper {
  static toAsignaciones(data: unknown): AsignacionInformeSeguimiento[] {
    return asArray(data, 'data').map((fila, i) =>
      AsignacionInformeMapper.toAsignacion(asObject(fila, `data[${i}]`), `data[${i}]`),
    );
  }

  static toAsignacion(raw: Raw, path: string): AsignacionInformeSeguimiento {
    return {
      id: num(raw, 'id', path),
      informeEntregadoId: num(raw, 'informeEntregadoId', path),
      convocatoriaId: str(raw, 'convocatoriaId', path),
      numeroConvocatoria: str(raw, 'numeroConvocatoria', path),
      codigoCeish: nullableStr(raw, 'codigoCeish', path),
      titulo: nullableStr(raw, 'titulo', path),
      tipoHito: oneOf(raw, 'tipoHito', path, TIPOS_HITO),
      numeroSecuencia: num(raw, 'numeroSecuencia', path),
      fechaLimite: str(raw, 'fechaLimite', path),
      entregado: bool(raw, 'entregado', path),
      recomendacion: recomendacion(raw, path),
      fechaEntregaRevision: nullableStr(raw, 'fechaEntregaRevision', path),
      rutaInformePdf: nullableStr(raw, 'rutaInformePdf', path),
      rutaInformeInvestigador: textoNoVacio(raw, 'rutaInformeInvestigador', path),
      daysRemaining: nullableNum(raw, 'daysRemaining', path),
      isUrgent: bool(raw, 'isUrgent', path),
      isExpired: bool(raw, 'isExpired', path),
    };
  }
}

function recomendacion(raw: Raw, path: string): RecomendacionRevision | null {
  if (raw['recomendacion'] === null) return null;
  return oneOf(raw, 'recomendacion', path, RECOMENDACIONES_REVISION);
}

function textoNoVacio(raw: Raw, key: string, path: string): string {
  const v = str(raw, key, path);
  if (v.trim() === '') throw new ContractError(`${path}.${key}`, 'string no vacío');
  return v;
}
