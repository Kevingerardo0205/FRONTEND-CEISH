import { MeetingContractError } from '@domain/entities/meeting.entity';
import { MeetingMapper } from './meeting.mapper';

// Payloads copiados del contrato GET/POST /api/evaluations/meetings.
const SUMMARY_WITH_PLACE = {
  id: '6f1c2a10-1b2c-4d3e-8f90-0a1b2c3d4e5f',
  meetingNumber: 'CEISH-ORD-003-2026',
  academicYear: 2026,
  sessionType: 'ORDINARIA',
  meetingDate: '2026-11-04T14:00:00.000Z',
  evalSubmissionDeadline: '2026-10-28T23:59:00.000Z',
  status: 'PROGRAMADA',
  place: {
    id: '9a8b7c6d-0000-4000-8000-000000000001',
    name: 'Sala de Sesiones del Rectorado',
    address: 'Panamericana Sur km 1 1/2',
    isVirtual: false,
    meetingLink: null,
  },
  agendaPdfUrl: '/api/evaluations/meetings/6f1c2a10-1b2c-4d3e-8f90-0a1b2c3d4e5f/pdf',
  protocolCount: 2,
  informesCount: 1,
};

const SUMMARY_NULLS = {
  id: '11111111-2222-4333-8444-555555555555',
  meetingNumber: 'CEISH-EXT-001-2026',
  academicYear: null,
  sessionType: 'EXTRAORDINARIA',
  meetingDate: null,
  evalSubmissionDeadline: null,
  status: 'BORRADOR',
  place: null,
  agendaPdfUrl: '/api/evaluations/meetings/11111111-2222-4333-8444-555555555555/pdf',
  protocolCount: 0,
};

