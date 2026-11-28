# Tasks

## 1. Harness

- [ ] 1.1 Crear `src/api/aporte/services/__tests__/harness.js` en CommonJS, sin sufijo `.test.js`, exportando `setGlobalStrapi`, los UID de aporte, movimiento, grupo y cuenta, y la carga de `dist/src/api/aporte/services/aporte.js`. Verificar que `node --test "src/api/**/*.test.js"` no toma `harness.js` (no aparece en la lista de archivos) y que un require del harness resuelve el factory si `dist/` existe.

## 2. Casos por método

- [ ] 2.1 Mover a `create.test.js` los dos tests de `create` (acepta HABER sin detalle previo; rechaza inexistente, DEBE o ya asociado, con sus `t.test`). Usar el harness y conservar stubs y aserciones. Verificar con `node --test src/api/aporte/services/__tests__/create.test.js`: pasan esos dos tests de primer nivel y sus subtests.
- [ ] 2.2 Mover a `registrar.test.js` los tres tests de `registrar` (transacción feliz, tabla de entradas inválidas, error al crear el detalle). Verificar con `node --test src/api/aporte/services/__tests__/registrar.test.js`: pasan esos tres tests de primer nivel y los subtests de la tabla.
- [ ] 2.3 Mover a `update.test.js` los cuatro tests de `update` (auditoría con usuario, fallback que relanza, fallback que también falla, identificadores nulos). Verificar con `node --test src/api/aporte/services/__tests__/update.test.js`: pasan esos cuatro tests.

## 3. Cierre del monolito

- [ ] 3.1 Borrar `src/api/aporte/services/__tests__/aporte.test.js` en el mismo cambio que los archivos nuevos. Verificar con `node --test src/api/aporte/services/__tests__/*.test.js` que corren solo los nueve tests de primer nivel movidos, que `aporte.test.js` no se ejecuta y que no hay `listado.test.js`.
