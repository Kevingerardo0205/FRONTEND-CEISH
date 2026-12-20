import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from 'src/environments/environment';
import { ParametrosHttpAdapter } from './parametros-http.adapter';

describe('ParametrosHttpAdapter', () => {
  let adapter: ParametrosHttpAdapter;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), ParametrosHttpAdapter],
    });
    adapter = TestBed.inject(ParametrosHttpAdapter);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('GET /sistema/parametros mapea la forma real con doble envoltura', () => {
    let recibido: unknown;
    adapter.listar().subscribe((res) => {
      recibido = res;
    });

    const req = httpMock.expectOne(`${environment.apiUrl}/sistema/parametros`);
    expect(req.request.method).toBe('GET');
    req.flush({
      statusCode: 200,
      message: 'OK',
      data: {
        statusCode: 200,
        message: 'OK',
        data: [
          {
            clave: 'plazo_subsanacion_documental_dias',
            valor: 15,
            descripcion: 'Plazo documental',
            tipoDato: 'INT',
            unidad: 'días calendario',
            minimo: 1,
            maximo: 365,
            alcance: 'FUTURO',
            actualizadoPor: null,
            fechaActualizacion: null,
            valido: true,
          },
        ],
      },
    });

    expect(Array.isArray(recibido)).toBeTrue();
    expect((recibido as { clave: string }[])[0].clave).toBe('plazo_subsanacion_documental_dias');
  });

  it('PUT /sistema/parametros/:clave envía { valor } entero y mapea el resultado', () => {
    let recibido: unknown;
    adapter.actualizar('plazo_condicion_dias', 20).subscribe((res) => {
      recibido = res;
    });

    const req = httpMock.expectOne(`${environment.apiUrl}/sistema/parametros/plazo_condicion_dias`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ valor: 20 });
    expect(typeof req.request.body.valor).toBe('number');

    req.flush({
      statusCode: 200,
      message: 'OK',
      data: {
        clave: 'plazo_condicion_dias',
        valorAnterior: 30,
        valor: 20,
        unidad: 'días calendario',
        alcance: 'FUTURO',
        actualizadoPor: 5,
        fechaActualizacion: '2026-12-19T16:00:00.000Z',
      },
    });

    expect(recibido).toEqual({ cambio: true });
  });

  it('propaga el error 400 con el mensaje del servidor', () => {
    let errorCapturado: { status?: number; error?: { message?: string } } | undefined;
    adapter.actualizar('plazo_condicion_dias', 999).subscribe({
      error: (err) => {
        errorCapturado = err;
      },
    });

    const req = httpMock.expectOne(`${environment.apiUrl}/sistema/parametros/plazo_condicion_dias`);
    req.flush(
      { statusCode: 400, message: 'El valor debe estar entre 1 y 365.' },
      { status: 400, statusText: 'Bad Request' },
    );

    expect(errorCapturado?.status).toBe(400);
    expect(errorCapturado?.error?.message).toBe('El valor debe estar entre 1 y 365.');
  });
});
