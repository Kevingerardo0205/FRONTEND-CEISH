import {
  ESTADOS_SOLICITUD_RENOVACION,
  claveAnexo25,
  esSolicitudViva,
} from './renewal-request.entity';

describe('SolicitudRenovacion (F07-T01)', () => {
  it('viva = SOLICITADA, EN_PLENO o APLAZADA (ESTADOS_SOLICITUD_VIVA del backend)', () => {
    const vivas = ESTADOS_SOLICITUD_RENOVACION.filter((estado) => esSolicitudViva(estado));
    expect(vivas).toEqual(['SOLICITADA', 'EN_PLENO', 'APLAZADA']);
  });

  it('APROBADA y RECHAZADA no están vivas', () => {
    expect(esSolicitudViva('APROBADA')).toBeFalse();
    expect(esSolicitudViva('RECHAZADA')).toBeFalse();
  });

  it('claveAnexo25 arma protocols/{id}/renewal/{uuid}.pdf (regla ANEXO_25 del backend)', () => {
    expect(claveAnexo25('42', '11111111-2222-4333-8444-555555555555')).toBe(
      'protocols/42/renewal/11111111-2222-4333-8444-555555555555.pdf',
    );
  });
});
