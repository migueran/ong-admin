# Proposal

## Why

Los movimientos económicos de la ONG se registran sobre cuentas (bancarias o caja en efectivo). Banco y Cuenta son la base necesaria para luego definir Movimiento, según `openspec/specs/database.md`.

## What Changes

- Nuevo content-type `banco` (cuit, name, description).
- Nuevo content-type `cuenta` (cbu, name, description) con banco opcional: una cuenta sin banco representa la caja en efectivo.
- API REST (CRUD) para ambas entidades con controllers/services/routes por defecto de Strapi.

## Capabilities

### New Capabilities
- `banco`: Entidad bancaria que puede tener varias cuentas.
- `cuenta`: Cuenta de la ONG, bancaria (asociada a un banco) o caja en efectivo (sin banco).

### Modified Capabilities

## Impact

- Código: `src/api/banco`, `src/api/cuenta`.
- Base de datos MySQL: tablas `bancos`, `cuentas` y tabla de relación generada por Strapi.
- Permisos: habilitar las acciones de los nuevos endpoints en los roles.
- Fuera de alcance: movimientos, saldos y balance por cuenta.
