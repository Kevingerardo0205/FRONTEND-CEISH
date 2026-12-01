import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MarcaSolicitud, OpcionesSolicitud } from '@domain/entities/resolucion-contexto.entity';
import { SolicitudesCartaComponent } from './solicitudes-carta.component';

/** El mismo id en los dos grupos: vienen de tablas distintas y no deben confundirse. */
const OPCIONES: OpcionesSolicitud = {
  corregir: [
    { id: 11, codigo: 'ZZ_A', nombre: 'Protocolo de investigación' },
    { id: 12, codigo: '', nombre: 'Consentimiento informado' },
  ],
  agregar: [{ id: 11, codigo: 'REQ_11', nombre: 'Carta de interés' }],
};

describe('SolicitudesCartaComponent', () => {
  let fixture: ComponentFixture<SolicitudesCartaComponent>;
  let emitidas: MarcaSolicitud[][];
  let reintentos: number;

  const el = () => fixture.nativeElement as HTMLElement;
  const casilla = (grupo: 'CORREGIR' | 'AGREGAR', id: number) =>
    el().querySelector(`[data-grupo="${grupo}"] input[value="${id}"]`) as HTMLInputElement;

  function montar(entradas: Record<string, unknown>): void {
    fixture = TestBed.createComponent(SolicitudesCartaComponent);
    for (const [nombre, valor] of Object.entries(entradas)) fixture.componentRef.setInput(nombre, valor);
    emitidas = [];
    reintentos = 0;
    fixture.componentInstance.seleccionChange.subscribe((s) => emitidas.push(s));
    fixture.componentInstance.reintentar.subscribe(() => reintentos++);
    fixture.detectChanges();
  }

  it('muestra los grupos «Corregir» y «Agregar» con casillas y sin campos de texto', () => {
    montar({ estado: 'listo', opciones: OPCIONES });
    expect(Array.from(el().querySelectorAll('legend')).map((l) => l.textContent?.trim())).toEqual([
      'Corregir',
      'Agregar',
    ]);
    expect(el().querySelectorAll('[data-grupo="CORREGIR"] input[type="checkbox"]').length).toBe(2);
    expect(el().querySelectorAll('[data-grupo="AGREGAR"] input[type="checkbox"]').length).toBe(1);
    expect(el().querySelector('input[type="text"], textarea')).toBeNull();
    expect(el().textContent).toContain('Consentimiento informado');
  });

  it('marcar emite el par (tipo, id) del grupo donde se marcó', () => {
    montar({ estado: 'listo', opciones: OPCIONES });
    casilla('AGREGAR', 11).click();
    expect(emitidas).toEqual([[{ tipo: 'AGREGAR', id: 11 }]]);
    casilla('CORREGIR', 12).click();
    expect(emitidas[1]).toEqual([{ tipo: 'CORREGIR', id: 12 }]);
  });

  it('la marca de un grupo no marca el mismo id del otro; desmarcar quita solo ese par', () => {
    montar({
      estado: 'listo',
      opciones: OPCIONES,
      seleccion: [
        { tipo: 'CORREGIR', id: 11 },
        { tipo: 'AGREGAR', id: 11 },
      ],
    });
    expect(casilla('CORREGIR', 12).checked).toBeFalse();
    casilla('CORREGIR', 11).click();
    expect(emitidas).toEqual([[{ tipo: 'AGREGAR', id: 11 }]]);

    montar({ estado: 'listo', opciones: OPCIONES, seleccion: [{ tipo: 'CORREGIR', id: 11 }] });
    expect(casilla('CORREGIR', 11).checked).toBeTrue();
    expect(casilla('AGREGAR', 11).checked).toBeFalse();
  });

  it('un grupo vacío lo dice', () => {
    montar({ estado: 'listo', opciones: { corregir: OPCIONES.corregir, agregar: [] } });
    expect(el().querySelector('[data-grupo="AGREGAR"]')!.textContent).toContain('No hay documentos en este grupo.');
  });

  it('deshabilitado bloquea las casillas', () => {
    montar({ estado: 'listo', opciones: OPCIONES, deshabilitado: true });
    expect(casilla('CORREGIR', 11).matches(':disabled')).toBeTrue();
  });

  it('cargando: sin casillas', () => {
    montar({ estado: 'cargando' });
    expect(el().textContent).toContain('Cargando documentos…');
    expect(el().querySelector('input')).toBeNull();
  });

  it('error: muestra el mensaje y «Reintentar» lo pide de nuevo', () => {
    montar({ estado: 'error', mensajeError: 'No se pudieron cargar.' });
    expect(el().querySelector('[role="alert"]')!.textContent).toContain('No se pudieron cargar.');
    (el().querySelector('[data-testid="reintentar-opciones"]') as HTMLButtonElement).click();
    expect(reintentos).toBe(1);
  });
});
