import {
  withNativeFederation,
  fromPackageJson,
  shareAngularLocales,
} from '@angular-architects/native-federation/config';

export default withNativeFederation({
  name: 'layout-container',

  shared: {
    ...fromPackageJson({
      singleton: true,
      strictVersion: true,
      requiredVersion: 'auto',
      build: 'package',
    })
      // includeSecondaries is an opt-out of ignoreUnusedDeps, so all of
      // @angular/core is shared to prevent mismatches.
      .patch(['@angular/core'], { includeSecondaries: { keepAll: true } })
      .get(),

    // app.config.ts imports '@angular/common/locales/es'. Native Federation turns that import into a bare
    // specifier, so it must be shared too or the browser cannot resolve it.
    ...shareAngularLocales(['es']),
  },

  // Librería propia del host que comparten los remotos (contrato de Sucursal). El alias vive en tsconfig.json `paths`; la
  // versión sale de src/campus-lib/package.json y, con strictVersion, un remoto con otra versión mayor no enlaza con ella.
  // Cada remoto debe declarar EXACTAMENTE lo mismo (ver AGENTS.md), o habría dos copias y `inject(CampusContext)` daría null.
  // OJO: la forma con configuración es `[[claves], config]`; la clave va en un ARRAY. Con un string suelto (`['@container/campus', {...}]`)
  // Native Federation itera sus letras y no comparte nada (el remoto empaqueta su propia copia y `inject(CampusContext)` da null).
  sharedMappings: [[['@container/campus'], { singleton: true, strictVersion: true, requiredVersion: { version: 'auto', range: '^' } }]],

  skip: [
    'rxjs/ajax',
    'rxjs/fetch',
    'rxjs/testing',
    'rxjs/webSocket',
    // Add further packages you don't need at runtime
  ],

  // Please read our FAQ about sharing libs:
  // https://shorturl.at/jmzH0

  features: {
    // ignoreUnusedDeps is enabled by default now
    // ignoreUnusedDeps: true,

    // Opt-in: groups chunks in remoteEntry.json for smaller metadata file
    denseChunking: true,
  },
});
