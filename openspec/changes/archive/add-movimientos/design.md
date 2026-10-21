# Design

## Context

Strapi 5 con MySQL. Modelo de referencia: `openspec/specs/database.md`, que define `movimiento` y los detalles con una relación 1:1 hacia movimiento. Depende de `grupo`, `cuenta`, `proveedor` y de `plugin::users-permissions.user`.

## Goals / Non-Goals

**Goals:**
- Modelar movimiento + detalles tal como en `database.md`, imponiendo las reglas de tipo (HABER/DEBE) y el cálculo de saldo en la capa de servicio.

**Non-Goals:**
- Dashboards, balance por cuenta, reportes, conversión de moneda.

## Decisions

- `movimiento` es la tabla base (composición, no herencia): cada detalle (`aporte`, `espontaneo`, `recibo`, `pago`, `correccion`) tiene `movimiento` oneToOne obligatoria, unidireccional desde el detalle.
- `movimiento`: `date` datetime, `type` enumeration `DEBE|HABER`, `amount` decimal (> 0), `currency` enumeration `ARS|USS` (valores de `database.md`), `saldo` decimal, `cuenta` manyToOne (requerida), `user` manyToOne a users-permissions (requerida).
- `aporte.grupo` manyToOne requerida; `pago.proveedor` manyToOne requerida; `correccion.movimientoCorregido` oneToOne requerida (según 1:1 de `database.md`).
- Campos de detalle: `date` datetime requerida, `description` text; `recibo`/`pago` `nroComprobante` string requerido; `espontaneo.aportante` text opcional; `correccion.type` enumeration requerida.
- Reglas en `src/api/<detalle>/content-types/<detalle>/lifecycles.ts` o en el service: validar tipo del movimiento (aporte/espontaneo/recibo → HABER, pago → DEBE, correccion.type = movimiento.type, corregido ≠ propio).
- `saldo` y `user` se asignan en el servidor (saldo acumulado de la cuenta; HABER suma, DEBE resta; user = usuario autenticado) y se ignoran si el cliente los envía. El cálculo se hace en una transacción para evitar carreras.
- Registro de un detalle: el cliente crea primero el movimiento y luego el detalle que lo referencia.

## Risks / Trade-offs

- Supuesto de signo: HABER = ingreso (suma) y DEBE = egreso (resta), coherente con aportes=HABER y pagos=DEBE; el comentario de `database.md` sugiere lo inverso y es ambiguo.
- `database.md` escribe la moneda como `USS`; se mantiene tal cual (posible errata de `USD`).
- Una corrección o edición/borrado de movimientos pasados invalida los saldos posteriores; se asume que los movimientos no se editan (se corrigen con `correccion`). Fuera de alcance bloquear edición/borrado.
- Crear movimiento y detalle en dos pasos puede dejar movimientos huérfanos.
