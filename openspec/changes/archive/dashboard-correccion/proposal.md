## Why

Hoy no hay forma de registrar Correcciones desde el panel admin. Una corrección ajusta un Movimiento existente mediante un nuevo Movimiento (DEBE o HABER), y cargarlo a mano es propenso a error (usuario, moneda, saldo).

## What Changes

- Nuevo dashboard **Correcciones**: alta, baja, modificación, listado y vista.
- Alta: se selecciona el Movimiento a corregir (`movimientoCorregido`); el formulario carga cuenta, monto, fecha, descripción y tipo (Debe o Haber). El Movimiento de la corrección se crea junto con la Corrección, en una transacción.
- `user` del Movimiento = usuario admin logueado (sesión local del panel); no se carga ni se ve en el formulario, pero se muestra en los listados.
- `currency` siempre `ARS`, no editable.
- La modificación solo permite cambiar la `cuenta` del movimiento de la corrección.
- `saldo` visible solo en vista y modificación.
- Nueva propiedad `bloqueado` (boolean, default `false`) en Correccion: si es `true` no se puede modificar ni eliminar.

## Capabilities

### New Capabilities
- `correccion-dashboard`: ABM y lectura de correcciones con movimiento asociado, usuario automático, ARS fijo y bloqueo.

### Modified Capabilities
<!-- Ninguna -->

## Impact

- Esquema `src/api/correccion` (campo `bloqueado`), servicio/controlador/rutas de corrección; reutiliza `src/utils/movimientos.ts` y la relación `Movimiento.user` → `admin::user` del change `dashboard-pago-proveedor`.
- Admin UI: nueva `CorreccionesPage.tsx`, registro en `src/admin/app.tsx` y `src/admin/api.ts`.
- Documentación: `openspec/specs/database.md` (Correccion).

## Assumptions

- "Movimiento a corregir" es el campo `movimientoCorregido`; el movimiento nuevo (`movimiento`) lo genera el sistema.
- El monto y la fecha se cargan en el alta y no se editan después (solo `cuenta`), igual que en Pagos.
