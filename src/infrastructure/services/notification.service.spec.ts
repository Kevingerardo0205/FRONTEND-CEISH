import { TestBed } from '@angular/core/testing';
import { UndoToastService } from '../../shared/ui/undo-toast/undo-toast.service';
import { NotificationService } from './notification.service';

describe('NotificationService', () => {
  let service: NotificationService;
  let undoToast: jasmine.SpyObj<UndoToastService>;

  beforeEach(() => {
    undoToast = jasmine.createSpyObj<UndoToastService>('UndoToastService', ['show']);
    TestBed.configureTestingModule({
      providers: [
        { provide: UndoToastService, useValue: undoToast },
      ],
    });
    service = TestBed.inject(NotificationService);
  });

  it('notify() muestra el aviso con UndoToast (éxito por defecto, 4 s)', () => {
    service.notify('Usuario guardado');

    expect(undoToast.show).toHaveBeenCalledWith({
      message: 'Usuario guardado',
      tone: 'success',
      duration: 4000,
    });
  });

  it('notify() conserva el tipo de aviso', () => {
    service.notify('No se pudo guardar', 'error');
    service.notify('Sin cambios', 'info');

    expect(undoToast.show.calls.argsFor(0)[0].tone).toBe('error');
    expect(undoToast.show.calls.argsFor(1)[0].tone).toBe('info');
  });
});
