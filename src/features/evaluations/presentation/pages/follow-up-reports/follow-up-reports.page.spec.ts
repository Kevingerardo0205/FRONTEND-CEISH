import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Observable, Subject, of, throwError } from 'rxjs';
import { IRevisionInformePort } from '../../../domain/revision-informe.port';
import { AsignacionInformeSeguimiento } from '../../../domain/asignacion-informe.entity';
import { MENSAJE_OBSERVACIONES_OBLIGATORIAS } from '../../../domain/revision-informe.vo';
import { ObtenerAsignacionesInformeUseCase } from '../../../application/obtener-asignaciones-informe.use-case';
import { EntregarRevisionInformeUseCase } from '../../../application/entregar-revision-informe.use-case';
import { DescargarArchivoInformeUseCase } from '../../../application/descargar-archivo-informe.use-case';
import { ASIGNACION_ENTREGADA, ASIGNACION_PENDIENTE } from '../../../testing/asignacion-informe.fixtures';
import { FollowUpReportsPage } from './follow-up-reports.page';
import { ConfirmationService } from '@shared/ui/confirmation/confirmation.service';

describe('FollowUpReportsPage (F12)', () => {
  let fixture: ComponentFixture<FollowUpReportsPage>;
  let el: HTMLElement;
  let port: jasmine.SpyObj<IRevisionInformePort>;

  function configurar(listar: () => Observable<AsignacionInformeSeguimiento[]>): void {
    port = jasmine.createSpyObj<IRevisionInformePort>('IRevisionInformePort', [
      'listarAsignaciones',
      'solicitarSubida',
      'subirArchivo',
      'entregarRevision',
      'urlDescarga',
    ]);
    port.listarAsignaciones.and.callFake(listar);
    port.solicitarSubida.and.returnValue(
      of({ uploadUrl: 'https://s3.example.com/put', claveArchivo: 'protocols/42/follow-up/7/reviews/11.pdf' }),
    );
    port.subirArchivo.and.returnValue(of({ progress: 100, success: true }));
    port.entregarRevision.and.returnValue(of(undefined));
    port.urlDescarga.and.returnValue(of({ downloadUrl: 'https://s3.example.com/get' }));

    TestBed.configureTestingModule({
      imports: [FollowUpReportsPage],
      providers: [
        provideRouter([]),
        { provide: IRevisionInformePort, useValue: port },
        ObtenerAsignacionesInformeUseCase,
        EntregarRevisionInformeUseCase,
        DescargarArchivoInformeUseCase,
      ],
    });
    fixture = TestBed.createComponent(FollowUpReportsPage);
    el = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  }

  function tarjeta(id: number): HTMLElement {
    return el.querySelector(`[data-asignacion="${id}"]`) as HTMLElement;
  }

  function elegirArchivo(card: HTMLElement, archivo: File): void {
    const input = card.querySelector('input[type="file"]') as HTMLInputElement;
    const dt = new DataTransfer();
    dt.items.add(archivo);
    input.files = dt.files;
    input.dispatchEvent(new Event('change'));
  }

  function elegirRecomendacion(card: HTMLElement, valor: string): void {
    const radio = card.querySelector(`input[type="radio"][value="${valor}"]`) as HTMLInputElement;
    radio.checked = true;
    radio.dispatchEvent(new Event('change'));
  }

  function escribirObservaciones(card: HTMLElement, texto: string): void {
    const ta = card.querySelector('textarea') as HTMLTextAreaElement;
    ta.value = texto;
    ta.dispatchEvent(new Event('input'));
  }

  /** Envía el formulario y, si se abrió la confirmación, confirma (F00 T14d, spec-ui §11 D17 fila 14). */
  function enviar(card: HTMLElement): void {
    (card.querySelector('form') as HTMLFormElement).dispatchEvent(new Event('submit'));
    TestBed.inject(ConfirmationService).accept();
    fixture.detectChanges();
  }

  const pdf = () => new File(['%PDF-1.4'], 'anexo19.pdf', { type: 'application/pdf' });

  it('estado cargando mientras llega la bandeja', () => {
    configurar(() => new Subject<AsignacionInformeSeguimiento[]>());
    expect(el.textContent).toContain('Cargando los informes asignados…');
  });

  it('estado vacío sin asignaciones', () => {
    configurar(() => of([]));
    expect(el.textContent).toContain('No tiene informes de seguimiento asignados.');
  });

  it('estado de error (p. ej. respuesta sin rutaInformeInvestigador, D8) con Reintentar', () => {
    configurar(() => throwError(() => new Error('Respuesta fuera de contrato')));
    expect(el.textContent).toContain('No pudimos cargar los informes asignados.');
  });

  it('una tarjeta por asignación con tipo y número del hito, protocolo, convocatoria y estado', () => {
    configurar(() => of([ASIGNACION_PENDIENTE, ASIGNACION_ENTREGADA]));
    const pendiente = tarjeta(11);
    expect(pendiente.textContent).toContain('Informe de avance n.º 2');
    expect(pendiente.textContent).toContain('CEISH-2026-0042');
    expect(pendiente.textContent).toContain('Convocatoria CEISH-CONV-2026-010');
    expect(pendiente.textContent).toContain('Pendiente');
    expect(pendiente.textContent).toContain('Quedan 4 días');
    expect(tarjeta(12).textContent).toContain('Informe final n.º 1');
    expect(tarjeta(12).textContent).toContain('Entregada');
  });

  it('fila pendiente: muestra el formulario y no el Anexo 19', () => {
    configurar(() => of([ASIGNACION_PENDIENTE]));
    const card = tarjeta(11);
    expect(card.querySelector('[data-seccion="formulario"]')).not.toBeNull();
    expect(card.querySelector('[data-accion="descargar-anexo19"]')).toBeNull();
  });

  it('fila entregada: solo lectura, sin formulario, con fecha, recomendación y «Descargar mi Anexo 19» (D7)', () => {
    configurar(() => of([ASIGNACION_ENTREGADA]));
    const card = tarjeta(12);
    expect(card.querySelector('[data-seccion="formulario"]')).toBeNull();
    expect(card.querySelector('textarea')).toBeNull();
    const lectura = card.querySelector('[data-seccion="solo-lectura"]') as HTMLElement;
    expect(lectura.textContent).toContain('Revisión entregada el');
    expect(lectura.textContent).toContain('Observado');
    expect(card.querySelector('[data-accion="descargar-anexo19"]')?.textContent).toContain(
      'Descargar mi Anexo 19',
    );
  });

  it('fila entregada: fechaEntregaRevision en hora de Ecuador (F04-T03, D17)', () => {
    // El navegador de las pruebas corre en la zona del equipo (UTC-5, igual que Ecuador): además
    // del valor se comprueba que el instante se formatea con timeZone America/Guayaquil.
    const Original = Intl.DateTimeFormat;
    const enEcuador = new Set<string>();
    spyOn(Intl, 'DateTimeFormat').and.callFake(function (
      locales?: string | string[],
      options?: Intl.DateTimeFormatOptions,
    ) {
      const formato = new Original(locales, options);
      const partes = formato.formatToParts.bind(formato);
      formato.formatToParts = (fecha?: Date | number) => {
        if (options?.timeZone === 'America/Guayaquil' && fecha !== undefined) {
          enEcuador.add(new Date(fecha).toISOString());
        }
        return partes(fecha);
      };
      return formato;
    } as typeof Intl.DateTimeFormat);
    // 03:30 UTC del 17 = 22:30 del 16 en Ecuador
    configurar(() =>
      of([{ ...ASIGNACION_ENTREGADA, fechaEntregaRevision: '2026-12-17T03:30:00.000Z' }]),
    );
    const lectura = tarjeta(12).querySelector('[data-seccion="solo-lectura"]') as HTMLElement;
    expect(lectura.querySelector('p')?.textContent?.replace(/\s+/g, ' ').trim()).toBe(
      'Revisión entregada el 16/12/2026, 22:30',
    );
    expect(enEcuador.has('2026-12-17T03:30:00.000Z')).toBeTrue();
  });

  describe('descargas', () => {
    let pestana: { opener: unknown; location: { href: string }; close: jasmine.Spy };

    beforeEach(() => {
      pestana = { opener: {}, location: { href: '' }, close: jasmine.createSpy('close') };
      spyOn(window, 'open').and.returnValue(pestana as unknown as Window);
    });

    it('«Descargar informe del investigador» pide la URL con rutaInformeInvestigador (D4)', () => {
      configurar(() => of([ASIGNACION_PENDIENTE]));
      (tarjeta(11).querySelector('[data-accion="descargar-investigador"]') as HTMLButtonElement).click();
      expect(port.urlDescarga).toHaveBeenCalledOnceWith(ASIGNACION_PENDIENTE.rutaInformeInvestigador);
      expect(pestana.location.href).toBe('https://s3.example.com/get');
    });

    it('«Descargar mi Anexo 19» pide la URL con rutaInformePdf (D5)', () => {
      configurar(() => of([ASIGNACION_ENTREGADA]));
      (tarjeta(12).querySelector('[data-accion="descargar-anexo19"]') as HTMLButtonElement).click();
      expect(port.urlDescarga).toHaveBeenCalledOnceWith('protocols/42/follow-up/8/reviews/12.pdf');
    });

    it('un 404 en la descarga muestra «El archivo no está disponible.» con role="alert"', () => {
      configurar(() => of([ASIGNACION_PENDIENTE]));
      port.urlDescarga.and.returnValue(throwError(() => ({ status: 404, message: 'Archivo no encontrado.' })));
      (tarjeta(11).querySelector('[data-accion="descargar-investigador"]') as HTMLButtonElement).click();
      fixture.detectChanges();
      expect(tarjeta(11).querySelector('[role="alert"]')?.textContent).toContain(
        'El archivo no está disponible.',
      );
    });
  });

  it('OBSERVADO sin observaciones: muestra el error y no hace ninguna petición (D6)', () => {
    configurar(() => of([ASIGNACION_PENDIENTE]));
    const card = tarjeta(11);
    elegirRecomendacion(card, 'OBSERVADO');
    elegirArchivo(card, pdf());
    enviar(card);
    expect(tarjeta(11).querySelector('[role="alert"]')?.textContent).toContain(
      MENSAJE_OBSERVACIONES_OBLIGATORIAS,
    );
    expect(port.solicitarSubida).not.toHaveBeenCalled();
  });

  it('archivo que no es PDF: error y ninguna petición', () => {
    configurar(() => of([ASIGNACION_PENDIENTE]));
    const card = tarjeta(11);
    elegirRecomendacion(card, 'APROBADO');
    elegirArchivo(card, new File(['x'], 'anexo.docx', { type: 'application/msword' }));
    enviar(card);
    expect(tarjeta(11).querySelector('[role="alert"]')?.textContent).toContain(
      'Solo se aceptan archivos PDF',
    );
    expect(port.solicitarSubida).not.toHaveBeenCalled();
  });

  it('entrega completa: upload-url, PUT y submit con los datos del formulario; recarga la bandeja', () => {
    configurar(() => of([ASIGNACION_PENDIENTE]));
    const card = tarjeta(11);
    const archivo = pdf();
    elegirRecomendacion(card, 'CIERRE_DEFINITIVO');
    escribirObservaciones(card, 'No cumple el cronograma.');
    elegirArchivo(card, archivo);
    enviar(card);

    expect(port.solicitarSubida).toHaveBeenCalledOnceWith(11);
    expect(port.subirArchivo).toHaveBeenCalledOnceWith('https://s3.example.com/put', archivo);
    expect(port.entregarRevision).toHaveBeenCalledOnceWith(11, {
      claveArchivo: 'protocols/42/follow-up/7/reviews/11.pdf',
      recomendacion: 'CIERRE_DEFINITIVO',
      observaciones: 'No cumple el cronograma.',
    });
    expect(port.listarAsignaciones).toHaveBeenCalledTimes(2);
  });

  it('durante la entrega: barra de progreso y botón deshabilitado «Entregando…»', () => {
    configurar(() => of([ASIGNACION_PENDIENTE]));
    port.subirArchivo.and.returnValue(new Subject<{ progress: number; success: boolean }>());
    const card = tarjeta(11);
    elegirRecomendacion(card, 'APROBADO');
    elegirArchivo(card, pdf());
    enviar(card);
    expect(tarjeta(11).querySelector('[role="progressbar"]')).not.toBeNull();
    const boton = Array.from(tarjeta(11).querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Entregando…'),
    ) as HTMLButtonElement;
    expect(boton.disabled).toBeTrue();
  });

  it('error 409 del backend: role="alert" con el mensaje y el botón vuelve a habilitarse (D9)', () => {
    configurar(() => of([ASIGNACION_PENDIENTE]));
    port.solicitarSubida.and.returnValue(
      throwError(() => new Error('La revisión de este informe ya fue entregada.')),
    );
    const card = tarjeta(11);
    elegirRecomendacion(card, 'APROBADO');
    elegirArchivo(card, pdf());
    enviar(card);
    expect(tarjeta(11).querySelector('[role="alert"]')?.textContent).toContain(
      'La revisión de este informe ya fue entregada.',
    );
    const boton = tarjeta(11).querySelector('button[type="submit"]') as HTMLButtonElement;
    expect(boton.disabled).toBeFalse();
    expect(port.listarAsignaciones).toHaveBeenCalledTimes(1);
  });
  describe('confirmación de la entrega (F00 T14d, spec-ui §11 D17 fila 14)', () => {
    function pulsarEntregar(card: HTMLElement): void {
      (card.querySelector('form') as HTMLFormElement).dispatchEvent(new Event('submit'));
      fixture.detectChanges();
    }

    it('Entregar revisión abre la confirmación «envio» con código, informe y archivo, sin peticiones', () => {
      configurar(() => of([ASIGNACION_PENDIENTE]));
      const card = tarjeta(11);
      elegirRecomendacion(card, 'APROBADO');
      elegirArchivo(card, pdf());

      pulsarEntregar(card);

      expect(TestBed.inject(ConfirmationService).current()).toEqual(
        jasmine.objectContaining({
          kind: 'envio',
          heading: 'Entregar la revisión del informe',
          consequence:
            'La Secretaría recibirá su revisión (Anexo 19). Después de entregarla no podrá reemplazarla.',
          confirmLabel: 'Entregar revisión',
          summary: [
            { label: 'Código', value: ASIGNACION_PENDIENTE.codigoCeish },
            { label: 'Informe', value: jasmine.stringContaining(`n.º ${ASIGNACION_PENDIENTE.numeroSecuencia}`) },
            { label: 'Archivo', value: 'anexo19.pdf' },
          ],
        }),
      );
      expect(port.solicitarSubida).not.toHaveBeenCalled();
    });

    it('Cancelar no entrega y deja el formulario como estaba', () => {
      configurar(() => of([ASIGNACION_PENDIENTE]));
      const card = tarjeta(11);
      elegirRecomendacion(card, 'APROBADO');
      elegirArchivo(card, pdf());

      pulsarEntregar(card);
      TestBed.inject(ConfirmationService).cancel();
      fixture.detectChanges();

      expect(port.solicitarSubida).not.toHaveBeenCalled();
      expect(fixture.componentInstance.form(11).entregando).toBeFalse();
      expect(fixture.componentInstance.form(11).archivo?.name).toBe('anexo19.pdf');
    });

    it('una revisión incompleta muestra el error sin abrir la confirmación', () => {
      configurar(() => of([ASIGNACION_PENDIENTE]));
      const card = tarjeta(11);
      elegirArchivo(card, pdf());

      pulsarEntregar(card);

      expect(TestBed.inject(ConfirmationService).current()).toBeNull();
      expect(tarjeta(11).querySelector('[role="alert"]')?.textContent).toContain('Elija una recomendación.');
    });
  });
});
