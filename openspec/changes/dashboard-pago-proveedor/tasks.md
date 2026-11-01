## 1. Modelo de datos

- [x] 1.1 Agregar `bloqueado` (boolean, default false) a `pago` y `proveedor` en sus `schema.json`
- [x] 1.2 Cambiar `Movimiento.user` a `admin::user` en `schema.json`
- [x] 1.3 Actualizar `openspec/specs/database.md` (Pago, Proveedor, Movimiento)

## 2. Backend

- [x] 2.1 Lifecycle/validación de bloqueo para update/delete en pago y proveedor (permitiendo solo desbloquear)
- [x] 2.2 Rechazar baja de proveedor con pagos asociados
- [x] 2.3 Servicio `pago.registrar`: transacción que crea proveedor opcional, movimiento (DEBE, ARS, admin user) y pago
- [x] 2.4 Ruta/controlador `POST /ong/pagos` (ruta de admin registrada en `src/index.ts`) con policy de admin autenticado
- [x] 2.5 Servicio y ruta `PUT /ong/pagos/:documentId/cuenta` (solo cuenta, recálculo de saldo, validación de último movimiento)
- [x] 2.6 Baja de pago que elimina el movimiento en transacción
- [x] 2.7 Ignorar `type`, `currency`, `user` entrantes

## 3. Panel admin

- [x] 3.1 `ProveedoresPage.tsx`: listado, vista, alta, edición, baja, indicador y toggle de bloqueo
- [x] 3.2 `ProveedorPicker` con opción de crear proveedor nuevo inline
- [x] 3.3 `PagosPage.tsx`: listado con usuario, vista con saldo, alta sin campos fijos, edición solo de cuenta, baja
- [x] 3.4 Registrar menús en `src/admin/app.tsx` y UIDs en `src/admin/api.ts`
- [x] 3.5 Deshabilitar acciones en registros bloqueados

## 4. Verificación

- [x] 4.1 Probar alta con proveedor existente y nuevo, rollback ante error, saldo correcto
- [x] 4.2 Probar bloqueo, cambio de cuenta y baja (último y no último movimiento)
- [x] 4.3 `npm run build` sin errores
