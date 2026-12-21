import {
  AgendaProtocolo,
  HitoSeguimiento,
  InformeHito,
  ProrrogaHito,
} from '../domain/entities/agenda-protocolo.entity';
import { CodigoPronunciamiento, EstadoHito } from '../domain/value-objects/estado-hito.vo';
import { TipoHito } from '@domain/value-objects/tipo-hito.vo';

interface InformeHitoDto {
  id: string;
  tipoDocumento: string;
  fechaEntrega: string;
  pronunciamiento: string | null;
  fechaPronunciamiento: string | null;
  /** Desde TSK-016-SG09b; ausente en un backend anterior. */
  observacionesPleno?: string | null;
}

interface ProrrogaHitoDto {
  numeroProrroga: number;
  diasOtorgados: number;
  fechaInicio: string;
  fechaFin: string;
  motivo?: string | null;
}

interface HitoSeguimientoDto {
  id: string;
  tipoHito: string;
  numeroSecuencia: number;
  fechaVencimiento: string;
  estado: string;
  diasRestantes: number | null;
  informe: InformeHitoDto | null;
  cantidadProrrogas?: number;
  prorrogas?: ProrrogaHitoDto[];
}

export interface AgendaProtocoloDto {
  protocolId: string;
  codigoCeish: string | null;
  titulo: string;
  fechaAprobacion: string;
  fechaVencimientoAprobacion: string;
  periodoSeguimientoDias: number;
  duracionProyectoMeses?: number | null;
  hitos: HitoSeguimientoDto[];
}

export class FollowUpMapper {
  static toAgendaProtocolo(dto: AgendaProtocoloDto): AgendaProtocolo {
    return {
      protocolId: dto.protocolId,
      codigoCeish: dto.codigoCeish ?? null,
      titulo: dto.titulo,
      fechaAprobacion: dto.fechaAprobacion,
      fechaVencimientoAprobacion: dto.fechaVencimientoAprobacion,
      periodoSeguimientoDias: dto.periodoSeguimientoDias,
      duracionProyectoMeses: dto.duracionProyectoMeses ?? null,
      hitos: dto.hitos.map((h) => FollowUpMapper.toHitoSeguimiento(h)),
    };
  }

  private static toHitoSeguimiento(dto: HitoSeguimientoDto): HitoSeguimiento {
    return {
      id: dto.id,
      tipoHito: dto.tipoHito as TipoHito,
      numeroSecuencia: dto.numeroSecuencia,
      fechaVencimiento: dto.fechaVencimiento,
      estado: dto.estado as EstadoHito,
      diasRestantes: dto.diasRestantes ?? null,
      informe: dto.informe ? FollowUpMapper.toInformeHito(dto.informe) : null,
      cantidadProrrogas: dto.cantidadProrrogas ?? 0,
      prorrogas: (dto.prorrogas ?? []).map((p) => FollowUpMapper.toProrrogaHito(p)),
    };
  }

  private static toProrrogaHito(dto: ProrrogaHitoDto): ProrrogaHito {
    return {
      numeroProrroga: dto.numeroProrroga,
      diasOtorgados: dto.diasOtorgados,
      fechaInicio: dto.fechaInicio,
      fechaFin: dto.fechaFin,
      motivo: dto.motivo ?? null,
    };
  }

  private static toInformeHito(dto: InformeHitoDto): InformeHito {
    return {
      id: dto.id,
      tipoDocumento: dto.tipoDocumento,
      fechaEntrega: dto.fechaEntrega,
      pronunciamiento: (dto.pronunciamiento as CodigoPronunciamiento) ?? null,
      fechaPronunciamiento: dto.fechaPronunciamiento ?? null,
      observacionesPleno: dto.observacionesPleno ?? null,
    };
  }
}
