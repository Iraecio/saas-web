# 123VOZ

Consulte o [design system da 123VOZ](DESIGN.md) para aplicar a identidade visual no frontend.

This project uses Angular 22.2 and Angular CLI 22.2 with server-side rendering.

## Prerequisites

- Node.js `^22.22.3`, `^24.15.0`, or `>=26.0.0`
- npm 11 or another version supported by Angular CLI 22

Install the locked dependency tree with `npm ci`.

## Development server

### Configurações por ambiente

O card **Acesso rápido · dev** da tela de login é controlado pelo arquivo
`/runtime-config.json`, gerado ao final do build a partir de
`ENABLE_DEV_QUICK_ACCESS`. O padrão é desabilitado. Use `true`, `1`, `yes` ou `on`
para habilitá-lo.

Na Vercel, cadastre a variável como **Config** em Project Settings → Environment
Variables e selecione apenas os ambientes em que o acesso rápido deve aparecer.
Uma alteração na variável entra em vigor em um novo deployment.

To start a local development server, run:

```bash
npm run start:local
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
npm run build
```

This will compile your project and store the build artifacts in the `dist/` directory. By default, the production build optimizes your application for performance and speed.

## Running unit tests

To execute unit tests with the [Vitest](https://vitest.dev/) test runner, use the following command:

```bash
npm test -- --watch=false
```

To run the generated SSR bundle locally:

```bash
npm run build
npm run serve:ssr
```

## Running end-to-end tests

For end-to-end (e2e) testing, run:

```bash
ng e2e
```

Angular CLI does not come with an end-to-end testing framework by default. You can choose one that suits your needs.

## Additional Resources

For more information on using the Angular CLI, including detailed command references, visit the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) page.
