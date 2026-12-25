import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ConfirmationBodyComponent } from './confirmation-body.component';
import { ConfirmationSummaryItem } from './confirmation.types';

describe('ConfirmationBodyComponent (spec-ui F00 §11 D21)', () => {
  let fixture: ComponentFixture<ConfirmationBodyComponent>;
  let el: HTMLElement;

  function render(consequence: string, summary?: ConfirmationSummaryItem[]): void {
    fixture = TestBed.createComponent(ConfirmationBodyComponent);
    fixture.componentRef.setInput('consequence', consequence);
    if (summary) fixture.componentRef.setInput('summary', summary);
    fixture.detectChanges();
    el = fixture.nativeElement;
  }

  const pairs = () =>
    Array.from(el.querySelectorAll('.confirmation-body__pair')).map((p) => ({
      label: p.querySelector('dt')?.textContent?.trim(),
      value: p.querySelector('dd')?.textContent?.trim().replace(/\s+/g, ' '),
      list: Array.from(p.querySelectorAll('li')).map((li) => li.textContent?.trim()),
    }));

  it('primero la consecuencia y después el resumen como lista de definiciones', () => {
    render('La resolución quedará emitida.', [
      { label: 'Código', value: 'ZZ_TEST-001' },
      { label: 'Resultado', value: 'Aprobado' },
    ]);

    const children = Array.from(el.children);
    expect(children[0].tagName).toBe('P');
    expect(children[0].textContent?.trim()).toBe('La resolución quedará emitida.');
    expect(children[1].tagName).toBe('DL');
    expect(pairs()).toEqual([
      { label: 'Código', value: 'ZZ_TEST-001', list: [] },
      { label: 'Resultado', value: 'Aprobado', list: [] },
    ]);
  });

  it('un valor con varios elementos va como lista', () => {
    render('Cada evaluador recibirá su oficio.', [
      { label: 'Evaluadores', value: ['Evaluador A — Salud', 'Evaluador B — Jurídico'] },
    ]);

    expect(pairs()[0].list).toEqual(['Evaluador A — Salud', 'Evaluador B — Jurídico']);
  });

  it('un par sin valor (vacío, solo espacios, nulo o lista vacía) no se muestra', () => {
    render('Consecuencia.', [
      { label: 'Vacío', value: '' },
      { label: 'Espacios', value: '   ' },
      { label: 'Nulo', value: null },
      { label: 'Indefinido', value: undefined },
      { label: 'Lista vacía', value: [] },
      { label: 'Lista de espacios', value: [' ', ''] },
      { label: 'Archivo', value: '  informe.pdf ' },
    ]);

    expect(pairs()).toEqual([{ label: 'Archivo', value: 'informe.pdf', list: [] }]);
  });

  it('sin pares no hay lista', () => {
    render('Consecuencia.', [{ label: 'Vacío', value: '' }]);
    expect(el.querySelector('dl')).toBeNull();

    render('Consecuencia.');
    expect(el.querySelector('dl')).toBeNull();
  });
});
