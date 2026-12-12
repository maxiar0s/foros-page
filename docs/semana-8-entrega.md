# Semana 8 — Entrega y guion de presentación (Experiencia 3, DSY2205)

## Qué contiene el ZIP/raR de entrega

| Componente | Ruta |
|---|---|
| FrontEnd Angular 19 + Bootstrap 5.3 | `frontend/` (con `karma.conf.js`, `sonar-project.properties`, specs) |
| Microservicio de usuarios (auth, CRUD, roles) | `users-service/` |
| Microservicio de foro (categorías, temas, comentarios) | `forum-service/` |
| Microservicio de moderación (solo ADMIN, delega al foro) | `moderation-service/` |
| Script BD Oracle (DDL + seed) | `database/init/01-forum-schema-and-seed.sql`, `02-password-recovery.sql` |
| Migración recuperación de contraseña | `database/migrations/001-password-recovery.sql` |
| Arquetipo Maven del backend | `archetype/` |
| Colección Postman | `postman/Foro API.postman_collection.json` |
| Orquestación local | `compose.yaml`, `.env.example` |
| Guías | `README.md`, `docs/sonarqube-local.md`, este documento |

Excluidos a propósito del ZIP: `.env`, `node_modules/`, `dist/`, `coverage/`, `target/`
(el profesor los regenera con `npm ci` / `mvn test` / `docker compose up --build`).

## Checklist contra la rúbrica

1. **Herramientas colaborativas + patrón Front + arquetipo Back (10 pts)**
   - Git con ramas de trabajo: `feature/foro-backend`, `feature/angular-forum`, `feature/semana-8-cobertura` en `github.com/maxiar0s/foros-page`.
   - Patrón de diseño FrontEnd: ver sección siguiente (documentada también en `README.md`).
   - Arquetipo BackEnd: `archetype/` (plantilla Maven *installable*); los servicios actuales se construyeron siguiendo su misma estructura Spring Boot/Java 17 sin afirmar que hayan sido generados desde ella — el README del arquetipo lo declara explícitamente. La generación quedó verificada en esta entrega tras corregir dos defectos: la ruta del paquete se duplicaba (`packaged=true` + `__packageInPathFormat__`) y el `${SERVER_PORT:8080}` del yml rompía Velocity; hoy `archetype:generate` termina en BUILD SUCCESS y el proyecto generado pasa `mvn test`.
2. **Pruebas unitarias y cobertura ≥80% con SonarQube (35 pts)**
   - 47 specs Jasmine/Karma (`npm run test:coverage`), Chrome Headless.
   - Cobertura Karma de referencia: statements 98,8 %, branches 95,3 %, functions 97,3 %, lines 100 %.
   - SonarQube **local sin Docker**: procedimiento completo en `docs/sonarqube-local.md`.
3. **Tres microservicios Spring Boot comunicados con el Front (30 pts)**
   - `users-service` (8081): registro, login JWT, recuperar/resetear contraseña, perfil, CRUD admin de usuarios.
   - `forum-service` (8082): categorías (5 seed), búsqueda (`?search=`), crear/editar/borrar temas y comentarios, reglas autor/ADMIN.
   - `moderation-service` (8083, interno): valida token contra usuarios, exige rol ADMIN y delega el DELETE al foro.
   - Tests backend verdes: `mvn test` → users 10/10, forum 2/2, moderation 2/2.
4. **Front completo (10 pts)**
   - Pantallas: login, registro, recuperar contraseña, reset, modificación de perfil, foro (lista/búsqueda/filtros), modal nuevo tema.
   - Dos roles reales: `USER` y `ADMIN` con privilegios distintos en Front y Back.
   - Contraseña: 5 reglas (mayúscula, minúscula, número, especial, 8–72 caracteres) validadas en registro/reset, espejadas en el Back.
   - Grid Bootstrap de 12 columnas con breakpoints base/md/lg (mínimo 3 tamaños).
5. **Video ≤10 min en Kaltura (15 pts)** — guion siguiente.

## Patrón de diseño del FrontEnd

La interfaz sigue el **patrón de componentes con estado reactivo en el cliente y separación
de responsabilidades por módulos puros** (no hay lógica de negocio “escondida” en la plantilla):

- `app.component.ts` — componente presentacional y de orquestación: pantalla actual
  (`login|register|recovery|reset|profile|forum`), colecciones (`categories`, `topics`,
  `comments`, `users`) y métodos que llaman a las APIs. Es el patrón *standalone component*
  de Angular 19.
- `password-rules.ts` / `form-validation.ts` — reglas puras y testeables por separado
  (sin DOM ni HTTP). Patrón *strategy* funcional: cada regla es una función pura.
- `auth.interceptor.ts` — `HttpInterceptorFn`: patrón *chain of responsibility* de Angular
  HTTP; agrega el header `Authorization: Bearer …` a toda salida sin tocar cada llamada.
- Comunicação Front↔Back siempre por APIs JSON (`/users-api`, `/forum-api`, `/moderation-api`
  vía proxy de desarrollo en local y nginx en Docker), nunca con datos quemados.

## Guion de presentación (10 minutos máx.)

Grabar en Kaltura mostrando en tiempo real:

| Tiempo | Qué mostrar |
|---|---|
| 0:00–1:00 | Portada: nombre del sistema ("Foro DUOC"), arquitectura 3 microservicios + Oracle + Angular, ramas Git como evidencia colaborativa. |
| 1:00–2:30 | Arranque local: `docker compose up --build -d`, servicios `healthy`, abrir `http://localhost:4200`. Bootstrap local (sin CDN). |
| 2:30–4:00 | Flujos de cuenta: registro (mostrar las 5 reglas de contraseña y un intento inválido), login como `member`, perfil editable, recuperar contraseña (con la advertencia de no enumerar correos). |
| 4:00–6:00 | Foro: buscar tema, filtrar por categoría (mostrar las 5), publicar tema, comentar, borrar lo propio. Redimensionar la ventana a móvil/tablet/escritorio para evidenciar el grid. |
| 6:00–7:30 | Roles y moderación: login `admin`; borrar tema ajeno pasa por moderation-service (DevTools → Network: `DELETE /moderation-api/...`); como `member`, crear categoría da 403 si se fuerza por Postman/curl. |
| 7:30–9:00 | **Pruebas y cobertura**: terminal `npm run test:coverage` (47 specs, resumen ≥80 %) y luego SonarQube local en `http://localhost:9000` con el % del proyecto `foro-duoc-frontend`. |
| 9:00–10:00 | Cierre: patrón FrontEnd, arquetipo Maven (`archetype/README.md`), estructura del ZIP de entrega y limitaciones honestas (SMTP real no configurado; moderación elimina, no suspende). |

Datos demo (seed): `admin`/`member`/`member2` con clave `DemoPass123!` — solo para la demo local.

## Limitaciones declaradas

- Recuperación de contraseña: envía correo solo si hay SMTP real configurado en `.env`;
  con los valores por defecto el flujo existe pero no entrega correo.
- Moderación: borra temas/comentarios (no es suspensión reversible); así lo define hoy el contrato del foro.
- `docker compose` local: sin TLS ni secretos reales; `.env.example` es material de demostración.
