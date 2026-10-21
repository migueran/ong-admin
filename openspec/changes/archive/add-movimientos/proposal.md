# Proposal

## Why

El objetivo central del sistema es registrar los movimientos de las cuentas de la ONG (aportes de grupos, aportes espontáneos, recibos, pagos a proveedores y correcciones), según `openspec/specs/database.md`.

## What Changes

- Nuevo content-type `movimiento`: registro contable base (cuenta, fecha, tipo DEBE/HABER, monto, moneda, saldo, usuario).
- Nuevos content-types que son movimientos y extienden a `movimiento` con datos propios:
  - `aporte` (HABER, asociado a un grupo).
  - `espontaneo` (HABER, aportante anónimo).
  - `recibo` (HABER, con nro de comprobante).
  - `pago` (DEBE, vinculado a un proveedor, con nro de comprobante).
  - `correccion` (DEBE o HABER, asociada al movimiento que corrige).
- API REST (CRUD) para todas las entidades.
- `proveedor` NO se incluye: ya está definido en el cambio `add-proveedor`, del que este cambio depende junto con `grupo`, `cuenta` y los usuarios nativos de Strapi.

## Capabilities

### New Capabilities
- `movimiento`: Registro contable base de una cuenta, con tipo, monto, moneda y saldo.
- `aporte`: Movimiento HABER por aporte de un grupo.
- `espontaneo`: Movimiento HABER por aporte espontáneo anónimo.
- `recibo`: Movimiento HABER por recibo (venta de libros).
- `pago`: Movimiento DEBE por pago a un proveedor.
- `correccion`: Movimiento DEBE o HABER que corrige a otro movimiento.

### Modified Capabilities

## Impact

- Código: `src/api/{movimiento,aporte,espontaneo,recibo,pago,correccion}`.
- Base de datos MySQL: nuevas tablas y tablas de relación.
- Dependencias: cambios `add-proveedor`, `add-area-grupo-socio` y `add-banco-cuenta`.
- Fuera de alcance: dashboards, balance por cuenta y reportes.
