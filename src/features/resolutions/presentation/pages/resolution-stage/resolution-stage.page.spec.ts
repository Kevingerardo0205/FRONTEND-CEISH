import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse, provideHttpClient, withInterceptorsFromDi } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRoute, ParamMap, Router, convertToParamMap } from '@angular/router';
import { BehaviorSubject, Observable, Subject, of, throwError } from 'rxjs';
import { signal } from '@angular/core';
import { ResolucionContextoAdapter } from '@infrastructure/adapters/resolucion-contexto.adapter';
import { MENSAJE_REGISTRO_SIN_CONFIRMAR } from '@infrastructure/mappers/resolucion-contexto.mapper';
import { cuerpoErrorBackend, proveedoresErrorInterceptor } from '@features/resolutions/testing/api-error.testing';
import { ActiveRoleFacade } from '@features/shell/application/active-role.facade';
import { RoleCode } from '@domain/value-objects/role.vo';
import {
  CartaVersion,
  ConvocatoriaContexto,
  MENSAJE_SUBIDA_ARCHIVO,
  OpcionesSolicitud,
} from '@domain/entities/resolucion-contexto.entity';
import {
  MENSAJE_MOTIVO_REEMPLAZO,
  MENSAJE_SOLICITUDES_MINIMAS,
} from '../../../application/subir-carta-firmada.use-case';
import { ConfirmationService } from '@shared/ui/confirmation/confirmation.service';
import { IResolucionContextoPort } from '@domain/ports/IResolucionContextoPort';
import {
  AVISO_INMUTABLE,
  AVISO_DURACION_REQUERIDA,
  ResolutionStagePage,
  SIN_SESION_PLENO,
  TEXTO_LEGACY,
  TEXTO_LEGACY_INVESTIGADOR,
  TEXTO_CONFIRMACION,
  TEXTO_CONFIRMACION_PRIMERA_CARTA,
  TEXTO_CONFIRMACION_REEMPLAZO,
  TEXTO_ERROR_OPCIONES,
  TEXTO_NO_SUBIDA,
  TEXTO_PENDIENTE,
  TEXTO_REEMPLAZO_NO_DISPONIBLE,
  TEXTO_RESOLVIENDO,
  TEXTO_REUNION_FUTURA,
} from './resolution-stage.page';

/** Fechas fijas lejanas: la prueba no depende del reloj del equipo. */
const REUNION_PASADA = '2020-01-01T15:00:00.000Z';
const REUNION_FUTURA = '2999-01-01T15:00:00.000Z';
const RESUMEN = { aprobado: 2, conCondicion: 1, noAprobado: 0, pendientes: 0 };

const CONV = '11111111-1111-4111-8111-111111111111';
const CP = '22222222-2222-4222-8222-222222222222';

function convocatoria(overrides: Partial<ConvocatoriaContexto> = {}): ConvocatoriaContexto {
  return {
    convocatoriaId: CONV,
    convocatoriaProtocoloId: CP,
    numeroConvocatoria: 'C-2026-01',
    fechaReunion: '2026-11-20T15:00:00.000Z',
    versionEvaluada: 2,
    resultado: null,
    anexoEsperado: null,
    cartaVigente: null,
    puedeSubirCarta: false,
    estadoResultado: 'PENDIENTE',
    resultadoCalculado: null,
    resolucionAnterior: null,
    resueltoEnConvocatoria: null,
    ...overrides,
  };
}

const versionHistorial: CartaVersion = {
  id: 'v1',
  numeroVersion: 1,
  resultado: 'APROBADO_DEFINITIVO',
  anexoCodigo: 'ANEXO_13',
  vigente: true,
  motivoReemplazo: null,
  subidoEn: '2026-11-21T10:00:00.000Z',
};

/** El mismo id en los dos grupos: vienen de tablas distintas y no deben confundirse. */
const OPCIONES: OpcionesSolicitud = {
  corregir: [{ id: 11, codigo: 'ZZ_A', nombre: 'Protocolo de investigación' }],
  agregar: [{ id: 11, codigo: 'REQ_11', nombre: 'Carta de interés' }],
};

interface AjustesMontaje {
  /** Parámetros de la ruta; por defecto, el protocolo 7. */
  parametros$?: Observable<ParamMap>;
  /** Para fijar respuestas del puerto antes de crear la pantalla. */
  preparar?: (port: jasmine.SpyObj<IResolucionContextoPort>) => void;
}

/** Monta la etapa con un contexto (o un error) y un rol activo. Una llamada por prueba. */
function montar(
  contexto$: Observable<ConvocatoriaContexto[]>,
  rolActivo: RoleCode,
  ajustes: AjustesMontaje = {},
): { fixture: ComponentFixture<ResolutionStagePage>; port: jasmine.SpyObj<IResolucionContextoPort> } {
  const port = jasmine.createSpyObj<IResolucionContextoPort>('IResolucionContextoPort', [
    'obtenerContexto',
    'listarCartas',
    'urlDescargaCarta',
    'solicitarSubida',
    'subirArchivo',
    'registrarCarta',
    'obtenerOpcionesSolicitud',
  ]);
  port.obtenerContexto.and.returnValue(contexto$);
  port.listarCartas.and.returnValue(of([versionHistorial]));
  port.obtenerOpcionesSolicitud.and.returnValue(of(OPCIONES));
  port.solicitarSubida.and.returnValue(
    of({ uploadUrl: 'https://s3/x', claveArchivo: 'cartas/7/v1/x.pdf', anexoCodigo: 'ANEXO_15', numeroVersion: 1 }),
  );
  port.subirArchivo.and.returnValue(of(undefined));
  port.registrarCarta.and.returnValue(of(undefined));
  ajustes.preparar?.(port);

  TestBed.configureTestingModule({
    imports: [ResolutionStagePage],
    providers: [
      { provide: IResolucionContextoPort, useValue: port },
      { provide: ActiveRoleFacade, useValue: { activeRole: signal<RoleCode | null>(rolActivo).asReadonly() } },
      {
        provide: ActivatedRoute,
        useValue: {
          parent: { paramMap: ajustes.parametros$ ?? of(convertToParamMap({ id: '7' })) },
          paramMap: of(convertToParamMap({})),
        },
      },
    ],
  });
  const fixture = TestBed.createComponent(ResolutionStagePage);
  fixture.detectChanges();
  return { fixture, port };
}

