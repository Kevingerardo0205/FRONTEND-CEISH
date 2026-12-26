import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { signal } from '@angular/core';
import { Observable, Subject, of, throwError } from 'rxjs';

import { ActiveRoleFacade } from '@features/shell/application/active-role.facade';
import { NotificationService } from '@infrastructure/services/notification.service';
import { ConfirmationService } from '@shared/ui/confirmation/confirmation.service';
import { EstadoSolicitudRenovacion, SolicitudRenovacion } from '@domain/entities/renewal-request.entity';
import { ObtenerSolicitudRenovacionUseCase } from '../../../application/obtener-solicitud-renovacion.use-case';
import {
  EventoSolicitudRenovacion,
  SolicitarRenovacionUseCase,
} from '../../../application/solicitar-renovacion.use-case';
import { RenewalStagePage } from './renewal-stage.page';

const MENSAJE_DUPLICADA = 'Ya existe una solicitud de renovación vigente para este protocolo.';

function solicitud(estado: EstadoSolicitudRenovacion, extra: Partial<SolicitudRenovacion> = {}): SolicitudRenovacion {
  return {
    id: 1,
    protocoloId: 42,
    versionId: 3,
    estado,
    fechaSolicitud: '2026-12-02T03:30:00.000Z',
    fechaVencimientoAprobacion: '2027-01-15',
    fechaVencimientoEfectiva: '2027-01-15',
    archivoAnexo25Clave: 'protocols/42/renewal/x.pdf',
    convocatoriaId: null,
    numeroConvocatoria: null,
    fechaReunion: null,
    pronunciamientoMotivo: null,
    fechaPronunciamiento: null,
    prorrogas: [],
    ...extra,
  };
}

function pdf(size = 1024): File {
  return new File([new Blob([new Uint8Array(size)], { type: 'application/pdf' })], 'anexo25.pdf', {
    type: 'application/pdf',
  });
}

