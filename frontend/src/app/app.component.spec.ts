import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { AppComponent } from './app.component';

describe('AppComponent validation and startup', () => {
  let http: HttpTestingController;

  beforeEach(async () => {
    localStorage.removeItem('foro-token');
    await TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()]
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('does not request authenticated forum data when there is no saved token', () => {
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();

    http.expectNone('/forum-api/categories');
    http.expectNone('/forum-api/topics');
    fixture.destroy();
  });

  it('disables publishing and sends no request for whitespace-only topic fields', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const app = fixture.componentInstance;
    app.identity = { id: 1, username: 'member', role: 'USER' };
    app.screen = 'forum';
    app.topicFormOpen = true;
    app.topicDraft = { title: '   ', body: '\n\t', categoryId: 1 };
    fixture.detectChanges();

    const buttons = fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>;
    const publish = Array.from(buttons).find(button => button.textContent?.trim() === 'Publicar');
    if (!publish) throw new Error('No se encontró el botón Publicar');
    expect(publish.disabled).toBeTrue();
    app.saveTopic();
    http.expectNone('/forum-api/topics');
    fixture.destroy();
  });

  it('requests password recovery without exposing whether the email is registered', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const app = fixture.componentInstance;
    app.screen = 'recovery';
    app.recoveryEmail = 'member@example.test';
    app.requestRecovery();
    const request = http.expectOne('/users-api/auth/recover');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ email: 'member@example.test' });
    request.flush({ message: 'If the account exists, recovery instructions will be sent.' }, { status: 202, statusText: 'Accepted' });
    expect(app.screen).toBe('login');
    expect(app.notice).toContain('Si existe una cuenta');
    fixture.destroy();
  });

  it('submits the reset token and validated new password without storing authentication', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const app = fixture.componentInstance;
    app.screen = 'reset';
    app.resetData = { token: 'opaque-reset-token', password: 'Strong-pass-123!', confirm: 'Strong-pass-123!' };
    app.resetPassword();
    const request = http.expectOne('/users-api/auth/reset-password');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ token: 'opaque-reset-token', password: 'Strong-pass-123!' });
    request.flush(null, { status: 204, statusText: 'No Content' });
    expect(app.screen).toBe('login');
    expect(localStorage.getItem('foro-token')).toBeNull();
    fixture.destroy();
  });

  it('routes administrator topic removal through the moderation service', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const app = fixture.componentInstance;
    app.identity = { id: 1, username: 'admin', role: 'ADMIN' };
    const topic = { id: 12, title: 'Tema moderado', body: 'Contenido', authorId: 2, category: { id: 1, name: 'Ayuda' }, createdAt: '' };
    spyOn(window, 'confirm').and.returnValue(true);

    app.deleteTopic(topic);

    const request = http.expectOne('/moderation-api/topics/12');
    expect(request.request.method).toBe('DELETE');
    request.flush(null, { status: 204, statusText: 'No Content' });
    expect(app.topics).toEqual([]);
    fixture.destroy();
  });

  it('keeps owner topic removal on the forum service', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const app = fixture.componentInstance;
    app.identity = { id: 2, username: 'member', role: 'USER' };
    const topic = { id: 12, title: 'Mi tema', body: 'Contenido', authorId: 2, category: { id: 1, name: 'Ayuda' }, createdAt: '' };
    app.topics = [topic];
    spyOn(window, 'confirm').and.returnValue(true);

    app.deleteTopic(topic);

    const request = http.expectOne('/forum-api/topics/12');
    expect(request.request.method).toBe('DELETE');
    request.flush(null, { status: 204, statusText: 'No Content' });
    expect(app.topics).toEqual([]);
    fixture.destroy();
  });

  it('routes administrator comment removal through moderation and owner removal through forum', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const app = fixture.componentInstance;
    const topic = { id: 12, title: 'Tema', body: 'Contenido', authorId: 2, category: { id: 1, name: 'Ayuda' }, createdAt: '' };
    const comment = { id: 34, body: 'Comentario', authorId: 2, createdAt: '' };
    spyOn(window, 'confirm').and.returnValue(true);

    app.identity = { id: 1, username: 'admin', role: 'ADMIN' };
    app.comments = [comment];
    app.commentCounts[topic.id] = 1;
    app.deleteComment(topic, comment);
    const adminRequest = http.expectOne('/moderation-api/topics/12/comments/34');
    expect(adminRequest.request.method).toBe('DELETE');
    adminRequest.flush(null, { status: 204, statusText: 'No Content' });

    app.identity = { id: 2, username: 'member', role: 'USER' };
    app.comments = [comment];
    app.commentCounts[topic.id] = 1;
    app.deleteComment(topic, comment);
    const ownerRequest = http.expectOne('/forum-api/topics/12/comments/34');
    expect(ownerRequest.request.method).toBe('DELETE');
    ownerRequest.flush(null, { status: 204, statusText: 'No Content' });
    expect(app.comments).toEqual([]);
    expect(app.commentCounts[topic.id]).toBe(0);
    fixture.destroy();
  });

  it('disables commenting for whitespace-only content and sends no request', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const app = fixture.componentInstance;
    app.identity = { id: 1, username: 'member', role: 'USER' };
    app.screen = 'forum';
    app.topics = [{ id: 1, title: 'Tema', body: 'Contenido', authorId: 2, category: { id: 1, name: 'Ayuda' }, createdAt: '' }];
    app.openTopicId = 1;
    app.commentDraft = '   ';
    fixture.detectChanges();

    const commentInput = fixture.nativeElement.querySelector('#comment-1') as HTMLInputElement;
    const commentButton = commentInput.closest('form')?.querySelector('button') as HTMLButtonElement;
    expect(commentButton.disabled).toBeTrue();
    app.addComment(app.topics[0]);
    http.expectNone('/forum-api/topics/1/comments');
    fixture.destroy();
  });
});

