import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Subject, of, throwError } from 'rxjs';
import {
  ActualizarParametroResultado,
  ParametroSistema,
} from '../domain/parametro.model';
import { ParametrosPort } from '../domain/parametros.port';
import { ParametrosSistemaPage } from './parametros-sistema.page';

const PARAMETROS_10: ParametroSistema[] = [
  {
    clave: 'plazo_subsanacion_documental_dias',
    valor: 15,
    descripcion: 'Desc 1',
    tipoDato: 'INT',
    unidad: 'días calendario',
    minimo: 1,
    maximo: 365,
    alcance: 'FUTURO',
    actualizadoPor: 'Ana Secretaria',
    fechaActualizacion: '2026-12-19T15:00:00.000Z',
    valido: true,
  },
  {
    clave: 'plazo_condicion_dias',
    valor: 30,
    descripcion: 'Desc 2',
    tipoDato: 'INT',
    unidad: 'días calendario',
    minimo: 1,
    maximo: 365,
    alcance: 'FUTURO',
    actualizadoPor: null,
    fechaActualizacion: null,
    valido: true,
  },
  {
    clave: 'plazo_revision_oficio_dias',
    valor: 5,
    descripcion: 'Desc 3',
    tipoDato: 'INT',
    unidad: 'días hábiles',
    minimo: 1,
    maximo: 60,
    alcance: 'FUTURO',
    actualizadoPor: null,
    fechaActualizacion: null,
    valido: true,
  },
  {
    clave: 'entrega_evaluacion_dias_habiles_tras_reunion',
    valor: 7,
    descripcion: 'Desc 4',
    tipoDato: 'INT',
    unidad: 'días hábiles',
    minimo: 1,
    maximo: 60,
    alcance: 'FUTURO',
    actualizadoPor: null,
    fechaActualizacion: null,
    valido: true,
  },
  {
    clave: 'evaluador_urgente_umbral_dias',
    valor: 3,
    descripcion: 'Desc 5',
    tipoDato: 'INT',
    unidad: 'días',
    minimo: 1,
    maximo: 30,
    alcance: 'INMEDIATO',
    actualizadoPor: null,
    fechaActualizacion: null,
    valido: true,
  },
  {
    clave: 'dias_max_sin_convocatoria',
    valor: 30,
    descripcion: 'Desc 6',
    tipoDato: 'INT',
    unidad: 'días',
    minimo: 1,
    maximo: 180,
    alcance: 'INMEDIATO',
    actualizadoPor: null,
    fechaActualizacion: null,
    valido: true,
  },
  {
    clave: 'dias_alerta_normativo_sin_convocatoria',
    valor: 10,
    descripcion: 'Desc 7',
    tipoDato: 'INT',
    unidad: 'días',
    minimo: 1,
    maximo: 90,
    alcance: 'INMEDIATO',
    actualizadoPor: null,
    fechaActualizacion: null,
    valido: true,
  },
  {
    clave: 'plazo_observaciones_seguimiento_dias',
    valor: 14,
    descripcion: 'Desc 8',
    tipoDato: 'INT',
    unidad: 'días calendario',
    minimo: 1,
    maximo: 365,
    alcance: 'FUTURO',
    actualizadoPor: null,
    fechaActualizacion: null,
    valido: true,
  },
  {
    clave: 'aviso_hito_seguimiento_offset_1_dias',
    valor: 20,
    descripcion: 'Desc 9',
    tipoDato: 'INT',
    unidad: 'días',
    minimo: 1,
    maximo: 180,
    alcance: 'INMEDIATO',
    actualizadoPor: null,
    fechaActualizacion: null,
    valido: true,
  },
  {
    clave: 'aviso_hito_seguimiento_offset_2_dias',
    valor: 10,
    descripcion: 'Desc 10',
    tipoDato: 'INT',
    unidad: 'días',
    minimo: 1,
    maximo: 180,
    alcance: 'INMEDIATO',
    actualizadoPor: null,
    fechaActualizacion: null,
    valido: false,
  },
];

