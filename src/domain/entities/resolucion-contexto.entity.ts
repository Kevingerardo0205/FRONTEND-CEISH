/** Resultados del pleno (spec-003 RF-17.1). SUSPENDIDO no es resultado del pleno. */
export const RESULTADOS_PLENO = [
  'APROBADO_DEFINITIVO',
  'APROBADO_CON_CONDICION',
  'NO_APROBADO',
] as const;
export type ResultadoPleno = (typeof RESULTADOS_PLENO)[number];

/** Anexos de la carta firmada (spec-003 RF-17.4). */
export const ANEXOS_CARTA = ['ANEXO_13', 'ANEXO_14', 'ANEXO_15', 'ANEXO_16'] as const;
export type AnexoCarta = (typeof ANEXOS_CARTA)[number];

/** Estado del resultado del pleno de una convocatoria (backend RF-17.1 v1.6.8 y RF-17.2 v1.6.9). */
export type EstadoResultado = 'PENDIENTE' | 'CALCULADO' | 'CONGELADO' | 'RESUELTO_LEGACY';

/** Conteos por dictamen de una convocatoria. Solo conteos: nunca nombres de evaluadores (B8). */
export interface ResumenDictamenes {
  aprobado: number;
  conCondicion: number;
  noAprobado: number;
  pendientes: number;
}

/** Carta vigente de una convocatoria, tal como la entrega el contexto de resolución. */
export interface CartaVigente {
  numeroVersion: number;
  anexoCodigo: AnexoCarta;
  subidoEn: string;
  /** Clave para /storage/download-url. Solo viene dentro de `cartaVigente`. */
  claveArchivo: string;
}

/**
 * Una convocatoria del protocolo en la etapa Resolución (TSK-015-N25).
 * `motivo` y `observaciones` solo llegan a quien tiene RESOLUCION_HISTORIAL (undefined si no).
 */
export interface ConvocatoriaContexto {
  convocatoriaId: string;
  convocatoriaProtocoloId: string;
  numeroConvocatoria: string;
  fechaReunion: string | null;
  versionEvaluada: number;
  resultado: ResultadoPleno | null;
  anexoEsperado: AnexoCarta | null;
  cartaVigente: CartaVigente | null;
  puedeSubirCarta: boolean;
  /** Calculado en el backend. Nunca se muestra en la etapa salvo a quien tiene RESOLUCION_HISTORIAL. */
  estadoResultado: EstadoResultado;
  /** Resultado calculado en este momento (null si está pendiente o el protocolo es legacy). */
  resultadoCalculado: ResultadoPleno | null;
  /** Bloqueo del flujo anterior: la resolución legacy existe y no hay carta para esta convocatoria. */
  resolucionAnterior: { tipoResolucionId: number | null } | null;
  /** Número de la convocatoria donde se resolvió la versión (con carta); null si no hay carta. */
  resueltoEnConvocatoria: string | null;
  motivo?: string | null;
  observaciones?: string | null;
  /** Solo para quien tiene RESOLUCION_HISTORIAL. */
  resumenDictamenes?: ResumenDictamenes;
}

/** Una versión del historial de cartas (GET …/cartas, solo RESOLUCION_HISTORIAL). */
export interface CartaVersion {
  id: string;
  numeroVersion: number;
  resultado: ResultadoPleno;
  anexoCodigo: AnexoCarta;
  claveArchivo?: string;
  vigente: boolean;
  motivoReemplazo?: string | null;
  subidoPor?: number;
  subidoEn: string;
}

/** Respuesta de POST …/cartas/upload-url. */
export interface SubidaCarta {
  uploadUrl: string;
  claveArchivo: string;
  anexoCodigo: AnexoCarta;
  numeroVersion: number;
}

/** Solicitud de documento de la carta «aprobado con condición» (backend spec-003 RF-14.3). */
export type TipoSolicitud = 'CORREGIR' | 'AGREGAR';

/** Una marca de la Secretaría: el par (tipo, id). El id de cada tipo es de una tabla distinta. */
export interface MarcaSolicitud {
  tipo: TipoSolicitud;
  id: number;
}

/**
 * Forma en que viaja una solicitud: CORREGIR lleva el requisito de la versión evaluada y AGREGAR el
 * tipo de documento del catálogo. La otra clave se omite (el backend rechaza también `null`).
 */
