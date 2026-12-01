import {
  AnexoCarta,
  CartaVersion,
  ConvocatoriaContexto,
  EstadoResultado,
  OpcionSolicitud,
  OpcionesSolicitud,
  RegistroCartaError,
  ResultadoPleno,
  ResumenDictamenes,
  SubidaArchivoError,
  SubidaCarta,
  ValidacionResolucionError,
} from '@domain/entities/resolucion-contexto.entity';
import { apiErrorStatus, extractApiErrorMessage } from '@shared/utils/api-error-message.util';

export const MENSAJE_SIN_PERMISO = 'No cuenta con permiso para realizar esta acción.';
export const MENSAJE_SIN_CONEXION =
  'No se pudo conectar con el servidor. Verifique su conexión e intente nuevamente.';
export const MENSAJE_INESPERADO = 'Ocurrió un error inesperado. Intente nuevamente.';

interface CartaVigenteApi {
  numeroVersion: number;
  anexoCodigo: AnexoCarta;
  subidoEn: string;
  claveArchivo: string;
}

/** Forma cruda de una convocatoria en la respuesta del backend (TSK-015-N25). */
export interface ConvocatoriaApi {
  convocatoriaId: string;
  convocatoriaProtocoloId: string;
  numeroConvocatoria: string;
  fechaReunion: string | null;
  versionEvaluada: number;
  resultado: ResultadoPleno | null;
  anexoEsperado: AnexoCarta | null;
  cartaVigente: CartaVigenteApi | null;
  puedeSubirCarta: boolean;
  estadoResultado: EstadoResultado;
  resultadoCalculado: ResultadoPleno | null;
  resolucionAnterior: { tipoResolucionId: number | null } | null;
  resueltoEnConvocatoria: string | null;
  motivo?: string | null;
  observaciones?: string | null;
  resumenDictamenes?: ResumenDictamenes;
}

/** La respuesta llega envuelta en `data` por el ResponseInterceptor, o sin envoltura. */
export function desenvolver<T>(respuesta: { data?: T } | T): T {
  if (respuesta && typeof respuesta === 'object' && 'data' in respuesta && respuesta.data !== undefined) {
    return (respuesta as { data: T }).data;
  }
  return respuesta as T;
}

/** Copia la lista tal como la entrega el backend, sin inventar valores. Conserva el orden. */
export function mapConvocatoriasContexto(raw: readonly ConvocatoriaApi[]): ConvocatoriaContexto[] {

  return raw.map((c) => {
    const base: ConvocatoriaContexto = {
      convocatoriaId: c.convocatoriaId,
      convocatoriaProtocoloId: c.convocatoriaProtocoloId,
      numeroConvocatoria: c.numeroConvocatoria,
      fechaReunion: c.fechaReunion,
      versionEvaluada: c.versionEvaluada,
      resultado: c.resultado,
      anexoEsperado: c.anexoEsperado,
      cartaVigente: c.cartaVigente
        ? {
            numeroVersion: c.cartaVigente.numeroVersion,
            anexoCodigo: c.cartaVigente.anexoCodigo,
            subidoEn: c.cartaVigente.subidoEn,
            claveArchivo: c.cartaVigente.claveArchivo,
          }
        : null,
      puedeSubirCarta: c.puedeSubirCarta === true,
      estadoResultado: c.estadoResultado,
      resultadoCalculado: c.resultadoCalculado,
      resolucionAnterior: c.resolucionAnterior
        ? { tipoResolucionId: c.resolucionAnterior.tipoResolucionId }
        : null,
      resueltoEnConvocatoria: c.resueltoEnConvocatoria,
    };
    // motivo, observaciones y resumen solo existen para quien tiene RESOLUCION_HISTORIAL.
    if ('motivo' in c) base.motivo = c.motivo ?? null;
    if ('observaciones' in c) base.observaciones = c.observaciones ?? null;
    if (c.resumenDictamenes) {
      base.resumenDictamenes = {
        aprobado: c.resumenDictamenes.aprobado,
        conCondicion: c.resumenDictamenes.conCondicion,
        noAprobado: c.resumenDictamenes.noAprobado,
        pendientes: c.resumenDictamenes.pendientes,
      };
    }
    return base;
  });
}

export function mapSubidaCarta(raw: SubidaCarta): SubidaCarta {
  return {
    uploadUrl: raw.uploadUrl,
    claveArchivo: raw.claveArchivo,
    anexoCodigo: raw.anexoCodigo,
    numeroVersion: raw.numeroVersion,
  };
}

export function mapHistorialCartas(raw: readonly CartaVersion[]): CartaVersion[] {
  return raw.map((v) => ({ ...v }));
}

/** Opciones del listbox de solicitudes. `excluidos` del backend es informativo y no se muestra. */
export function mapOpcionesSolicitud(raw: OpcionesSolicitud): OpcionesSolicitud {
  const copiar = ({ id, codigo, nombre }: OpcionSolicitud): OpcionSolicitud => ({ id, codigo, nombre });
  return { corregir: raw.corregir.map(copiar), agregar: raw.agregar.map(copiar) };
}

export const PREFIJO_REGISTRO_FALLIDO = 'El archivo se subió, pero la carta no se registró: ';

export const MENSAJE_REGISTRO_SIN_CONFIRMAR =
  'No se pudo confirmar el registro de la carta. Recargue para ver el estado actual.';

/** Textos HTTP en inglés que el ErrorInterceptor usa cuando el cuerpo no trae mensaje. */
const TEXTOS_HTTP_SIN_MENSAJE = new Set(['', 'bad request', 'not found', 'conflict']);

/** Mensaje del backend para 400/404/409; si no hay (o es el texto HTTP en inglés), uno genérico. */
function mensajeDelBackend(error: unknown): string {
  const mensaje = extractApiErrorMessage(error, MENSAJE_INESPERADO);
  return TEXTOS_HTTP_SIN_MENSAJE.has(mensaje.trim().toLowerCase()) ? MENSAJE_INESPERADO : mensaje;
}

/**
 * Mensaje para el usuario según el error. 400/404/409 muestran el texto del backend; la red y el
 * fallo de subida al almacenamiento tienen mensaje propio; el resto (500 incluido) es genérico,
 * nunca el texto interno. Acepta el error que entrega el ErrorInterceptor (`status` y `message`) y
 * el HttpErrorResponse sin procesar. Un 403 pasado por el interceptor llega sin `status` (la app
 * ya navega al inicio del rol). Nunca se inserta HTML: el texto va por interpolación.
 */
export function mensajeDeErrorResolucion(error: unknown): string {
  if (error instanceof ValidacionResolucionError || error instanceof SubidaArchivoError) {
    return error.message;
  }
  if (error instanceof RegistroCartaError) {
    const estado = apiErrorStatus(error.causa);
    if (estado === 400 || estado === 404 || estado === 409) {
      return `${PREFIJO_REGISTRO_FALLIDO}${mensajeDelBackend(error.causa)}`;
    }
    // Sin respuesta (0), 5xx o desconocido: no se puede afirmar que la carta no se registró.
    return estado === 403 ? MENSAJE_SIN_PERMISO : MENSAJE_REGISTRO_SIN_CONFIRMAR;
  }
  const status = apiErrorStatus(error);
  if (status === 0) return MENSAJE_SIN_CONEXION;
  if (status === 403) return MENSAJE_SIN_PERMISO;
  if (status === 400 || status === 404 || status === 409) {
    return mensajeDelBackend(error);
  }
  return MENSAJE_INESPERADO;
}