function texto(fixture: ComponentFixture<ResolutionStagePage>): string {
  return (fixture.nativeElement as HTMLElement).textContent ?? '';
}

function existe(fixture: ComponentFixture<ResolutionStagePage>, selector: string): boolean {
  return (fixture.nativeElement as HTMLElement).querySelector(selector) !== null;
}

/** Entrega un PDF al campo de archivo, como lo haría el navegador tras elegirlo. */
/** F00 T14d (spec-ui §11 D17 fila 9): la confirmación abierta, o `null`. */
const confirmacionAbierta = () => TestBed.inject(ConfirmationService).current();

/** Acepta la confirmación abierta y refresca la vista. */
function aceptar(fixture: ComponentFixture<ResolutionStagePage>): void {
  TestBed.inject(ConfirmationService).accept();
  fixture.detectChanges();
}

function elegirArchivo(fixture: ComponentFixture<ResolutionStagePage>): File {
  const archivo = new File(['%PDF-1.4'], 'carta.pdf', { type: 'application/pdf' });
  const campo = (fixture.nativeElement as HTMLElement).querySelector('[data-testid="input-archivo"]') as HTMLInputElement;
  const lista = new DataTransfer();
  lista.items.add(archivo);
  campo.files = lista.files;
  campo.dispatchEvent(new Event('change'));
  return archivo;
}

