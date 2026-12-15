import { esSubible, labelEstadoHito } from '../value-objects/estado-hito.vo';
import { labelTipoHito } from '../value-objects/tipo-hito.vo';
import { AgendaProtocolo, HitoSeguimiento, InformeHito } from './agenda-protocolo.entity';

describe('TipoHito (labelTipoHito)', () => {
  it('devuelve la etiqueta correcta para cada tipo', () => {
    expect(labelTipoHito('INFORME_INICIO')).toBe('Informe de inicio');
    expect(labelTipoHito('INFORME_AVANCE')).toBe('Informe de avance');
    expect(labelTipoHito('INFORME_FINAL')).toBe('Informe final');
  });
});

describe('EstadoHito', () => {
  it('esSubible devuelve true solo para PENDIENTE y OBSERVADO', () => {
    expect(esSubible('PENDIENTE')).toBeTrue();
    expect(esSubible('OBSERVADO')).toBeTrue();

    expect(esSubible('PRESENTADO')).toBeFalse();
    expect(esSubible('APROBADO')).toBeFalse();
    expect(esSubible('CIERRE_DEFINITIVO')).toBeFalse();
    expect(esSubible('VENCIDO')).toBeFalse();
  });

  it('labelEstadoHito devuelve la etiqueta correcta para cada estado', () => {
    expect(labelEstadoHito('PENDIENTE')).toBe('Pendiente');
    expect(labelEstadoHito('PRESENTADO')).toBe('En revisión');
    expect(labelEstadoHito('APROBADO')).toBe('Aprobado');
    expect(labelEstadoHito('OBSERVADO')).toBe('Con observaciones');
    expect(labelEstadoHito('CIERRE_DEFINITIVO')).toBe('Cerrado');
    expect(labelEstadoHito('VENCIDO')).toBe('Vencido');
  });
});

describe('AgendaProtocolo (estructura)', () => {
  const informe: InformeHito = {
    id: 'inf-1',
    tipoDocumento: 'INFORME_INICIO',
    fechaEntrega: '2026-01-15',
    pronunciamiento: 'OBSERVADO',
    fechaPronunciamiento: '2026-01-20',
  };

  const hito: HitoSeguimiento = {
    id: 'hito-1',
    tipoHito: 'INFORME_INICIO',
    numeroSecuencia: 1,
    fechaVencimiento: '2026-02-01',
    estado: 'OBSERVADO',
    diasRestantes: -5,
    informe,
  };

  const agenda: AgendaProtocolo = {
    protocolId: 'proto-1',
    codigoCeish: 'CEISH-2026-001',
    titulo: 'Estudio de prueba',
    fechaAprobacion: '2025-12-01',
    fechaVencimientoAprobacion: '2027-12-01',
    periodoSeguimientoDias: 90,
    hitos: [hito],
  };

  it('conserva todos los campos de la agenda sin mutación', () => {
    expect(agenda.protocolId).toBe('proto-1');
    expect(agenda.codigoCeish).toBe('CEISH-2026-001');
    expect(agenda.hitos.length).toBe(1);
  });

  it('el hito con informe y pronunciamiento OBSERVADO es subible', () => {
    expect(hito.informe?.pronunciamiento).toBe('OBSERVADO');
    expect(esSubible(hito.estado)).toBeTrue();
  });

  it('un hito PRESENTADO no es subible', () => {
    const hitoPresentado: HitoSeguimiento = { ...hito, estado: 'PRESENTADO', informe: null };
    expect(esSubible(hitoPresentado.estado)).toBeFalse();
  });

  it('codigoCeish puede ser null para protocolos sin código asignado', () => {
    const agendaSinCodigo: AgendaProtocolo = { ...agenda, codigoCeish: null };
    expect(agendaSinCodigo.codigoCeish).toBeNull();
  });
});
