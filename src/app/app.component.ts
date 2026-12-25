import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ConfirmationHostComponent } from '@shared/ui/confirmation/confirmation-host.component';
import { UndoToastHostComponent } from '@shared/ui/undo-toast/undo-toast.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, UndoToastHostComponent, ConfirmationHostComponent],
  template: `
    <router-outlet></router-outlet>
    <app-undo-toast-host />
    <app-confirmation-host />
  `,
})
export class AppComponent {}