describe('ResolutionStagePage', () => {
  it('lista vacía: muestra el texto fijo, sin acciones ni historial', () => {
    const { fixture, port } = montar(of([]), 'SECRETARIA');
    expect(fixture.nativeElement.querySelector('[data-testid="sin-sesion-pleno"]').textContent).toContain(
      SIN_SESION_PLENO,
    );
    expect(existe(fixture, 'form')).toBeFalse();
    expect(port.listarCartas).not.toHaveBeenCalled();
  });

  it('SECRETARIA sin puedeSubirCarta no ve el formulario de carta', () => {
    const { fixture } = montar(of([convocatoria({ puedeSubirCarta: false, anexoEsperado: 'ANEXO_13' })]), 'SECRETARIA');
    expect(existe(fixture, '[data-testid="input-archivo"]')).toBeFalse();
  });

  it('SECRETARIA con puedeSubirCarta ve el formulario y el anexo que indica el backend', () => {
    const { fixture } = montar(of([convocatoria({ puedeSubirCarta: true, anexoEsperado: 'ANEXO_14' })]), 'SECRETARIA');
    expect(existe(fixture, '[data-testid="input-archivo"]')).toBeTrue();
    expect(texto(fixture)).toContain('ANEXO_14');
  });

  it('SECRETARIA con carta vigente pide motivo de reemplazo', () => {
    const { fixture } = montar(
      of([
        convocatoria({
          puedeSubirCarta: true,
          anexoEsperado: 'ANEXO_13',
          cartaVigente: { numeroVersion: 1, anexoCodigo: 'ANEXO_13', subidoEn: '2026-11-21T10:00:00.000Z', claveArchivo: 'k' },
        }),
      ]),
      'SECRETARIA',
    );
    expect(texto(fixture)).toContain('Motivo del reemplazo');
  });

  it('PRESIDENTE: solo lectura aunque los flags digan true; ve motivo, observaciones e historial', () => {
    const { fixture, port } = montar(
      of([
        convocatoria({
          puedeSubirCarta: true,
          resultado: 'NO_APROBADO',
          anexoEsperado: 'ANEXO_13',
          motivo: 'Incumple el anexo.',
          observaciones: 'Revisar.',
        }),
      ]),
      'PRESIDENTE',
    );
    expect(existe(fixture, 'form')).toBeFalse();
    expect(texto(fixture)).toContain('Incumple el anexo.');
    expect(texto(fixture)).toContain('Revisar.');
    expect(port.listarCartas).toHaveBeenCalledWith(CONV, CP);
    expect(texto(fixture)).toContain('Historial de versiones');
  });

  it('INVESTIGADOR: sin formularios, sin motivo, sin observaciones y sin historial', () => {
    const { fixture, port } = montar(
      of([
        convocatoria({
          puedeSubirCarta: true,
          resultado: 'NO_APROBADO',
          motivo: 'Dato interno',
          observaciones: 'Dato interno',
          cartaVigente: { numeroVersion: 1, anexoCodigo: 'ANEXO_13', subidoEn: '2026-11-21T10:00:00.000Z', claveArchivo: 'k' },
        }),
      ]),
      'INVESTIGADOR',
    );
    expect(existe(fixture, 'form')).toBeFalse();
    expect(texto(fixture)).not.toContain('Dato interno');
    expect(texto(fixture)).not.toContain('Motivo:');
    expect(texto(fixture)).not.toContain('Observaciones:');
    expect(texto(fixture)).not.toContain('Historial de versiones');
    expect(port.listarCartas).not.toHaveBeenCalled();
    expect(existe(fixture, '[data-testid="carta-vigente"]')).toBeTrue();
  });

  it('solo la primera convocatoria es la de trabajo; las demás aparecen como sesiones anteriores', () => {
    const { fixture } = montar(
      of([
        convocatoria({ numeroConvocatoria: 'C-2026-02' }),
        convocatoria({ convocatoriaId: 'otra', numeroConvocatoria: 'C-2025-09', resultado: 'APROBADO_DEFINITIVO' }),
      ]),
      'PRESIDENTE',
    );
    expect(texto(fixture)).toContain('Convocatoria C-2026-02');
    expect(texto(fixture)).toContain('Sesiones anteriores del pleno');
    expect(texto(fixture)).toContain('Convocatoria C-2025-09');
  });

  it('SECRETARIA no ve formulario de resultado: ni selector ni botón de guardar resultado', () => {
    const { fixture } = montar(
      of([convocatoria({ fechaReunion: REUNION_PASADA, estadoResultado: 'CALCULADO', resultado: 'APROBADO_DEFINITIVO' })]),
      'SECRETARIA',
    );
    expect(existe(fixture, 'select')).toBeFalse();
    expect(texto(fixture)).not.toContain('Guardar resultado');
    expect(texto(fixture)).not.toContain('Registrar resultado del pleno');
  });

  it('SECRETARIA ve el aviso de inmutable y el resumen solo con conteos', () => {
    const { fixture } = montar(
      of([
        convocatoria({
          fechaReunion: REUNION_PASADA,
          estadoResultado: 'CALCULADO',
          resultado: 'APROBADO_CON_CONDICION',
          anexoEsperado: 'ANEXO_14',
          resumenDictamenes: RESUMEN,
        }),
      ]),
      'SECRETARIA',
    );
    expect(texto(fixture)).toContain(AVISO_INMUTABLE);
    expect(texto(fixture)).toContain('Resultado calculado: Aprobado con condición.');
    const resumen = (fixture.nativeElement.querySelector('[data-testid="resumen-dictamenes"]') as HTMLElement).textContent ?? '';
    expect(resumen).toContain('2 aprobados');
    expect(resumen).toContain('1 con condición');
    expect(resumen).toContain('0 no aprobados');
    expect(resumen).toContain('0 pendientes');
  });

  it('INVESTIGADOR sin carta vigente ve el texto de comité resolviendo y nunca el resumen ni el cálculo', () => {
    const { fixture } = montar(
      of([
        convocatoria({
          fechaReunion: REUNION_PASADA,
          estadoResultado: 'CALCULADO',
          resultado: null,
          resumenDictamenes: RESUMEN,
        }),
      ]),
      'INVESTIGADOR',
    );
    expect(texto(fixture)).toContain(TEXTO_RESOLVIENDO);
    expect(existe(fixture, '[data-testid="resumen-dictamenes"]')).toBeFalse();
    expect(texto(fixture)).not.toContain('2 aprobados');
    expect(texto(fixture)).not.toContain('Resultado calculado');
    expect(texto(fixture)).not.toContain(AVISO_INMUTABLE);
  });

  it('INVESTIGADOR con RESUELTO_LEGACY sin carta ve el texto de protocolo ya resuelto, no el de comité resolviendo', () => {
    const { fixture } = montar(
      of([convocatoria({ fechaReunion: REUNION_PASADA, estadoResultado: 'RESUELTO_LEGACY', resultado: null })]),
      'INVESTIGADOR',
    );
    expect(texto(fixture)).toContain(TEXTO_LEGACY_INVESTIGADOR);
    expect(texto(fixture)).not.toContain(TEXTO_RESOLVIENDO);
  });

  it('INVESTIGADOR con carta vigente ve el resultado congelado y no el resumen', () => {
    const { fixture } = montar(
      of([
        convocatoria({
          fechaReunion: REUNION_PASADA,
          estadoResultado: 'CONGELADO',
          resultado: 'NO_APROBADO',
          cartaVigente: { numeroVersion: 1, anexoCodigo: 'ANEXO_13', subidoEn: '2026-11-21T10:00:00.000Z', claveArchivo: 'k' },
        }),
      ]),
      'INVESTIGADOR',
    );
    expect(texto(fixture)).toContain('Resultado: No aprobado.');
    expect(texto(fixture)).not.toContain(TEXTO_RESOLVIENDO);
    expect(existe(fixture, '[data-testid="resumen-dictamenes"]')).toBeFalse();
  });

  it('SECRETARIA con puedeSubirCarta false no ve el botón de subir y ve el mensaje genérico', () => {
    const { fixture } = montar(
      of([convocatoria({ fechaReunion: REUNION_PASADA, puedeSubirCarta: false, estadoResultado: 'RESUELTO_LEGACY' })]),
      'SECRETARIA',
    );
    expect(existe(fixture, '[data-testid="input-archivo"]')).toBeFalse();
    expect(texto(fixture)).not.toContain('Subir carta');
    expect(existe(fixture, '[data-testid="sin-subida"]')).toBeTrue();
    expect(texto(fixture)).toContain(TEXTO_NO_SUBIDA);
  });

  it('reunión futura: muestra que aún no se realizó y no repite el mensaje genérico', () => {
    const { fixture } = montar(
      of([convocatoria({ fechaReunion: REUNION_FUTURA, puedeSubirCarta: false, estadoResultado: 'PENDIENTE' })]),
      'SECRETARIA',
    );
    expect(texto(fixture)).toContain(TEXTO_REUNION_FUTURA);
    expect(texto(fixture)).toContain(TEXTO_PENDIENTE);
    expect(existe(fixture, '[data-testid="sin-subida"]')).toBeFalse();
  });

  it('CONGELADO en otra convocatoria: muestra «Resuelto en la convocatoria» con su número', () => {
    const { fixture } = montar(
      of([
        convocatoria({
          fechaReunion: REUNION_PASADA,
          estadoResultado: 'CONGELADO',
          resultado: 'APROBADO_DEFINITIVO',
          resueltoEnConvocatoria: 'C-2025-09',
        }),
      ]),
      'PRESIDENTE',
    );
    expect(texto(fixture)).toContain('Resuelto en la convocatoria C-2025-09.');
  });

  it('RESUELTO_LEGACY muestra el texto del flujo anterior', () => {
    const { fixture } = montar(
      of([convocatoria({ fechaReunion: REUNION_PASADA, estadoResultado: 'RESUELTO_LEGACY' })]),
      'PRESIDENTE',
    );
    expect(texto(fixture)).toContain(TEXTO_LEGACY);
  });
});