describe('AppComponent Semana 8 — flujos completos', () => {
  let http: HttpTestingController;
  const member = { id: 2, username: 'member', role: 'USER' as const };
  const admin = { id: 1, username: 'admin', role: 'ADMIN' as const };
  const category = { id: 1, name: 'Ayuda' };
  const topic = { id: 12, title: 'Tema uno', body: 'Contenido', authorId: 2, category, createdAt: '2026-01-01T00:00:00Z' };
  const topic2 = { id: 13, title: 'Tema dos', body: 'Otro', authorId: 1, category: { id: 2, name: 'Anuncios' }, createdAt: '2026-01-02T00:00:00Z' };
  const comment = { id: 34, body: 'Comentario', authorId: 2, createdAt: '2026-01-01T00:00:00Z' };

  beforeEach(async () => {
    localStorage.removeItem('foro-token');
    window.location.hash = '';
    await TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()]
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => { http.verify(); localStorage.removeItem('foro-token'); window.location.hash = ''; });

  function createApp() {
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    return { fixture, app: fixture.componentInstance };
  }
  function flushForum(topics: unknown[] = []) {
    http.expectOne('/forum-api/categories').flush([category]);
    http.expectOne('/forum-api/topics').flush(topics);
    topics.forEach((t) => http.expectOne(`/forum-api/topics/${(t as { id: number }).id}/comments`).flush([]));
  }
  it('ngOnInit con token válido carga identidad, perfil y foro', () => {
    localStorage.setItem('foro-token', 'tok');
    const { app, fixture } = createApp();
    http.expectOne('/users-api/auth/me').flush(member);
    http.expectOne('/users-api/users/me').flush({ ...member, email: 'm@test.cl' });
    flushForum([topic]);
    expect(app.identity?.username).toBe('member');
    expect(app.screen).toBe('forum');
    expect(app.profile.email).toBe('m@test.cl');
    expect(app.categories.length).toBe(1);
    expect(app.topics.length).toBe(1);
    fixture.destroy();
  });

  it('ngOnInit con token inválido cierra sesión sin aviso', () => {
    localStorage.setItem('foro-token', 'tok-mal');
    const { app, fixture } = createApp();
    http.expectOne('/users-api/auth/me').flush({ detail: 'No autorizado' }, { status: 401, statusText: 'Unauthorized' });
    expect(app.identity).toBeNull();
    expect(app.screen).toBe('login');
    expect(app.notice).toBe('');
    expect(localStorage.getItem('foro-token')).toBeNull();
    fixture.destroy();
  });

  it('ngOnInit detecta resetToken en el hash y abre la pantalla reset', () => {
    window.location.hash = '#resetToken=tok-xyz';
    const { app, fixture } = createApp();
    expect(app.screen).toBe('reset');
    expect(app.resetData.token).toBe('tok-xyz');
    fixture.destroy();
  });

  it('login exitoso guarda el token, carga perfil y foro, y avisa bienvenida', () => {
    const { app, fixture } = createApp();
    app.loginData = { username: 'member', password: 'DemoPass123!' };
    app.login();
    const loginReq = http.expectOne('/users-api/auth/login');
    expect(loginReq.request.method).toBe('POST');
    loginReq.flush({ token: 'tok-nuevo' });
    http.expectOne('/users-api/auth/me').flush(member);
    http.expectOne('/users-api/users/me').flush({ ...member, email: 'm@test.cl' });
    flushForum([]);
    expect(localStorage.getItem('foro-token')).toBe('tok-nuevo');
    expect(app.notice).toContain('Bienvenido');
    expect(app.error).toBeFalse();
    fixture.destroy();
  });

  it('login con credenciales rechazadas muestra el detalle del error', () => {
    const { app, fixture } = createApp();
    app.loginData = { username: 'member', password: 'mala' };
    app.login();
    http.expectOne('/users-api/auth/login').flush({ detail: 'Credenciales inválidas' }, { status: 401, statusText: 'Unauthorized' });
    expect(app.notice).toBe('Credenciales inválidas');
    expect(app.error).toBeTrue();
    expect(localStorage.getItem('foro-token')).toBeNull();
    fixture.destroy();
  });

  it('login cuyo /me falla tras autenticar muestra el error', () => {
    const { app, fixture } = createApp();
    app.login();
    http.expectOne('/users-api/auth/login').flush({ token: 'tok' });
    http.expectOne('/users-api/auth/me').flush({ message: 'Error de identidad' }, { status: 500, statusText: 'Error' });
    expect(app.notice).toBe('Error de identidad');
    fixture.destroy();
  });

  it('register exitoso limpia el formulario y vuelve a login con aviso', () => {
    const { app, fixture } = createApp();
    app.registerData = { username: 'nuevo', email: 'n@test.cl', password: 'DemoPass123!', confirm: 'DemoPass123!' };
    app.register();
    const req = http.expectOne('/users-api/auth/register');
    expect(req.request.body).toEqual({ username: 'nuevo', email: 'n@test.cl', password: 'DemoPass123!' });
    req.flush({}, { status: 201, statusText: 'Created' });
    expect(app.registerData.username).toBe('');
    expect(app.screen).toBe('login');
    expect(app.notice).toContain('Cuenta creada');
    fixture.destroy();
  });

  it('fail cubre error sin conexión (status 0), message y fallback genérico', () => {
    const { app, fixture } = createApp();
    app.registerData = { username: 'x', email: 'x@test.cl', password: 'DemoPass123!', confirm: 'DemoPass123!' };
    app.register();
    http.expectOne('/users-api/auth/register').flush(null, { status: 0, statusText: '' });
    expect(app.notice).toContain('No se pudo conectar');
    app.register();
    http.expectOne('/users-api/auth/register').flush({ message: 'Correo en uso' }, { status: 409, statusText: 'Conflict' });
    expect(app.notice).toBe('Correo en uso');
    app.register();
    http.expectOne('/users-api/auth/register').flush({}, { status: 400, statusText: 'Bad' });
    expect(app.notice).toBe('No se pudo completar la solicitud.');
    expect(app.error).toBeTrue();
    fixture.destroy();
  });

  it('logout limpia token e identidad y avisa el cierre', () => {
    const { app, fixture } = createApp();
    localStorage.setItem('foro-token', 'tok');
    app.identity = member;
    app.screen = 'forum';
    app.logout();
    expect(localStorage.getItem('foro-token')).toBeNull();
    expect(app.identity).toBeNull();
    expect(app.screen).toBe('login');
    expect(app.notice).toBe('Sesión cerrada.');
    fixture.destroy();
  });

  it('go limpia avisos y al ir al foro recarga categorías y temas', () => {
    const { app, fixture } = createApp();
    app.notice = 'aviso'; app.error = true;
    app.go('register');
    expect(app.notice).toBe(''); expect(app.error).toBeFalse(); expect(app.screen).toBe('register');
    app.go('forum');
    flushForum([topic, topic2]);
    expect(app.topics.length).toBe(2);
    expect(app.commentCounts[12]).toBe(0);
    fixture.destroy();
  });

  it('showRecovery precarga el correo del perfil; requestRecovery fallido avisa', () => {
    const { app, fixture } = createApp();
    app.profile = { ...member, email: 'yo@test.cl' };
    app.showRecovery();
    expect(app.recoveryEmail).toBe('yo@test.cl');
    expect(app.screen).toBe('recovery');
    app.requestRecovery();
    http.expectOne('/users-api/auth/recover').flush({ detail: 'Sin conexión' }, { status: 0, statusText: '' });
    expect(app.notice).toContain('No se pudo conectar');
    fixture.destroy();
  });

  it('resetPassword no envía nada sin token, con clave inválida o sin confirmar', () => {
    const { app, fixture } = createApp();
    app.resetData = { token: '', password: 'DemoPass123!', confirm: 'DemoPass123!' };
    app.resetPassword();
    app.resetData = { token: 't', password: 'debil', confirm: 'debil' };
    app.resetPassword();
    app.resetData = { token: 't', password: 'DemoPass123!', confirm: 'otra' };
    app.resetPassword();
    http.expectNone('/users-api/auth/reset-password');
    fixture.destroy();
  });

  it('resetPassword fallido avisa el error', () => {
    const { app, fixture } = createApp();
    app.resetData = { token: 'tok-viejo', password: 'DemoPass123!', confirm: 'DemoPass123!' };
    app.resetPassword();
    http.expectOne('/users-api/auth/reset-password').flush({ detail: 'Token expirado' }, { status: 401, statusText: 'Unauthorized' });
    expect(app.notice).toBe('Token expirado');
    expect(app.error).toBeTrue();
    fixture.destroy();
  });

  it('saveProfile exitoso actualiza el perfil; fallido conserva el aviso de error', () => {
    const { app, fixture } = createApp();
    app.profile = { ...member, email: 'nuevo@test.cl' };
    app.saveProfile();
    const req = http.expectOne(req2 => req2.url === '/users-api/users/me' && req2.method === 'PUT');
    req.flush({ ...member, email: 'nuevo@test.cl' });
    expect(app.notice).toContain('Perfil actualizado');
    app.saveProfile();
    http.expectOne(req2 => req2.url === '/users-api/users/me' && req2.method === 'PUT')
      .flush({ detail: 'Correo en uso' }, { status: 409, statusText: 'Conflict' });
    expect(app.notice).toBe('Correo en uso');
    fixture.destroy();
  });

  it('loadTopics envía search recortado como parámetro y cuenta comentarios', () => {
    const { app, fixture } = createApp();
    app.search = '  hola  ';
    app.loadTopics();
    const req = http.expectOne(r => r.url === '/forum-api/topics' && r.params.get('search') === 'hola');
    req.flush([topic]);
    http.expectOne('/forum-api/topics/12/comments').flush([comment, comment]);
    expect(app.commentCounts[12]).toBe(2);
    expect(app.topics[0].title).toBe('Tema uno');
    fixture.destroy();
  });

  it('loadTopics sin búsqueda no envía parámetro; y el error se notifica', () => {
    const { app, fixture } = createApp();
    app.search = '   ';
    app.loadTopics();
    const req = http.expectOne(r => r.url === '/forum-api/topics');
    expect(req.request.params.has('search')).toBeFalse();
    req.flush({ detail: 'Fallo foro' }, { status: 500, statusText: 'Error' });
    expect(app.notice).toBe('Fallo foro');
    fixture.destroy();
  });

  it('toggleComments abre, carga comentarios y vuelve a cerrar sin nueva petición', () => {
    const { app, fixture } = createApp();
    app.toggleComments(topic);
    http.expectOne('/forum-api/topics/12/comments').flush([comment]);
    expect(app.openTopicId).toBe(12);
    expect(app.comments.length).toBe(1);
    app.toggleComments(topic);
    expect(app.openTopicId).toBeNull();
    http.expectNone('/forum-api/topics/12/comments');
    fixture.destroy();
  });

  it('toggleComments fallido notifica el error', () => {
    const { app, fixture } = createApp();
    app.toggleComments(topic);
    http.expectOne('/forum-api/topics/12/comments').flush({ detail: 'Sin permiso' }, { status: 403, statusText: 'Forbidden' });
    expect(app.notice).toBe('Sin permiso');
    fixture.destroy();
  });

  it('addComment exitoso limpia el borrador, recarga comentarios y suma el contador', () => {
    const { app, fixture } = createApp();
    app.openTopicId = 12;
    app.commentCounts[12] = 1;
    app.commentDraft = '  Mi aporte  ';
    app.addComment(topic);
    const req = http.expectOne('/forum-api/topics/12/comments');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ body: 'Mi aporte' });
    req.flush({ ...comment, body: 'Mi aporte' });
    http.expectOne('/forum-api/topics/12/comments').flush([comment, comment]);
    expect(app.commentDraft).toBe('');
    expect(app.commentCounts[12]).toBe(2);
    fixture.destroy();
  });

  it('addComment fallido notifica y conserva el borrador', () => {
    const { app, fixture } = createApp();
    app.openTopicId = 12;
    app.commentDraft = 'texto';
    app.addComment(topic);
    http.expectOne('/forum-api/topics/12/comments').flush({}, { status: 500, statusText: 'Error' });
    expect(app.notice).toBe('No se pudo completar la solicitud.');
    expect(app.commentDraft).toBe('texto');
    fixture.destroy();
  });

  it('newTopic abre el formulario limpio y saveTopic publica y recarga', () => {
    const { app, fixture } = createApp();
    app.topicDraft = { title: 'viejo', body: 'viejo', categoryId: 9 };
    app.newTopic();
    expect(app.topicFormOpen).toBeTrue();
    expect(app.topicDraft).toEqual({ title: '', body: '', categoryId: null });
    app.topicDraft = { title: '  Título  ', body: '  Cuerpo  ', categoryId: 1 };
    app.saveTopic();
    const req = http.expectOne('/forum-api/topics');
    expect(req.request.body).toEqual({ title: 'Título', body: 'Cuerpo', categoryId: 1 });
    req.flush(topic, { status: 201, statusText: 'Created' });
    http.expectOne('/forum-api/topics').flush([topic]);
    http.expectOne('/forum-api/topics/12/comments').flush([]);
    expect(app.topicFormOpen).toBeFalse();
    expect(app.notice).toContain('Tema publicado');
    fixture.destroy();
  });

  it('saveTopic sin categoría no envía petición; y el fallo se notifica', () => {
    const { app, fixture } = createApp();
    app.topicDraft = { title: 'T', body: 'B', categoryId: null };
    app.saveTopic();
    http.expectNone('/forum-api/topics');
    app.topicDraft = { title: 'T', body: 'B', categoryId: 1 };
    app.saveTopic();
    http.expectOne('/forum-api/topics').flush({ detail: 'Categoría inválida' }, { status: 400, statusText: 'Bad' });
    expect(app.notice).toBe('Categoría inválida');
    fixture.destroy();
  });

  it('canModerate: ADMIN todo, autor lo suyo, resto no, sin sesión no', () => {
    const { app, fixture } = createApp();
    expect(app.canModerate(2)).toBeFalse();
    app.identity = member;
    expect(app.canModerate(2)).toBeTrue();
    expect(app.canModerate(1)).toBeFalse();
    app.identity = admin;
    expect(app.canModerate(999)).toBeTrue();
    fixture.destroy();
  });

  it('visibleTopics filtra por categoría y sin filtro muestra todo', () => {
    const { app, fixture } = createApp();
    app.topics = [topic, topic2];
    expect(app.visibleTopics.length).toBe(2);
    app.categoryFilter = '1';
    expect(app.visibleTopics.map(t => t.id)).toEqual([12]);
    app.categoryFilter = '99';
    expect(app.visibleTopics).toEqual([]);
    app.categoryFilter = '';
    expect(app.visibleTopics.length).toBe(2);
    fixture.destroy();
  });

  it('passwordValid y passwordValidForReset reflejan las reglas completas', () => {
    const { app, fixture } = createApp();
    app.registerData.password = 'debil';
    expect(app.passwordValid).toBeFalse();
    app.registerData.password = 'DemoPass123!';
    expect(app.passwordValid).toBeTrue();
    app.resetData.password = 'sinmayuscula1!';
    expect(app.passwordValidForReset).toBeFalse();
    app.resetData.password = 'DemoPass123!';
    expect(app.passwordValidForReset).toBeTrue();
    expect(app.passwordRules('Abc1!xyz').special).toBeTrue();
    expect(app.isNonBlank('  x ')).toBeTrue();
    expect(app.isNonBlank('   ')).toBeFalse();
    fixture.destroy();
  });

  it('deleteTopic cancelado por confirmación no envía petición', () => {
    const { app, fixture } = createApp();
    app.identity = admin;
    spyOn(window, 'confirm').and.returnValue(false);
    app.deleteTopic(topic);
    http.expectNone('/moderation-api/topics/12');
    fixture.destroy();
  });

  it('deleteTopic fallido notifica el error', () => {
    const { app, fixture } = createApp();
    app.identity = member;
    app.topics = [topic];
    spyOn(window, 'confirm').and.returnValue(true);
    app.deleteTopic(topic);
    http.expectOne('/forum-api/topics/12').flush({ detail: 'No autorizado' }, { status: 403, statusText: 'Forbidden' });
    expect(app.notice).toBe('No autorizado');
    expect(app.topics.length).toBe(1);
    fixture.destroy();
  });

  it('deleteComment cancelado no envía petición y el fallo notifica', () => {
    const { app, fixture } = createApp();
    app.identity = admin;
    const confirmSpy = spyOn(window, 'confirm').and.returnValue(false);
    app.deleteComment(topic, comment);
    http.expectNone('/moderation-api/topics/12/comments/34');
    confirmSpy.and.returnValue(true);
    app.comments = [comment]; app.commentCounts[12] = 1;
    app.deleteComment(topic, comment);
    http.expectOne('/moderation-api/topics/12/comments/34').flush({ detail: 'Fallo' }, { status: 500, statusText: 'Error' });
    expect(app.notice).toBe('Fallo');
    fixture.destroy();
  });

  it('addCategory ignora vacías, publica válidas y recarga el foro', () => {
    const { app, fixture } = createApp();
    app.categoryDraft = '   ';
    app.addCategory();
    http.expectNone('/forum-api/categories');
    app.categoryDraft = '  Deportes  ';
    app.addCategory();
    const req = http.expectOne(r => r.url === '/forum-api/categories' && r.method === 'POST');
    expect(req.request.body).toEqual({ name: 'Deportes' });
    req.flush({ id: 9, name: 'Deportes' }, { status: 201, statusText: 'Created' });
    flushForum([]);
    expect(app.categoryDraft).toBe('');
    fixture.destroy();
  });

  it('addCategory fallido notifica el error', () => {
    const { app, fixture } = createApp();
    app.categoryDraft = 'X';
    app.addCategory();
    http.expectOne(r => r.url === '/forum-api/categories' && r.method === 'POST')
      .flush({ detail: 'Duplicada' }, { status: 409, statusText: 'Conflict' });
    expect(app.notice).toBe('Duplicada');
    fixture.destroy();
  });

  it('deleteCategory: cancelar no envía, confirmar elimina y recarga; fallo notifica', () => {
    const { app, fixture } = createApp();
    const confirmSpy = spyOn(window, 'confirm').and.returnValue(false);
    app.deleteCategory(category);
    http.expectNone('/forum-api/categories/1');
    confirmSpy.and.returnValue(true);
    app.deleteCategory(category);
    http.expectOne('/forum-api/categories/1').flush(null, { status: 204, statusText: 'No Content' });
    flushForum([]);
    app.deleteCategory(category);
    http.expectOne('/forum-api/categories/1').flush({ detail: 'En uso' }, { status: 409, statusText: 'Conflict' });
    expect(app.notice).toBe('En uso');
    fixture.destroy();
  });

  it('loadUsers carga la lista admin y notifica el fallo', () => {
    const { app, fixture } = createApp();
    app.loadUsers();
    http.expectOne('/users-api/users').flush([{ id: 2, username: 'member', email: 'm@test.cl', role: 'USER' }]);
    expect(app.users.length).toBe(1);
    app.loadUsers();
    http.expectOne('/users-api/users').flush({ detail: 'Solo admin' }, { status: 403, statusText: 'Forbidden' });
    expect(app.notice).toBe('Solo admin');
    fixture.destroy();
  });

  it('renderiza login, registro con reglas, foro con temas y perfil en el DOM', async () => {
    const { app, fixture } = createApp();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('h1')?.textContent).toContain('Iniciar sesión');

    app.go('register');
    fixture.detectChanges();
    const ruleItems = fixture.nativeElement.querySelectorAll('#password-rules li');
    expect(ruleItems.length).toBe(5);
    expect(fixture.nativeElement.querySelector('#reg-password')).toBeTruthy();

    app.identity = member;
    app.screen = 'forum';
    app.topics = [topic];
    app.commentCounts = { 12: 1 };
    app.openTopicId = 12;
    app.comments = [comment];
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Tema uno');
    expect(fixture.nativeElement.textContent).toContain('Comentarios (1)');

    app.screen = 'profile';
    app.profile.email = 'm@test.cl';
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const emailInput = fixture.nativeElement.querySelector('#profile-email') as HTMLInputElement;
    expect(emailInput?.value).toBe('m@test.cl');
    fixture.destroy();
  });

});

