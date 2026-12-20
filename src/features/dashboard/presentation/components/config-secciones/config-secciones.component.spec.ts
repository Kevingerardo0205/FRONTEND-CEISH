import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthFacade } from '@features/auth/facades/auth.facade';
import { ConfigSeccionesComponent } from './config-secciones.component';

describe('ConfigSeccionesComponent', () => {
  function setup(permisos: string[]) {
    TestBed.configureTestingModule({
      imports: [ConfigSeccionesComponent],
      providers: [
        provideRouter([]),
        {
          provide: AuthFacade,
          useValue: {
            hasPermission: (perm: string) => permisos.includes(perm),
          },
        },
      ],
    });
    const fixture = TestBed.createComponent(ConfigSeccionesComponent);
    fixture.componentRef.setInput('activa', 'usuarios');
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('muestra la pestaña Parámetros cuando el usuario tiene CONFIG_PARAMETROS', () => {
    const el = setup(['USUARIOS_VER', 'CONFIG_PLANTILLAS', 'CONFIG_PARAMETROS']);
    const botones = Array.from(el.querySelectorAll('button')).map((b) => b.textContent?.trim());
    expect(botones).toEqual(['Usuarios', 'Formatos', 'Parámetros']);
  });

  it('no muestra la pestaña Parámetros cuando el usuario no tiene CONFIG_PARAMETROS', () => {
    const el = setup(['USUARIOS_VER', 'CONFIG_PLANTILLAS']);
    const botones = Array.from(el.querySelectorAll('button')).map((b) => b.textContent?.trim());
    expect(botones).toEqual(['Usuarios', 'Formatos']);
  });
});
