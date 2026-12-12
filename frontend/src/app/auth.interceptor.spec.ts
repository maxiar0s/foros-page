import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { authInterceptor } from './auth.interceptor';

describe('authInterceptor', () => {
  let http: HttpTestingController;
  let client: HttpClient;

  beforeEach(async () => {
    localStorage.removeItem('foro-token');
    await TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting()
      ]
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
    client = TestBed.inject(HttpClient);
  });

  afterEach(() => {
    http.verify();
    localStorage.removeItem('foro-token');
  });

  it('adds the Bearer token when there is a saved session', () => {
    localStorage.setItem('foro-token', 'token-secreto');
    client.get('/forum-api/topics').subscribe({ next: () => undefined, error: () => undefined });
    const req = http.expectOne('/forum-api/topics');
    expect(req.request.headers.get('Authorization')).toBe('Bearer token-secreto');
    req.flush([]);
  });

  it('forwards the request unchanged when there is no token', () => {
    client.get('/forum-api/topics').subscribe({ next: () => undefined, error: () => undefined });
    const req = http.expectOne('/forum-api/topics');
    expect(req.request.headers.get('Authorization')).toBeNull();
    req.flush([]);
  });
});
