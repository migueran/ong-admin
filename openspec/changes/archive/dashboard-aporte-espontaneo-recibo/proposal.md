## Why

Tras los dashboards de Proveedores y Pagos (egresos), faltan los ingresos: Aportes de grupo, Aportes espontáneos y Recibos. Hoy cada uno exige crear a mano un Movimiento HABER y vincularlo, con riesgo de errores en tipo, moneda, usuario y saldo.

## What Changes

- Tres dashboards nuevos (**Aportes**, **Espontáneos**, **Recibos**): listado, vista con todos los datos, alta y modificación. No hay baja.
- Alta: el Movimiento se crea junto con el detalle, en una sola transacción. El servidor fija `type = HABER`, `currency = ARS` y `user` = admin logueado; ninguno se muestra ni se envía desde el formulario.
- Modificación: solo se puede cambiar la `cuenta` del movimiento; todos los datos se ven.
- `saldo` visible solo en vista y modificación. El listado muestra el usuario del movimiento.
- Nueva propiedad `bloqueado` (boolean, default `false`) en Aporte, Espontáneo y Recibo: si es `true` no se puede modificar.
- Se generaliza la lógica de pagos (registro transaccional, cambio de cuenta, bloqueo) para reutilizarla en los tres tipos.

## Capabilities

### New Capabilities
- `ingreso-dashboard`: alta, lectura y modificación de cuenta de Aportes, Espontáneos y Recibos con su movimiento HABER, bloqueo y visualización de usuario/saldo.

### Modified Capabilities
<!-- Sin cambios a requisitos de specs existentes. -->

## Impact

- Esquemas: `aporte`, `espontaneo`, `recibo` (campo `bloqueado`).
- `src/utils/movimientos.ts`, servicios/controladores de los tres detalles, `src/index.ts` (rutas admin y middleware de bloqueo); refactor de la lógica de `pago`.
- Admin UI: `app.tsx`, `api.ts`, `components/Common.tsx`, nuevas `AportesPage`, `EspontaneosPage`, `RecibosPage`.
- Documentación: `openspec/specs/database.md`.

## Assumptions

- "Alta y modificación" excluye baja (a diferencia de Pagos).
- El aporte se asocia a un grupo existente (sin crear grupo inline).
- `amount` y `date` se cargan en el alta y no son editables después.
