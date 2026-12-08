# Proposal

## Why

`src/api/aporte/services/__tests__/aporte.test.js` mezcla en 468 líneas los casos de `registrar`, `create` y `update`. El runner de Node no agrupa por método, así que el archivo es el único índice. Separarlo por función pública hace cada comportamiento localizable sin cambiar lo que se afirma.

## What Changes

- Reemplazar el monolito por un archivo de test por método público que ya tiene casos: `create.test.js`, `registrar.test.js` y `update.test.js`.
- Extraer el harness compartido (`setGlobalStrapi`, carga del factory y UIDs) a un módulo que el runner no ejecute.
- Conservar las tablas de subtests dentro del archivo del método. No crear un archivo por escenario.
- Seguir ejercitando el factory compilado `dist/src/api/aporte/services/aporte.js`, no módulos internos.
- Borrar `aporte.test.js` para que los mismos casos no corran dos veces.
- No agregar tests de `listado`: hoy no existen y este cambio no inventa cobertura.

## Capabilities

### New Capabilities

- Ninguna. La organización de los tests no es un comportamiento del sistema.

### Modified Capabilities

- Ninguna. No cambian requisitos de Aporte, auditoría ni de la API.

Este cambio es un refactor de tests. `.openspec.yaml` declara `skip_specs: true` para no inventar un delta de spec.

## Impact

- Tests afectados: `src/api/aporte/services/__tests__/`.
- El script `npm test` ya incluye `src/api/**/*.test.js`; no hace falta cambiar `package.json`.
- El servicio, el controller y el build de Strapi no se modifican.
- Fuera de alcance: partir `aporte.ts` u otros servicios, y aplicar el mismo corte a espontáneo, recibo, pago, corrección, movimiento, área o al controller.
- Supuesto: el alcance es solo los tests del servicio de aporte, que es el corte acordado en la exploración. El mismo mapa queda documentado en el diseño por si después se repite, pero no es trabajo de este cambio.
