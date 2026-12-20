import {
  asArray,
  asObject,
  bool,
  nullableStr,
  num,
  oneOf,
  str,
  stripTransportEnvelope,
  unwrapData,
} from '@infrastructure/mappers/contract-readers';
import { ActualizarParametroResultado, ParametroSistema } from '../domain/parametro.model';

const ALCANCES = ['FUTURO', 'INMEDIATO'] as const;

export class ParametrosMapper {
  static toLista(raw: unknown): ParametroSistema[] {
    const envelope = stripTransportEnvelope(raw);
    const data = unwrapData(envelope, 'parametros');
    if (data === null) return [];
    return asArray(data, 'parametros.data').map((item, i) =>
      ParametrosMapper.toItem(item, `parametros.data[${i}]`),
    );
  }

  static toItem(value: unknown, path: string): ParametroSistema {
    const raw = asObject(value, path);
    return {
      clave: str(raw, 'clave', path),
      valor: num(raw, 'valor', path),
      descripcion: str(raw, 'descripcion', path),
      tipoDato: str(raw, 'tipoDato', path),
      unidad: str(raw, 'unidad', path),
      minimo: num(raw, 'minimo', path),
      maximo: num(raw, 'maximo', path),
      alcance: oneOf(raw, 'alcance', path, ALCANCES),
      actualizadoPor: nullableStr(raw, 'actualizadoPor', path),
      fechaActualizacion: nullableStr(raw, 'fechaActualizacion', path),
      valido: bool(raw, 'valido', path),
    };
  }

  static toActualizarResultado(raw: unknown): ActualizarParametroResultado {
    const envelope = stripTransportEnvelope(raw);
    if (typeof envelope === 'object' && envelope !== null && !Array.isArray(envelope)) {
      const envObj = envelope as Record<string, unknown>;
      if (envObj['message'] === 'El valor no cambió.') {
        return { cambio: false };
      }
      if ('data' in envObj && typeof envObj['data'] === 'object' && envObj['data'] !== null) {
        const dataObj = envObj['data'] as Record<string, unknown>;
        if (
          typeof dataObj['valorAnterior'] === 'number' &&
          typeof dataObj['valor'] === 'number' &&
          dataObj['valorAnterior'] === dataObj['valor']
        ) {
          return { cambio: false };
        }
      }
    }
    return { cambio: true };
  }
}
