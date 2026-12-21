import { TipoHito } from '@domain/value-objects/tipo-hito.vo';
import { CodigoPronunciamiento, EstadoHito } from '../value-objects/estado-hito.vo';

export interface InformeHito {
  readonly id: string;
  readonly tipoDocumento: string;
  readonly fechaEntrega: string;
  readonly pronunciamiento: CodigoPronunciamiento | null;
  readonly fechaPronunciamiento: string | null;
  /** Observaciones del pleno sobre este informe (spec-003 v1.7.45, decisión 83; F06 spec-ui D8). */
  readonly observacionesPleno: string | null;
}

export interface ProrrogaHito {
  readonly numeroProrroga: number;
  readonly diasOtorgados: number;
  readonly fechaInicio: string;
  readonly fechaFin: string;
  readonly motivo: string | null;
}

export interface HitoSeguimiento {
  readonly id: string;
  readonly tipoHito: TipoHito;
  readonly numeroSecuencia: number;
  readonly fechaVencimiento: string;
  readonly estado: EstadoHito;
  readonly diasRestantes: number | null;
  readonly informe: InformeHito | null;
  readonly cantidadProrrogas: number;
  readonly prorrogas: readonly ProrrogaHito[];
}

export interface AgendaProtocolo {
  readonly protocolId: string;
  readonly codigoCeish: string | null;
  readonly titulo: string;
  readonly fechaAprobacion: string;
  readonly fechaVencimientoAprobacion: string;
  readonly periodoSeguimientoDias: number;
  readonly duracionProyectoMeses: number | null;
  readonly hitos: readonly HitoSeguimiento[];
}
