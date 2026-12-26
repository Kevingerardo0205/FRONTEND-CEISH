import { Injectable, inject, signal } from '@angular/core';
import { NavigationStart, Router } from '@angular/router';
import { Observable, Subscriber, Subscription, filter } from 'rxjs';
import { ConfirmationRequest, ConfirmationView } from './confirmation.types';

interface OpenConfirmation {
  readonly request: ConfirmationRequest<unknown>;
  readonly subscriber: Subscriber<unknown>;
  action: Subscription | null;
}

/**
 * Confirmación de acciones irreversibles (spec-ui F00 §6.2 y §11 D18 a D20).
 *
 * `confirm()` devuelve un observable frío: al suscribirse se abre la confirmación. Al confirmar,
 * el servicio llama a `action()` y reenvía sus valores, su error o su final, así la pantalla
 * conserva sus manejadores de siempre. Cancelar, Esc o cambiar de ruta terminan el observable
 * sin emitir y sin llamar a `action()`. Una confirmación a la vez.
 *
 * El anfitrión (`<app-confirmation-host />`, montado una vez en `AppComponent`) dibuja `current()`.
 */
@Injectable({ providedIn: 'root' })
export class ConfirmationService {
  private readonly state = signal<ConfirmationView | null>(null);
  /** La confirmación abierta, o `null`. */
  readonly current = this.state.asReadonly();

  private open: OpenConfirmation | null = null;

  constructor() {
    inject(Router)
      .events.pipe(filter((e) => e instanceof NavigationStart))
      .subscribe(() => this.cancel());
  }

  confirm<T>(request: ConfirmationRequest<T>): Observable<T> {
    return new Observable<T>((subscriber) => {
      // D18: si ya hay una abierta, la nueva no se abre y termina sin emitir.
      if (this.open) {
        subscriber.complete();
        return undefined;
      }
      const entry: OpenConfirmation = {
        request: request as ConfirmationRequest<unknown>,
        subscriber: subscriber as Subscriber<unknown>,
        action: null,
      };
      this.open = entry;
      this.state.set(toView(request, false));
      return () => {
        entry.action?.unsubscribe();
        this.closeIfOpen(entry);
      };
    });
  }

  /** El botón principal: llama a la acción una sola vez y deja la confirmación en curso. */
  accept(): void {
    const entry = this.open;
    if (!entry || this.state()?.busy) return;
    this.state.set(toView(entry.request, true));
    entry.action = entry.request.action().subscribe({
      next: (value) => entry.subscriber.next(value),
      error: (err: unknown) => {
        this.closeIfOpen(entry);
        entry.subscriber.error(err);
      },
      complete: () => {
        this.closeIfOpen(entry);
        entry.subscriber.complete();
      },
    });
  }

  /** Cancelar, Esc o cambiar de ruta: sin efecto mientras la acción está en curso. */
  cancel(): void {
    const entry = this.open;
    if (!entry || this.state()?.busy) return;
    this.closeIfOpen(entry);
    entry.subscriber.complete();
  }

  private closeIfOpen(entry: OpenConfirmation): void {
    if (this.open !== entry) return;
    this.open = null;
    this.state.set(null);
  }
}

function toView(request: ConfirmationRequest<unknown>, busy: boolean): ConfirmationView {
  return {
    kind: request.kind,
    heading: request.heading,
    consequence: request.consequence,
    summary: request.summary ?? [],
    confirmLabel: request.confirmLabel,
    cancelLabel: request.cancelLabel ?? 'Cancelar',
    busyLabel: request.busyLabel ?? null,
    busy,
  };
}
