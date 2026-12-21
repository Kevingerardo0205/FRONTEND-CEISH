import { esSubible, labelEstadoHito } from '../value-objects/estado-hito.vo';
import { AgendaProtocolo, HitoSeguimiento, InformeHito } from './agenda-protocolo.entity';

// Las pruebas de labelTipoHito están en src/domain/value-objects/tipo-hito.vo.spec.ts (F12 D3).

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
    observacionesPleno: null,
  };

  const hito: HitoSeguimiento = {
    id: 'hito-1',
    tipoHito: 'INFORME_INICIO',
    numeroSecuencia: 1,
    fechaVencimiento: '2026-02-01',
    estado: 'OBSERVADO',
    diasRestantes: -5,
    informe,
    cantidadProrrogas: 0,
    prorrogas: [],
  };

  const agenda: AgendaProtocolo = {
    protocolId: 'proto-1',
    codigoCeish: 'CEISH-2026-001',
    titulo: 'Estudio de prueba',
    fechaAprobacion: '2025-12-01',
    fechaVencimientoAprobacion: '2027-12-01',
    periodoSeguimientoDias: 90,
    duracionProyectoMeses: 12,
    hitos: [hito],
  };

  it('conserva todos los campos de la agenda sin mutación', () => {
    expect(agenda.protocolId).toBe('proto-1');
    expect(agenda.codigoCeish).toBe('CEISH-2026-001');
    expect(agenda.duracionProyectoMeses).toBe(12);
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
