import { ContractError } from '@infrastructure/mappers/contract-readers';
import {
  ASIGNACION_ENTREGADA,
  ASIGNACION_PENDIENTE,
  FILA_ENTREGADA_DTO,
  FILA_PENDIENTE_DTO,
} from '../testing/asignacion-informe.fixtures';
import { AsignacionInformeMapper } from './asignacion-informe.mapper';

describe('AsignacionInformeMapper (F12)', () => {
  it('mapea una fila pendiente 1:1, con rutaInformeInvestigador (TSK-016-SG08f)', () => {
    const [fila] = AsignacionInformeMapper.toAsignaciones([FILA_PENDIENTE_DTO]);
    expect(fila).toEqual(ASIGNACION_PENDIENTE);
    expect(fila.rutaInformeInvestigador).toBe(FILA_PENDIENTE_DTO.rutaInformeInvestigador);
  });

  it('mapea una fila entregada con recomendación, fecha y rutaInformePdf (Anexo 19)', () => {
    const [fila] = AsignacionInformeMapper.toAsignaciones([FILA_ENTREGADA_DTO]);
    expect(fila).toEqual(ASIGNACION_ENTREGADA);
    expect(fila.rutaInformePdf).toBe('protocols/42/follow-up/8/reviews/12.pdf');
  });

  it('rutaInformeInvestigador ausente (backend sin SG08f) → ContractError con la ruta del campo', () => {
    const { rutaInformeInvestigador: _omitida, ...sinRuta } = FILA_PENDIENTE_DTO;
    expect(() => AsignacionInformeMapper.toAsignaciones([sinRuta])).toThrowMatching(
      (e) => e instanceof ContractError && e.path === 'data[0].rutaInformeInvestigador',
    );
  });

  it('rutaInformeInvestigador null o vacío → ContractError (string nunca nulo)', () => {
    expect(() =>
      AsignacionInformeMapper.toAsignaciones([{ ...FILA_PENDIENTE_DTO, rutaInformeInvestigador: null }]),
    ).toThrowError(ContractError);
    expect(() =>
      AsignacionInformeMapper.toAsignaciones([{ ...FILA_PENDIENTE_DTO, rutaInformeInvestigador: '  ' }]),
    ).toThrowError(ContractError);
  });

  it('tipoHito fuera de TIPOS_HITO → ContractError', () => {
    expect(() =>
      AsignacionInformeMapper.toAsignaciones([{ ...FILA_PENDIENTE_DTO, tipoHito: 'OTRO' }]),
    ).toThrowMatching((e) => e instanceof ContractError && e.path === 'data[0].tipoHito');
  });

  it('recomendacion fuera del contrato → ContractError', () => {
    expect(() =>
      AsignacionInformeMapper.toAsignaciones([{ ...FILA_ENTREGADA_DTO, recomendacion: 'RECHAZADO' }]),
    ).toThrowMatching((e) => e instanceof ContractError && e.path === 'data[0].recomendacion');
  });

  it('data que no es lista → ContractError', () => {
    expect(() => AsignacionInformeMapper.toAsignaciones({})).toThrowError(ContractError);
  });

  it('lista vacía → []', () => {
    expect(AsignacionInformeMapper.toAsignaciones([])).toEqual([]);
  });
});
