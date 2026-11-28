# Design

## Context

Ver [proposal.md](proposal.md). El único archivo es `src/api/aporte/services/__tests__/aporte.test.js`. Usa `node:test` y `node:assert/strict`, carga el factory desde `dist/src/api/aporte/services/aporte.js` y planta `global.strapi` con `setGlobalStrapi`. `npm test` ejecuta `src/api/**/*.test.js` después del build.

Los nueve tests de primer nivel ya están agrupados por método: tres de `registrar` (el de rechazos es una tabla de `t.test`), dos de `create` y cuatro de `update`. No hay tests de `listado`.

## Goals / Non-Goals

**Goals:**

- Un archivo por método público que ya tiene tests, con el harness fuera del glob del runner.
- Mover los casos existentes sin cambiar aserciones, stubs ni el sujeto bajo prueba.
- Dejar de ejecutar el monolito.

**Non-Goals:**

- Partir el servicio, unificar auditoría o cubrir `listado`.
- Un archivo por subtest, o un builder genérico de `strapi`.
- Aplicar el corte a otros servicios en este cambio.

## Decisions

### Un archivo por método público, no por escenario

`create.test.js`, `registrar.test.js` y `update.test.js` reemplazan el índice que hoy da el nombre del archivo. La tabla de rechazos de `registrar` y la de `create` se quedan como `t.test` dentro de su archivo: cada escenario comparte el mismo stub y el contraste está en la tabla.

Alternativa descartada: un archivo por caso. Repetiría el mock y rompería la lectura de la tabla.

No se crea `listado.test.js`. Un archivo vacío no documenta comportamiento y el glob lo ejecutaría sin casos.

### El sujeto sigue siendo el factory

Cada archivo obtiene el servicio con el default export compilado:

```text
require('../../../../../dist/src/api/aporte/services/aporte.js').default({ strapi })
```

Eso cubre el cableado de `super.create`. Importar un futuro módulo interno dejaría esa costura sin prueba.

Alternativa descartada: tests contra funciones sueltas. Acopla los tests al corte del servicio, que además está fuera de este cambio.

### Harness mínimo en `harness.js`

`src/api/aporte/services/__tests__/harness.js` exporta `setGlobalStrapi`, los UID (`api::aporte.aporte`, `api::movimiento.movimiento`, `api::grupo.grupo`, `api::cuenta.cuenta`) y una función que instancia el factory con `global.strapi`. No lleva sufijo `.test.js`.

Cada caso sigue armando su propio `strapi`. Los stubs difieren (qué `findOne` devuelve, si `documents.create` lanza, si la auditoría falla) y las aserciones miran el UID consultado. Un builder escondería eso.

Alternativa descartada: copiar `setGlobalStrapi` en los tres archivos. Es el único trozo realmente común y ya existe.

### Borrar el monolito en el mismo cambio

`node --test` corre todo `**/*.test.js`. Si `aporte.test.js` convive con los nuevos, cada caso corre dos veces y un fallo aparece duplicado. El archivo viejo se elimina cuando los tres nuevos contienen sus casos.

### CommonJS, igual que el archivo actual

Los tests existentes usan `require`. El harness y los archivos nuevos hacen lo mismo para no mezclar módulos en un directorio que el runner carga como script.

## Risks / Trade-offs

- [El glob ejecuta el monolito y los archivos nuevos a la vez] → Borrar `aporte.test.js` en la misma tarea que crea los reemplazos, y correr solo los tres archivos antes de dar el corte por cerrado.
- [Un helper de mocks tapa una aserción de UID] → El harness no construye `strapi`. Cada test conserva su stub.
- [El require a `dist/` falla si no hubo build] → Igual que hoy. `npm test` ya compila antes. Una corrida focalizada usa el `dist/` existente.
- [El corte no se replica solo en los otros detalles] → Aceptado. Esos archivos quedan como están.

## Migration Plan

1. Agregar `harness.js` y los tres `*.test.js` con los casos movidos.
2. Borrar `aporte.test.js`.
3. Correr `node --test` sobre los tres archivos nuevos. Deben ser los mismos nueve tests de primer nivel, con los subtests actuales.
4. Rollback: restaurar `aporte.test.js` y quitar los archivos nuevos. No hay migración de datos ni de API.

## Open Questions

Ninguna. El alcance y el corte ya están decididos.
