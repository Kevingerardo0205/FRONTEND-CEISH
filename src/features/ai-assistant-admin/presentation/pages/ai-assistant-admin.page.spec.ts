import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { of, throwError } from 'rxjs';
import { MatSnackBar } from '@angular/material/snack-bar';
import { AiAssistantAdminPage } from './ai-assistant-admin.page';
import { IAiAssistantAdminRepositoryPort } from '@domain/ports/IAiAssistantAdminRepositoryPort';
import { AiAssistantSharedService } from '@shared/components/ai-assistant/ai-assistant-shared.service';
import { ConfirmationService } from '@shared/ui/confirmation/confirmation.service';

describe('AiAssistantAdminPage', () => {
  let component: AiAssistantAdminPage;
  let fixture: ComponentFixture<AiAssistantAdminPage>;
  let mockAdminRepo: jasmine.SpyObj<IAiAssistantAdminRepositoryPort>;
  let mockSnackBar: jasmine.SpyObj<MatSnackBar>;
  let sharedService: AiAssistantSharedService;

  beforeEach(async () => {
    mockAdminRepo = jasmine.createSpyObj<IAiAssistantAdminRepositoryPort>(
      'IAiAssistantAdminRepositoryPort',
      ['getConfig', 'uploadPet', 'updateRoles'],
    );
    mockSnackBar = jasmine.createSpyObj<MatSnackBar>('MatSnackBar', ['open']);

    mockAdminRepo.getConfig.and.returnValue(
      of({
        petFileName: 'Reglamento_PET_2026.pdf',
        allowedRoles: ['ADMIN_TI', 'PRESIDENTE'],
        updatedAt: new Date('2026-08-15T10:00:00Z'),
      }),
    );

    await TestBed.configureTestingModule({
      imports: [AiAssistantAdminPage, NoopAnimationsModule],
      providers: [
        { provide: IAiAssistantAdminRepositoryPort, useValue: mockAdminRepo },
        { provide: MatSnackBar, useValue: mockSnackBar },
        AiAssistantSharedService,
      ],
    }).compileComponents();

    sharedService = TestBed.inject(AiAssistantSharedService);
    spyOn(sharedService, 'clearChat');

    fixture = TestBed.createComponent(AiAssistantAdminPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create and load initial config on init', () => {
    expect(component).toBeTruthy();
    expect(component.petFileName()).toBe('Reglamento_PET_2026.pdf');
    expect(component.selectedRoles()).toEqual(['ADMIN_TI', 'PRESIDENTE']);
    expect(mockAdminRepo.getConfig).toHaveBeenCalled();
  });

  it('should toggle role in selectedRoles list', () => {
    // Agregar EVALUADOR
    component.toggleRole('EVALUADOR');
    expect(component.selectedRoles()).toContain('EVALUADOR');

    // Quitar EVALUADOR
    component.toggleRole('EVALUADOR');
    expect(component.selectedRoles()).not.toContain('EVALUADOR');
  });

  it('should upload valid PDF file successfully', () => {
    const dummyFile = new File(['dummy pdf content'], 'Nuevo_PET.pdf', { type: 'application/pdf' });
    mockAdminRepo.uploadPet.and.returnValue(
      of({
        message: 'PET actualizado',
        petFileName: 'Nuevo_PET.pdf',
        characterCount: 15400,
      }),
    );

    component.selectedFile.set(dummyFile);
    component.uploadPdf();
    TestBed.inject(ConfirmationService).accept();

    expect(mockAdminRepo.uploadPet).toHaveBeenCalledWith(dummyFile);
    expect(component.petFileName()).toBe('Nuevo_PET.pdf');
    expect(sharedService.clearChat).toHaveBeenCalled();
    expect(mockSnackBar.open).toHaveBeenCalled();
  });

  describe('confirmación del PET (F00 T14d, spec-ui §11 D17 fila 16)', () => {
    const nuevo = () => new File(['zz'], 'zz-test-pet.pdf', { type: 'application/pdf' });

    it('«Subir y Procesar PET» abre la confirmación «peligro» con el PET actual y el nuevo, sin subir', () => {
      component.selectedFile.set(nuevo());

      component.uploadPdf();

      expect(TestBed.inject(ConfirmationService).current()).toEqual(
        jasmine.objectContaining({
          kind: 'peligro',
          heading: 'Reemplazar el PET del asistente',
          consequence:
            'El asistente usará esta normativa desde ahora, para todos los roles; el PET anterior no se guarda.',
          confirmLabel: 'Subir PET',
          summary: [
            { label: 'PET actual', value: 'Reglamento_PET_2026.pdf' },
            { label: 'Archivo nuevo', value: 'zz-test-pet.pdf' },
          ],
        }),
      );
      expect(mockAdminRepo.uploadPet).not.toHaveBeenCalled();
      expect(component.isLoadingPet()).toBeFalse();
      TestBed.inject(ConfirmationService).cancel();
    });

    it('Cancelar no sube, no limpia el chat y conserva el archivo elegido', () => {
      component.selectedFile.set(nuevo());

      component.uploadPdf();
      TestBed.inject(ConfirmationService).cancel();

      expect(mockAdminRepo.uploadPet).not.toHaveBeenCalled();
      expect(sharedService.clearChat).not.toHaveBeenCalled();
      expect(component.selectedFile()?.name).toBe('zz-test-pet.pdf');
      expect(component.petFileName()).toBe('Reglamento_PET_2026.pdf');
    });

    // El par vacío «PET actual» lo descarta ConfirmationBodyComponent al dibujar (su propio spec).
    it('sin PET previo también confirma antes de subir', () => {
      component.petFileName.set('');
      component.selectedFile.set(nuevo());

      component.uploadPdf();

      expect(TestBed.inject(ConfirmationService).current()?.heading).toBe(
        'Reemplazar el PET del asistente',
      );
      expect(mockAdminRepo.uploadPet).not.toHaveBeenCalled();
      TestBed.inject(ConfirmationService).cancel();
    });
  });

  it('should save roles configuration successfully', () => {
    mockAdminRepo.updateRoles.and.returnValue(
      of({
        message: 'Roles actualizados',
        allowedRoles: ['ADMIN_TI', 'PRESIDENTE', 'SECRETARIA'],
      }),
    );

    component.selectedRoles.set(['ADMIN_TI', 'PRESIDENTE', 'SECRETARIA']);
    component.saveRolesConfig();

    expect(mockAdminRepo.updateRoles).toHaveBeenCalledWith([
      'ADMIN_TI',
      'PRESIDENTE',
      'SECRETARIA',
    ]);
    expect(sharedService.clearChat).toHaveBeenCalled();
    expect(mockSnackBar.open).toHaveBeenCalled();
  });

  it('should reset roles configuration to initial', () => {
    component.selectedRoles.set(['INVESTIGADOR']);
    component.resetRolesConfig();

    expect(component.selectedRoles()).toEqual(['ADMIN_TI', 'PRESIDENTE']);
    expect(mockSnackBar.open).toHaveBeenCalled();
  });
});
