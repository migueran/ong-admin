# Proposal

## Why

La ONG necesita registrar su estructura organizativa (áreas, grupos y socios) antes de poder cargar aportes por grupo y movimientos. Estas entidades son la base de las demás definidas en `openspec/specs/database.md`.

## What Changes

- Nuevo content-type `area` (name, description).
- Nuevo content-type `grupo` (name, description, ubicacion); pertenece a un `area` y tiene dos referentes opcionales: `rsg` y `alterno`, ambos socios.
- Nuevo content-type `socio` (name, surname, cuil, domicilio, description, mail, phone, active); pertenece a un `grupo` y puede estar vinculado opcionalmente a un usuario nativo de Strapi (`plugin::users-permissions.user`).
- Se reutilizan los usuarios nativos de Strapi; no se crea un modelo de usuario propio.
- Se generan API REST (CRUD) para las tres entidades con controllers/services/routes por defecto de Strapi.

## Capabilities

### New Capabilities
- `area`: Agrupación geográfica/organizativa de grupos.
- `grupo`: Grupo de la ONG, su área y sus socios referentes RSG y alterno.
- `socio`: Miembro de un grupo, opcionalmente vinculado a un usuario de Strapi.

### Modified Capabilities

## Impact

- Código: `src/api/area`, `src/api/grupo`, `src/api/socio` (schemas, controllers, services, routes).
- Base de datos MySQL: tablas `areas`, `grupos`, `socios` y tablas de relación generadas por Strapi.
- Permisos: los roles de users-permissions deberán habilitar las acciones sobre los nuevos endpoints.
- Fuera de alcance: movimientos, aportes, cuentas, bancos, proveedores y dashboards de la UI.