describe('AppComponent Semana 9 — administración de usuarios', () => {
  let http: HttpTestingController;
  const adminUser = { id: 9, username: 'nuevo', email: 'nuevo@test.cl', role: 'ADMIN' as const };

  beforeEach(async () => {
    localStorage.removeItem('foro-token');
    window.location.hash = '';
    await TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()]
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => { http.verify(); localStorage.removeItem('foro-token'); window.location.hash = ''; });

  function createApp() {
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    return { fixture, app: fixture.componentInstance };
  }

  it('crea un usuario desde la pantalla admin y recarga la lista', () => {
    const { app, fixture } = createApp();
    app.identity = { id: 1, username: 'admin', role: 'ADMIN' };
    app.go('users');
    http.expectOne('/users-api/users').flush([]);
    app.userDraft = { username: ' nuevo ', email: ' nuevo@test.cl ', role: 'ADMIN', password: 'ClaveSegura123!' };
    app.saveUser();
    const request = http.expectOne('/users-api/users');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ username: 'nuevo', email: 'nuevo@test.cl', role: 'ADMIN', password: 'ClaveSegura123!' });
    request.flush(adminUser, { status: 201, statusText: 'Created' });
    http.expectOne('/users-api/users').flush([adminUser]);
    expect(app.notice).toBe('Usuario creado.');
    expect(app.users).toEqual([adminUser]);
    fixture.destroy();
  });

  it('edita un usuario sin reenviar la contraseña', () => {
    const { app, fixture } = createApp();
    app.editUser(adminUser);
    app.userDraft = { username: 'editado', email: 'editado@test.cl', role: 'USER', password: '' };
    app.saveUser();
    const request = http.expectOne('/users-api/users/9');
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual({ username: 'editado', email: 'editado@test.cl', role: 'USER' });
    request.flush({ ...adminUser, username: 'editado', role: 'USER' });
    http.expectOne('/users-api/users').flush([]);
    expect(app.notice).toBe('Usuario actualizado.');
    expect(app.editingUserId).toBeNull();
    fixture.destroy();
  });

  it('elimina un usuario tras confirmar y lo quita de la lista', () => {
    const { app, fixture } = createApp();
    app.users = [adminUser];
    spyOn(window, 'confirm').and.returnValue(true);
    app.deleteUser(adminUser);
    const request = http.expectOne('/users-api/users/9');
    expect(request.request.method).toBe('DELETE');
    request.flush(null, { status: 204, statusText: 'No Content' });
    expect(app.users).toEqual([]);
    fixture.destroy();
  });

  it('no envía la creación con usuario vacío o contraseña corta', () => {
    const { app, fixture } = createApp();
    app.userDraft = { username: '   ', email: 'x@test.cl', role: 'USER', password: 'ClaveSegura123!' };
    app.saveUser();
    app.userDraft = { username: 'ok', email: 'ok@test.cl', role: 'USER', password: 'corta' };
    app.saveUser();
    app.userDraft = { username: 'ok', email: 'ok@test.cl', role: 'USER', password: 'SinEspecial123' };
    app.saveUser();
    http.expectNone('/users-api/users');
    fixture.destroy();
  });

  it('edita un tema propio con PUT y recarga la lista', () => {
    const { app, fixture } = createApp();
    app.identity = { id: 2, username: 'member', role: 'USER' };
    const topic = { id: 12, title: 'Tema uno', body: 'Contenido', authorId: 2, category: { id: 1, name: 'Ayuda' }, createdAt: '' };
    app.editTopic(topic);
    expect(app.topicFormOpen).toBeTrue();
    expect(app.topicDraft).toEqual({ title: 'Tema uno', body: 'Contenido', categoryId: 1 });
    app.topicDraft.body = 'Editado';
    app.saveTopic();
    const request = http.expectOne('/forum-api/topics/12');
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual({ title: 'Tema uno', body: 'Editado', categoryId: 1 });
    request.flush({ ...topic, body: 'Editado' });
    http.expectOne('/forum-api/topics').flush([]);
    expect(app.topicFormOpen).toBeFalse();
    expect(app.notice).toBe('Tema actualizado.');
    fixture.destroy();
  });

  it('edita un comentario propio con PUT', () => {
    const { app, fixture } = createApp();
    const topic = { id: 12, title: 'Tema', body: 'Contenido', authorId: 2, category: { id: 1, name: 'Ayuda' }, createdAt: '' };
    const comment = { id: 34, body: 'Comentario', authorId: 2, createdAt: '' };
    app.comments = [comment];
    app.editComment(comment);
    expect(app.commentEditDraft).toBe('Comentario');
    app.commentEditDraft = '  Comentario editado  ';
    app.saveComment(topic, comment);
    const request = http.expectOne('/forum-api/topics/12/comments/34');
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual({ body: 'Comentario editado' });
    request.flush({ ...comment, body: 'Comentario editado' });
    expect(app.comments[0].body).toBe('Comentario editado');
    expect(app.editingCommentId).toBeNull();
    fixture.destroy();
  });

  it('banea y restaura un tema a través de moderation', () => {
    const { app, fixture } = createApp();
    const topic = { id: 12, title: 'T', body: 'B', authorId: 2, category: { id: 1, name: 'A' }, createdAt: '', banned: false };

    app.banTopic(topic);
    const banRequest = http.expectOne('/moderation-api/topics/12/ban');
    expect(banRequest.request.method).toBe('PUT');
    banRequest.flush({ ...topic, banned: true });
    expect(topic.banned).toBeTrue();
    expect(app.notice).toBe('Tema baneado.');

    app.restoreTopic(topic);
    const restoreRequest = http.expectOne('/moderation-api/topics/12/ban');
    expect(restoreRequest.request.method).toBe('DELETE');
    restoreRequest.flush({ ...topic, banned: false });
    expect(topic.banned).toBeFalse();
    expect(app.notice).toBe('Tema restaurado.');
    fixture.destroy();
  });

  it('banea y restaura un comentario a través de moderation', () => {
    const { app, fixture } = createApp();
    const topic = { id: 12, title: 'T', body: 'B', authorId: 2, category: { id: 1, name: 'A' }, createdAt: '' };
    const comment = { id: 34, body: 'C', authorId: 2, createdAt: '', banned: false };

    app.banComment(topic, comment);
    const banRequest = http.expectOne('/moderation-api/topics/12/comments/34/ban');
    expect(banRequest.request.method).toBe('PUT');
    banRequest.flush({ ...comment, banned: true });
    expect(comment.banned).toBeTrue();
    expect(app.notice).toBe('Comentario baneado.');

    app.restoreComment(topic, comment);
    const restoreRequest = http.expectOne('/moderation-api/topics/12/comments/34/ban');
    expect(restoreRequest.request.method).toBe('DELETE');
    restoreRequest.flush({ ...comment, banned: false });
    expect(comment.banned).toBeFalse();
    expect(app.notice).toBe('Comentario restaurado.');
    fixture.destroy();
  });
});
