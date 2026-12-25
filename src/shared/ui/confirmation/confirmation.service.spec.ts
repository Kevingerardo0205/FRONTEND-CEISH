import { TestBed } from '@angular/core/testing';
import { NavigationStart, Router } from '@angular/router';
import { Observable, Subject, of, throwError } from 'rxjs';
import { ConfirmationService } from './confirmation.service';
import { ConfirmationRequest } from './confirmation.types';

interface Outcome<T> {
  values: T[];
  error: unknown;
  completed: boolean;
}

describe('ConfirmationService (spec-ui F00 §11 D18 a D20)', () => {
  let service: ConfirmationService;
  let navigation: Subject<unknown>;
  let calls: number;

  function request<T>(action: () => Observable<T>): ConfirmationRequest<T> {
    return {
      kind: 'envio',
      heading: 'Enviar el dictamen final',
      consequence: 'Su dictamen quedará enviado y ya no podrá editarlo.',
      summary: [{ label: 'Código', value: 'ZZ_TEST-001' }],
      confirmLabel: 'Enviar dictamen',
      action: () => {
        calls++;
        return action();
      },
    };
  }

  function open<T>(req: ConfirmationRequest<T>): Outcome<T> {
    const outcome: Outcome<T> = { values: [], error: undefined, completed: false };
    service.confirm(req).subscribe({
      next: (v) => outcome.values.push(v),
      error: (e: unknown) => (outcome.error = e),
      complete: () => (outcome.completed = true),
    });
    return outcome;
  }

  beforeEach(() => {
    navigation = new Subject();
    calls = 0;
    TestBed.configureTestingModule({
      providers: [{ provide: Router, useValue: { events: navigation.asObservable() } }],
    });
    service = TestBed.inject(ConfirmationService);
  });

  it('al suscribirse abre la confirmación con la solicitud, sin llamar a la acción', () => {
    open(request(() => of(1)));

    expect(service.current()).toEqual({
      kind: 'envio',
      heading: 'Enviar el dictamen final',
      consequence: 'Su dictamen quedará enviado y ya no podrá editarlo.',
      summary: [{ label: 'Código', value: 'ZZ_TEST-001' }],
      confirmLabel: 'Enviar dictamen',
      cancelLabel: 'Cancelar',
      busyLabel: null,
      busy: false,
    });
    expect(calls).toBe(0);
  });

  it('sin suscribirse no abre nada (observable frío)', () => {
    service.confirm(request(() => of(1)));

    expect(service.current()).toBeNull();
  });

  it('Cancelar termina sin emitir, sin llamar a la acción, y cierra', () => {
    const outcome = open(request(() => of(1)));

    service.cancel();

    expect(outcome).toEqual({ values: [], error: undefined, completed: true });
    expect(calls).toBe(0);
    expect(service.current()).toBeNull();
  });

  it('confirmar llama a la acción una vez, reenvía sus valores y cierra al terminar', () => {
    const action = new Subject<string>();
    const outcome = open(request(() => action));

    service.accept();
    expect(calls).toBe(1);
    expect(service.current()?.busy).toBeTrue();

    action.next('progreso');
    action.next('listo');
    expect(outcome.values).toEqual(['progreso', 'listo']);
    expect(service.current()?.busy).withContext('sigue abierta mientras la acción no termina').toBeTrue();

    action.complete();
    expect(outcome.completed).toBeTrue();
    expect(service.current()).toBeNull();
  });

  it('un error de la acción llega a la pantalla y cierra la confirmación', () => {
    const boom = new Error('boom');
    const outcome = open(request(() => throwError(() => boom)));

    service.accept();

    expect(outcome.error).toBe(boom);
    expect(outcome.completed).toBeFalse();
    expect(service.current()).toBeNull();
  });

  it('un segundo clic durante la acción no la llama otra vez', () => {
    open(request(() => new Subject<void>()));

    service.accept();
    service.accept();

    expect(calls).toBe(1);
  });

  it('Cancelar, Esc o cambiar de ruta no cierran mientras la acción está en curso', () => {
    const action = new Subject<number>();
    const outcome = open(request(() => action));
    service.accept();

    service.cancel();
    navigation.next(new NavigationStart(1, '/otra'));

    expect(service.current()?.busy).toBeTrue();
    expect(outcome.completed).toBeFalse();
    action.next(7);
    action.complete();
    expect(outcome).toEqual({ values: [7], error: undefined, completed: true });
  });

  it('cambiar de ruta sin acción en curso la cierra como cancelada', () => {
    const outcome = open(request(() => of(1)));

    navigation.next(new NavigationStart(1, '/otra'));

    expect(outcome).toEqual({ values: [], error: undefined, completed: true });
    expect(calls).toBe(0);
    expect(service.current()).toBeNull();
  });

  it('otro evento del router no la cierra', () => {
    open(request(() => of(1)));

    navigation.next({ type: 'otro' });

    expect(service.current()).not.toBeNull();
  });

  it('una segunda confirmación con otra abierta termina sin emitir y no reemplaza a la primera', () => {
    open(request(() => of(1)));
    const second = open({ ...request(() => of(2)), heading: 'Otra' });

    expect(second).toEqual({ values: [], error: undefined, completed: true });
    expect(service.current()?.heading).toBe('Enviar el dictamen final');
  });

  it('desuscribirse antes de confirmar la cierra sin llamar a la acción', () => {
    const sub = service.confirm(request(() => of(1))).subscribe();

    sub.unsubscribe();

    expect(service.current()).toBeNull();
    expect(calls).toBe(0);
  });

  it('desuscribirse durante la acción cancela la suscripción a la acción', () => {
    let unsubscribed = false;
    const sub = service
      .confirm(request(() => new Observable<void>(() => () => (unsubscribed = true))))
      .subscribe();
    service.accept();

    sub.unsubscribe();

    expect(unsubscribed).toBeTrue();
    expect(service.current()).toBeNull();
  });

  it('una acción que termina en el acto deja todo cerrado y permite abrir otra', () => {
    const outcome = open(request(() => of('hecho')));

    service.accept();
    expect(outcome).toEqual({ values: ['hecho'], error: undefined, completed: true });
    expect(service.current()).toBeNull();

    open(request(() => of('otra')));
    expect(service.current()).not.toBeNull();
  });

  it('cancelLabel y busyLabel propios llegan a la vista', () => {
    open({ ...request(() => of(1)), cancelLabel: 'Mantener', busyLabel: 'Subiendo…' });

    expect(service.current()?.cancelLabel).toBe('Mantener');
    expect(service.current()?.busyLabel).toBe('Subiendo…');
  });

  it('accept() y cancel() sin confirmación abierta no hacen nada', () => {
    expect(() => {
      service.accept();
      service.cancel();
    }).not.toThrow();
    expect(service.current()).toBeNull();
  });
});
