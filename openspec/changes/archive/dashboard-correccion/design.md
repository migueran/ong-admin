## Context

Mismo patrón que `dashboard-pago-proveedor`: Strapi 5, páginas React en `src/admin/pages`, rutas admin custom registradas en `src/index.ts`, saldo calculado en el servicio de movimiento (cola + transacción). `Correccion` ya tiene `type`, `date`, `description`, `movimiento` y `movimientoCorregido`.

## Goals / Non-Goals

**Goals:** ABM atómico de correcciones con su movimiento; campos fijos aplicados en servidor; bloqueo.
**Non-Goals:** editar monto/fecha/tipo, multi-moneda, recalcular saldos intermedios.

## Decisions

1. **Alta**: `POST /ong/correcciones` con `{movimientoCorregido, type, cuenta, amount, date, description}`; en `strapi.db.transaction` crea el Movimiento (type = `type` del formulario, ARS, `ctx.state.user`) y la Correccion. El servidor ignora `currency` y `user` entrantes. Valida que `movimientoCorregido` exista.
2. **Usuario**: tomado del admin autenticado en servidor (equivale a la sesión local del panel); policy `admin::isAuthenticatedAdmin`.
3. **Modificación**: `PUT /ong/correcciones/:documentId/cuenta` cambia solo la cuenta del movimiento; solo si es el último movimiento de su cuenta; recalcula saldo en `enCola` + transacción. Otros campos se rechazan.
4. **Baja**: elimina correccion y movimiento en transacción, solo si es el último de su cuenta.
5. **Bloqueo**: `bloqueado` boolean default false en `correccion/schema.json`; validado en lifecycles `beforeUpdate`/`beforeDelete` (única edición permitida: desbloquear).
6. **UI**: `CorreccionesPage` reutiliza `DataTable`, `FormModal`, `ConfirmDelete`, `Pager`; selector de movimiento a corregir (muestra fecha, cuenta, monto, tipo); radio Debe/Haber. Listado con populate de `movimiento.user`; saldo solo en vista y edición; moneda no mostrada/fija.

## Risks / Trade-offs

- Restricción "último movimiento" limita edición/baja → evita recalcular cadena.
- Depende de que `Movimiento.user` sea `admin::user` (change previo ya aplicado).

## Open Questions

- ¿Debe la corrección tener la misma cuenta que el movimiento corregido por defecto? Se propone precargarla pero editable.
