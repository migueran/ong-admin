## Context

El cambio `dashboard-pago-proveedor` introdujo: rutas de admin `/ong/pagos` registradas en `src/index.ts` (las rutas `api::*` son content-api y no autentican con la sesión del panel), servicio transaccional `registrar`, `cambiarCuenta` (recrea el movimiento como último de la cuenta destino), middleware de documentos para bloqueo y utilidades en `src/utils/movimientos.ts`. Aporte, Espontáneo y Recibo ya validan tipo HABER y detalle único en `create`.

## Goals / Non-Goals

**Goals:** reutilizar la lógica de pagos para los tres ingresos; mismas reglas de campos fijos, bloqueo y saldo.
**Non-Goals:** baja, edición de monto/fecha/grupo, crear grupos inline, Correcciones.

## Decisions

1. **Helpers genéricos** en `src/utils/movimientos.ts`: `registrarDetalle(uid, datosDetalle, {cuenta, amount, date, type}, user)` y `cambiarCuentaDetalle(uid, documentId, cuenta)`. El servicio de pago se refactoriza para usarlos (sin cambiar su comportamiento ni endpoints).
2. **Servicios por detalle** (`aporte`, `espontaneo`, `recibo`): `registrar(body, user)` valida campos propios (grupo requerido en aporte; nroComprobante en recibo; aportante opcional) y delega en el helper con `type: 'HABER'`, `currency: 'ARS'`.
3. **Rutas admin** en `src/index.ts` bajo `/ong`: `GET/POST /aportes|espontaneos|recibos` y `PUT /.../:documentId/cuenta`, con `admin::isAuthenticatedAdmin`. El listado hace populate de `movimiento.cuenta` y `movimiento.user` (solo nombre/email).
4. **Bloqueo**: se agrega `bloqueado` a los tres esquemas y el middleware de documentos existente se extiende a esos UIDs: solo `bloqueado` es editable vía content-manager (la cuenta cambia por el endpoint propio). Sin baja en UI; la API content-manager conserva el borrado, que también respeta el bloqueo.
5. **UI**: `AportesPage`, `EspontaneosPage`, `RecibosPage` reutilizando `DataTable`, `ViewModal`, `FormModal`, `Select`. Se extrae un hook/factoría de página de ingreso para evitar triplicar el código. Edición: muestra todos los datos (solo lectura) y cuenta editable; saldo solo en vista/edición. `DataTable` admite ocultar el botón Eliminar.
6. **Tipo de datos**: no se agregan migraciones; `bloqueado` toma default `false` para filas existentes.

## Risks / Trade-offs

- [Cambiar cuenta recrea el movimiento (nuevo id)] → ya aceptado en pagos.
- [Restricción "último movimiento de la cuenta"] → mensaje claro.
- [Refactor de pagos] → repetir las pruebas manuales de pagos tras el refactor.

## Open Questions

- Ninguna bloqueante; ver supuestos en la propuesta.
