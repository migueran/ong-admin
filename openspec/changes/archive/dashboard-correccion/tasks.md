## 1. Modelo de datos

- [x] 1.1 Agregar `bloqueado` (boolean, default false) a `src/api/correccion/content-types/correccion/schema.json`
- [x] 1.2 Actualizar `openspec/specs/database.md` (Correccion: `bloqueado`)

## 2. Backend

- [x] 2.1 Lifecycle de bloqueo para update/delete en correccion (permitiendo solo desbloquear)
- [x] 2.2 Servicio `correccion.registrar`: transacción que crea movimiento (tipo del formulario, ARS, admin user) y correccion
- [x] 2.3 Ruta/controlador `POST /ong/correcciones` (ruta admin en `src/index.ts`) con policy de admin autenticado; ignorar `currency` y `user` entrantes
- [x] 2.4 Servicio y ruta `PUT /ong/correcciones/:documentId/cuenta` (solo cuenta, recálculo de saldo, validación de último movimiento)
- [x] 2.5 Baja de correccion que elimina su movimiento en transacción

## 3. Panel admin

- [x] 3.1 `CorreccionesPage.tsx`: listado con usuario, vista con saldo, alta (selector de movimiento a corregir, Debe/Haber, sin usuario/moneda/saldo), edición solo de cuenta con saldo, baja
- [x] 3.2 Registrar menú en `src/admin/app.tsx` y UID en `src/admin/api.ts`
- [x] 3.3 Indicador/toggle de bloqueo y acciones deshabilitadas en registros bloqueados

## 4. Verificación

- [ ] 4.1 Probar alta Debe y Haber, rollback ante error, saldo correcto
- [ ] 4.2 Probar bloqueo, cambio de cuenta y baja (último y no último movimiento)
- [x] 4.3 `npm run build` sin errores
