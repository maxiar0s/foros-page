# Semana 9 — Entrega final transversal y presentación (DSY2205)

Evaluación final: proyecto Full Stack completo (FrontEnd Angular + microservicios Spring Boot +
BD Oracle + Docker) y video de 10 a 15 minutos en Kaltura.

## Qué contiene el ZIP/RAR de entrega

| Componente | Ruta |
|---|---|
| FrontEnd Angular 19 + Bootstrap 5.3 | `frontend/` (con specs, `karma.conf.js`, `sonar-project.properties`) |
| Microservicio de usuarios (auth, CRUD, roles) | `users-service/` |
| Microservicio de foro (categorías, temas, comentarios, ban) | `forum-service/` |
| Microservicio de moderación (solo ADMIN, delega al foro) | `moderation-service/` |
| Script de BD Oracle (DDL + seed) | `database/init/01-forum-schema-and-seed.sql`, `02-password-recovery.sql` |
| Migraciones manuales | `database/migrations/001-password-recovery.sql`, `002-topic-comment-ban.sql` |
| Arquetipo Maven del backend | `archetype/` |
| Colección Postman | `postman/Foro API.postman_collection.json` |
| Orquestación | `compose.yaml`, `frontend/Dockerfile`, `frontend/nginx.conf.template` |
| Guías | `README.md`, `docs/sonarqube-local.md`, `docs/despliegue-cloud.md`, este documento |

Se excluyen `.env`, `node_modules/`, `dist/`, `coverage/` y `target/` (se regeneran con
`npm ci`, `mvn test` y `docker compose up --build`). El empaquetado se hace con
`scripts/package-delivery.sh`.

## Checklist contra la pauta

1. **Git colaborativo + patrón FrontEnd + arquetipo BackEnd (5 pts)** — `feature/semana-9-entrega`
   sobre el repositorio `github.com/maxiar0s/foros-page`; patrón del FrontEnd documentado en
   `README.md`; arquetipo en `archetype/` verificado con `mvn install`, generación y `mvn test`
   del proyecto generado (`archetype/README.md`).
2. **FrontEnd adaptado a 3 tamaños de pantalla (5 pts)** — grid Bootstrap de 12 columnas con
   breakpoints base (móvil), `md` (tablet) y `lg` (escritorio) en todas las pantallas; tablas con
   `table-responsive`, formularios y barras con `flex-wrap`.
3. **Todas las pantallas y formularios con validaciones (10 pts)** — inicio de sesión, registro,
   recuperar contraseña, reset, perfil, foro, administración de usuarios; validaciones HTML
   (`required`, `email`, `minlength`, `maxlength`) y reglas de contraseña espejadas en el BackEnd.
4. **Diseño CSS en toda la aplicación (8 pts)** — `frontend/src/styles.css` con paleta propia,
   logo SVG, favicon, tipografía y distribución Bootstrap.
5. **Lógica de negocio del FrontEnd con 2 roles y APIs (18 pts)** — `USER` y `ADMIN` con
   privilegios distintos; todo el dato pasa por `/users-api`, `/forum-api` y `/moderation-api`.
6. **Pruebas unitarias y cobertura ≥80 % con SonarQube (10 pts)**:
   - FrontEnd: `npm run test:coverage` → **55 specs en verde**, statements 94,7 %, branches 91,8 %,
     functions 90,5 %, lines 99,1 %.
   - BackEnd con JaCoCo: users-service 93,8 % instrucciones / 91,3 % líneas,
     forum-service 81,0 % / 83,5 %, moderation-service 92,4 % / 90,0 %.
   - Lectura en SonarQube local: `docs/sonarqube-local.md`.
7. **3 microservicios Spring Boot con el arquetipo, comunicados al Front (18 pts)**:
   `users-service` (8081), `forum-service` (8082) y `moderation-service` (8083) consumidos por la
   aplicación Angular.
