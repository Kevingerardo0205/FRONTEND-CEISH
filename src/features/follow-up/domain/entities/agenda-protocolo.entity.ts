import { TipoHito } from '@domain/value-objects/tipo-hito.vo';
import { CodigoPronunciamiento, EstadoHito } from '../value-objects/estado-hito.vo';

export interface InformeHito {
  readonly id: string;
  readonly tipoDocumento: string;
  readonly fechaEntrega: string;
  readonly pronunciamiento: CodigoPronunciamiento | null;
  readonly fechaPronunciamiento: string | null;
}

export interface HitoSeguimiento {
  readonly id: string;
  readonly tipoHito: TipoHito;
  readonly numeroSecuencia: number;
  readonly fechaVencimiento: string;
  readonly estado: EstadoHito;
  readonly diasRestantes: number | null;
  readonly informe: InformeHito | null;
}

export interface AgendaProtocolo {
  readonly protocolId: string;
  readonly codigoCeish: string | null;
  readonly titulo: string;
  readonly fechaAprobacion: string;
  readonly fechaVencimientoAprobacion: string;
  readonly periodoSeguimientoDias: number;
  readonly hitos: readonly HitoSeguimiento[];
}