describe('RenewalStagePage (F07-T01)', () => {
  let fixture: ComponentFixture<RenewalStagePage>;
  let obtener: jasmine.Spy<(id: string) => Observable<SolicitudRenovacion | null>>;
  let solicitar: jasmine.Spy<(id: string, archivo: File) => Observable<EventoSolicitudRenovacion>>;
  let notify: jasmine.Spy;

  async function create(role: string, respuesta: Observable<SolicitudRenovacion | null>): Promise<void> {
    obtener = jasmine.createSpy('obtener').and.returnValue(respuesta);
    solicitar = jasmine.createSpy('solicitar').and.returnValue(of({ tipo: 'completado' } as const));
    notify = jasmine.createSpy('notify');
    await TestBed.configureTestingModule({
      imports: [RenewalStagePage],
      providers: [
        {
          provide: ActivatedRoute,
          useValue: { parent: { paramMap: of(convertToParamMap({ id: '42' })) }, paramMap: of(convertToParamMap({})) },
        },
        { provide: ActiveRoleFacade, useValue: { activeRole: signal(role) } },
        { provide: NotificationService, useValue: { notify } },
        { provide: ObtenerSolicitudRenovacionUseCase, useValue: { execute: obtener } },
        { provide: SolicitarRenovacionUseCase, useValue: { execute: solicitar } },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(RenewalStagePage);
    fixture.detectChanges();
  }

  const root = () => fixture.nativeElement as HTMLElement;
  const q = (sel: string) => root().querySelector(sel);
  const text = (sel: string) => q(sel)?.textContent?.replace(/\s+/g, ' ').trim() ?? null;
  const form = () => q('[data-testid="renewal-form"]');

  function selectFile(file: File): void {
    const input = q('[data-testid="renewal-file"]') as HTMLInputElement;
    const dt = new DataTransfer();
    dt.items.add(file);
    input.files = dt.files;
    input.dispatchEvent(new Event('change'));
    fixture.detectChanges();
  }

  /** Pulsa «Enviar solicitud» y confirma (F00 T14d, spec-ui §11 D17 fila 4). */
  function submit(): void {
    (q('[data-testid="renewal-submit"]') as HTMLButtonElement).click();
    TestBed.inject(ConfirmationService).accept();
    fixture.detectChanges();
  }

  it('pide el GET con el :id del espacio (route.parent)', async () => {
    await create('INVESTIGADOR', of(null));
    expect(obtener).toHaveBeenCalledOnceWith('42');
  });

  describe('estados de carga (F07-07)', () => {
    it('mientras carga: LoadingState y sin formulario', async () => {
      await create('INVESTIGADOR', new Subject<SolicitudRenovacion | null>());
      expect(q('app-loading-state')).not.toBeNull();
      expect(form()).toBeNull();
    });

    it('error: ErrorState con Reintentar, que vuelve a pedir el GET; sin formulario', async () => {
      await create('INVESTIGADOR', throwError(() => ({ status: 500 })));
      expect(q('app-error-state')).not.toBeNull();
      expect(form()).toBeNull();
      obtener.and.returnValue(of(null));
      (q('app-error-state button') as HTMLButtonElement).click();
      fixture.detectChanges();
      expect(obtener).toHaveBeenCalledTimes(2);
      expect(form()).not.toBeNull();
    });

    it('404: «no hay información» y sin formulario', async () => {
      await create('INVESTIGADOR', throwError(() => ({ status: 404 })));
      expect(text('app-empty-state')).toContain('No hay información de renovación disponible para este protocolo.');
      expect(form()).toBeNull();
    });
  });

  describe('sin solicitud viva', () => {
    it('null: texto sin solicitudes y el formulario para el INVESTIGADOR', async () => {
      await create('INVESTIGADOR', of(null));
      expect(text('.renewal-stage__vacio')).toBe('Este protocolo no tiene solicitudes de renovación.');
      expect(form()).not.toBeNull();
      expect(text('[data-testid="renewal-form"]')).toContain('PET 4.7');
      expect((q('[data-testid="renewal-submit"]') as HTMLButtonElement).disabled).toBeTrue();
    });

    it('APROBADA: tarjeta «Aprobada» y el formulario debajo (puede reenviar)', async () => {
      await create('INVESTIGADOR', of(solicitud('APROBADA')));
      expect(text('[data-testid="renewal-status"] app-status-chip')).toBe('Aprobada');
      expect(form()).not.toBeNull();
    });

    it('RECHAZADA: tarjeta con el motivo del pleno y el formulario', async () => {
      await create('INVESTIGADOR', of(solicitud('RECHAZADA', { pronunciamientoMotivo: 'No cumple.' })));
      expect(text('[data-testid="renewal-status"] app-status-chip')).toBe('Rechazada');
      expect(text('[data-testid="renewal-motivo"]')).toBe('Motivo del pleno: No cumple.');
      expect(form()).not.toBeNull();
    });
  });

  describe('con solicitud viva (F07-08)', () => {
    const casos: [EstadoSolicitudRenovacion, string][] = [
      ['SOLICITADA', 'Solicitada'],
      ['EN_PLENO', 'En el pleno'],
      ['APLAZADA', 'Aplazada'],
    ];
    for (const [estado, label] of casos) {
      it(`${estado}: tarjeta «${label}» sin formulario`, async () => {
        await create('INVESTIGADOR', of(solicitud(estado)));
        expect(text('[data-testid="renewal-status"] app-status-chip')).toBe(label);
        expect(form()).toBeNull();
      });
    }

    it('fechas: la solicitud en hora de Ecuador y el vencimiento efectivo como fecha de calendario', async () => {
      await create(
        'INVESTIGADOR',
        of(solicitud('SOLICITADA', { fechaVencimientoAprobacion: '2027-01-15', fechaVencimientoEfectiva: '2027-01-30' })),
      );
      const card = text('[data-testid="renewal-status"]') ?? '';
      expect(card).toContain('Fecha de solicitud: 01/12/2026, 22:30');
      expect(card).toContain('Vencimiento del aval: 30/01/2027');
    });

    it('EN_PLENO: convocatoria y fecha de reunión', async () => {
      await create(
        'INVESTIGADOR',
        of(solicitud('EN_PLENO', { numeroConvocatoria: 'CONV-2026-010', fechaReunion: '2026-12-10T19:00:00.000Z' })),
      );
      expect(text('[data-testid="renewal-meeting"]')).toBe('Convocatoria: CONV-2026-010 · Reunión: 10/12/2026, 14:00');
    });

    it('APLAZADA: motivo y prórrogas en la tabla de F06', async () => {
      await create(
        'INVESTIGADOR',
        of(
          solicitud('APLAZADA', {
            pronunciamientoMotivo: 'Falta el informe.',
            prorrogas: [{ numeroProrroga: 1, diasOtorgados: 15, fechaInicio: '2027-01-15', fechaFin: '2027-01-30', motivo: null }],
          }),
        ),
      );
      expect(text('[data-testid="renewal-motivo"]')).toBe('Motivo del pleno: Falta el informe.');
      const celdas = Array.from(root().querySelectorAll('table[aria-label="Prórrogas otorgadas"] tbody td')).map(
        (td) => td.textContent?.trim(),
      );
      expect(celdas).toEqual(['1', '15/01/2027–30/01/2027', '15', '—']);
    });
  });

  describe('roles (F07-09)', () => {
    for (const role of ['SECRETARIA', 'PRESIDENTE']) {
      it(`${role} ve el estado sin formulario`, async () => {
        await create(role, of(solicitud('RECHAZADA')));
        expect(q('[data-testid="renewal-status"]')).not.toBeNull();
        expect(form()).toBeNull();
      });
    }
  });

  describe('envío', () => {
    it('Enviar solicitud abre la confirmación «envio» con el archivo, sin llamar al backend (F00 T14d)', async () => {
      await create('INVESTIGADOR', of(null));
      selectFile(pdf());

      (q('[data-testid="renewal-submit"]') as HTMLButtonElement).click();

      expect(TestBed.inject(ConfirmationService).current()).toEqual(
        jasmine.objectContaining({
          kind: 'envio',
          heading: 'Solicitar la renovación',
          consequence:
            'La Secretaría recibirá la solicitud de renovación (Anexo 25). Después del envío no podrá retirarla ni cambiar el archivo.',
          confirmLabel: 'Enviar solicitud',
          summary: [{ label: 'Archivo', value: pdf().name }],
        }),
      );
      expect(solicitar).not.toHaveBeenCalled();
    });

    it('Cancelar no envía, deja el archivo elegido y el botón habilitado (F00 T14d)', async () => {
      await create('INVESTIGADOR', of(null));
      selectFile(pdf());

      (q('[data-testid="renewal-submit"]') as HTMLButtonElement).click();
      TestBed.inject(ConfirmationService).cancel();
      fixture.detectChanges();

      expect(solicitar).not.toHaveBeenCalled();
      expect((q('[data-testid="renewal-submit"]') as HTMLButtonElement).disabled).toBeFalse();
      expect(fixture.componentInstance.archivo()).not.toBeNull();
    });

    it('archivo que no es PDF: error junto al campo, botón deshabilitado y sin llamar al backend (F07-10)', async () => {
      await create('INVESTIGADOR', of(null));
      selectFile(new File(['x'], 'anexo.docx', { type: 'application/msword' }));
      expect(text('[data-testid="renewal-file-error"]')).toBeTruthy();
      submit();
      expect(solicitar).not.toHaveBeenCalled();
    });

    it('PDF de más de 10 MB: error y sin llamar al backend (F07-10)', async () => {
      await create('INVESTIGADOR', of(null));
      selectFile(pdf(10 * 1024 * 1024 + 1));
      expect(text('[data-testid="renewal-file-error"]')).toContain('10 MB');
      submit();
      expect(solicitar).not.toHaveBeenCalled();
    });

    it('éxito: envía con el :id y el archivo, vuelve a pedir el GET y muestra la solicitud sin formulario (F07-12)', async () => {
      await create('INVESTIGADOR', of(null));
      const archivo = pdf();
      selectFile(archivo);
      obtener.and.returnValue(of(solicitud('SOLICITADA')));
      submit();
      expect(solicitar).toHaveBeenCalledOnceWith('42', archivo);
      expect(obtener).toHaveBeenCalledTimes(2);
      expect(notify).toHaveBeenCalledWith('Solicitud de renovación registrada.', 'success');
      expect(text('[data-testid="renewal-status"] app-status-chip')).toBe('Solicitada');
      expect(form()).toBeNull();
    });

    it('mientras sube: progreso y botón «Enviando…» deshabilitado', async () => {
      await create('INVESTIGADOR', of(null));
      const eventos = new Subject<EventoSolicitudRenovacion>();
      solicitar.and.returnValue(eventos);
      selectFile(pdf());
      submit();
      eventos.next({ tipo: 'progreso', porcentaje: 40 });
      fixture.detectChanges();
      const boton = q('[data-testid="renewal-submit"]') as HTMLButtonElement;
      expect(boton.disabled).toBeTrue();
      expect(boton.textContent?.trim()).toBe('Enviando…');
      expect((q('progress') as HTMLProgressElement).value).toBe(40);
    });

    it('409: vuelve a pedir el GET y muestra el error del backend solo después (F07-13)', async () => {
      await create('INVESTIGADOR', of(null));
      solicitar.and.returnValue(throwError(() => ({ type: 'CONCURRENCY_ERROR', status: 409, message: MENSAJE_DUPLICADA })));
      const segundoGet = new Subject<SolicitudRenovacion | null>();
      obtener.and.returnValue(segundoGet);
      selectFile(pdf());
      submit();
      expect(obtener).toHaveBeenCalledTimes(2);
      expect(q('[data-testid="renewal-submit-error"]')).toBeNull();
      segundoGet.next(solicitud('EN_PLENO'));
      segundoGet.complete();
      fixture.detectChanges();
      expect(text('[data-testid="renewal-status"] app-status-chip')).toBe('En el pleno');
      expect(form()).toBeNull();
      expect(text('[data-testid="renewal-submit-error"]')).toBe(MENSAJE_DUPLICADA);
    });

    it('400: muestra el texto del backend sin volver a pedir el GET (D11)', async () => {
      await create('INVESTIGADOR', of(null));
      solicitar.and.returnValue(
        throwError(() => Object.assign(new Error('La clave del archivo es obligatoria.'), { status: 400 })),
      );
      selectFile(pdf());
      submit();
      expect(obtener).toHaveBeenCalledTimes(1);
      expect(text('[data-testid="renewal-submit-error"]')).toBe('La clave del archivo es obligatoria.');
      expect(form()).not.toBeNull();
    });
  });
});
