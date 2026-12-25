import { Component, inject } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Subject } from 'rxjs';
import { ConfirmationHostComponent } from './confirmation-host.component';
import { ConfirmationService } from './confirmation.service';

@Component({
  standalone: true,
  imports: [ConfirmationHostComponent],
  template: `
    <button type="button" class="opener" (click)="abrir()">Revocar acceso</button>
    <app-confirmation-host />
  `,
})
class PageComponent {
  private readonly confirmation = inject(ConfirmationService);
  readonly action = new Subject<string>();
  readonly values: string[] = [];
  completed = false;
  calls = 0;

  abrir(): void {
    this.confirmation
      .confirm({
        kind: 'peligro',
        heading: 'Revocar el acceso',
        consequence: 'La persona ya no podrá ingresar al sistema.',
        summary: [
          { label: 'Nombre', value: 'Usuario de prueba' },
          { label: 'Roles', value: '' },
        ],
        confirmLabel: 'Revocar acceso',
        action: () => {
          this.calls++;
          return this.action;
        },
      })
      .subscribe({ next: (v) => this.values.push(v), complete: () => (this.completed = true) });
  }
}

describe('ConfirmationHostComponent (spec-ui F00 §11 D18)', () => {
  let fixture: ComponentFixture<PageComponent>;
  let page: PageComponent;
  let el: HTMLElement;
  const dialog = () => el.querySelector('[role="dialog"]') as HTMLElement | null;
  const buttons = () => Array.from(dialog()!.querySelectorAll('button')) as HTMLButtonElement[];

  async function openFromButton(): Promise<HTMLButtonElement> {
    const opener = el.querySelector('.opener') as HTMLButtonElement;
    opener.focus();
    opener.click();
    fixture.detectChanges();
    await fixture.whenStable();
    return opener;
  }

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [PageComponent], providers: [provideRouter([])] });
    fixture = TestBed.createComponent(PageComponent);
    page = fixture.componentInstance;
    fixture.detectChanges();
    el = fixture.nativeElement;
    document.body.appendChild(el);
  });

  afterEach(() => el.remove());

  it('sin confirmación abierta no dibuja nada', () => {
    expect(dialog()).toBeNull();
  });

  it('dibuja el Dialog con título, variante, botones y el cuerpo estándar', async () => {
    await openFromButton();

    expect(dialog()!.querySelector('h2')?.textContent?.trim()).toBe('Revocar el acceso');
    expect(dialog()!.classList).toContain('dialog--peligro');
    expect(buttons().map((b) => b.textContent?.trim())).toEqual(['Cancelar', 'Revocar acceso']);
    expect(dialog()!.querySelector('.confirmation-body__consequence')?.textContent?.trim()).toBe(
      'La persona ya no podrá ingresar al sistema.',
    );
    expect(Array.from(dialog()!.querySelectorAll('dt')).map((d) => d.textContent?.trim())).toEqual([
      'Nombre',
    ]);
    expect(page.calls).toBe(0);
  });

  it('al abrir, el foco va a Cancelar; al cancelar, vuelve al botón que la abrió', async () => {
    const opener = await openFromButton();

    expect(document.activeElement).toBe(buttons()[0]);

    buttons()[0].click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(dialog()).toBeNull();
    expect(page.completed).toBeTrue();
    expect(page.values).toEqual([]);
    expect(page.calls).toBe(0);
    expect(document.activeElement).toBe(opener);
  });

  it('Esc la cierra como cancelada', async () => {
    await openFromButton();

    dialog()!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    fixture.detectChanges();

    expect(dialog()).toBeNull();
    expect(page.completed).toBeTrue();
    expect(page.calls).toBe(0);
  });

  it('el botón principal llama a la acción; en curso queda abierta y ocupada hasta que termina', async () => {
    await openFromButton();

    buttons()[1].click();
    fixture.detectChanges();

    expect(page.calls).toBe(1);
    expect(dialog()!.getAttribute('aria-busy')).toBe('true');
    expect(buttons().every((b) => b.disabled)).toBeTrue();
    expect(buttons()[1].textContent?.trim()).toBe('Procesando…');

    dialog()!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    fixture.detectChanges();
    expect(dialog()).withContext('Esc no la cierra en curso').not.toBeNull();

    page.action.next('revocado');
    page.action.complete();
    fixture.detectChanges();

    expect(page.values).toEqual(['revocado']);
    expect(page.completed).toBeTrue();
    expect(dialog()).toBeNull();
  });
});
