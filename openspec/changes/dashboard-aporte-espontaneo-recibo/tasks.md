## 1. Modelo

- [x] 1.1 Agregar `bloqueado` (boolean, default false) a los esquemas de `aporte`, `espontaneo` y `recibo`
- [x] 1.2 Actualizar `openspec/specs/database.md` (Aporte, Espontaneo, Recibo)

## 2. Backend

- [x] 2.1 Extraer helpers genéricos `registrarDetalle` y `cambiarCuentaDetalle` en `src/utils/movimientos.ts` y refactorizar el servicio de pago para usarlos
- [x] 2.2 Servicios `registrar` y `listado` en aporte, espontáneo y recibo (HABER, ARS, usuario autenticado; validaciones propias)
- [x] 2.3 Controladores y rutas admin `/ong/aportes|espontaneos|recibos` (GET, POST, PUT `/:documentId/cuenta`) en `src/index.ts`
- [x] 2.4 Extender el middleware de bloqueo a los tres UIDs (solo `bloqueado` editable por content-manager; borrado bloqueado rechazado)

## 3. Panel admin

- [x] 3.1 Extender `src/admin/api.ts` con UIDs y cliente de ingresos
- [x] 3.2 Componente/factoría de página de ingreso (listado con usuario, vista con saldo, alta sin campos fijos, edición solo cuenta, bloqueo)
- [x] 3.3 `AportesPage` (grupo, cuenta, monto, fecha, descripción)
- [x] 3.4 `EspontaneosPage` (cuenta, monto, fecha, aportante, descripción)
- [x] 3.5 `RecibosPage` (cuenta, monto, fecha, nro de comprobante, descripción)
- [x] 3.6 Registrar menús en `app.tsx`; permitir ocultar Eliminar en `DataTable`

## 4. Verificación

- [x] 4.1 Probar alta de los tres tipos (movimiento HABER/ARS/usuario, saldo, campos tramposos ignorados, rollback)
- [x] 4.2 Probar cambio de cuenta, bloqueo y rechazo de otros campos
- [x] 4.3 Reprobar pagos tras el refactor
- [x] 4.4 `tsc` y `strapi build` sin errores
