# Proposal

## Why

Los pagos de la ONG se asocian a proveedores. Proveedor es la entidad base necesaria para luego definir Pago, según `openspec/specs/database.md`.

## What Changes

- Nuevo content-type `proveedor` (cuit, name, domicilio, mail, phone, description).
- API REST (CRUD) con controller/service/router por defecto de Strapi.

## Capabilities

### New Capabilities
- `proveedor`: Proveedor al que la ONG realiza pagos.

### Modified Capabilities

## Impact

- Código: `src/api/proveedor`.
- Base de datos MySQL: tabla `proveedores`.
- Permisos: habilitar las acciones del nuevo endpoint en los roles.
- Fuera de alcance: Pago y movimientos.
