import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { of, throwError } from 'rxjs';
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
});
