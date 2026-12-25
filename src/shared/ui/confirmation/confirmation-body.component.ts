import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { ConfirmationSummaryItem } from './confirmation.types';

interface ShownItem {
  readonly label: string;
  readonly text: string | null;
  readonly list: readonly string[] | null;
}

/**
 * Cuerpo estándar de una confirmación (spec-ui F00 §11 D21): primero la consecuencia y después
 * el resumen del objeto como pares `etiqueta: valor`. Un par sin valor no se muestra; sin pares,
 * no hay lista. Lo usan el anfitrión de `ConfirmationService` y las confirmaciones de dos pasos.
 */
@Component({
  selector: 'app-confirmation-body',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <p class="confirmation-body__consequence">{{ consequence() }}</p>
    @if (items().length > 0) {
      <dl class="confirmation-body__summary">
        @for (item of items(); track item.label) {
          <div class="confirmation-body__pair">
            <dt>{{ item.label }}</dt>
            <dd>
              @if (item.list; as list) {
                <ul>
                  @for (v of list; track $index) {
                    <li>{{ v }}</li>
                  }
                </ul>
              } @else {
                {{ item.text }}
              }
            </dd>
          </div>
        }
      </dl>
    }
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .confirmation-body__consequence {
        margin: 0;
        color: var(--c-text);
      }
      .confirmation-body__summary {
        display: grid;
        gap: 0.375rem;
        margin: 1rem 0 0;
        padding: 0.75rem 1rem;
        border: 1px solid var(--c-border);
        border-radius: var(--radius-control);
        background: var(--c-bg);
      }
      .confirmation-body__pair {
        display: flex;
        flex-wrap: wrap;
        gap: 0 0.5rem;
      }
      dt {
        font-weight: 600;
        color: var(--c-text-2);
      }
      dt::after {
        content: ':';
      }
      dd {
        margin: 0;
        color: var(--c-text);
        overflow-wrap: anywhere;
      }
      ul {
        margin: 0;
        padding-left: 1.25rem;
      }
    `,
  ],
})
export class ConfirmationBodyComponent {
  readonly consequence = input.required<string>();
  readonly summary = input<readonly ConfirmationSummaryItem[]>([]);

  readonly items = computed<ShownItem[]>(() =>
    this.summary().flatMap((item): ShownItem[] => {
      const value = item.value;
      if (Array.isArray(value)) {
        const list = (value as readonly string[]).filter((v) => v.trim() !== '');
        return list.length > 0 ? [{ label: item.label, text: null, list }] : [];
      }
      const text = typeof value === 'string' ? value.trim() : '';
      return text !== '' ? [{ label: item.label, text, list: null }] : [];
    }),
  );
}
