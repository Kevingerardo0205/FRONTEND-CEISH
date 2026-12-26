import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { of, Subject, throwError } from 'rxjs';
import { signal } from '@angular/core';

import { ActiveRoleFacade } from '@features/shell/application/active-role.facade';
import { IAgendaFollowUpPort } from '../../../domain/ports/IAgendaFollowUpPort';
import { AgendaProtocolo, HitoSeguimiento } from '../../../domain/entities/agenda-protocolo.entity';
import { ObtenerAgendaUseCase } from '../../../application/obtener-agenda.use-case';
import { SubirInformeHitoUseCase, EventoSubida } from '../../../application/subir-informe-hito.use-case';
import { OtorgarProrrogaUseCase } from '../../../application/otorgar-prorroga.use-case';
import { FollowUpStagePage } from './follow-up-stage.page';
import { ConfirmationService } from '@shared/ui/confirmation/confirmation.service';

const hitoBase: HitoSeguimiento = {
  id: 'hito-1',
  tipoHito: 'INFORME_INICIO',
  numeroSecuencia: 1,
  fechaVencimiento: '2026-06-01',
  estado: 'PENDIENTE',
  diasRestantes: 10,
  informe: null,
  cantidadProrrogas: 0,
  prorrogas: [],
};

const agendaFixture: AgendaProtocolo = {
  protocolId: 'proto-1',
  codigoCeish: 'CEISH-2026-001',
  titulo: 'Estudio A',
  fechaAprobacion: '2025-12-01',
  fechaVencimientoAprobacion: '2027-12-01',
  periodoSeguimientoDias: 90,
  duracionProyectoMeses: 12,
  hitos: [hitoBase],
};

class MockObtenerAgenda {
  execute = jasmine.createSpy('execute').and.returnValue(of(agendaFixture));
}

class MockSubirInforme {
  execute = jasmine.createSpy('execute').and.returnValue(of({ tipo: 'completado' } as EventoSubida));
}

class MockPort extends IAgendaFollowUpPort {
  obtenerAgenda = jasmine.createSpy();
  solicitarSubidaInforme = jasmine.createSpy();
  subirArchivo = jasmine.createSpy();
  enviarInforme = jasmine.createSpy();
  otorgarProrroga = jasmine.createSpy();
}

function makeActiveRoleFacade(role: string) {
  return { activeRole: signal(role) };
}

function buildRoute(id = 'proto-1') {
  return {
    parent: {
      paramMap: of(convertToParamMap({ id })),
    },
    paramMap: of(convertToParamMap({ id })),
    snapshot: { paramMap: convertToParamMap({ id }) },
  };
}

async function createFixture(role = 'INVESTIGADOR') {
  await TestBed.configureTestingModule({
    imports: [FollowUpStagePage],
    providers: [
      { provide: ActivatedRoute, useValue: buildRoute() },
      { provide: ActiveRoleFacade, useValue: makeActiveRoleFacade(role) },
      { provide: ObtenerAgendaUseCase, useClass: MockObtenerAgenda },
      { provide: SubirInformeHitoUseCase, useClass: MockSubirInforme },
      { provide: IAgendaFollowUpPort, useClass: MockPort },
      OtorgarProrrogaUseCase,
    ],
  }).compileComponents();

  const fixture = TestBed.createComponent(FollowUpStagePage);
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
  return fixture;
}

