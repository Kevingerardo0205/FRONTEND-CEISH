import { HTTP_INTERCEPTORS } from '@angular/common/http';
import { Provider } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router } from '@angular/router';
import { AuthFacade } from '@features/auth/facades/auth.facade';
import { RoleHome } from '@infrastructure/guards/role-home.guard';
import { ErrorInterceptor } from '@infrastructure/interceptors/error.interceptor';

/**
 * Apoyo de pruebas (TSK F-1): registra el ErrorInterceptor real para que la etapa Resolución se pruebe
 * con la forma de error que entrega la aplicación, no con objetos armados a mano. Solo se simulan
 * las piezas de interfaz que el interceptor toca (avisos, diálogo, navegación y sesión).
 */
export function proveedoresErrorInterceptor(
  router: Pick<Router, 'navigate' | 'navigateByUrl'>,
): Provider[] {
  return [
    { provide: HTTP_INTERCEPTORS, useClass: ErrorInterceptor, multi: true },
    { provide: Router, useValue: router },
    { provide: RoleHome, useValue: { urlTree: () => 'inicio-del-rol-activo' } },
    { provide: MatSnackBar, useValue: { open: () => undefined } },
    { provide: MatDialog, useValue: { openDialogs: [], open: () => undefined, closeAll: () => undefined } },
    { provide: AuthFacade, useValue: { logout: () => undefined } },
  ];
}

/** Cuerpo de error del filtro global del backend (`http-exception.filter.ts`). */
export function cuerpoErrorBackend(status: number, message: string | string[]) {
  return {
    statusCode: status,
    timestamp: '2026-12-01T00:00:00.000Z',
    path: '/api/resolutions',
    error: { statusCode: status, message },
  };
}
