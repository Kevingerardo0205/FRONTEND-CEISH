import { RenewalRequestMapper } from './renewal-request.mapper';
import { ContractError } from './contract-readers';

/** Forma real de `GET /follow-up/protocols/:id/renewal-request` (get-renewal-request.use-case.ts). */
const SOLICITUD = {
  id: 7,
  protocoloId: 42,
  versionId: 3,
  estado: 'APLAZADA',
  fechaSolicitud: '2026-12-01T15:30:00.000Z',
  fechaVencimientoAprobacion: '2027-01-15',
  fechaVencimientoEfectiva: '2027-01-30',
  archivoAnexo25Clave: 'protocols/42/renewal/11111111-2222-4333-8444-555555555555.pdf',
  convocatoriaId: '9b2d5c1e-0000-4000-8000-000000000001',
  numeroConvocatoria: 'CONV-2026-010',
  fechaReunion: '2026-12-10T14:00:00.000Z',
  pronunciamientoMotivo: 'Falta el informe de avance firmado.',
  fechaPronunciamiento: '2026-12-10T16:00:00.000Z',
  prorrogas: [
    { numeroProrroga: 1, diasOtorgados: 15, fechaInicio: '2027-01-15', fechaFin: '2027-01-30', motivo: null },
  ],
};

const envelope = (data: unknown) => ({ statusCode: 200, message: 'OK', data });

describe('RenewalRequestMapper.toSolicitud (F07-T01, spec-ui §6)', () => {
  it('{ solicitud: null } → null', () => {
    expect(RenewalRequestMapper.toSolicitud(envelope({ solicitud: null }))).toBeNull();
  });

  it('lee todos los campos de la solicitud y sus prórrogas tal cual', () => {
    const s = RenewalRequestMapper.toSolicitud(envelope({ solicitud: SOLICITUD }));
    expect(s).toEqual({
      ...SOLICITUD,
      estado: 'APLAZADA',
      prorrogas: [SOLICITUD.prorrogas[0]],
    });
  });

  it('campos opcionales en null se conservan como null', () => {
    const s = RenewalRequestMapper.toSolicitud(
      envelope({
        solicitud: {
          ...SOLICITUD,
          estado: 'SOLICITADA',
          convocatoriaId: null,
          numeroConvocatoria: null,
          fechaReunion: null,
          pronunciamientoMotivo: null,
          fechaPronunciamiento: null,
          prorrogas: [],
        },
      }),
    );
    expect(s?.convocatoriaId).toBeNull();
    expect(s?.fechaReunion).toBeNull();
    expect(s?.pronunciamientoMotivo).toBeNull();
    expect(s?.prorrogas).toEqual([]);
  });

  it('un estado fuera del contrato lanza ContractError', () => {
    expect(() =>
      RenewalRequestMapper.toSolicitud(envelope({ solicitud: { ...SOLICITUD, estado: 'SUSPENDIDA' } })),
    ).toThrowError(ContractError);
  });

  it('sin la clave solicitud lanza ContractError', () => {
    expect(() => RenewalRequestMapper.toSolicitud(envelope({}))).toThrowError(ContractError);
  });

  it('id como texto lanza ContractError (el backend lo envía como número)', () => {
    expect(() =>
      RenewalRequestMapper.toSolicitud(envelope({ solicitud: { ...SOLICITUD, id: '7' } })),
    ).toThrowError(ContractError);
  });
});
