# Client

This project was generated using [Angular CLI](https://github.com/angular/angular-cli) version 20.3.43.

## Development server

To start a local development server, run:

```bash
ng serve
```

Once the server is running, open your browser and navigate to `http://localhost:4200/`. The application will automatically reload whenever you modify any of the source files.

## Code scaffolding

Angular CLI includes powerful code scaffolding tools. To generate a new component, run:

```bash
ng generate component component-name
```

For a complete list of available schematics (such as `components`, `directives`, or `pipes`), run:

```bash
ng generate --help
```

## Building

To build the project run:

```bash
ng build
```

This will compile your project and store the build artifacts in the `dist/` directory. By default, the production build optimizes your application for performance and speed.

## Running unit tests

To execute unit tests with the [Karma](https://karma-runner.github.io) test runner, use the following command:

```bash
ng test
```

## Running end-to-end tests

For end-to-end (e2e) testing, run:

```bash
ng e2e
```

Angular CLI does not come with an end-to-end testing framework by default. You can choose one that suits your needs.

## Additional Resources

For more information on using the Angular CLI, including detailed command references, visit the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) page.
# tdt-client

## Conexión con el backend (tdt-server)

El cliente consume la API del backend [tdt-server](https://github.com/jsersan/tdt-server): datos de iptv-org (`/api/iptv/*`), validación de streams (`/api/validate`) y proxy HLS (`/api/proxy`).

La URL base se define en `src/environments/`:

| Archivo | Se usa en | `apiUrl` |
|---------|-----------|----------|
| `environment.ts` | `ng build` (producción) | `https://tdt-server.vercel.app` |
| `environment.development.ts` | `ng serve` (desarrollo) | `''` (vacío: usa `proxy.conf.json` → `http://localhost:3000`) |

Para cambiar de backend, edita `apiUrl` (sin barra final) y vuelve a compilar.

### Desarrollo en local

```bash
# Terminal 1: backend
cd ../tdt-server && npm install && npm start      # http://localhost:3000

# Terminal 2: cliente
npm install && npm start                          # http://localhost:4200
```

### CORS: el backend debe autorizar el origen del cliente

El backend solo responde a los orígenes de la variable de entorno `ALLOWED_ORIGINS` (separados por comas). Si el cliente está en otro dominio y no figura ahí, el navegador bloqueará las peticiones. En Vercel (proyecto `tdt-server` → Settings → Environment Variables), por ejemplo:

```text
ALLOWED_ORIGINS=https://txemaserrano.com,http://localhost:4200
```

Después hay que **redesplegar** el backend para que aplique el cambio.

### Despliegue en una subcarpeta

Si publicas el cliente en una subcarpeta (por ejemplo `https://txemaserrano.com/angular/tdt/`), compila indicando la ruta base:

```bash
ng build --base-href /angular/tdt/
```

y sube el contenido de `dist/client/browser/`.
# tdt-client
