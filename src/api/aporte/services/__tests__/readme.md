# Aporte tests

`node --test` ya toma `src/api/**/*.test.js`, así que `services/__tests__/registrar.test.js` entra solo. El archivo viejo tiene que desaparecer. Si convive con los nuevos, cada test corre dos veces.

aporte.test.js                         archivos
+---------------------------+
| registrar  feliz          |          registrar.test.js
| registrar  rechazos       |--->      (la tabla de subtests se queda adentro)
| registrar  error de detalle|
+---------------------------+
| create     feliz          |          create.test.js
| create     rechazos       |
+---------------------------+
| update     audita         |          update.test.js
| update     fallback       |
| update     fallback falla |
| update     ids nulos      |
+---------------------------+
| listado    (no hay tests) |          no crear archivo vacío