export type SolicitudRequisito =
  | { tipo: 'CORREGIR'; requisitoId: number }
  | { tipo: 'AGREGAR'; tipoDocumentoId: number };

export function solicitudDeMarca({ tipo, id }: MarcaSolicitud): SolicitudRequisito {
  return tipo === 'CORREGIR' ? { tipo, requisitoId: id } : { tipo, tipoDocumentoId: id };
}

/** Opción de GET …/cartas/solicitudes-opciones. */
export interface OpcionSolicitud {
  id: number;
  codigo: string;
  nombre: string;
}

export interface OpcionesSolicitud {
  /** Requisitos de la versión evaluada. */
  corregir: OpcionSolicitud[];
  /** Documentos del catálogo que la versión no tiene. */
  agregar: OpcionSolicitud[];
}

/** Solo la carta «aprobado con condición» lleva solicitudes. */
export function exigeSolicitudes(resultado: ResultadoPleno | null): boolean {
  return resultado === 'APROBADO_CON_CONDICION';
}

/**
 * TSK-016-SG01b (RF-15.1 v1.7.28): periodicidades de seguimiento admitidas en la carta de
 * aprobación definitiva. Valores que acepta el backend (90, 180, 365). Se usan en el desplegable de
 * la etapa Resolución y en el caso de uso para decidir si incluir el campo en el cuerpo.
 */
export const PERIODOS_SEGUIMIENTO = [
  { dias: 90, etiqueta: 'Cada 3 meses' },
  { dias: 180, etiqueta: 'Cada 6 meses' },
  { dias: 365, etiqueta: 'Anual' },
] as const;

/**
 * Mínimo de solicitudes de una carta «aprobado con condición». PROVISIONAL: pendiente de confirmar
 * con la Secretaría (backend spec-003 `spec.md:762` y `:791`). Es ayuda: la decisión es del backend.
 */
export const MINIMO_SOLICITUDES_CONDICION = 1;

/** Cuerpo de POST …/cartas. El anexo lo deriva el backend: el cliente no lo envía. */
export interface RegistrarCartaBody {
  claveArchivo: string;
  motivoReemplazo?: string;
  /** Solo con resultado «aprobado con condición». */
  solicitudes?: SolicitudRequisito[];
  /** TSK-016-SG03c: solo con APROBADO_DEFINITIVO (entero 3 a 120). */
  projectDurationMonths?: number;
  /** TSK-016-SG03c: solo con APROBADO_DEFINITIVO si se fija frecuencia manual (entero 1 a 365). */
  followUpPeriodDays?: number;
}

/**
 * Error de validación de ayuda en el cliente (antes de llamar al backend).
 * El mensaje es el que se muestra al usuario; la decisión final es del backend.
 */
export class ValidacionResolucionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ValidacionResolucionError';
  }
}

export const MENSAJE_SUBIDA_ARCHIVO =
  'No se pudo subir el archivo al almacenamiento. La carta no se registró; intente nuevamente.';

/** Falló el PUT del archivo a la URL firmada: no se intentó registrar nada (F-1). */
export class SubidaArchivoError extends Error {
  constructor(readonly causa: unknown) {
    super(MENSAJE_SUBIDA_ARCHIVO);
    this.name = 'SubidaArchivoError';
  }
}

/** El PDF ya se subió pero POST …/cartas falló: el archivo queda sin registrar (F-1). */
export class RegistroCartaError extends Error {
  constructor(readonly causa: unknown) {
    super('El archivo se subió, pero la carta no se registró.');
    this.name = 'RegistroCartaError';
  }
}

/**
 * Regla de convivencia con el flujo viejo (EP7, decisión del 27/11/2026): el flujo viejo se oculta
 * si alguna convocatoria del protocolo está gestionada por la etapa Resolución, es decir, si su
 * estado no es RESUELTO_LEGACY (PENDIENTE también oculta el flujo viejo). Lista vacía: flujo viejo visible.
 */
export function gestionadoPorFlujoNuevo(lista: readonly ConvocatoriaContexto[]): boolean {
  return lista.some((c) => c.estadoResultado !== 'RESUELTO_LEGACY');
}
