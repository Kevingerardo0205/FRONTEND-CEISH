import { Injectable, inject } from '@angular/core';
import { UndoToastService } from '../../shared/ui/undo-toast/undo-toast.service';

@Injectable({
  providedIn: 'root',
})
export class NotificationService {
  private undoToast = inject(UndoToastService);

  /**
   * Muestra un aviso rápido (UndoToast) en la esquina inferior derecha
   */
  notify(message: string, type: 'success' | 'error' | 'info' = 'success'): void {
    this.undoToast.show({ message, tone: type, duration: 4000 });
  }
}