describe('MeetingMapper', () => {
  describe('toPaginated (GET /meetings)', () => {
    it('desenvuelve data/meta y mapea cada reunión 1:1', () => {
      const result = MeetingMapper.toPaginated({
        statusCode: 200,
        message: 'OK',
        data: [SUMMARY_WITH_PLACE, SUMMARY_NULLS],
        meta: { total: 12, page: 2, limit: 10 },
      });

      expect(result.meta).toEqual({ total: 12, page: 2, limit: 10 });
      expect(result.items.length).toBe(2);
      expect(result.items[0]).toEqual({
        id: '6f1c2a10-1b2c-4d3e-8f90-0a1b2c3d4e5f',
        meetingNumber: 'CEISH-ORD-003-2026',
        academicYear: 2026,
        sessionType: 'ORDINARIA',
        meetingDate: '2026-11-04T14:00:00.000Z',
        evalSubmissionDeadline: '2026-10-28T23:59:00.000Z',
        status: 'PROGRAMADA',
        place: {
          id: '9a8b7c6d-0000-4000-8000-000000000001',
          name: 'Sala de Sesiones del Rectorado',
          address: 'Panamericana Sur km 1 1/2',
          isVirtual: false,
          meetingLink: null,
        },
        agendaPdfUrl: '/api/evaluations/meetings/6f1c2a10-1b2c-4d3e-8f90-0a1b2c3d4e5f/pdf',
        protocolCount: 2,
        informesCount: 1,
      });
    });

    it('mapea informesCount (F04b, TSK-016-SG08e)', () => {
      const m = MeetingMapper.toMeeting({ ...SUMMARY_WITH_PLACE, informesCount: 4 });
      expect(m.informesCount).toBe(4);
      expect(m.protocolCount).toBe(2);
    });

    it('informesCount ausente (respuesta anterior a SG08e) → 0 (F04b, D9)', () => {
      expect('informesCount' in SUMMARY_NULLS).toBeFalse();
      expect(MeetingMapper.toMeeting(SUMMARY_NULLS).informesCount).toBe(0);
    });

    it('informesCount con otro tipo → MeetingContractError (F04b)', () => {
      expect(() =>
        MeetingMapper.toMeeting({ ...SUMMARY_WITH_PLACE, informesCount: '1' }),
      ).toThrowError(MeetingContractError);
    });

    it('conserva meetingDate, academicYear y place nulos sin inventar valores', () => {
      const [m] = MeetingMapper.toPaginated({
        statusCode: 200,
        message: 'OK',
        data: [SUMMARY_NULLS],
        meta: { total: 1, page: 1, limit: 10 },
      }).items;

      expect(m.meetingDate).toBeNull();
      expect(m.evalSubmissionDeadline).toBeNull();
      expect(m.academicYear).toBeNull();
      expect(m.place).toBeNull();
      expect(m.status).toBe('BORRADOR');
      expect(m.sessionType).toBe('EXTRAORDINARIA');
    });

    it('falla con MeetingContractError si falta meta', () => {
      expect(() => MeetingMapper.toPaginated({ statusCode: 200, data: [] })).toThrowMatching(
        (e) => e instanceof MeetingContractError && e.path === 'response.meta',
      );
    });

    it('falla si falta un campo requerido (status) en vez de usar un default', () => {
      const { status, ...withoutStatus } = SUMMARY_WITH_PLACE;
      expect(status).toBe('PROGRAMADA');
      expect(() =>
        MeetingMapper.toPaginated({
          data: [withoutStatus],
          meta: { total: 1, page: 1, limit: 10 },
        }),
      ).toThrowMatching((e) => e instanceof MeetingContractError && e.path === 'data[0].status');
    });

    it('rechaza id numérico (el contrato exige uuid string)', () => {
      expect(() =>
        MeetingMapper.toPaginated({
          data: [{ ...SUMMARY_WITH_PLACE, id: 7 }],
          meta: { total: 1, page: 1, limit: 10 },
        }),
      ).toThrowMatching((e) => e instanceof MeetingContractError && e.path === 'data[0].id');
    });

    it('rechaza sessionType fuera del contrato', () => {
      expect(() =>
        MeetingMapper.toPaginated({
          data: [{ ...SUMMARY_WITH_PLACE, sessionType: 'ordinaria' }],
          meta: { total: 1, page: 1, limit: 10 },
        }),
      ).toThrowMatching(
        (e) => e instanceof MeetingContractError && e.path === 'data[0].sessionType',
      );
    });
  });

  describe('toDetail (GET /meetings/:id)', () => {
    it('mapea protocolos incluyendo protocolId/versionId nulos', () => {
      const detail = MeetingMapper.toDetail(
        MeetingMapper.unwrapData({
          statusCode: 200,
          message: 'OK',
          data: {
            ...SUMMARY_WITH_PLACE,
            protocols: [
              {
                order: 1,
                protocolId: 'b3f0e2c1-aaaa-4bbb-8ccc-000000000042',
                versionId: 42,
                versionNumber: 2,
                ceishCode: 'CEISH-2026-015',
                title: 'Prevalencia de anemia en escolares',
                studyType: 'OBSERVACIONAL',
                investigatorName: 'Ana Pérez',
                normativeDeadline: '2026-11-20T00:00:00.000Z',
                itemTipo: 'PROTOCOLO',
                informeEntregadoId: null,
                tipoHito: null,
                numeroSecuencia: null,
                tipoPuntoAgenda: null,
              },
              {
                order: 2,
                protocolId: null,
                versionId: null,
                versionNumber: null,
                ceishCode: null,
                title: null,
                studyType: null,
                investigatorName: null,
                normativeDeadline: null,
                itemTipo: null,
                informeEntregadoId: null,
                tipoHito: null,
                numeroSecuencia: null,
                tipoPuntoAgenda: null,
              },
            ],
          },
        }),
      );

      expect(detail.id).toBe('6f1c2a10-1b2c-4d3e-8f90-0a1b2c3d4e5f');
      expect(detail.protocols).toEqual([
        {
          order: 1,
          protocolId: 'b3f0e2c1-aaaa-4bbb-8ccc-000000000042',
          versionId: 42,
          versionNumber: 2,
          ceishCode: 'CEISH-2026-015',
          title: 'Prevalencia de anemia en escolares',
          studyType: 'OBSERVACIONAL',
          investigatorName: 'Ana Pérez',
          normativeDeadline: '2026-11-20T00:00:00.000Z',
          itemTipo: 'PROTOCOLO',
          informeEntregadoId: null,
          solicitudRenovacionId: null,
          tipoHito: null,
          numeroSecuencia: null,
          revisionesResumen: null,
          convocatoriaProtocoloId: null,
          pronunciamiento: null,
          fechaPronunciamiento: null,
          observacionesPleno: null,
        },
        {
          order: 2,
          protocolId: null,
          versionId: null,
          versionNumber: null,
          ceishCode: null,
          title: null,
          studyType: null,
          investigatorName: null,
          normativeDeadline: null,
          itemTipo: null,
          informeEntregadoId: null,
          solicitudRenovacionId: null,
          tipoHito: null,
          numeroSecuencia: null,
          revisionesResumen: null,
          convocatoriaProtocoloId: null,
          pronunciamiento: null,
          fechaPronunciamiento: null,
          observacionesPleno: null,
        },
      ]);
    });

    it('mapea un informe de seguimiento con sus campos y los de protocolo en null (SG08b)', () => {
      const detail = MeetingMapper.toDetail({
        ...SUMMARY_WITH_PLACE,
        protocols: [
          {
            order: 3,
            protocolId: null,
            versionId: null,
            versionNumber: null,
            ceishCode: 'CEISH-2026-042',
            title: 'Estudio C',
            studyType: null,
            investigatorName: 'Investigadora de prueba',
            normativeDeadline: null,
            itemTipo: 'INFORME_SEGUIMIENTO',
            informeEntregadoId: 7,
            tipoHito: 'INFORME_AVANCE',
            numeroSecuencia: 2,
            tipoPuntoAgenda: 'INFORME_AVANCE',
          },
        ],
      });
      expect(detail.protocols).toEqual([
        {
          order: 3,
          protocolId: null,
          versionId: null,
          versionNumber: null,
          ceishCode: 'CEISH-2026-042',
          title: 'Estudio C',
          studyType: null,
          investigatorName: 'Investigadora de prueba',
          normativeDeadline: null,
          itemTipo: 'INFORME_SEGUIMIENTO',
          informeEntregadoId: 7,
          solicitudRenovacionId: null,
          tipoHito: 'INFORME_AVANCE',
          numeroSecuencia: 2,
          revisionesResumen: null,
          convocatoriaProtocoloId: null,
          pronunciamiento: null,
          fechaPronunciamiento: null,
          observacionesPleno: null,
        },
      ]);
      expect(Object.keys(detail.protocols[0])).not.toContain('tipoPuntoAgenda');
    });

    const INFORME_SG08E = {
      order: 3,
      protocolId: null,
      versionId: null,
      versionNumber: null,
      ceishCode: 'CEISH-2026-042',
      title: 'Estudio C',
      studyType: null,
      investigatorName: 'Investigadora de prueba',
      normativeDeadline: null,
      itemTipo: 'INFORME_SEGUIMIENTO',
      informeEntregadoId: 7,
      tipoHito: 'INFORME_AVANCE',
      numeroSecuencia: 2,
      tipoPuntoAgenda: 'INFORME_AVANCE',
      revisionesResumen: {
        total: 2,
        entregadas: 1,
        recomendaciones: { APROBADO: 0, OBSERVADO: 1, CIERRE_DEFINITIVO: 0 },
      },
    };

    it('revisionesResumen mapeado en INFORME_SEGUIMIENTO (F04b, TSK-016-SG08e)', () => {
      const detail = MeetingMapper.toDetail({
        ...SUMMARY_WITH_PLACE,
        protocols: [INFORME_SG08E],
      });
      expect(detail.protocols[0].revisionesResumen).toEqual({
        total: 2,
        entregadas: 1,
        recomendaciones: { APROBADO: 0, OBSERVADO: 1, CIERRE_DEFINITIVO: 0 },
      });
      expect(detail.informesCount).toBe(1);
    });

    it('revisionesResumen null en PROTOCOLO o sin permiso → null (F04b)', () => {
      const detail = MeetingMapper.toDetail({
        ...SUMMARY_WITH_PLACE,
        protocols: [{ ...INFORME_SG08E, revisionesResumen: null }],
      });
      expect(detail.protocols[0].revisionesResumen).toBeNull();
    });

    it('revisionesResumen ausente (respuesta anterior a SG08e) → null (F04b)', () => {
      const { revisionesResumen: _omitido, ...anterior } = INFORME_SG08E;
      const detail = MeetingMapper.toDetail({ ...SUMMARY_WITH_PLACE, protocols: [anterior] });
      expect(detail.protocols[0].revisionesResumen).toBeNull();
    });

    it('revisionesResumen sin entregadas → MeetingContractError en la ruta del campo (F04b)', () => {
      const { entregadas: _omitido, ...sinEntregadas } = INFORME_SG08E.revisionesResumen;
      let error: unknown;
      try {
        MeetingMapper.toDetail({
          ...SUMMARY_WITH_PLACE,
          protocols: [{ ...INFORME_SG08E, revisionesResumen: sinEntregadas }],
        });
      } catch (e) {
        error = e;
      }
      expect(error instanceof MeetingContractError).toBeTrue();
      expect((error as MeetingContractError).message).toContain(
        'data.protocols[0].revisionesResumen.entregadas',
      );
    });

    describe('pronunciamiento del pleno (F04-T03, TSK-016-SG09b/SG09c)', () => {
      const CP_ID = '5d1f0c2e-7a3b-4c8d-9e0f-1a2b3c4d5e6f';
      const PRONUNCIADO = {
        ...INFORME_SG08E,
        convocatoriaProtocoloId: CP_ID,
        pronunciamiento: 'OBSERVADO',
        fechaPronunciamiento: '2026-12-17T03:30:00.000Z',
        observacionesPleno: 'Falta el consentimiento firmado.',
      };

      it('lee convocatoriaProtocoloId, pronunciamiento, fechaPronunciamiento y observacionesPleno', () => {
        const detail = MeetingMapper.toDetail({ ...SUMMARY_WITH_PLACE, protocols: [PRONUNCIADO] });
        expect(detail.protocols[0]).toEqual(
          jasmine.objectContaining({
            convocatoriaProtocoloId: CP_ID,
            pronunciamiento: 'OBSERVADO',
            fechaPronunciamiento: '2026-12-17T03:30:00.000Z',
            observacionesPleno: 'Falta el consentimiento firmado.',
          }),
        );
      });

      it('informe sin pronunciamiento: id leído y los tres campos en null', () => {
        const detail = MeetingMapper.toDetail({
          ...SUMMARY_WITH_PLACE,
          protocols: [
            {
              ...PRONUNCIADO,
              pronunciamiento: null,
              fechaPronunciamiento: null,
              observacionesPleno: null,
            },
          ],
        });
        expect(detail.protocols[0].convocatoriaProtocoloId).toBe(CP_ID);
        expect(detail.protocols[0].pronunciamiento).toBeNull();
        expect(detail.protocols[0].fechaPronunciamiento).toBeNull();
        expect(detail.protocols[0].observacionesPleno).toBeNull();
      });

      it('pronunciamiento fuera de los tres valores → MeetingContractError en la ruta del campo', () => {
        expect(() =>
          MeetingMapper.toDetail({
            ...SUMMARY_WITH_PLACE,
            protocols: [{ ...PRONUNCIADO, pronunciamiento: 'NO_VALIDO' }],
          }),
        ).toThrowMatching(
          (e) =>
            e instanceof MeetingContractError && e.path === 'data.protocols[0].pronunciamiento',
        );
      });

      it('convocatoriaProtocoloId con otro tipo → MeetingContractError', () => {
        expect(() =>
          MeetingMapper.toDetail({
            ...SUMMARY_WITH_PLACE,
            protocols: [{ ...PRONUNCIADO, convocatoriaProtocoloId: 12 }],
          }),
        ).toThrowMatching(
          (e) =>
            e instanceof MeetingContractError &&
            e.path === 'data.protocols[0].convocatoriaProtocoloId',
        );
      });
    });

    it('sin los campos de SG08b (respuesta anterior) los deja en null', () => {
      const detail = MeetingMapper.toDetail({
        ...SUMMARY_WITH_PLACE,
        protocols: [
          {
            order: 1,
            protocolId: 15,
            versionId: 42,
            versionNumber: 1,
            ceishCode: 'CEISH-2026-015',
            title: 'Estudio A',
            studyType: null,
            investigatorName: null,
            normativeDeadline: null,
          },
        ],
      });
      expect(detail.protocols[0]).toEqual(
        jasmine.objectContaining({
          itemTipo: null,
          informeEntregadoId: null,
          tipoHito: null,
          numeroSecuencia: null,
        }),
      );
    });

    describe('ítem SOLICITUD_RENOVACION (F04-T04, TSK-016-SG14b)', () => {
      const RENOVACION = {
        ...INFORME_SG08E,
        itemTipo: 'SOLICITUD_RENOVACION',
        informeEntregadoId: null,
        solicitudRenovacionId: 9,
        tipoHito: null,
        numeroSecuencia: null,
        tipoPuntoAgenda: null,
        revisionesResumen: null,
      };

      it('el detalle se lee con itemTipo y solicitudRenovacionId', () => {
        const detail = MeetingMapper.toDetail({ ...SUMMARY_WITH_PLACE, protocols: [RENOVACION] });
        expect(detail.protocols[0].itemTipo).toBe('SOLICITUD_RENOVACION');
        expect(detail.protocols[0].solicitudRenovacionId).toBe(9);
      });

      it('solicitudRenovacionId ausente → null; con otro tipo → MeetingContractError', () => {
        const detail = MeetingMapper.toDetail({
          ...SUMMARY_WITH_PLACE,
          protocols: [INFORME_SG08E],
        });
        expect(detail.protocols[0].solicitudRenovacionId).toBeNull();
        expect(() =>
          MeetingMapper.toDetail({
            ...SUMMARY_WITH_PLACE,
            protocols: [{ ...RENOVACION, solicitudRenovacionId: '9' }],
          }),
        ).toThrowMatching(
          (e) =>
            e instanceof MeetingContractError &&
            e.path === 'data.protocols[0].solicitudRenovacionId',
        );
      });
    });

    it('falla si itemTipo o tipoHito están fuera del contrato', () => {
      const item = {
        order: 1,
        protocolId: null,
        versionId: null,
        versionNumber: null,
        ceishCode: null,
        title: null,
        studyType: null,
        investigatorName: null,
        normativeDeadline: null,
        informeEntregadoId: null,
        tipoHito: null,
        numeroSecuencia: null,
      };
      expect(() =>
        MeetingMapper.toDetail({
          ...SUMMARY_WITH_PLACE,
          protocols: [{ ...item, itemTipo: 'OTRO' }],
        }),
      ).toThrowMatching(
        (e) => e instanceof MeetingContractError && e.path === 'data.protocols[0].itemTipo',
      );
      expect(() =>
        MeetingMapper.toDetail({
          ...SUMMARY_WITH_PLACE,
          protocols: [{ ...item, itemTipo: 'INFORME_SEGUIMIENTO', tipoHito: 'INFORME_FIN' }],
        }),
      ).toThrowMatching(
        (e) => e instanceof MeetingContractError && e.path === 'data.protocols[0].tipoHito',
      );
    });

    it('falla si protocols no es un array', () => {
      expect(() => MeetingMapper.toDetail({ ...SUMMARY_WITH_PLACE })).toThrowMatching(
        (e) => e instanceof MeetingContractError && e.path === 'data.protocols',
      );
    });
  });

  describe('toPendingRenewalRequests (GET /meetings/pending-renewal-requests, F04-T04)', () => {
    const SOLICITUD = {
      solicitudRenovacionId: 9,
      protocolId: 61,
      ceishCode: 'CEISH-2026-061',
      title: 'Estudio E',
      investigatorName: null,
      estado: 'APLAZADA',
      fechaSolicitud: '2026-12-15T14:00:00.000Z',
      fechaVencimientoAprobacion: '2027-01-20',
      fechaVencimientoEfectiva: '2027-02-01',
    };

    it('mapea los campos 1:1', () => {
      const list = MeetingMapper.toPendingRenewalRequests({ data: [SOLICITUD] });
      expect(list as unknown[]).toEqual([SOLICITUD]);
    });

    it('estado fuera de SOLICITADA | APLAZADA → MeetingContractError', () => {
      expect(() =>
        MeetingMapper.toPendingRenewalRequests({ data: [{ ...SOLICITUD, estado: 'EN_PLENO' }] }),
      ).toThrowMatching((e) => e instanceof MeetingContractError && e.path === 'data[0].estado');
    });
  });

  describe('toPendingProtocols (GET /meetings/pending-protocols)', () => {
    it('mantiene versionId distinto de protocolId', () => {
      const [p] = MeetingMapper.toPendingProtocols({
        statusCode: 200,
        message: 'OK',
        data: [
          {
            protocolId: 'c0ffee00-0000-4000-8000-000000000015',
            versionId: 87,
            versionNumber: null,
            ceishCode: 'CEISH-2026-021',
            title: null,
            studyType: null,
            investigatorName: 'Luis Andrade',
            receptionDate: null,
            deadline: '2026-12-01T00:00:00.000Z',
          },
        ],
      });

      expect(p.protocolId).toBe('c0ffee00-0000-4000-8000-000000000015');
      expect(p.versionId).toBe(87);
      expect(p.versionNumber).toBeNull();
      expect(p.title).toBeNull();
      expect(p.receptionDate).toBeNull();
      expect(p.deadline).toBe('2026-12-01T00:00:00.000Z');
    });

    it('falla si versionId no es numérico (no se extraen dígitos de strings)', () => {
      expect(() =>
        MeetingMapper.toPendingProtocols({
          data: [
            {
              protocolId: 15,
              versionId: 'PRT-87',
              versionNumber: 1,
              ceishCode: null,
              title: null,
              studyType: null,
              investigatorName: null,
              receptionDate: null,
              deadline: null,
            },
          ],
        }),
      ).toThrowMatching((e) => e instanceof MeetingContractError && e.path === 'data[0].versionId');
    });
  });

  describe('toPlaces (GET /meetings/places)', () => {
    it('mapea lugares con isActive y address/meetingLink nulos', () => {
      const places = MeetingMapper.toPlaces({
        statusCode: 200,
        message: 'OK',
        data: [
          {
            id: '9a8b7c6d-0000-4000-8000-000000000002',
            name: 'Sala virtual Teams',
            address: null,
            isVirtual: true,
            meetingLink: 'https://teams.example/ceish',
            isActive: true,
          },
        ],
      });

      expect(places).toEqual([
        {
          id: '9a8b7c6d-0000-4000-8000-000000000002',
          name: 'Sala virtual Teams',
          address: null,
          isVirtual: true,
          meetingLink: 'https://teams.example/ceish',
          isActive: true,
        },
      ]);
    });

    it('devuelve lista vacía cuando data = []', () => {
      expect(MeetingMapper.toPlaces({ statusCode: 200, message: 'OK', data: [] })).toEqual([]);
    });
  });

  describe('toCreated (POST /meetings)', () => {
    it('mapea el número asignado por el backend', () => {
      const created = MeetingMapper.toCreated({
        statusCode: 201,
        message: 'Reunión creada',
        data: {
          id: '22222222-3333-4444-8555-666666666666',
          meetingNumber: 'CEISH-ORD-004-2026',
          sessionType: 'ORDINARIA',
          meetingDate: '2026-11-18T14:00:00.000Z',
          evalSubmissionDeadline: '2026-11-11T23:59:00.000Z',
          agendaPdfUrl: '/api/evaluations/meetings/22222222-3333-4444-8555-666666666666/pdf',
        },
      });

      expect(created).toEqual({
        id: '22222222-3333-4444-8555-666666666666',
        meetingNumber: 'CEISH-ORD-004-2026',
        sessionType: 'ORDINARIA',
        meetingDate: '2026-11-18T14:00:00.000Z',
        evalSubmissionDeadline: '2026-11-11T23:59:00.000Z',
        agendaPdfUrl: '/api/evaluations/meetings/22222222-3333-4444-8555-666666666666/pdf',
        omittedInformeReviewers: [],
        informesSinRevisores: [],
      });
    });

    const CREATED_DATA = {
      id: '22222222-3333-4444-8555-666666666666',
      meetingNumber: 'CEISH-ORD-004-2026',
      sessionType: 'ORDINARIA',
      meetingDate: '2026-11-18T14:00:00.000Z',
      evalSubmissionDeadline: null,
      agendaPdfUrl: '/api/evaluations/meetings/22222222-3333-4444-8555-666666666666/pdf',
    };

    it('lee omittedInformeReviewers como lista y los informes sin revisores de advertencias (SG08c)', () => {
      const created = MeetingMapper.toCreated({
        statusCode: 201,
        message: 'OK',
        data: {
          ...CREATED_DATA,
          omittedInformeReviewers: [
            { informeEntregadoId: 7, evaluatorId: 31, reason: 'USUARIO_INACTIVO' },
            { informeEntregadoId: 7, evaluatorId: 32, reason: 'PERFIL_INACTIVO' },
          ],
        },
        advertencias: [
          'Otra advertencia',
          'INFORME_SIN_REVISORES: El informe de seguimiento con ID 9 quedó sin revisores activos; la Secretaría fue avisada.',
        ],
      });
      expect(created.omittedInformeReviewers).toEqual([
        { informeEntregadoId: 7, evaluatorId: 31, reason: 'USUARIO_INACTIVO' },
        { informeEntregadoId: 7, evaluatorId: 32, reason: 'PERFIL_INACTIVO' },
      ]);
      expect(created.informesSinRevisores).toEqual([9]);
    });

    it('omittedInformeReviewers vacío → []', () => {
      const created = MeetingMapper.toCreated({
        statusCode: 201,
        message: 'OK',
        data: { ...CREATED_DATA, omittedInformeReviewers: [] },
        advertencias: [],
      });
      expect(created.omittedInformeReviewers).toEqual([]);
      expect(created.informesSinRevisores).toEqual([]);
    });

    it('omittedInformeReviewers que no es lista (número) → MeetingContractError', () => {
      expect(() =>
        MeetingMapper.toCreated({
          statusCode: 201,
          message: 'OK',
          data: { ...CREATED_DATA, omittedInformeReviewers: 2 },
        }),
      ).toThrowMatching(
        (e) => e instanceof MeetingContractError && e.path === 'data.omittedInformeReviewers',
      );
    });

    it('rechaza un omitido con reason fuera del contrato', () => {
      expect(() =>
        MeetingMapper.toCreated({
          statusCode: 201,
          message: 'OK',
          data: {
            ...CREATED_DATA,
            omittedInformeReviewers: [{ informeEntregadoId: 7, evaluatorId: 31, reason: 'OTRO' }],
          },
        }),
      ).toThrowMatching(
        (e) =>
          e instanceof MeetingContractError && e.path === 'data.omittedInformeReviewers[0].reason',
      );
    });
  });

  describe('toPendingFollowUpReports (GET /meetings/pending-follow-up-reports)', () => {
    it('mapea cada informe 1:1', () => {
      const list = MeetingMapper.toPendingFollowUpReports({
        statusCode: 200,
        message: 'OK',
        data: [
          {
            informeEntregadoId: 7,
            ceishCode: 'CEISH-2026-042',
            title: 'Estudio C',
            tipoHito: 'INFORME_AVANCE',
            numeroSecuencia: 2,
            fechaEntrega: '2026-12-10T00:00:00.000Z',
            investigatorName: 'Investigadora de prueba',
          },
          {
            informeEntregadoId: 8,
            ceishCode: null,
            title: null,
            tipoHito: 'INFORME_FINAL',
            numeroSecuencia: 1,
            fechaEntrega: null,
            investigatorName: null,
          },
        ],
      });
      expect(list).toEqual([
        {
          informeEntregadoId: 7,
          ceishCode: 'CEISH-2026-042',
          title: 'Estudio C',
          tipoHito: 'INFORME_AVANCE',
          numeroSecuencia: 2,
          fechaEntrega: '2026-12-10T00:00:00.000Z',
          investigatorName: 'Investigadora de prueba',
        },
        {
          informeEntregadoId: 8,
          ceishCode: null,
          title: null,
          tipoHito: 'INFORME_FINAL',
          numeroSecuencia: 1,
          fechaEntrega: null,
          investigatorName: null,
        },
      ]);
    });

    it('rechaza tipoHito fuera del contrato (INFORME_FIN)', () => {
      expect(() =>
        MeetingMapper.toPendingFollowUpReports({
          statusCode: 200,
          message: 'OK',
          data: [
            {
              informeEntregadoId: 7,
              ceishCode: null,
              title: null,
              tipoHito: 'INFORME_FIN',
              numeroSecuencia: 1,
              fechaEntrega: null,
              investigatorName: null,
            },
          ],
        }),
      ).toThrowMatching((e) => e instanceof MeetingContractError && e.path === 'data[0].tipoHito');
    });
  });

  describe('toSuggestedEvalDate (POST /meetings/calculate-eval-date)', () => {
    it('extrae data.suggestedEvalSubmissionDeadline', () => {
      expect(
        MeetingMapper.toSuggestedEvalDate({
          statusCode: 200,
          message: 'OK',
          data: { suggestedEvalSubmissionDeadline: '2026-11-11T23:59:00.000Z' },
        }),
      ).toBe('2026-11-11T23:59:00.000Z');
    });

    it('falla si data no está presente en el envelope', () => {
      expect(() => MeetingMapper.toSuggestedEvalDate({ statusCode: 200 })).toThrowMatching(
        (e) => e instanceof MeetingContractError && e.path === 'response.data',
      );
    });
  });
});

