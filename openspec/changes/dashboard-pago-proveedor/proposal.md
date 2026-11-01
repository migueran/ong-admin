## Why

El panel admin ya tiene dashboards para Áreas, Grupos y Socios, pero no hay forma de gestionar Proveedores ni de registrar Pagos a proveedores. Los pagos requieren crear un Movimiento (DEBE) asociado, con usuario y saldo calculados, lo que hoy exige cargas manuales propensas a error.

## What Changes

- Nuevo dashboard **Proveedores**: alta, baja, lectura (listado y vista) y modificación.
- Nuevo dashboard **Pagos**: alta, baja y modificación (solo la propiedad `cuenta`), con listado y vista.
- Formulario de pago: si el proveedor no existe se crea desde el mismo formulario; el Movimiento se crea junto con el Pago.
- Movimiento creado por el pago: tipo `DEBE` fijo, `currency` fijo `ARS`, `user` = usuario admin logueado (tomado de la sesión local del panel). Ninguno de estos datos se muestra en el formulario.
- `saldo` visible solo en vista y modificación. El listado de movimientos muestra el usuario.
- Nueva propiedad `bloqueado` (boolean, default `false`) en Pago y Proveedor: si es `true` no se puede modificar ni eliminar.
- **BREAKING**: `Movimiento.user` pasa de `plugin::users-permissions.user` a `admin::user` (decisión confirmada con el usuario), ya que el usuario logueado en el panel es un usuario de admin.

## Capabilities

### New Capabilities
- `proveedor-dashboard`: ABM y lectura de proveedores en el panel admin, con bloqueo.
- `pago-dashboard`: alta (con proveedor y movimiento inline), baja y modificación de cuenta de pagos, con bloqueo y listado de movimientos con usuario.

### Modified Capabilities
<!-- No hay specs de capacidades existentes en openspec/specs con requisitos formales. -->

## Impact

- Esquemas: `src/api/pago`, `src/api/proveedor`, `src/api/movimiento` (relación `user`).
- Servicios/controladores de pago, proveedor y movimiento; `src/utils/movimientos.ts`.
- Admin UI: `src/admin/app.tsx`, `src/admin/api.ts`, nuevas páginas `ProveedoresPage.tsx` y `PagosPage.tsx`, componentes en `components/Common.tsx`.
- Documentación: `openspec/specs/database.md` (Pago, Proveedor, Movimiento).
- Migración de datos: movimientos existentes con `user` de users-permissions quedan sin usuario válido.
