import { AgendaProtocoloDto, FollowUpMapper } from './follow-up.mapper';

const INFORME_OBSERVADO = {
  id: 'inf-1',
  tipoDocumento: 'ANEXO_18',
  fechaEntrega: '2026-08-28',
  pronunciamiento: 'OBSERVADO',
  fechaPronunciamiento: '2026-09-05',
};

const dtoBase: AgendaProtocoloDto = {
  protocolId: 'proto-1',
  codigoCeish: 'CEISH-2026-001',
  titulo: 'Estudio A',
  fechaAprobacion: '2025-12-01',
  fechaVencimientoAprobacion: '2027-12-01',
  periodoSeguimientoDias: 90,
  duracionProyectoMeses: 14,
  hitos: [
    {
      id: 'hito-1',
      tipoHito: 'INFORME_INICIO',
      numeroSecuencia: 1,
      fechaVencimiento: '2026-03-01',
      estado: 'PENDIENTE',
      diasRestantes: 10,
      informe: null,
    },
    {
      id: 'hito-2',
      tipoHito: 'INFORME_FINAL',
      numeroSecuencia: 2,
      fechaVencimiento: '2026-09-01',
      estado: 'OBSERVADO',
      diasRestantes: -2,
      informe: INFORME_OBSERVADO,
    },
  ],
};

describe('FollowUpMapper.toAgendaProtocolo', () => {
  it('mapea los campos raíz correctamente', () => {
    const agenda = FollowUpMapper.toAgendaProtocolo(dtoBase);
    expect(agenda.protocolId).toBe('proto-1');
    expect(agenda.codigoCeish).toBe('CEISH-2026-001');
    expect(agenda.titulo).toBe('Estudio A');
    expect(agenda.periodoSeguimientoDias).toBe(90);
    expect(agenda.duracionProyectoMeses).toBe(14);
  });

  it('acepta duracionProyectoMeses null o ausente', () => {
    const agenda = FollowUpMapper.toAgendaProtocolo({ ...dtoBase, duracionProyectoMeses: null });
    expect(agenda.duracionProyectoMeses).toBeNull();
  });

  it('mapea la lista de hitos preservando el orden', () => {
    const agenda = FollowUpMapper.toAgendaProtocolo(dtoBase);
    expect(agenda.hitos.length).toBe(2);
    expect(agenda.hitos[0].id).toBe('hito-1');
    expect(agenda.hitos[1].id).toBe('hito-2');
  });

  it('un hito sin informe tiene informe null', () => {
    const agenda = FollowUpMapper.toAgendaProtocolo(dtoBase);
    expect(agenda.hitos[0].informe).toBeNull();
  });

  it('un hito con informe conserva el pronunciamiento', () => {
    const agenda = FollowUpMapper.toAgendaProtocolo(dtoBase);
    expect(agenda.hitos[1].informe?.pronunciamiento).toBe('OBSERVADO');
    expect(agenda.hitos[1].informe?.fechaPronunciamiento).toBe('2026-09-05');
  });

  it('lee observacionesPleno del informe (F04-T03, spec-003 v1.7.45 decisión 83)', () => {
    const dto: AgendaProtocoloDto = {
      ...dtoBase,
      hitos: [
        {
          ...dtoBase.hitos[1],
          informe: {
            ...INFORME_OBSERVADO,
            observacionesPleno: 'Falta el consentimiento firmado.',
          },
        },
      ],
    };
    const agenda = FollowUpMapper.toAgendaProtocolo(dto);
    expect(agenda.hitos[0].informe?.observacionesPleno).toBe('Falta el consentimiento firmado.');
  });

  it('observacionesPleno ausente (backend anterior a SG09b) o null → null', () => {
    const agenda = FollowUpMapper.toAgendaProtocolo(dtoBase);
    expect(agenda.hitos[1].informe?.observacionesPleno).toBeNull();
    const conNull: AgendaProtocoloDto = {
      ...dtoBase,
      hitos: [{ ...dtoBase.hitos[1], informe: { ...INFORME_OBSERVADO, observacionesPleno: null } }],
    };
    expect(
      FollowUpMapper.toAgendaProtocolo(conNull).hitos[0].informe?.observacionesPleno,
    ).toBeNull();
  });

  it('codigoCeish null del dto queda como null en la entidad', () => {
    const dto: AgendaProtocoloDto = { ...dtoBase, codigoCeish: null };
    const agenda = FollowUpMapper.toAgendaProtocolo(dto);
    expect(agenda.codigoCeish).toBeNull();
  });

  it('diasRestantes null del dto queda como null en la entidad', () => {
    const dto: AgendaProtocoloDto = {
      ...dtoBase,
      hitos: [{ ...dtoBase.hitos[0], diasRestantes: null }],
    };
    const agenda = FollowUpMapper.toAgendaProtocolo(dto);
    expect(agenda.hitos[0].diasRestantes).toBeNull();
  });
});
