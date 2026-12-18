# Despliegue en la nube (Oracle Cloud + Docker Cloud)

Estado: **configuración lista y documentada; el despliegue remoto no se ejecutó** porque esta
entrega se trabajó sin cuentas cloud (todo local con Docker). Este documento es el
procedimiento a seguir cuando existan las cuentas, junto con el checklist de verificación.

El stack ya está parametrizado por entorno: `compose.yaml` toma el datasource y las URLs de
las APIs desde variables, sin cambiar código ni reconstruir imágenes para apuntar a otro lado.

| Variable | Valor local por defecto | Uso en la nube |
|---|---|---|
| `ORACLE_JDBC_URL` | `jdbc:oracle:thin:@//oracle:1521/FREEPDB1` | URL TCPS de tu Autonomous Database |
| `ORACLE_APP_USER` / `ORACLE_APP_PASSWORD` | usuario demo local | usuario y clave del esquema en Oracle Cloud |
| `USERS_API_BASE` | `http://users-service:8081` | URL pública/interna del microservicio de usuarios |
| `FORUM_API_BASE` | `http://forum-service:8082` | URL pública/interna del microservicio de foro |
| `MODERATION_API_BASE` | `http://moderation-service:8083` | URL pública/interna del microservicio de moderación |
| `FRONTEND_PORT` | `4200` | puerto público del frontend |

## 1. Base de datos en Oracle Cloud

1. Crear una Autonomous Database (por ejemplo `FORUMDB`) en Oracle Cloud Free Tier y descargar
   el wallet o usar conexión TLS (`tcps`).
2. Crear un esquema/usuario de aplicación (por ejemplo `FORUM_APP`) con cuota en el tablespace
   por defecto y los privilegios mínimos para crear tablas, índices y secuencias.
3. Conectarse **a ese esquema** y ejecutar, en este orden:
   - `database/init/01-forum-schema-and-seed.sql` en una base nueva (crea tablas y datos demo),
     o `database/migrations/001-password-recovery.sql` y `002-topic-comment-ban.sql` si el
     esquema ya existía.
   - No ejecutar el seed con credenciales de demostración en una instancia expuesta.
4. Configurar la conexión en el entorno del operador (`.env` local, no versionado):
   ```sh
   ORACLE_JDBC_URL='jdbc:oracle:thin:@tcps://<host>:1522/<servicio>?oracle.net.ssl_server_dn_match=true'
   ORACLE_APP_USER='FORUM_APP'
   ORACLE_APP_PASSWORD='<clave real del esquema>'
   ```
   Si se usa wallet, montarlo en los contenedores y agregar
   `oracle.net.tns_admin`/`javax.net.ssl.trustStore` como propiedades del datasource.
5. Verificar que `users-service` y `forum-service` arrancan con `DDL_AUTO=validate` (el esquema
   debe existir antes de iniciarlos).

## 2. Aplicación en Docker Cloud

Con el datasource externo ya configurado, no hace falta levantar el contenedor `oracle` local:

```sh
docker compose up --build -d users-service forum-service moderation-service frontend
docker compose ps
```

Para una URL pública (Docker Cloud / host con Docker):

1. Construir y publicar las imágenes de cada servicio (o usar `docker compose build`).
2. Definir `USERS_API_BASE`, `FORUM_API_BASE` y `MODERATION_API_BASE` con las URLs públicas que
   exponga el entorno desplegado. El frontend las inyecta en nginx al arrancar el contenedor
   (`/etc/nginx/templates/default.conf.template`); no hay URLs quemadas en el código Angular.
3. Publicar el puerto del frontend (`FRONTEND_PORT`) y abrir la URL pública en el navegador.
4. Recordar que los JWT existentes se invalidan al cambiar `JWT_SECRET` o reconstruir los
   servicios: iniciar sesión de nuevo.

## 3. Checklist de verificación en la nube

- [ ] `docker compose ps` con todos los servicios en `healthy` (o `running`).
- [ ] Login con usuario `USER` y `ADMIN` contra la BD en Oracle Cloud.
- [ ] Alta, edición y borrado de un usuario desde el ADMIN (persisten tras reiniciar el servicio).
- [ ] Crear tema, comentar, editar lo propio.
- [ ] Banear y restaurar un tema y un comentario como ADMIN.
- [ ] Frontend consumiendo las tres APIs por la URL pública (DevTools → Network sin errores CORS).
- [ ] Recuperación de contraseña con SMTP real configurado (opcional, requiere proveedor).
- [ ] Capturar las URLs públicas para el video de la presentación.

## Limitaciones actuales

- No hay TLS propio ni gestión de secretos en el compose local: para la nube se deben usar
  secretos reales y HTTPS en el proxy o en el proveedor.
- El seed incluye cuentas de demostración: cambiarlas antes de exponer la instancia.
