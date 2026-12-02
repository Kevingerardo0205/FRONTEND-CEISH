import { TestBed } from '@angular/core/testing';
import {
  HTTP_INTERCEPTORS,
  provideHttpClient,
  withInterceptorsFromDi,
} from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router } from '@angular/router';
import { Observable } from 'rxjs';
import { RegistroCartaError } from '@domain/entities/resolucion-contexto.entity';
import { JwtInterceptor } from '@infrastructure/interceptors/jwt.interceptor';
import { TokenStoreAdapter } from '@infrastructure/storage/token-store.adapter';
import {
  MENSAJE_INESPERADO,
  MENSAJE_REGISTRO_SIN_CONFIRMAR,
  MENSAJE_SIN_CONEXION,
  PREFIJO_REGISTRO_FALLIDO,
  mensajeDeErrorResolucion,
} from '@infrastructure/mappers/resolucion-contexto.mapper';
import {
  cuerpoErrorBackend,
  proveedoresErrorInterceptor,
} from '@features/resolutions/testing/api-error.testing';
import { ResolucionContextoAdapter } from './resolucion-contexto.adapter';

const CONV = '11111111-1111-4111-8111-111111111111';
const CP = '22222222-2222-4222-8222-222222222222';
const URL_S3 = 'https://storage.example.test/bucket/cartas/clave.pdf?X-Amz-Signature=abc';

