import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { of, throwError } from 'rxjs';
import { AuthFacade } from '@features/auth/facades/auth.facade';
import { ActiveRoleFacade } from '@features/shell/application/active-role.facade';
import { GetMyAssignmentsUseCase } from '../../../application/get-my-assignments.use-case';
import { LoadPendingPeerAssignmentsUseCase } from '../../../application/load-pending-peer-assignments.use-case';
import { ObtenerAsignacionesInformeUseCase } from '../../../application/obtener-asignaciones-informe.use-case';
import { AsignacionInformeSeguimiento } from '../../../domain/asignacion-informe.entity';
import { ASIGNACION_ENTREGADA, ASIGNACION_PENDIENTE } from '../../../testing/asignacion-informe.fixtures';
import { EvaluationListPage } from './evaluation-list.page';

describe('EvaluationListPage: enlace a informes de seguimiento (F12 D2)', () => {
  let obtener: jasmine.Spy;

  function crear(rol: string, filas$ = of<AsignacionInformeSeguimiento[]>([])): HTMLElement {
    obtener = jasmine.createSpy('execute').and.returnValue(filas$);
    TestBed.configureTestingModule({
      imports: [EvaluationListPage],
      providers: [
        provideRouter([]),
        provideNoopAnimations(),
        { provide: AuthFacade, useValue: { currentUser: signal(null) } },
        { provide: ActiveRoleFacade, useValue: { activeRole: signal(rol) } },
        { provide: GetMyAssignmentsUseCase, useValue: { execute: () => of([]) } },
        { provide: LoadPendingPeerAssignmentsUseCase, useValue: { execute: () => of([]) } },
        { provide: ObtenerAsignacionesInformeUseCase, useValue: { execute: obtener } },
      ],
    });
    const fixture = TestBed.createComponent(EvaluationListPage);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  const enlace = (el: HTMLElement) =>
    el.querySelector('[data-enlace="informes-seguimiento"]') as HTMLAnchorElement | null;

  it('con rol EVALUADOR muestra «Informes de seguimiento (N pendientes)» contando solo las no entregadas', () => {
    const el = crear('EVALUADOR', of([ASIGNACION_PENDIENTE, { ...ASIGNACION_PENDIENTE, id: 13 }, ASIGNACION_ENTREGADA]));
    expect(enlace(el)?.textContent?.trim()).toContain('Informes de seguimiento (2 pendientes)');
    expect(enlace(el)?.getAttribute('href')).toBe('/dashboard/evaluations/follow-up-reports');
  });

  it('con una sola pendiente usa el singular «(1 pendiente)»', () => {
    const el = crear('EVALUADOR', of([ASIGNACION_PENDIENTE, ASIGNACION_ENTREGADA]));
    expect(enlace(el)?.textContent).toContain('Informes de seguimiento (1 pendiente)');
  });

  it('si la bandeja falla, el enlace queda sin cifra', () => {
    const el = crear('EVALUADOR', throwError(() => new Error('fuera de contrato')));
    expect(enlace(el)?.textContent).toContain('Informes de seguimiento');
    expect(enlace(el)?.textContent).not.toContain('pendiente');
  });

  it('con otro rol activo no muestra el enlace ni pide la bandeja', () => {
    const el = crear('SECRETARIA');
    expect(enlace(el)).toBeNull();
    expect(obtener).not.toHaveBeenCalled();
  });
});