// Contrato de GET /api/evaluations/meetings/next (spec-003 RF-ALR.f.7). Datos ficticios.
const NEXT = {
  id: '7a1b2c3d-0000-4000-8000-0000000000aa',
  numeroConvocatoria: '001-2026',
  tipoSesion: 'ORDINARIA',
  fechaReunion: '2026-11-10T14:00:00.000Z',
  lugar: { nombre: 'Sala del CEISH', esVirtual: false, enlaceReunion: null },
  protocolosATratar: 3,
  informesATratar: 2,
};

function contractErrorDe(fn: () => unknown): MeetingContractError {
  try {
    fn();
  } catch (e) {
    if (e instanceof MeetingContractError) return e;
    throw e;
  }
  throw new Error('no lanzó');
}

describe('MeetingMapper.toNextMeeting (F01 T01-4)', () => {
  it('mapea el contrato completo con las claves del contrato, informesATratar incluido (F04b)', () => {
    const r = MeetingMapper.toNextMeeting(NEXT);
    expect(r).toEqual({
      id: '7a1b2c3d-0000-4000-8000-0000000000aa',
      numeroConvocatoria: '001-2026',
      tipoSesion: 'ORDINARIA',
      fechaReunion: '2026-11-10T14:00:00.000Z',
      lugar: { nombre: 'Sala del CEISH', esVirtual: false, enlaceReunion: null },
      protocolosATratar: 3,
      informesATratar: 2,
    });
  });

  it('informesATratar null o ausente (backend anterior a SG08e) → 0 (F04b)', () => {
    expect(MeetingMapper.toNextMeeting({ ...NEXT, informesATratar: null })?.informesATratar).toBe(
      0,
    );
    const { informesATratar: _omitido, ...anterior } = NEXT;
    expect(MeetingMapper.toNextMeeting(anterior)?.informesATratar).toBe(0);
  });

  it('informesATratar con otro tipo → MeetingContractError (F04b)', () => {
    expect(
      contractErrorDe(() => MeetingMapper.toNextMeeting({ ...NEXT, informesATratar: '2' })).path,
    ).toBe('data.informesATratar');
  });

  it('data: null → null (no hay reunión)', () => {
    expect(MeetingMapper.toNextMeeting(null)).toBeNull();
  });

  it('lugar: null → lugar null', () => {
    expect(MeetingMapper.toNextMeeting({ ...NEXT, lugar: null })?.lugar).toBeNull();
  });

  it('lugar virtual con enlace https se conserva', () => {
    const lugar = {
      nombre: 'Sala virtual',
      esVirtual: true,
      enlaceReunion: 'https://meet.example.test/ceish',
    };
    expect(MeetingMapper.toNextMeeting({ ...NEXT, lugar })?.lugar).toEqual(lugar);
  });

  it('enlaceReunion javascript: → null (no llega al href)', () => {
    const lugar = { nombre: 'Sala virtual', esVirtual: true, enlaceReunion: 'javascript:alert(1)' };
    expect(MeetingMapper.toNextMeeting({ ...NEXT, lugar })?.lugar?.enlaceReunion).toBeNull();
  });

  it('enlaceReunion que no es string ni null → lanza con la ruta del campo', () => {
    const lugar = { nombre: 'Sala virtual', esVirtual: true, enlaceReunion: 5 };
    expect(contractErrorDe(() => MeetingMapper.toNextMeeting({ ...NEXT, lugar })).path).toBe(
      'data.lugar.enlaceReunion',
    );
  });

  it('lugar con las claves de MeetingPlace (name) → lanza en data.lugar.nombre', () => {
    const lugar = { name: 'Sala del CEISH', isVirtual: false, meetingLink: null };
    expect(contractErrorDe(() => MeetingMapper.toNextMeeting({ ...NEXT, lugar })).path).toBe(
      'data.lugar.nombre',
    );
  });

  it('tipoSesion fuera de ORDINARIA/EXTRAORDINARIA → lanza', () => {
    expect(
      contractErrorDe(() => MeetingMapper.toNextMeeting({ ...NEXT, tipoSesion: 'ESPECIAL' })).path,
    ).toBe('data.tipoSesion');
  });

  it('numeroConvocatoria no string → lanza', () => {
    expect(
      contractErrorDe(() => MeetingMapper.toNextMeeting({ ...NEXT, numeroConvocatoria: 1 })).path,
    ).toBe('data.numeroConvocatoria');
  });

  it('protocolosATratar no number → lanza', () => {
    expect(
      contractErrorDe(() => MeetingMapper.toNextMeeting({ ...NEXT, protocolosATratar: '3' })).path,
    ).toBe('data.protocolosATratar');
  });

  it('data que no es objeto (array) → lanza', () => {
    expect(contractErrorDe(() => MeetingMapper.toNextMeeting([])).path).toBe('data');
  });
});
