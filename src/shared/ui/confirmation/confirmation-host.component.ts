import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { DialogComponent } from '../dialog/dialog.component';
import { ConfirmationBodyComponent } from './confirmation-body.component';
import { ConfirmationService } from './confirmation.service';

/**
 * Dibuja la confirmación abierta de `ConfirmationService` (spec-ui F00 §11 D18).
 * Se monta una sola vez, en el componente raíz, junto al anfitrión de UndoToast.
 */
@Component({
  selector: 'app-confirmation-host',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DialogComponent, ConfirmationBodyComponent],
  template: `
    @if (service.current(); as c) {
      <app-dialog
        [open]="true"
        [heading]="c.heading"
        [confirmLabel]="c.confirmLabel"
        [cancelLabel]="c.cancelLabel"
        [tone]="c.kind"
        [busy]="c.busy"
        [busyLabel]="c.busyLabel"
        (confirmed)="service.accept()"
        (closed)="service.cancel()"
      >
        <app-confirmation-body [consequence]="c.consequence" [summary]="c.summary" />
      </app-dialog>
    }
  `,
})
export class ConfirmationHostComponent {
  protected readonly service = inject(ConfirmationService);
}
