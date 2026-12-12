# SonarQube local — cobertura del frontend (Semana 8)

El enunciado exige comprobar la cobertura con SonarQube **de manera local y no en Docker**.
Este procedimiento usa el ZIP oficial de SonarQube Community Build y sonar-scanner en el host Windows.

## Requisitos

- Java 21 en el host (`java -version`).
- Node 20+ y dependencias del frontend instaladas.
- Un token de SonarQube (se crea en el paso 3).

## 1. Servidor SonarQube (ZIP oficial)

Descarga desde <https://www.sonarsource.com/products/sonarqube/downloads/> (Community Build, ZIP)
o directo:

```sh
curl -L -o sonarqube.zip "https://binaries.sonarsource.com/Distribution/sonarqube/sonarqube-26.12.0.136340.zip"
unzip sonarqube.zip
cd sonarqube-26.12.0.136340/bin/windows-x86-64/
./StartSonar.bat
```

Espera a que `http://localhost:9000/api/system/status` responda `"status":"UP"` y abre
<http://localhost:9000>. Primer acceso: usuario `admin`, clave `admin` (el servidor obliga a cambiarla).

> En Windows el ZIP es solo para evaluación local, tal como pide la actividad; no usar en producción.

## 2. Tests con cobertura (genera el lcov)

Desde la raíz del repo:

```sh
cd frontend
npm ci
npm run test:coverage
```

Debe crear `frontend/coverage/foro/lcov.info` y terminar con el resumen de cobertura
(meta configurada en `frontend/karma.conf.js`: ≥80% en statements, branches, functions y lines).

Resultado de referencia de esta entrega (Karma, Chrome Headless):

| Métrica     | Cobertura |
|-------------|-----------|
| Statements  | 98,8 %    |
| Branches    | 95,3 %    |
| Functions   | 97,3 %    |
| Lines       | 100 %     |

## 3. Token y escaneo

1. En SonarQube: `My Account → Security → Generate token` (nombre `semana8-frontend`), o por API:

```sh
curl -u admin:<clave> -X POST -d "name=semana8-frontend" \
  http://localhost:9000/api/user_tokens/generate
```

   Ojo: en SonarQube 26.x `sonar.login`/`sonar.password` ya no se aceptan para escanear;
   hay que pasar el token con `-Dsonar.token=...`.
2. Descarga sonar-scanner para Windows desde el mismo sitio de descargas (ZIP `sonar-scanner-cli-*-windows-x64.zip`) y descomprímelo.
3. Desde `frontend/` (donde está `sonar-project.properties`):

```sh
<ruta>\sonar-scanner-cli-6.2.1.4610...\bin\sonar-scanner.bat \
  -Dsonar.token=<token> -Dsonar.host.url=http://localhost:9000
```

La configuración del proyecto (`frontend/sonar-project.properties`) ya apunta a
`src`, toma los `*.spec.ts` como tests y lee `coverage/foro/lcov.info`
(`sonar.typescript.lcov.reportPaths`).

## 4. Ver en el video

Abre el proyecto **Foro DUOC Frontend** (`foro-duoc-frontend`) en <http://localhost:9000>:
la portada muestra el % de cobertura total; en *Measures → Coverage* se desglosa por archivo
(`app.component.ts`, `auth.interceptor.ts`, `password-rules.ts`, `form-validation.ts`).
Ese porcentaje (≥80%) y la salida de `npm run test:coverage` son las dos evidencias
que deben verse en la presentación de Kaltura.

Resultado medido en esta entrega (SonarQube 26.12 local, proyecto `foro-duoc-frontend`):

| Métrica SonarQube | Valor |
|---|---|
| Cobertura total | **98,3 %** |
| Cobertura de líneas | 100,0 % |
| Cobertura de ramas | 95,3 % |
| Líneas sin cubrir | 0 de 73 |

## Notas

- `frontend/coverage/` y `frontend/node_modules/` están en `.gitignore`: no se versionan.
- El token nunca se escribe en archivos del repo; se pasa por línea de comandos o por la
  variable de entorno `SONAR_TOKEN` solo en la máquina local.
- Detener el servidor: `StopSonar.bat` en la misma carpeta `bin/windows-x86-64/`.
