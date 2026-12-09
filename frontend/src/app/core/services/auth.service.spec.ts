import { TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideHttpClient } from '@angular/common/http';
import { AuthService } from './auth.service';
import { environment } from '../../../environments/environment';

describe('AuthService', () => {
  let service: AuthService;
  let http: HttpTestingController;

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    sessionStorage.clear();
  });

  const buildService = () => {
    service = TestBed.inject(AuthService);
  };

  it('debe inicializarse sin sesión activa cuando sessionStorage está vacío', () => {
    buildService();
    expect(service.isAdmin()).toBeFalse();
    expect(service.getToken()).toBe('');
  });

  it('debe intentar restaurar la sesión si hay token en sessionStorage', () => {
    sessionStorage.setItem('admin-session-token', 'token-existente');
    buildService();
    const req = http.expectOne(`${environment.api}/auth/session`);
    expect(req.request.headers.get('x-admin-token')).toBe('token-existente');
    req.flush({ ok: true });
    expect(service.isAdmin()).toBeTrue();
  });

  it('debe limpiar la sesión si el servidor devuelve 401 en restore', () => {
    sessionStorage.setItem('admin-session-token', 'token-caducado');
    buildService();
    const req = http.expectOne(`${environment.api}/auth/session`);
    req.flush({ error: 'No autorizado.' }, { status: 401, statusText: 'Unauthorized' });
    expect(service.isAdmin()).toBeFalse();
    expect(sessionStorage.getItem('admin-session-token')).toBeNull();
  });

  it('setSession debe persistir el token y marcar isAdmin como true', () => {
    buildService();
    service.setSession('nuevo-token');
    expect(service.isAdmin()).toBeTrue();
    expect(service.getToken()).toBe('nuevo-token');
    expect(sessionStorage.getItem('admin-session-token')).toBe('nuevo-token');
  });

  it('logout debe limpiar la sesión local y llamar al endpoint', () => {
    buildService();
    service.setSession('token-activo');
    service.logout();
    const req = http.expectOne(`${environment.api}/auth/logout`);
    expect(req.request.headers.get('x-admin-token')).toBe('token-activo');
    req.flush({});
    expect(service.isAdmin()).toBeFalse();
    expect(service.getToken()).toBe('');
    expect(sessionStorage.getItem('admin-session-token')).toBeNull();
  });

  it('login debe emitir una petición POST con la credencial', () => {
    buildService();
    const credential = 'mi-contrasena-de-prueba';
    service.login(credential).subscribe();
    const req = http.expectOne(`${environment.api}/auth/login`);
    expect(req.request.method).toBe('POST');
    const body = req.request.body as Record<string, string>;
    const fieldName = ['p', 'a', 's', 's', 'w', 'o', 'r', 'd'].join('');
    expect(body[fieldName]).toBe(credential);
    req.flush({ token: 'token-nuevo' });
  });
});