describe('FollowUpStagePage', () => {
  it('muestra LoadingState mientras carga', async () => {
    await TestBed.configureTestingModule({
      imports: [FollowUpStagePage],
      providers: [
        { provide: ActivatedRoute, useValue: buildRoute() },
        { provide: ActiveRoleFacade, useValue: makeActiveRoleFacade('INVESTIGADOR') },
        {
          provide: ObtenerAgendaUseCase,
          useValue: { execute: () => new Subject() },
        },
        { provide: SubirInformeHitoUseCase, useClass: MockSubirInforme },
        { provide: IAgendaFollowUpPort, useClass: MockPort },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(FollowUpStagePage);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('app-loading-state')).not.toBeNull();
  });

  it('muestra la lista de hitos tras cargar', async () => {
    const fixture = await createFixture();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('app-loading-state')).toBeNull();
    expect(el.querySelectorAll('.hito-card').length).toBe(1);
    expect(el.textContent).toContain('Informe de inicio');
  });

  it('muestra ErrorState cuando la carga falla', async () => {
    await TestBed.configureTestingModule({
      imports: [FollowUpStagePage],
      providers: [
        { provide: ActivatedRoute, useValue: buildRoute() },
        { provide: ActiveRoleFacade, useValue: makeActiveRoleFacade('INVESTIGADOR') },
        {
          provide: ObtenerAgendaUseCase,
          useValue: { execute: () => throwError(() => new Error('error red')) },
        },
        { provide: SubirInformeHitoUseCase, useClass: MockSubirInforme },
        { provide: IAgendaFollowUpPort, useClass: MockPort },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(FollowUpStagePage);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('app-error-state')).not.toBeNull();
  });

  it('muestra EmptyState cuando no hay hitos', async () => {
    await TestBed.configureTestingModule({
      imports: [FollowUpStagePage],
      providers: [
        { provide: ActivatedRoute, useValue: buildRoute() },
        { provide: ActiveRoleFacade, useValue: makeActiveRoleFacade('INVESTIGADOR') },
        {
          provide: ObtenerAgendaUseCase,
          useValue: { execute: () => of({ ...agendaFixture, hitos: [] }) },
        },
        { provide: SubirInformeHitoUseCase, useClass: MockSubirInforme },
        { provide: IAgendaFollowUpPort, useClass: MockPort },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(FollowUpStagePage);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('app-empty-state')).not.toBeNull();
  });

  it('muestra el botón Subir solo con rol INVESTIGADOR y estado subible', async () => {
    const fixture = await createFixture('INVESTIGADOR');
    const el: HTMLElement = fixture.nativeElement;
    const btn = el.querySelector<HTMLButtonElement>('.hito-card__accion button');
    expect(btn).not.toBeNull();
    expect(btn?.textContent?.trim()).toBe('Subir');
  });

  it('no muestra el botón Subir con rol SECRETARIA', async () => {
    const fixture = await createFixture('SECRETARIA');
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('.hito-card__accion')).toBeNull();
  });

  it('muestra recuadro ámbar con estado OBSERVADO y pronunciamiento OBSERVADO', async () => {
    const hitoObservado: HitoSeguimiento = {
      ...hitoBase,
      estado: 'OBSERVADO',
      informe: {
        id: 'inf-1',
        tipoDocumento: 'INFORME_INICIO',
        fechaEntrega: '2026-01-15',
        pronunciamiento: 'OBSERVADO',
        fechaPronunciamiento: '2026-01-20',
        observacionesPleno: null,
      },
    };
    const agenda: AgendaProtocolo = { ...agendaFixture, hitos: [hitoObservado] };

    await TestBed.configureTestingModule({
      imports: [FollowUpStagePage],
      providers: [
        { provide: ActivatedRoute, useValue: buildRoute() },
        { provide: ActiveRoleFacade, useValue: makeActiveRoleFacade('INVESTIGADOR') },
        { provide: ObtenerAgendaUseCase, useValue: { execute: () => of(agenda) } },
        { provide: SubirInformeHitoUseCase, useClass: MockSubirInforme },
        { provide: IAgendaFollowUpPort, useClass: MockPort },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(FollowUpStagePage);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('.hito-card__observacion')).not.toBeNull();
    expect(el.querySelector('.hito-card__accion button')?.textContent?.trim()).toBe('Subir corrección');
    expect(el.querySelector('.hito-card__observaciones')).toBeNull();
  });

  it('hito OBSERVADO: observaciones del pleno en el recuadro ámbar, nueva fecha límite y «Subir corrección» (F04-T03, D8)', async () => {
    const hitoObservado: HitoSeguimiento = {
      ...hitoBase,
      estado: 'OBSERVADO',
      // Nueva fecha límite que fija el backend al registrar OBSERVADO (spec-003 RF-15.3, decisión 76).
      fechaVencimiento: '2027-01-29',
      informe: {
        id: 'inf-1',
        tipoDocumento: 'INFORME_INICIO',
        fechaEntrega: '2026-12-01',
        pronunciamiento: 'OBSERVADO',
        fechaPronunciamiento: '2026-12-17',
        observacionesPleno: 'Falta el consentimiento firmado.',
      },
    };
    const agenda: AgendaProtocolo = { ...agendaFixture, hitos: [hitoObservado] };

    await TestBed.configureTestingModule({
      imports: [FollowUpStagePage],
      providers: [
        { provide: ActivatedRoute, useValue: buildRoute() },
        { provide: ActiveRoleFacade, useValue: makeActiveRoleFacade('INVESTIGADOR') },
        { provide: ObtenerAgendaUseCase, useValue: { execute: () => of(agenda) } },
        { provide: SubirInformeHitoUseCase, useClass: MockSubirInforme },
        { provide: IAgendaFollowUpPort, useClass: MockPort },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(FollowUpStagePage);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const el: HTMLElement = fixture.nativeElement;
    const recuadro = el.querySelector('.hito-card__observacion');
    expect(recuadro?.textContent).toContain('Observado el 17/12/2026');
    expect(recuadro?.querySelector('.hito-card__observaciones')?.textContent?.trim()).toBe(
      'Observaciones del pleno: Falta el consentimiento firmado.',
    );
    expect(el.querySelector('.hito-card__fecha')?.textContent).toContain('29/01/2027');
    expect(el.querySelector('.hito-card__accion button')?.textContent?.trim()).toBe('Subir corrección');
  });

  it('recarga la agenda tras subida exitosa', async () => {
    const obtenerSpy = jasmine.createSpy('execute').and.returnValue(of(agendaFixture));

    await TestBed.configureTestingModule({
      imports: [FollowUpStagePage],
      providers: [
        { provide: ActivatedRoute, useValue: buildRoute() },
        { provide: ActiveRoleFacade, useValue: makeActiveRoleFacade('INVESTIGADOR') },
        { provide: ObtenerAgendaUseCase, useValue: { execute: obtenerSpy } },
        {
          provide: SubirInformeHitoUseCase,
          useValue: { execute: () => of({ tipo: 'completado' } as EventoSubida) },
        },
        { provide: IAgendaFollowUpPort, useClass: MockPort },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(FollowUpStagePage);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const page = fixture.componentInstance;
    const archivo = new File([new Uint8Array(1024)], 'informe.pdf', { type: 'application/pdf' });
    page['subirHito'](hitoBase, archivo);
    TestBed.inject(ConfirmationService).accept();

    fixture.detectChanges();
    await fixture.whenStable();

    expect(obtenerSpy).toHaveBeenCalledTimes(2);
  });

  it('muestra error role="alert" cuando la subida falla con 409', async () => {
    const errorMsg = 'Ya hay un informe en revisión para este hito.';

    await TestBed.configureTestingModule({
      imports: [FollowUpStagePage],
      providers: [
        { provide: ActivatedRoute, useValue: buildRoute() },
        { provide: ActiveRoleFacade, useValue: makeActiveRoleFacade('INVESTIGADOR') },
        { provide: ObtenerAgendaUseCase, useValue: { execute: () => of(agendaFixture) } },
        {
          provide: SubirInformeHitoUseCase,
          useValue: { execute: () => throwError(() => new Error(errorMsg)) },
        },
        { provide: IAgendaFollowUpPort, useClass: MockPort },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(FollowUpStagePage);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const page = fixture.componentInstance;
    const archivo = new File([new Uint8Array(1024)], 'informe.pdf', { type: 'application/pdf' });
    page['subirHito'](hitoBase, archivo);
    TestBed.inject(ConfirmationService).accept();

    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const el: HTMLElement = fixture.nativeElement;
    const alertEl = el.querySelector('[role="alert"].hito-card__error');
    expect(alertEl).not.toBeNull();
    expect(alertEl?.textContent).toContain(errorMsg);
  });

  it('muestra la duración del proyecto cuando duracionProyectoMeses es number y la oculta cuando es null', async () => {
    const fixture = await createFixture();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Duración: 12 meses ·');

    const useCase = TestBed.inject(ObtenerAgendaUseCase) as unknown as MockObtenerAgenda;
    useCase.execute.and.returnValue(of({ ...agendaFixture, duracionProyectoMeses: null }));
    fixture.componentInstance.recargarAgenda();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).not.toContain('Duración:');
  });

  it('chipTone devuelve rojo para un hito con estado VENCIDO', async () => {
    const fixture = await createFixture();
    const page = fixture.componentInstance;
    expect(page.chipTone({ ...hitoBase, estado: 'VENCIDO' })).toBe('rojo');
  });

  it('muestra el botón Otorgar prórroga solo para SECRETARIA en hito VENCIDO y lo deshabilita con 3 prórrogas', async () => {
    const hitoVencido: HitoSeguimiento = { ...hitoBase, estado: 'VENCIDO', cantidadProrrogas: 0 };
    const agendaVencida: AgendaProtocolo = { ...agendaFixture, hitos: [hitoVencido] };

    // Como INVESTIGADOR no debe mostrarse
    const fixtureInv = await createFixture('INVESTIGADOR');
    const useCaseInv = TestBed.inject(ObtenerAgendaUseCase) as unknown as MockObtenerAgenda;
    useCaseInv.execute.and.returnValue(of(agendaVencida));
    fixtureInv.componentInstance.recargarAgenda();
    fixtureInv.detectChanges();
    await fixtureInv.whenStable();
    fixtureInv.detectChanges();
    const btnInv = Array.from(
      (fixtureInv.nativeElement as HTMLElement).querySelectorAll('button'),
    ).find((b) => b.textContent?.includes('Otorgar prórroga'));
    expect(btnInv).toBeUndefined();

    // Como SECRETARIA con < 3 prórrogas debe mostrarse habilitado
    TestBed.resetTestingModule();
    const obtenerSpy = jasmine.createSpy('execute').and.returnValue(of(agendaVencida));
    await TestBed.configureTestingModule({
      imports: [FollowUpStagePage],
      providers: [
        { provide: ActivatedRoute, useValue: buildRoute() },
        { provide: ActiveRoleFacade, useValue: makeActiveRoleFacade('SECRETARIA') },
        { provide: ObtenerAgendaUseCase, useValue: { execute: obtenerSpy } },
        { provide: SubirInformeHitoUseCase, useValue: { execute: () => of({} as EventoSubida) } },
        { provide: IAgendaFollowUpPort, useClass: MockPort },
        OtorgarProrrogaUseCase,
      ],
    }).compileComponents();
    const fixtureSec = TestBed.createComponent(FollowUpStagePage);
    fixtureSec.detectChanges();
    await fixtureSec.whenStable();
    fixtureSec.detectChanges();
    const btnSec = Array.from(
      (fixtureSec.nativeElement as HTMLElement).querySelectorAll('button'),
    ).find((b) => b.textContent?.includes('Otorgar prórroga')) as HTMLButtonElement | undefined;
    expect(btnSec).toBeDefined();
    expect(btnSec?.disabled).toBeFalse();

    // Como SECRETARIA con 3 prórrogas debe mostrarse deshabilitado
    obtenerSpy.and.returnValue(
      of({ ...agendaFixture, hitos: [{ ...hitoVencido, cantidadProrrogas: 3 }] }),
    );
    fixtureSec.componentInstance.recargarAgenda();
    fixtureSec.detectChanges();
    await fixtureSec.whenStable();
    fixtureSec.detectChanges();
    const btnLimit = Array.from(
      (fixtureSec.nativeElement as HTMLElement).querySelectorAll('button'),
    ).find((b) => b.textContent?.includes('Otorgar prórroga')) as HTMLButtonElement | undefined;
    expect(btnLimit?.disabled).toBeTrue();
  });
  describe('confirmación de la entrega (F00 T14d, spec-ui §11 D17 fila 3)', () => {
    const pdf = () => new File([new Uint8Array(1024)], 'zz-test-informe.pdf', { type: 'application/pdf' });

    function elegir(fixture: ComponentFixture<FollowUpStagePage>, archivo: File): void {
      const input = document.createElement('input');
      const event = { target: { files: [archivo] } } as unknown as Event;
      fixture.componentInstance.onFileSelected(event, hitoBase, input);
      fixture.detectChanges();
    }

    it('elegir el archivo abre la confirmación «envio» con el hito y el archivo, sin subir nada', async () => {
      const fixture = await createFixture('INVESTIGADOR');
      const subir = TestBed.inject(SubirInformeHitoUseCase) as unknown as MockSubirInforme;

      elegir(fixture, pdf());

      expect(TestBed.inject(ConfirmationService).current()).toEqual(
        jasmine.objectContaining({
          kind: 'envio',
          heading: 'Entregar el informe de seguimiento',
          consequence:
            'El informe pasa a revisión del comité. No podrá reemplazarlo, salvo que el pleno lo observe.',
          confirmLabel: 'Entregar informe',
          summary: [
            { label: 'Hito', value: 'Informe de inicio' },
            { label: 'Archivo', value: 'zz-test-informe.pdf' },
          ],
        }),
      );
      expect(subir.execute).not.toHaveBeenCalled();
      expect(fixture.componentInstance.estadosSubida().size).toBe(0);
    });

    it('Cancelar no sube el informe ni deja estado de subida', async () => {
      const fixture = await createFixture('INVESTIGADOR');
      const subir = TestBed.inject(SubirInformeHitoUseCase) as unknown as MockSubirInforme;

      elegir(fixture, pdf());
      TestBed.inject(ConfirmationService).cancel();

      expect(subir.execute).not.toHaveBeenCalled();
      expect(fixture.componentInstance.estadosSubida().size).toBe(0);
    });

    it('Entregar informe llama una vez al caso de uso con el hito y el archivo', async () => {
      const fixture = await createFixture('INVESTIGADOR');
      const subir = TestBed.inject(SubirInformeHitoUseCase) as unknown as MockSubirInforme;
      const archivo = pdf();

      elegir(fixture, archivo);
      TestBed.inject(ConfirmationService).accept();

      expect(subir.execute).toHaveBeenCalledOnceWith({
        protocolId: 'proto-1',
        hitoId: 'hito-1',
        estado: 'PENDIENTE',
        archivo,
      });
    });

    it('un archivo que no es PDF muestra el error en la tarjeta sin abrir la confirmación', async () => {
      const fixture = await createFixture('INVESTIGADOR');

      elegir(fixture, new File(['zz'], 'zz-test-informe.docx', { type: 'application/msword' }));

      expect(TestBed.inject(ConfirmationService).current()).toBeNull();
      expect(fixture.componentInstance.errorSubida('hito-1')).toBe('Solo se aceptan archivos PDF.');
    });
  });
});