/** La etapa con el adaptador y el ErrorInterceptor reales: solo se simula la red (F-1). */
describe('ResolutionStagePage con el ErrorInterceptor real', () => {
  const CONTEXTO = '/api/resolutions/protocol/7/contexto';
  const CARTAS = `/api/resolutions/convocatorias/${CONV}/protocolos/${CP}/cartas`;

  let http: HttpTestingController;

  function montarConRed(): ComponentFixture<ResolutionStagePage> {
    TestBed.configureTestingModule({
      imports: [ResolutionStagePage],
      providers: [
        provideHttpClient(withInterceptorsFromDi()),
        provideHttpClientTesting(),
        proveedoresErrorInterceptor(
          // `events`: ConfirmationService cierra la confirmación al navegar (F00 T14d).
          jasmine.createSpyObj<Router>('Router', ['navigate', 'navigateByUrl'], { events: new Subject() }),
        ),
        { provide: IResolucionContextoPort, useClass: ResolucionContextoAdapter },
        { provide: ActiveRoleFacade, useValue: { activeRole: signal<RoleCode | null>('SECRETARIA').asReadonly() } },
        {
          provide: ActivatedRoute,
          useValue: { parent: { paramMap: of(convertToParamMap({ id: '7' })) }, paramMap: of(convertToParamMap({})) },
        },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(ResolutionStagePage);
    fixture.detectChanges();
    return fixture;
  }

  const alerta = (fixture: ComponentFixture<ResolutionStagePage>) =>
    (fixture.nativeElement as HTMLElement).querySelector('[role="alert"]')?.textContent ?? '';

  afterEach(() => http.verify());

  it('un 404 del backend en la carga se muestra tal cual', () => {
    const fixture = montarConRed();
    http
      .expectOne(CONTEXTO)
      .flush(cuerpoErrorBackend(404, 'Protocolo no encontrado.'), { status: 404, statusText: 'Not Found' });
    fixture.detectChanges();
    expect(alerta(fixture)).toContain('Protocolo no encontrado.');
  });

  it('un 409 al pedir la URL de subida se muestra tal cual', () => {
    const fixture = montarConRed();
    http.expectOne(CONTEXTO).flush({
      data: [convocatoria({ puedeSubirCarta: true, anexoEsperado: 'ANEXO_13', resultado: 'APROBADO_DEFINITIVO' })],
    });
    http.expectOne(CARTAS).flush({ data: [] });
    fixture.detectChanges();

    const pagina = fixture.componentInstance;
    elegirArchivo(fixture);
    pagina.subirCarta(pagina.actual()!);
    TestBed.inject(ConfirmationService).accept();
    http
      .expectOne(`${CARTAS}/upload-url`)
      .flush(cuerpoErrorBackend(409, 'La convocatoria fue cancelada.'), { status: 409, statusText: 'Conflict' });
    // Ante un 409 la etapa vuelve a leer el contexto y el historial.
    http.expectOne(CONTEXTO).flush({
      data: [convocatoria({ puedeSubirCarta: true, anexoEsperado: 'ANEXO_13', resultado: 'APROBADO_DEFINITIVO' })],
    });
    http.expectOne(CARTAS).flush({ data: [] });
    fixture.detectChanges();

    expect(alerta(fixture)).toContain('La convocatoria fue cancelada.');
  });
});

describe('ResolutionStagePage solicitudes de la carta «aprobado con condición» (F-1)', () => {
  type Fixture = ComponentFixture<ResolutionStagePage>;
  const OTRA_CP = '33333333-3333-4333-8333-333333333333';

  const condicion = (overrides: Partial<ConvocatoriaContexto> = {}) =>
    convocatoria({
      fechaReunion: REUNION_PASADA,
      puedeSubirCarta: true,
      estadoResultado: 'CALCULADO',
      resultado: 'APROBADO_CON_CONDICION',
      anexoEsperado: 'ANEXO_15',
      ...overrides,
    });
  const carta = {
    numeroVersion: 1,
    anexoCodigo: 'ANEXO_13' as const,
    subidoEn: '2026-11-21T10:00:00.000Z',
    claveArchivo: 'k',
  };
  /** Error con la forma que entrega el ErrorInterceptor. */
  const errorApi = (status: number, message: string) =>
    throwError(() => Object.assign(new Error(message), { status }));

  const buscar = <T extends Element = HTMLElement>(fixture: Fixture, selector: string) =>
    (fixture.nativeElement as HTMLElement).querySelector(selector) as T | null;
  const casilla = (fixture: Fixture, grupo: 'CORREGIR' | 'AGREGAR') =>
    buscar<HTMLInputElement>(fixture, `[data-grupo="${grupo}"] input[value="11"]`)!;
  /** La confirmación vive en el servicio, no en la plantilla (F00 T14d). */
  const dialogo = (_fixture: Fixture) => confirmacionAbierta();
  const alerta = (fixture: Fixture) => buscar(fixture, 'article > [role="alert"]')?.textContent ?? '';

  function pulsar(fixture: Fixture, selector: string): void {
    buscar(fixture, selector)!.click();
    fixture.detectChanges();
  }
  const enviar = (fixture: Fixture) => pulsar(fixture, 'form button[type="submit"]');
  const confirmar = (fixture: Fixture) => aceptar(fixture);
  function marcarAmbas(fixture: Fixture): void {
    casilla(fixture, 'CORREGIR').click();
    fixture.detectChanges();
    casilla(fixture, 'AGREGAR').click();
    fixture.detectChanges();
  }
  /** El contexto del protocolo 7 y el de cualquier otro difieren en la convocatoria-protocolo. */
  const contextoPorProtocolo = (port: jasmine.SpyObj<IResolucionContextoPort>) =>
    port.obtenerContexto.and.callFake((id: string) =>
      of([condicion(id === '7' ? {} : { convocatoriaProtocoloId: OTRA_CP })]),
    );

  it('pide las opciones y muestra los dos grupos', () => {
    const { fixture, port } = montar(of([condicion()]), 'SECRETARIA');
    expect(port.obtenerOpcionesSolicitud).toHaveBeenCalledOnceWith(CONV, CP);
    expect(buscar(fixture, '[data-grupo="CORREGIR"]')!.textContent).toContain('Protocolo de investigación');
    expect(buscar(fixture, '[data-grupo="AGREGAR"]')!.textContent).toContain('Carta de interés');
  });

  it('sin solicitudes marcadas avisa, no abre la confirmación y no llama a nada', () => {
    const { fixture, port } = montar(of([condicion()]), 'SECRETARIA');
    elegirArchivo(fixture);
    enviar(fixture);
    expect(alerta(fixture)).toContain(MENSAJE_SOLICITUDES_MINIMAS);
    expect(dialogo(fixture)).toBeNull();
    expect(port.solicitarSubida).not.toHaveBeenCalled();
  });

  it('confirma con el resumen de lo elegido antes de subir y registra cada id en su clave', () => {
    const { fixture, port } = montar(of([condicion()]), 'SECRETARIA');
    elegirArchivo(fixture);
    marcarAmbas(fixture);
    enviar(fixture);

    expect(dialogo(fixture)).toEqual(
      jasmine.objectContaining({
        kind: 'decision',
        heading: 'Registrar la carta firmada',
        consequence: TEXTO_CONFIRMACION,
        confirmLabel: 'Registrar carta',
        summary: [
          { label: 'Anexo', value: 'ANEXO_15' },
          { label: 'Archivo', value: 'carta.pdf' },
          { label: 'Corregir', value: ['Protocolo de investigación'] },
          { label: 'Agregar', value: ['Carta de interés'] },
        ],
      }),
    );
    expect(port.solicitarSubida).not.toHaveBeenCalled();

    confirmar(fixture);

    expect(port.registrarCarta).toHaveBeenCalledOnceWith(CONV, CP, {
      claveArchivo: 'cartas/7/v1/x.pdf',
      solicitudes: [
        { tipo: 'CORREGIR', requisitoId: 11 },
        { tipo: 'AGREGAR', tipoDocumentoId: 11 },
      ],
    });
    expect(dialogo(fixture)).toBeNull();
    expect(texto(fixture)).toContain('La carta se registró correctamente.');
    expect(fixture.componentInstance.seleccion()).toEqual([]);
  });

  it('el resumen solo lista lo marcado', () => {
    const { fixture } = montar(of([condicion()]), 'SECRETARIA');
    elegirArchivo(fixture);
    casilla(fixture, 'AGREGAR').click();
    fixture.detectChanges();
    enviar(fixture);
    expect(dialogo(fixture)?.summary).toEqual([
      { label: 'Anexo', value: 'ANEXO_15' },
      { label: 'Archivo', value: 'carta.pdf' },
      { label: 'Agregar', value: ['Carta de interés'] },
    ]);
    TestBed.inject(ConfirmationService).cancel();
  });

  it('cancelar la confirmación no sube nada y conserva la selección', () => {
    const { fixture, port } = montar(of([condicion()]), 'SECRETARIA');
    elegirArchivo(fixture);
    marcarAmbas(fixture);
    enviar(fixture);
    TestBed.inject(ConfirmationService).cancel();
    fixture.detectChanges();
    expect(dialogo(fixture)).toBeNull();
    expect(port.solicitarSubida).not.toHaveBeenCalled();
    expect(casilla(fixture, 'CORREGIR').checked).toBeTrue();

    enviar(fixture);
    expect(dialogo(fixture)).not.toBeNull();
    TestBed.inject(ConfirmationService).cancel();
  });

  it('APROBADO_DEFINITIVO: sin casillas ni solicitudes, confirma (9b) y envía projectDurationMonths', () => {
    const { fixture, port } = montar(
      of([condicion({ resultado: 'APROBADO_DEFINITIVO', anexoEsperado: 'ANEXO_13' })]),
      'SECRETARIA',
    );
    expect(buscar(fixture, '[data-testid="solicitudes"]')).toBeNull();
    expect(port.obtenerOpcionesSolicitud).not.toHaveBeenCalled();
    elegirArchivo(fixture);
    const inputDuracion = (fixture.nativeElement as HTMLElement).querySelector(
      '[data-testid="input-duracion-meses"]',
    ) as HTMLInputElement;
    inputDuracion.value = '12';
    inputDuracion.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    enviar(fixture);
    expect(dialogo(fixture)).toEqual(
      jasmine.objectContaining({
        kind: 'decision',
        heading: 'Registrar la carta firmada',
        consequence: TEXTO_CONFIRMACION_PRIMERA_CARTA,
        confirmLabel: 'Registrar carta',
        summary: [
          { label: 'Resultado', value: 'Aprobado definitivo' },
          { label: 'Anexo', value: 'ANEXO_13' },
          { label: 'Archivo', value: 'carta.pdf' },
        ],
      }),
    );
    expect(port.solicitarSubida).not.toHaveBeenCalled();
    confirmar(fixture);
    expect(dialogo(fixture)).toBeNull();
    expect(port.registrarCarta).toHaveBeenCalledOnceWith(CONV, CP, {
      claveArchivo: 'cartas/7/v1/x.pdf',
      projectDurationMonths: 12,
    });
  });

  it('NO_APROBADO: sin casillas ni opciones, confirma (9b) y no envía la clave solicitudes', () => {
    const { fixture, port } = montar(
      of([condicion({ resultado: 'NO_APROBADO', anexoEsperado: 'ANEXO_13' })]),
      'SECRETARIA',
    );
    expect(buscar(fixture, '[data-testid="solicitudes"]')).toBeNull();
    expect(port.obtenerOpcionesSolicitud).not.toHaveBeenCalled();
    elegirArchivo(fixture);
    enviar(fixture);
    expect(dialogo(fixture)?.consequence).toBe(TEXTO_CONFIRMACION_PRIMERA_CARTA);
    confirmar(fixture);
    expect(dialogo(fixture)).toBeNull();
    expect(port.registrarCarta).toHaveBeenCalledOnceWith(CONV, CP, { claveArchivo: 'cartas/7/v1/x.pdf' });
  });

  it('reemplazo con «aprobado con condición»: aviso, sin formulario y sin pedir opciones', () => {
    const { fixture, port } = montar(
      of([condicion({ estadoResultado: 'CONGELADO', cartaVigente: { ...carta, anexoCodigo: 'ANEXO_15' } })]),
      'SECRETARIA',
    );
    expect(buscar(fixture, '[data-testid="reemplazo-no-disponible"]')!.textContent).toContain(
      TEXTO_REEMPLAZO_NO_DISPONIBLE,
    );
    expect(TEXTO_REEMPLAZO_NO_DISPONIBLE).toBe('El reemplazo de esta carta aún no está disponible.');
    expect(buscar(fixture, 'form')).toBeNull();
    expect(port.obtenerOpcionesSolicitud).not.toHaveBeenCalled();
    expect(buscar(fixture, '[data-testid="carta-vigente"]')).not.toBeNull();
  });

  it('reemplazo con otro resultado: el formulario sigue disponible', () => {
    const { fixture } = montar(
      of([condicion({ resultado: 'NO_APROBADO', anexoEsperado: 'ANEXO_16', cartaVigente: carta })]),
      'SECRETARIA',
    );
    expect(buscar(fixture, 'form')).not.toBeNull();
    expect(buscar(fixture, '[data-testid="reemplazo-no-disponible"]')).toBeNull();
  });

  it('reemplazo con otro resultado: confirma «Reemplazar la carta firmada» (9c) con el motivo, sin subir antes', () => {
    const { fixture, port } = montar(
      of([condicion({ resultado: 'NO_APROBADO', anexoEsperado: 'ANEXO_16', cartaVigente: carta })]),
      'SECRETARIA',
    );
    elegirArchivo(fixture);
    fixture.componentInstance.motivoReemplazo.setValue('  Firma nueva  ');
    enviar(fixture);

    expect(dialogo(fixture)).toEqual(
      jasmine.objectContaining({
        kind: 'decision',
        heading: 'Reemplazar la carta firmada',
        consequence: TEXTO_CONFIRMACION_REEMPLAZO,
        confirmLabel: 'Reemplazar carta',
        summary: [
          { label: 'Resultado', value: 'No aprobado' },
          { label: 'Anexo', value: 'ANEXO_16' },
          { label: 'Archivo', value: 'carta.pdf' },
          { label: 'Motivo del reemplazo', value: 'Firma nueva' },
        ],
      }),
    );
    expect(port.solicitarSubida).not.toHaveBeenCalled();

    TestBed.inject(ConfirmationService).cancel();
    fixture.detectChanges();
    expect(port.solicitarSubida).not.toHaveBeenCalled();
    expect(fixture.componentInstance.motivoReemplazo.value).toBe('  Firma nueva  ');
  });

  it('reemplazo sin motivo: avisa sin abrir la confirmación', () => {
    const { fixture, port } = montar(
      of([condicion({ resultado: 'NO_APROBADO', anexoEsperado: 'ANEXO_16', cartaVigente: carta })]),
      'SECRETARIA',
    );
    elegirArchivo(fixture);
    fixture.componentInstance.motivoReemplazo.setValue('   ');
    enviar(fixture);

    expect(dialogo(fixture)).toBeNull();
    expect(alerta(fixture)).toContain(MENSAJE_MOTIVO_REEMPLAZO);
    expect(port.solicitarSubida).not.toHaveBeenCalled();
  });

  it('PRESIDENTE no ve casillas ni el aviso de reemplazo y no pide opciones', () => {
    const { fixture, port } = montar(of([condicion({ cartaVigente: carta })]), 'PRESIDENTE');
    expect(buscar(fixture, '[data-testid="reemplazo-no-disponible"]')).toBeNull();
    expect(buscar(fixture, '[data-testid="solicitudes"]')).toBeNull();
    expect(port.obtenerOpcionesSolicitud).not.toHaveBeenCalled();
  });

  it('fallo del registro (409): conserva todo, recarga sin desmontar y el reintento repite los tres pasos', () => {
    const recarga$ = new Subject<ConvocatoriaContexto[]>();
    const { fixture, port } = montar(of([]), 'SECRETARIA', {
      preparar: (p) => {
        p.obtenerContexto.and.returnValues(of([condicion()]), recarga$, of([condicion()]));
        p.registrarCarta.and.returnValues(errorApi(409, 'La convocatoria fue cancelada.'), of(undefined));
      },
    });
    elegirArchivo(fixture);
    marcarAmbas(fixture);
    const formulario = buscar(fixture, 'form');
    const campo = buscar<HTMLInputElement>(fixture, '[data-testid="input-archivo"]')!;
    enviar(fixture);
    confirmar(fixture);

    expect(alerta(fixture)).toContain(
      'El archivo se subió, pero la carta no se registró: La convocatoria fue cancelada.',
    );
    expect(port.obtenerContexto).toHaveBeenCalledTimes(2);
    // Con la recarga en curso y al terminar, el formulario es el mismo nodo del DOM.
    expect(buscar(fixture, 'form')).toBe(formulario);
    recarga$.next([condicion()]);
    fixture.detectChanges();
    expect(buscar(fixture, 'form')).toBe(formulario);
    expect(campo.files?.length).toBe(1);
    expect(casilla(fixture, 'CORREGIR').checked).toBeTrue();
    expect(casilla(fixture, 'AGREGAR').checked).toBeTrue();
    expect(alerta(fixture)).toContain('La convocatoria fue cancelada.');
    expect(port.obtenerOpcionesSolicitud).toHaveBeenCalledTimes(1);

    enviar(fixture);
    confirmar(fixture);
    expect(port.solicitarSubida).toHaveBeenCalledTimes(2);
    expect(port.subirArchivo).toHaveBeenCalledTimes(2);
    expect(port.registrarCarta).toHaveBeenCalledTimes(2);
    expect(texto(fixture)).toContain('La carta se registró correctamente.');
  });

  for (const status of [0, 500]) {
    it(`fallo del registro (${status}): recarga el contexto y conserva el motivo del reemplazo`, () => {
      const vigente = condicion({ resultado: 'NO_APROBADO', anexoEsperado: 'ANEXO_16', cartaVigente: carta });
      const { fixture, port } = montar(of([vigente]), 'SECRETARIA', {
        preparar: (p) => p.registrarCarta.and.returnValue(errorApi(status, 'texto interno')),
      });
      elegirArchivo(fixture);
      fixture.componentInstance.motivoReemplazo.setValue('Firma nueva');
      enviar(fixture);
      confirmar(fixture);
      expect(alerta(fixture)).toContain(MENSAJE_REGISTRO_SIN_CONFIRMAR);
      expect(alerta(fixture)).not.toContain('no se registró:');
      expect(alerta(fixture)).not.toContain('texto interno');
      expect(port.obtenerContexto).toHaveBeenCalledTimes(2);
      expect(buscar<HTMLTextAreaElement>(fixture, 'textarea')!.value).toBe('Firma nueva');
    });
  }

  it('fallo del registro (400): muestra el mensaje y no recarga', () => {
    const { fixture, port } = montar(of([condicion({ resultado: 'NO_APROBADO' })]), 'SECRETARIA', {
      preparar: (p) => p.registrarCarta.and.returnValue(errorApi(400, 'El archivo debe ser un PDF.')),
    });
    elegirArchivo(fixture);
    enviar(fixture);
    confirmar(fixture);
    expect(alerta(fixture)).toContain('El archivo debe ser un PDF.');
    expect(port.obtenerContexto).toHaveBeenCalledTimes(1);
  });

  it('si la recarga falla conserva el formulario y el aviso del fallo original', () => {
    const { fixture } = montar(of([]), 'SECRETARIA', {
      preparar: (p) => {
        p.obtenerContexto.and.returnValues(of([condicion({ resultado: 'NO_APROBADO' })]), errorApi(0, 'x'));
        p.registrarCarta.and.returnValue(errorApi(409, 'La convocatoria fue cancelada.'));
      },
    });
    elegirArchivo(fixture);
    enviar(fixture);
    confirmar(fixture);
    expect(buscar(fixture, 'form')).not.toBeNull();
    expect(alerta(fixture)).toContain('La convocatoria fue cancelada.');
  });

  it('fallo del PUT: mensaje de subida, no dice que el archivo se subió y no registra', () => {
    const { fixture, port } = montar(of([condicion()]), 'SECRETARIA', {
      preparar: (p) => p.subirArchivo.and.returnValue(throwError(() => new HttpErrorResponse({ status: 403 }))),
    });
    elegirArchivo(fixture);
    marcarAmbas(fixture);
    enviar(fixture);
    confirmar(fixture);
    expect(alerta(fixture)).toContain(MENSAJE_SUBIDA_ARCHIVO);
    expect(alerta(fixture)).not.toContain('El archivo se subió');
    expect(alerta(fixture)).not.toContain('permiso');
    expect(port.registrarCarta).not.toHaveBeenCalled();
    expect(casilla(fixture, 'CORREGIR').checked).toBeTrue();
  });

  it('error al cargar las opciones: mensaje y «Reintentar» vuelve a pedirlas', () => {
    const { fixture, port } = montar(of([condicion()]), 'SECRETARIA', {
      preparar: (p) =>
        p.obtenerOpcionesSolicitud.and.returnValues(
          errorApi(404, 'No se encontró el protocolo en esta convocatoria.'),
          of(OPCIONES),
        ),
    });
    const mensaje = buscar(fixture, '[data-testid="solicitudes"] [role="alert"]')!.textContent ?? '';
    expect(mensaje).toContain(TEXTO_ERROR_OPCIONES);
    expect(mensaje).toContain('No se encontró el protocolo en esta convocatoria.');
    pulsar(fixture, '[data-testid="reintentar-opciones"]');
    expect(port.obtenerOpcionesSolicitud).toHaveBeenCalledTimes(2);
    expect(buscar(fixture, '[data-grupo="CORREGIR"]')).not.toBeNull();
  });

  it('al cambiar de protocolo limpia selección, archivo, motivo y aviso y pide las opciones nuevas', () => {
    const parametros$ = new BehaviorSubject(convertToParamMap({ id: '7' }));
    const { fixture, port } = montar(of([]), 'SECRETARIA', { parametros$, preparar: contextoPorProtocolo });
    elegirArchivo(fixture);
    marcarAmbas(fixture);
    fixture.componentInstance.motivoReemplazo.setValue('algo');
    fixture.componentInstance.aviso.set({ tipo: 'error', texto: 'aviso del protocolo 7' });

    parametros$.next(convertToParamMap({ id: '8' }));
    fixture.detectChanges();

    expect(port.obtenerOpcionesSolicitud.calls.mostRecent().args).toEqual([CONV, OTRA_CP]);
    expect(casilla(fixture, 'CORREGIR').checked).toBeFalse();
    expect(casilla(fixture, 'AGREGAR').checked).toBeFalse();
    expect(fixture.componentInstance.motivoReemplazo.value).toBe('');
    expect(texto(fixture)).not.toContain('aviso del protocolo 7');

    marcarAmbas(fixture);
    enviar(fixture);
    expect(alerta(fixture)).toContain('Seleccione un archivo PDF.');
    expect(dialogo(fixture)).toBeNull();
  });

  it('una respuesta de opciones que llega tarde, de otro protocolo, se ignora', () => {
    const lentas$ = new Subject<OpcionesSolicitud>();
    const parametros$ = new BehaviorSubject(convertToParamMap({ id: '7' }));
    const { fixture } = montar(of([]), 'SECRETARIA', {
      parametros$,
      preparar: (p) => {
        contextoPorProtocolo(p);
        p.obtenerOpcionesSolicitud.and.returnValues(lentas$, of(OPCIONES));
      },
    });
    parametros$.next(convertToParamMap({ id: '8' }));
    lentas$.next({ corregir: [{ id: 99, codigo: '', nombre: 'Documento de otro protocolo' }], agregar: [] });
    fixture.detectChanges();
    expect(texto(fixture)).not.toContain('Documento de otro protocolo');
    expect(texto(fixture)).toContain('Protocolo de investigación');
  });
});

// TSK-016-SG03c — duración del proyecto y frecuencia manual opcional
describe('ResolutionStagePage duración del proyecto y frecuencia manual (TSK-016-SG03c)', () => {
  it('SG01b-P-01: APROBADO_DEFINITIVO muestra el bloque con input de duración y casilla desmarcada', () => {
    const { fixture } = montar(
      of([convocatoria({ puedeSubirCarta: true, resultado: 'APROBADO_DEFINITIVO', anexoEsperado: 'ANEXO_13' })]),
      'SECRETARIA',
    );
    expect(existe(fixture, '[data-testid="bloque-periodicidad"]')).toBeTrue();
    expect(existe(fixture, '[data-testid="input-duracion-meses"]')).toBeTrue();
    expect(existe(fixture, '[data-testid="check-frecuencia-manual"]')).toBeTrue();
    expect(existe(fixture, '[data-testid="input-frecuencia-dias"]')).toBeFalse();
    expect(existe(fixture, '[data-testid="vigencia-fija"]')).toBeTrue();
    expect(texto(fixture)).toContain('1 año calendario');
  });

  for (const resultado of ['APROBADO_CON_CONDICION', 'NO_APROBADO', null] as const) {
    it(`SG01b-P-02: resultado distinto de APROBADO_DEFINITIVO NO muestra el bloque (${String(resultado)})`, () => {
      const { fixture } = montar(
        of([
          convocatoria({
            puedeSubirCarta: true,
            resultado,
            anexoEsperado: 'ANEXO_13',
          }),
        ]),
        'SECRETARIA',
      );
      expect(existe(fixture, '[data-testid="bloque-periodicidad"]'))
        .withContext(`resultado=${String(resultado)}`)
        .toBeFalse();
    });
  }

  it('SG01b-P-03: validación de rango de duración (3 y 120 válidos; 2 y 121 inválidos) y botón deshabilitado', () => {
    const { fixture } = montar(
      of([convocatoria({ puedeSubirCarta: true, resultado: 'APROBADO_DEFINITIVO', anexoEsperado: 'ANEXO_13' })]),
      'SECRETARIA',
    );
    const boton = (fixture.nativeElement as HTMLElement).querySelector('button[type="submit"]') as HTMLButtonElement;
    const input = (fixture.nativeElement as HTMLElement).querySelector('[data-testid="input-duracion-meses"]') as HTMLInputElement;

    expect(existe(fixture, '[data-testid="aviso-periodicidad"]')).toBeTrue();
    expect(texto(fixture)).toContain(AVISO_DURACION_REQUERIDA);
    expect(boton.disabled).toBeTrue();

    for (const invalido of ['2', '121']) {
      input.value = invalido;
      input.dispatchEvent(new Event('input'));
      fixture.detectChanges();
      expect(existe(fixture, '[data-testid="error-duracion"]')).toBeTrue();
      expect(boton.disabled).toBeTrue();
    }

    for (const valido of ['3', '120']) {
      input.value = valido;
      input.dispatchEvent(new Event('input'));
      fixture.detectChanges();
      expect(existe(fixture, '[data-testid="error-duracion"]')).toBeFalse();
      expect(existe(fixture, '[data-testid="aviso-periodicidad"]')).toBeFalse();
      expect(boton.disabled).toBeFalse();
    }
  });

  it('SG03c-P-04: la casilla muestra/oculta el input de frecuencia y deshabilita el botón si es inválida', () => {
    const { fixture, port } = montar(
      of([convocatoria({ puedeSubirCarta: true, resultado: 'APROBADO_DEFINITIVO', anexoEsperado: 'ANEXO_13' })]),
      'SECRETARIA',
    );
    elegirArchivo(fixture);
    const inputDur = (fixture.nativeElement as HTMLElement).querySelector('[data-testid="input-duracion-meses"]') as HTMLInputElement;
    inputDur.value = '6';
    inputDur.dispatchEvent(new Event('input'));

    const check = (fixture.nativeElement as HTMLElement).querySelector('[data-testid="check-frecuencia-manual"]') as HTMLInputElement;
    const boton = (fixture.nativeElement as HTMLElement).querySelector('button[type="submit"]') as HTMLButtonElement;

    check.checked = true;
    check.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    expect(existe(fixture, '[data-testid="input-frecuencia-dias"]')).toBeTrue();
    expect(boton.disabled).toBeTrue();

    const inputFrec = (fixture.nativeElement as HTMLElement).querySelector('[data-testid="input-frecuencia-dias"]') as HTMLInputElement;
    inputFrec.value = '30';
    inputFrec.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(boton.disabled).toBeFalse();

    (fixture.nativeElement as HTMLElement).querySelector('form')!.dispatchEvent(new Event('submit'));
    fixture.detectChanges();
    aceptar(fixture);
    expect(port.registrarCarta).toHaveBeenCalledOnceWith(CONV, CP, {
      claveArchivo: 'cartas/7/v1/x.pdf',
      projectDurationMonths: 6,
      followUpPeriodDays: 30,
    });
  });
});
