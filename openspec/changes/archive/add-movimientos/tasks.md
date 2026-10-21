# Tasks

## 1. Movimiento

- [x] 1.1 Crear `src/api/movimiento` con schema.json (date, type, amount, currency, saldo, relaciones `cuenta` y `user`) y core controller, service y router
- [x] 1.2 Validar amount > 0 y asignar `user` y `saldo` en el servidor (ignorar valores del cliente), con cálculo acumulado por cuenta en transacción

## 2. Detalles

- [x] 2.1 Crear `src/api/aporte` (date, description, movimiento, grupo)
- [x] 2.2 Crear `src/api/espontaneo` (date, description, aportante, movimiento)
- [x] 2.3 Crear `src/api/recibo` (nroComprobante, date, description, movimiento)
- [x] 2.4 Crear `src/api/pago` (nroComprobante, date, description, movimiento, proveedor)
- [x] 2.5 Crear `src/api/correccion` (type, date, description, movimiento, movimientoCorregido)

## 3. Reglas de negocio

- [x] 3.1 Validar que el movimiento de aporte/espontaneo/recibo sea HABER y el de pago sea DEBE
- [x] 3.2 Validar en correccion que type coincida con el del movimiento y que movimientoCorregido sea distinto del propio
- [x] 3.3 Garantizar que un movimiento se asocie a un único detalle

## 4. Verificación

- [x] 4.1 Regenerar tipos, ejecutar `npm run build` y levantar Strapi verificando tablas y relaciones en MySQL
- [ ] 4.2 Probar vía REST: crear movimiento + detalle, saldos acumulados y rechazos de las reglas de tipo
