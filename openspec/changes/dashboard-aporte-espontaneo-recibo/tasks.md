## 1. Modelo

- [ ] 1.1 Agregar `bloqueado` (boolean, default false) a los esquemas de `aporte`, `espontaneo` y `recibo`
- [ ] 1.2 Actualizar `openspec/specs/database.md` (Aporte, Espontaneo, Recibo)

## 2. Backend

- [ ] 2.1 Extraer helpers genéricos `registrarDetalle` y `cambiarCuentaDetalle` en `src/utils/movimientos.ts` y refactorizar el servicio de pago para usarlos
- [ ] 2.2 Servicios `registrar` y `listado` en aporte, espontáneo y recibo (HABER, ARS, usuario autenticado; validaciones propias)
- [ ] 2.3 Controladores y rutas admin `/ong/aportes|espontaneos|recibos` (GET, POST, PUT `/:documentId/cuenta`) en `src/index.ts`
- [ ] 2.4 Extender el middleware de bloqueo a los tres UIDs (solo `bloqueado` editable por content-manager; borrado bloqueado rechazado)

## 3. Panel admin

- [ ] 3.1 Extender `src/admin/api.ts` con UIDs y cliente de ingresos
- [ ] 3.2 Componente/factoría de página de ingreso (listado con usuario, vista con saldo, alta sin campos fijos, edición solo cuenta, bloqueo)
- [ ] 3.3 `AportesPage` (grupo, cuenta, monto, fecha, descripción)
- [ ] 3.4 `EspontaneosPage` (cuenta, monto, fecha, aportante, descripción)
- [ ] 3.5 `RecibosPage` (cuenta, monto, fecha, nro de comprobante, descripción)
- [ ] 3.6 Registrar menús en `app.tsx`; permitir ocultar Eliminar en `DataTable`

## 4. Verificación

- [ ] 4.1 Probar alta de los tres tipos (movimiento HABER/ARS/usuario, saldo, campos tramposos ignorados, rollback)
- [ ] 4.2 Probar cambio de cuenta, bloqueo y rechazo de otros campos
- [ ] 4.3 Reprobar pagos tras el refactor
- [ ] 4.4 `tsc` y `strapi build` sin errores