describe('ParametrosSistemaPage', () => {
  let fixture: ComponentFixture<ParametrosSistemaPage>;
  let el: HTMLElement;
  let listarSpy: jasmine.Spy<() => ReturnType<ParametrosPort['listar']>>;
  let actualizarSpy: jasmine.Spy<
    (clave: string, valor: number) => ReturnType<ParametrosPort['actualizar']>
  >;

  beforeEach(async () => {
    listarSpy = jasmine.createSpy('listar').and.returnValue(of(PARAMETROS_10));
    actualizarSpy = jasmine
      .createSpy('actualizar')
      .and.returnValue(of<ActualizarParametroResultado>({ cambio: true }));

    await TestBed.configureTestingModule({
      imports: [ParametrosSistemaPage],
    })
      .overrideComponent(ParametrosSistemaPage, {
        set: {
          providers: [
            {
              provide: ParametrosPort,
              useValue: { listar: listarSpy, actualizar: actualizarSpy },
            },
          ],
        },
      })
      .compileComponents();
  });

  function crear(): void {
    fixture = TestBed.createComponent(ParametrosSistemaPage);
    el = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  }

  it('muestra estado cargando en la primera carga y luego los 4 grupos y las 10 claves', () => {
    const pendiente$ = new Subject<ParametroSistema[]>();
    listarSpy.and.returnValue(pendiente$);
    crear();

    expect(el.textContent).toContain('Cargando los parámetros…');

    pendiente$.next(PARAMETROS_10);
    pendiente$.complete();
    fixture.detectChanges();

    const grupos = el.querySelectorAll('.param-grupo');
    expect(grupos.length).toBe(4);
    expect(el.querySelectorAll('.param-card').length).toBe(10);
    expect(el.textContent).toContain('Subsanación y condiciones');
    expect(el.textContent).toContain('Revisión y entrega de evaluaciones');
    expect(el.textContent).toContain('Alertas por falta de convocatoria');
    expect(el.textContent).toContain('Seguimiento');
    expect(el.textContent).toContain('Plazo para subsanar documentación incompleta');
    expect(el.textContent).toContain('15 días calendario');
    expect(el.textContent).toContain('entre 1 y 365');
    expect(el.textContent).toContain('El primer aviso debe ser mayor que el segundo');
  });

  it('muestra chips de alcance, chip de valor no válido y fecha en hora de Ecuador', () => {
    crear();

    expect(el.textContent).toContain('Afecta solo lo que se calcule después');
    expect(el.textContent).toContain('Se aplica de inmediato');
    expect(el.textContent).toContain('Valor no válido; el sistema usa el respaldo');
    // 2026-12-19T15:00:00.000Z en America/Guayaquil (UTC-5) es 19/12/2026, 10:00
    expect(el.textContent).toContain('19/12/2026, 10:00');
    expect(el.textContent).toContain('Ana Secretaria');
    expect(el.textContent).toContain('Sin cambios desde la instalación');
  });

  it('muestra estado de error y Reintentar vuelve a pedir el GET', () => {
    listarSpy.and.returnValues(
      throwError(() => new Error('fallo')),
      of(PARAMETROS_10),
    );
    crear();

    expect(el.textContent).toContain('No pudimos cargar los parámetros.');
    const btnReintentar = el.querySelector('.state__retry') as HTMLButtonElement;
    expect(btnReintentar).toBeTruthy();

    btnReintentar.click();
    fixture.detectChanges();

    expect(listarSpy).toHaveBeenCalledTimes(2);
    expect(el.querySelectorAll('.param-card').length).toBe(10);
  });

  it('abre diálogo, pide confirmación A→B con alcance, llama PUT con entero y recarga GET', () => {
    crear();

    const btnEditar = el.querySelector(
      '[data-clave="plazo_subsanacion_documental_dias"] .param-card__editar',
    ) as HTMLButtonElement;
    btnEditar.click();
    fixture.detectChanges();

    const inputEl = el.querySelector('#param-valor-input') as HTMLInputElement;
    expect(inputEl).toBeTruthy();
    inputEl.value = '25';
    inputEl.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    const btnAceptar = el.querySelector('.dialog__button--primary') as HTMLButtonElement;
    btnAceptar.click();
    fixture.detectChanges();

    expect(el.textContent).toContain(
      '¿Cambiar Plazo para subsanar documentación incompleta de 15 a 25?',
    );
    expect(el.textContent).toContain('Afecta solo lo que se calcule después');

    const btnConfirmar = el.querySelector('.dialog__button--primary') as HTMLButtonElement;
    btnConfirmar.click();
    fixture.detectChanges();

    expect(actualizarSpy).toHaveBeenCalledWith('plazo_subsanacion_documental_dias', 25);
    expect(typeof actualizarSpy.calls.mostRecent().args[1]).toBe('number');
    expect(el.querySelector('[role="dialog"]')).toBeNull();
    expect(listarSpy).toHaveBeenCalledTimes(2);
  });

  it('cuando el PUT responde «El valor no cambió.» cierra sin error y sin recargar GET', () => {
    actualizarSpy.and.returnValue(of({ cambio: false }));
    crear();

    const btnEditar = el.querySelector(
      '[data-clave="plazo_condicion_dias"] .param-card__editar',
    ) as HTMLButtonElement;
    btnEditar.click();
    fixture.detectChanges();

    (el.querySelector('.dialog__button--primary') as HTMLButtonElement).click();
    fixture.detectChanges();
    (el.querySelector('.dialog__button--primary') as HTMLButtonElement).click();
    fixture.detectChanges();

    expect(el.querySelector('[role="dialog"]')).toBeNull();
    expect(listarSpy).toHaveBeenCalledTimes(1);
  });

  it('ante error 400 muestra el mensaje del servidor tal cual y mantiene el diálogo abierto', () => {
    actualizarSpy.and.returnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 400,
            error: { statusCode: 400, message: 'El primer aviso debe ser mayor que el segundo.' },
          }),
      ),
    );
    crear();

    const btnEditar = el.querySelector(
      '[data-clave="aviso_hito_seguimiento_offset_2_dias"] .param-card__editar',
    ) as HTMLButtonElement;
    btnEditar.click();
    fixture.detectChanges();

    (el.querySelector('.dialog__button--primary') as HTMLButtonElement).click();
    fixture.detectChanges();
    (el.querySelector('.dialog__button--primary') as HTMLButtonElement).click();
    fixture.detectChanges();

    const dialogo = el.querySelector('[role="dialog"]');
    expect(dialogo).toBeTruthy();
    const alerta = dialogo?.querySelector('[role="alert"]');
    expect(alerta?.textContent?.trim()).toBe('El primer aviso debe ser mayor que el segundo.');
  });

  it('cancelar cierra el diálogo y no llama al PUT', () => {
    crear();

    const btnEditar = el.querySelector(
      '[data-clave="plazo_subsanacion_documental_dias"] .param-card__editar',
    ) as HTMLButtonElement;
    btnEditar.click();
    fixture.detectChanges();

    const btnCancelar = el.querySelector(
      '.dialog__actions .dialog__button:not(.dialog__button--primary)',
    ) as HTMLButtonElement;
    btnCancelar.click();
    fixture.detectChanges();

    expect(el.querySelector('[role="dialog"]')).toBeNull();
    expect(actualizarSpy).not.toHaveBeenCalled();
  });

  describe('T14d-4: dos pasos con busy y cuerpo estándar (spec-ui F00 §11 D20, D21, D22)', () => {
    const abrirYPasarAConfirmar = (): void => {
      crear();
      (
        el.querySelector(
          '[data-clave="plazo_subsanacion_documental_dias"] .param-card__editar',
        ) as HTMLButtonElement
      ).click();
      fixture.detectChanges();
      const inputEl = el.querySelector('#param-valor-input') as HTMLInputElement;
      inputEl.value = '25';
      inputEl.dispatchEvent(new Event('input'));
      fixture.detectChanges();
      (el.querySelector('.dialog__button--primary') as HTMLButtonElement).click();
      fixture.detectChanges();
    };

    it('el paso «confirmar» usa app-confirmation-body: la pregunta A→B y el alcance como par', () => {
      abrirYPasarAConfirmar();

      const cuerpo = el.querySelector('[role="dialog"] app-confirmation-body') as HTMLElement;
      expect(cuerpo).not.toBeNull();
      expect(cuerpo.querySelector('.confirmation-body__consequence')!.textContent!.trim()).toBe(
        '¿Cambiar Plazo para subsanar documentación incompleta de 15 a 25?',
      );
      const pares = Array.from(cuerpo.querySelectorAll('.confirmation-body__pair')).map((d) =>
        d.textContent!.replace(/\s+/g, ' ').trim(),
      );
      expect(pares).toEqual(['Alcance Afecta solo lo que se calcule después']);
    });

    it('mientras guarda: aria-busy, los dos botones deshabilitados y «Guardando…»; un segundo clic no repite el PUT', () => {
      const respuesta = new Subject<ActualizarParametroResultado>();
      actualizarSpy.and.returnValue(respuesta);
      abrirYPasarAConfirmar();

      const dialogo = el.querySelector('[role="dialog"]') as HTMLElement;
      expect(dialogo.hasAttribute('aria-busy')).toBeFalse();

      const principal = el.querySelector('.dialog__button--primary') as HTMLButtonElement;
      principal.click();
      fixture.detectChanges();

      expect(dialogo.getAttribute('aria-busy')).toBe('true');
      const botones = Array.from(
        el.querySelectorAll<HTMLButtonElement>('[role="dialog"] .dialog__button'),
      );
      expect(botones.every((b) => b.disabled)).toBeTrue();
      expect(principal.textContent!.trim()).toBe('Guardando…');

      dialogo.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
      fixture.detectChanges();
      expect(el.querySelector('[role="dialog"]')).not.toBeNull();
      expect(actualizarSpy).toHaveBeenCalledTimes(1);
    });
  });
});