8. **Integración con BD Oracle Cloud (10 pts)** — *pendiente de cuenta cloud*: el datasource está
   parametrizado y el procedimiento está en `docs/despliegue-cloud.md`; hoy corre contra Oracle
   Free en el contenedor local.
9. **Full Stack ejecutando en Docker Cloud (10 pts)** — *pendiente de cuenta cloud*: el stack
   corre con Docker Compose en local y las URLs de las APIs son configurables para la nube
   (`USERS_API_BASE`, `FORUM_API_BASE`, `MODERATION_API_BASE`, `ORACLE_JDBC_URL`).
10. **Video de 10–15 min (6 pts)** — guion siguiente; grabación y subida a Kaltura pendientes.

## Estado de la nube

La entrega se desarrolló sin cuentas cloud (`S20`): todo está en Docker local. La configuración y
los pasos para Oracle Cloud y Docker Cloud están listos en `docs/despliegue-cloud.md`; faltan las
cuentas y ejecutar el despliegue. Mientras tanto, los criterios 8 y 9 se pueden mostrar en el video
con el stack local funcionando y explicar la configuración preparada.

## Guion del video (10–15 minutos)

| Tiempo | Qué mostrar |
|---|---|
| 0:00–1:00 | Portada: "Foro DUOC", problemática (comunidad de aprendizaje con temas y moderación) y roles. |
| 1:00–2:00 | Arquitectura: Angular → `users-service` / `forum-service` / `moderation-service` → Oracle; validación de JWT entre servicios. |
| 2:00–3:00 | Git colaborativo (ramas y commits) y arquetipo Maven: mostrar `archetype/README.md` y un proyecto generado. |
| 3:00–4:30 | Arranque con Docker: `docker compose up --build -d`, servicios `healthy`, URL del frontend. Si hay nube, mostrar la URL pública. |
| 4:30–6:00 | Cuentas: registro mostrando las 5 reglas de contraseña y un intento inválido, login, recuperar contraseña y modificar perfil. |
| 6:00–7:30 | Foro: buscar, filtrar categoría, publicar tema, comentar, editar tema y comentario propios. |
| 7:30–9:00 | Roles y moderación: como `ADMIN` banear un tema y un comentario (DevTools → Network: `PUT /moderation-api/...`), ver que el `USER` deja de verlos y restaurarlos. Como `USER`, forzar una acción de admin da `403`. |
| 9:00–9:45 | Responsive: redimensionar a móvil, tablet y escritorio en varias pantallas. |
| 9:45–10:45 | FrontEnd: patrón de diseño (componente standalone con estado reactivo, reglas puras, interceptor JWT) y comunicación exclusiva por APIs. |
| 10:45–12:30 | Cobertura: `npm run test:coverage` (55 specs) y SonarQube con el % del proyecto; para el BackEnd mostrar los reportes JaCoCo de los tres servicios. |
| 12:30–13:30 | Oracle Cloud / Docker Cloud: explicar la configuración preparada y las URLs, o mostrar el despliegue si está disponible. |
| 13:30–14:30 | Cierre: arquetipo, contenido del ZIP, limitaciones honestas (SMTP real no configurado, nube pendiente) y trabajo futuro. |

Datos demo del seed: `admin` / `member` / `member2` con clave `DemoPass123!`, solo para la demo local.

## Antes de subir a AVA

- [ ] Desplegar en Oracle Cloud + Docker Cloud si hay cuentas (criterios 8 y 9).
- [ ] Grabar el video (≤15 min) y subirlo a Kaltura.
- [ ] Generar el ZIP con `scripts/package-delivery.sh`.
- [ ] Adjuntar el ZIP y pegar los links de Git y del video en el AVA.

## Limitaciones declaradas

- Recuperación de contraseña: solo envía correo con SMTP real configurado.
- Moderación: el ban es reversible (oculta para `USER`); el borrado definitivo sigue disponible para el autor y el ADMIN vía API.
- Despliegue cloud pendiente de cuentas; el compose local no tiene TLS ni secretos reales.
