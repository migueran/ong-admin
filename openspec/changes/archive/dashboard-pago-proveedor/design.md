## Context

Strapi 5 con panel admin personalizado (páginas React en `src/admin/pages`, cliente `useApi` sobre content-manager). Los movimientos calculan `saldo` en `movimiento` service (cola + transacción). `Pago` ya valida tipo DEBE y detalle único. La UI usa content-manager, que no aplica lógica de negocio extra más allá de lifecycle/servicios de documentos.

## Goals / Non-Goals

**Goals:** ABM de proveedores y pagos; atomicidad pago+movimiento+proveedor; reglas de campos fijos aplicadas en servidor; bloqueo.
**Non-Goals:** otros tipos de movimiento, multi-moneda, edición de monto/fecha de pagos, recálculo de saldos intermedios.

## Decisions

1. **Endpoint custom de pago**: `POST /ong/pagos` (ruta de admin registrada en `src/index.ts`, porque las rutas de `api::*` son siempre content-api) (controlador → servicio) recibe `{proveedor | proveedorNuevo, cuenta, amount, date, nroComprobante, description}` y dentro de `strapi.db.transaction` crea proveedor (si aplica), movimiento y pago. Alternativa descartada: `withRollback` desde UI (no atómico). El panel lo invoca con `useFetchClient` (token admin); el endpoint se protege con policy de admin (`admin::isAuthenticatedAdmin`) y usa `ctx.state.user` como usuario.
2. **Usuario por sesión**: el servidor toma el admin autenticado (no el cliente); `Movimiento.user` cambia a `admin::user` (relación manyToOne, requerida). El "localsession" del panel equivale al token admin de la sesión. Los movimientos existentes requieren migración manual/limpieza.
3. **Campos fijos**: el servicio ignora `type`, `currency`, `user` entrantes y fija DEBE/ARS/usuario.
4. **Bloqueo**: campo `bloqueado` boolean default false en Pago y Proveedor; validado en lifecycles `beforeUpdate`/`beforeDelete` (o en servicios) para cubrir UI y API. Única edición permitida sobre un registro bloqueado: desbloquear.
5. **Modificar pago**: endpoint `PUT /ong/pagos/:documentId/cuenta` que cambia solo `cuenta`; solo permitido si el movimiento es el último de su cuenta origen; recalcula saldo como nuevo último de la cuenta destino, dentro de `enCola` + transacción.
6. **Baja de pago**: elimina pago y movimiento en transacción, solo si movimiento es el último de su cuenta.
7. **UI**: `ProveedoresPage` y `PagosPage` reutilizando `DataTable`, `FormModal`, `ConfirmDelete`, `Pager`; nuevo `ProveedorPicker` con opción "nuevo proveedor". Se registran en `app.tsx` bajo menú. Listados de pagos con populate de movimiento.user; saldo solo en modo vista/edición.
8. `currency` ARS fijo: el enum del esquema se mantiene; la restricción es del servicio/UI (campo no editable).

## Risks / Trade-offs

- [Cambio de relación `user`] → breaking; documentar y limpiar datos de desarrollo.
- [Restricción "último movimiento"] limita edición/baja → evita recalcular cadena; mensaje claro al usuario.
- [Cola de saldo en proceso] no escala a múltiples instancias → ya existente.

## Open Questions

- ¿`bloqueado` también aplica a Movimiento? Se asume solo Pago y Proveedor.