describe('ResolucionContextoAdapter', () => {
  let adapter: ResolucionContextoAdapter;
  let http: HttpTestingController;
  let router: jasmine.SpyObj<Router>;

  beforeEach(() => {
    router = jasmine.createSpyObj<Router>('Router', ['navigate', 'navigateByUrl']);
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptorsFromDi()),
        provideHttpClientTesting(),
        { provide: HTTP_INTERCEPTORS, useClass: JwtInterceptor, multi: true },
        // Los errores se prueban con el interceptor real: es la forma que recibe la pantalla.
        proveedoresErrorInterceptor(router),
        // El interceptor sí tiene token: el adaptador debe usarlo para la API y no para S3.
        { provide: TokenStoreAdapter, useValue: { getToken: () => 'token-de-prueba' } },
      ],
    });
    adapter = TestBed.inject(ResolucionContextoAdapter);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('obtenerContexto: GET contexto y desenvuelve data', () => {
    let recibido: unknown;
    adapter.obtenerContexto('7').subscribe((v) => (recibido = v));

    const req = http.expectOne('/api/resolutions/protocol/7/contexto');
    expect(req.request.method).toBe('GET');
    req.flush({
      data: [
        {
          convocatoriaId: CONV,
          convocatoriaProtocoloId: CP,
          numeroConvocatoria: 'C-2026-01',
          fechaReunion: null,
          versionEvaluada: 1,
          resultado: null,
          anexoEsperado: null,
          cartaVigente: null,
          puedeSubirCarta: false,
          estadoResultado: 'PENDIENTE',
          resultadoCalculado: null,
          resolucionAnterior: null,
          resueltoEnConvocatoria: null,
        },
      ],
    });
    expect(recibido).toEqual([
      jasmine.objectContaining({ numeroConvocatoria: 'C-2026-01', estadoResultado: 'PENDIENTE', cartaVigente: null }),
    ]);
  });

  it('obtenerContexto: la API sí recibe el token de la sesión', () => {
    adapter.obtenerContexto('7').subscribe();
    const req = http.expectOne('/api/resolutions/protocol/7/contexto');
    expect(req.request.headers.get('Authorization')).toBe('Bearer token-de-prueba');
    req.flush([]);
  });

  it('solicitarSubida: POST upload-url con cuerpo vacío (sin anexoCodigo) y devuelve la subida', () => {
    let recibido: unknown;
    adapter.solicitarSubida(CONV, CP).subscribe((v) => (recibido = v));
    const req = http.expectOne(`/api/resolutions/convocatorias/${CONV}/protocolos/${CP}/cartas/upload-url`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({});
    req.flush({
      data: { uploadUrl: URL_S3, claveArchivo: 'cartas/7/v1/x.pdf', anexoCodigo: 'ANEXO_14', numeroVersion: 1 },
    });
    expect(recibido).toEqual({
      uploadUrl: URL_S3,
      claveArchivo: 'cartas/7/v1/x.pdf',
      anexoCodigo: 'ANEXO_14',
      numeroVersion: 1,
    });
  });

  it('subirArchivo: PUT a la URL firmada con application/pdf y SIN Authorization', () => {
    const archivo = new File(['%PDF-1.4'], 'carta.pdf', { type: 'application/pdf' });
    let completado = false;
    adapter.subirArchivo(URL_S3, archivo).subscribe({ complete: () => (completado = true) });

    const req = http.expectOne(URL_S3);
    expect(req.request.method).toBe('PUT');
    expect(req.request.headers.get('Content-Type')).toBe('application/pdf');
    expect(req.request.headers.has('Authorization')).toBeFalse();
    expect(req.request.body).toBe(archivo);
    req.flush('');
    expect(completado).toBeTrue();
  });

  it('subirArchivo: un error de S3 se propaga como error', () => {
    const archivo = new File(['%PDF-1.4'], 'carta.pdf', { type: 'application/pdf' });
    let errorStatus: number | undefined;
    adapter.subirArchivo(URL_S3, archivo).subscribe({ error: (e) => (errorStatus = e.status) });
    http.expectOne(URL_S3).flush('', { status: 403, statusText: 'Forbidden' });
    expect(errorStatus).toBe(403);
    // La URL firmada no pasa por los interceptores: no hay redirección al inicio del rol.
    expect(router.navigateByUrl).not.toHaveBeenCalled();
  });

  describe('mensajes de error con el ErrorInterceptor real y el cuerpo del backend (F-1)', () => {
    const CARTAS = `/api/resolutions/convocatorias/${CONV}/protocolos/${CP}/cartas`;
    const INTERNO = 'duplicate key value violates unique constraint "uq_versiones_protocolo_numero"';

    const peticiones: { nombre: string; url: string; llamar: () => Observable<unknown> }[] = [
      { nombre: 'upload-url', url: `${CARTAS}/upload-url`, llamar: () => adapter.solicitarSubida(CONV, CP) },
      {
        nombre: 'registro',
        url: CARTAS,
        llamar: () => adapter.registrarCarta(CONV, CP, { claveArchivo: 'cartas/7/v1/x.pdf' }),
      },
    ];

    const casos: { status: number; backend: string | string[]; esperado: string }[] = [
      {
        status: 400,
        backend: 'La clave del archivo no corresponde a esta carta firmada.',
        esperado: 'La clave del archivo no corresponde a esta carta firmada.',
      },
      {
        status: 400,
        backend: ['Las solicitudes deben enviarse como lista.', 'claveArchivo must be a string'],
        esperado: 'Las solicitudes deben enviarse como lista.; claveArchivo must be a string',
      },
      {
        status: 404,
        backend: 'No se encontró el protocolo en esta convocatoria.',
        esperado: 'No se encontró el protocolo en esta convocatoria.',
      },
      {
        status: 409,
        backend: 'La reunión de esta convocatoria aún no se ha realizado.',
        esperado: 'La reunión de esta convocatoria aún no se ha realizado.',
      },
      { status: 500, backend: INTERNO, esperado: MENSAJE_INESPERADO },
    ];

    for (const peticion of peticiones) {
      for (const caso of casos) {
        const forma = Array.isArray(caso.backend) ? 'lista' : 'texto';
        it(`${peticion.nombre}: ${caso.status} (${forma}) → «${caso.esperado}»`, () => {
          let mensaje = '';
          peticion.llamar().subscribe({ error: (e: unknown) => (mensaje = mensajeDeErrorResolucion(e)) });
          http
            .expectOne(peticion.url)
            .flush(cuerpoErrorBackend(caso.status, caso.backend), { status: caso.status, statusText: 'Error' });
          expect(mensaje).toBe(caso.esperado);
        });
      }

      it(`${peticion.nombre}: sin conexión (0) → mensaje de conexión`, () => {
        let mensaje = '';
        peticion.llamar().subscribe({ error: (e: unknown) => (mensaje = mensajeDeErrorResolucion(e)) });
        http.expectOne(peticion.url).error(new ProgressEvent('error'), { status: 0, statusText: 'Unknown Error' });
        expect(mensaje).toBe(MENSAJE_SIN_CONEXION);
      });
    }

    describe('registro ya con el archivo subido (RegistroCartaError)', () => {
      const registrar = () => {
        let mensaje = '';
        adapter
          .registrarCarta(CONV, CP, { claveArchivo: 'cartas/7/v1/x.pdf' })
          .subscribe({ error: (e: unknown) => (mensaje = mensajeDeErrorResolucion(new RegistroCartaError(e))) });
        return () => mensaje;
      };

      for (const status of [400, 404, 409]) {
        it(`${status} con mensaje del backend → «El archivo se subió, pero la carta no se registró: …»`, () => {
          const mensaje = registrar();
          http
            .expectOne(CARTAS)
            .flush(cuerpoErrorBackend(status, 'Mensaje del backend.'), { status, statusText: 'Error' });
          expect(mensaje()).toBe(`${PREFIJO_REGISTRO_FALLIDO}Mensaje del backend.`);
        });
      }

      for (const status of [500, 503]) {
        it(`${status} → no afirma que la carta no se registró`, () => {
          const mensaje = registrar();
          http
            .expectOne(CARTAS)
            .flush(cuerpoErrorBackend(status, INTERNO), { status, statusText: 'Internal Server Error' });
          expect(mensaje()).toBe(MENSAJE_REGISTRO_SIN_CONFIRMAR);
          expect(mensaje()).not.toContain('no se registró:');
          expect(mensaje()).not.toContain(INTERNO);
        });
      }

      it('red caída (0) → no afirma que la carta no se registró', () => {
        const mensaje = registrar();
        http.expectOne(CARTAS).error(new ProgressEvent('error'), { status: 0, statusText: 'Unknown Error' });
        expect(mensaje()).toBe(MENSAJE_REGISTRO_SIN_CONFIRMAR);
        expect(MENSAJE_REGISTRO_SIN_CONFIRMAR).toBe(
          'No se pudo confirmar el registro de la carta. Recargue para ver el estado actual.',
        );
      });
    });

    describe('400, 404 y 409 sin mensaje en el cuerpo → genérico en español, nunca el texto HTTP', () => {
      const sinMensaje = [
        { status: 400, statusText: 'Bad Request' },
        { status: 404, statusText: 'Not Found' },
        { status: 409, statusText: 'Conflict' },
      ];
      /** En el 409 el ErrorInterceptor ya pone su propio texto en español. */
      const esperadoSinMensaje = (status: number) =>
        status === 409
          ? 'Este trámite ha sido actualizado por otro usuario. Por favor, recargue el expediente.'
          : MENSAJE_INESPERADO;
      for (const peticion of peticiones) {
        for (const { status, statusText } of sinMensaje) {
          it(`${peticion.nombre}: ${status} con cuerpo vacío y «${statusText}»`, () => {
            let mensaje = '';
            peticion.llamar().subscribe({ error: (e: unknown) => (mensaje = mensajeDeErrorResolucion(e)) });
            http.expectOne(peticion.url).flush(null, { status, statusText });
            expect(mensaje).toBe(esperadoSinMensaje(status));
            expect(mensaje).not.toBe(statusText);
          });
        }
      }

      it('registro: 400 sin mensaje con el archivo subido → prefijo y genérico', () => {
        let mensaje = '';
        adapter
          .registrarCarta(CONV, CP, { claveArchivo: 'k' })
          .subscribe({ error: (e: unknown) => (mensaje = mensajeDeErrorResolucion(new RegistroCartaError(e))) });
        http.expectOne(CARTAS).flush({}, { status: 400, statusText: 'Bad Request' });
        expect(mensaje).toBe(`${PREFIJO_REGISTRO_FALLIDO}${MENSAJE_INESPERADO}`);
      });
    });

    it('403: el interceptor lleva al inicio del rol y entrega un error sin código → mensaje genérico', () => {
      let mensaje = '';
      adapter.solicitarSubida(CONV, CP).subscribe({ error: (e: unknown) => (mensaje = mensajeDeErrorResolucion(e)) });
      http
        .expectOne(`${CARTAS}/upload-url`)
        .flush(cuerpoErrorBackend(403, 'Forbidden resource'), { status: 403, statusText: 'Forbidden' });
      expect(router.navigateByUrl).toHaveBeenCalledTimes(1);
      expect(mensaje).toBe(MENSAJE_INESPERADO);
    });
  });

  it('registrarCarta: POST cartas con claveArchivo y motivo, sin anexoCodigo', () => {
    adapter
      .registrarCarta(CONV, CP, {
        claveArchivo: 'cartas/7/v2/y.pdf',
        motivoReemplazo: 'Corrección de firma.',
      })
      .subscribe();
    const req = http.expectOne(`/api/resolutions/convocatorias/${CONV}/protocolos/${CP}/cartas`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({
      claveArchivo: 'cartas/7/v2/y.pdf',
      motivoReemplazo: 'Corrección de firma.',
    });
    expect('anexoCodigo' in req.request.body).toBeFalse();
    req.flush({ data: {} });
  });

  it('obtenerOpcionesSolicitud: GET solicitudes-opciones, desenvuelve data y conserva los dos grupos', () => {
    let recibido: unknown;
    adapter.obtenerOpcionesSolicitud(CONV, CP).subscribe((v) => (recibido = v));
    const req = http.expectOne(
      `/api/resolutions/convocatorias/${CONV}/protocolos/${CP}/cartas/solicitudes-opciones`,
    );
    expect(req.request.method).toBe('GET');
    req.flush({
      data: {
        corregir: [{ id: 11, codigo: '', nombre: 'Protocolo de investigación' }],
        agregar: [{ id: 11, codigo: 'REQ_11', nombre: 'Carta de interés' }],
        excluidos: [{ codigo: 'ANEXO_15', motivo: 'ANEXO_CARTA' }],
      },
      statusCode: 200,
      message: 'Success',
    });
    expect(recibido).toEqual({
      corregir: [{ id: 11, codigo: '', nombre: 'Protocolo de investigación' }],
      agregar: [{ id: 11, codigo: 'REQ_11', nombre: 'Carta de interés' }],
    });
  });

  it('registrarCarta: con solicitudes las envía tal cual', () => {
    const cuerpo = {
      claveArchivo: 'cartas/7/v1/x.pdf',
      solicitudes: [{ tipo: 'CORREGIR' as const, requisitoId: 11 }],
    };
    adapter.registrarCarta(CONV, CP, cuerpo).subscribe();
    const req = http.expectOne(`/api/resolutions/convocatorias/${CONV}/protocolos/${CP}/cartas`);
    expect(req.request.body).toEqual(cuerpo);
    req.flush({ data: {} });
  });

  it('listarCartas: GET cartas y devuelve el historial', () => {
    let recibido: unknown[] = [];
    adapter.listarCartas(CONV, CP).subscribe((v) => (recibido = v));
    const req = http.expectOne(`/api/resolutions/convocatorias/${CONV}/protocolos/${CP}/cartas`);
    req.flush({
      data: [{ id: 'a', numeroVersion: 1, resultado: 'NO_APROBADO', anexoCodigo: 'ANEXO_13', vigente: true, subidoEn: '2026-11-21T10:00:00.000Z' }],
    });
    expect(recibido.length).toBe(1);
  });

  it('urlDescargaCarta: POST storage/download-url con la clave y devuelve downloadUrl', () => {
    let url = '';
    adapter.urlDescargaCarta('cartas/7/v1/clave.pdf').subscribe((v) => (url = v));
    const req = http.expectOne('/api/storage/download-url');
    expect(req.request.body).toEqual({ key: 'cartas/7/v1/clave.pdf' });
    req.flush({ data: { downloadUrl: URL_S3 } });
    expect(url).toBe(URL_S3);
  });
});
