import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { of, Subject, throwError } from 'rxjs';
import { HitoSeguimiento } from '../../domain/entities/agenda-protocolo.entity';
import { OtorgarProrrogaUseCase } from '../../application/otorgar-prorroga.use-case';
import { OtorgarProrrogaDialogComponent } from './otorgar-prorroga.dialog';

describe('OtorgarProrrogaDialogComponent', () => {
  let fixture: ComponentFixture<OtorgarProrrogaDialogComponent>;
  let component: OtorgarProrrogaDialogComponent;
  let useCaseSpy: jasmine.SpyObj<OtorgarProrrogaUseCase>;

  const hitoVencido: HitoSeguimiento = {
    id: 'hito-1',
    tipoHito: 'INFORME_INICIO',
    numeroSecuencia: 1,
    fechaVencimiento: '2026-01-01',
    estado: 'VENCIDO',
    diasRestantes: -5,
    informe: null,
    cantidadProrrogas: 0,
    prorrogas: [],
  };

  beforeEach(async () => {
    useCaseSpy = jasmine.createSpyObj<OtorgarProrrogaUseCase>('OtorgarProrrogaUseCase', ['execute']);
    useCaseSpy.execute.and.returnValue(of(undefined));

    await TestBed.configureTestingModule({
      imports: [OtorgarProrrogaDialogComponent],
      providers: [{ provide: OtorgarProrrogaUseCase, useValue: useCaseSpy }],
    }).compileComponents();

    fixture = TestBed.createComponent(OtorgarProrrogaDialogComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('protocolId', 'proto-1');
    fixture.componentRef.setInput('hito', hitoVencido);
    fixture.detectChanges();
  });

  it('valida días como entero positivo opcional', () => {
    expect(component.diasValido()).toBeTrue();

    component.diasTexto.set('0');
    expect(component.diasValido()).toBeFalse();

    component.diasTexto.set('1.5');
    expect(component.diasValido()).toBeFalse();

    component.diasTexto.set('15');
    expect(component.diasValido()).toBeTrue();
    expect(component.diasEntero()).toBe(15);
  });

  it('pasa a confirmación y luego ejecuta el caso de uso', () => {
    const otorgadaSpy = jasmine.createSpy('otorgada');
    component.otorgada.subscribe(otorgadaSpy);

    component.diasTexto.set('10');
    component.motivoTexto.set('Motivo de prueba');

    component.alConfirmar();
    expect(component.paso()).toBe('confirmar');
    expect(useCaseSpy.execute).not.toHaveBeenCalled();

    component.alConfirmar();
    expect(useCaseSpy.execute).toHaveBeenCalledWith('proto-1', 'hito-1', {
      dias: 10,
      motivo: 'Motivo de prueba',
    });
    expect(otorgadaSpy).toHaveBeenCalled();
  });

  it('muestra mensaje de permiso en error 403', () => {
    useCaseSpy.execute.and.returnValue(
      throwError(() => new HttpErrorResponse({ status: 403, statusText: 'Forbidden' })),
    );

    component.alConfirmar();
    component.alConfirmar();

    expect(component.errorServidor()).toBe('No tiene permiso para otorgar prórrogas.');
  });

  it('muestra mensaje del servidor tal cual en error 409', () => {
    useCaseSpy.execute.and.returnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 409,
            error: { message: 'El hito ya tiene 3 prórrogas' },
          }),
      ),
    );

    component.alConfirmar();
    component.alConfirmar();

    expect(component.errorServidor()).toBe('El hito ya tiene 3 prórrogas');
  });

  describe('T14d-4: dos pasos con busy y cuerpo estándar (spec-ui F00 §11 D20, D21, D22)', () => {
    const el = (): HTMLElement => fixture.nativeElement;
    const dialogo = () => el().querySelector('[role="dialog"]') as HTMLElement;
    const botones = () => Array.from(el().querySelectorAll<HTMLButtonElement>('.dialog__button'));

    it('el paso «confirmar» usa app-confirmation-body: la pregunta y el motivo como par', () => {
      component.diasTexto.set('10');
      component.motivoTexto.set('Motivo de prueba');
      component.alConfirmar();
      fixture.detectChanges();

      const cuerpo = el().querySelector('app-confirmation-body') as HTMLElement;
      expect(cuerpo).not.toBeNull();
      expect(cuerpo.querySelector('.confirmation-body__consequence')!.textContent!.trim()).toBe(
        '¿Otorgar una prórroga de 10 días para ' +
          component.labelTipoHito(hitoVencido.tipoHito) +
          '?',
      );
      const pares = Array.from(cuerpo.querySelectorAll('.confirmation-body__pair')).map((d) =>
        d.textContent!.replace(/\s+/g, ' ').trim(),
      );
      expect(pares).toEqual(['Motivo Motivo de prueba']);
    });

    it('sin motivo no hay lista de pares', () => {
      component.alConfirmar();
      fixture.detectChanges();

      expect(el().querySelector('app-confirmation-body')).not.toBeNull();
      expect(el().querySelector('.confirmation-body__summary')).toBeNull();
    });

    it('mientras otorga: aria-busy, los dos botones deshabilitados y «Guardando…»; al terminar emite', () => {
      const respuesta = new Subject<void>();
      useCaseSpy.execute.and.returnValue(respuesta);
      const otorgadaSpy = jasmine.createSpy('otorgada');
      component.otorgada.subscribe(otorgadaSpy);

      component.alConfirmar();
      fixture.detectChanges();
      expect(dialogo().hasAttribute('aria-busy')).toBeFalse();

      (el().querySelector('.dialog__button--primary') as HTMLButtonElement).click();
      fixture.detectChanges();

      expect(dialogo().getAttribute('aria-busy')).toBe('true');
      expect(botones().every((b) => b.disabled)).toBeTrue();
      expect(botones()[1].textContent!.trim()).toBe('Guardando…');

      component.alConfirmar();
      expect(useCaseSpy.execute).toHaveBeenCalledTimes(1);

      respuesta.next();
      respuesta.complete();
      fixture.detectChanges();
      expect(otorgadaSpy).toHaveBeenCalledTimes(1);
      expect(dialogo().hasAttribute('aria-busy')).toBeFalse();
    });
  });
});
