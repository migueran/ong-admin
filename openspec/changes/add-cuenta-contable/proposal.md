# Proposal

## Why

El plan de cuentas está definido en `openspec/specs/database.md` y en el overview del proyecto, pero no existe como entidad. Sin ese árbol no se puede imputar después un movimiento a una cuenta administrativa distinta de la caja o el banco.

## What Changes

- Nuevo content-type `cuenta-contable` con código, nombre, padre, nivel, naturaleza, tipo, imputable, bloqueo y moneda.
- El servidor exige un árbol estricto: el hijo hereda tipo y moneda, el código continúa el del padre, el nivel se calcula y solo una hoja puede ser imputable.
- Controller y servicio core de Strapi. La validación corre en el middleware de documentos, porque el panel usa content-manager y no llama al servicio.
- Página de tesorería con listado y alta, baja y modificación.
- Tests mínimos del árbol y una cobertura más amplia de las reglas de rechazo.

## Capabilities

### New Capabilities
- `cuenta-contable`: Plan de cuentas jerárquico, con persistencia y reglas de alta, edición y baja.
- `pages/tesoreria/cuentas-contables`: Listado y formulario de alta, baja y modificación en el panel.

### Modified Capabilities

## Impact

- Código: `src/api/cuenta-contable/`, middleware de documentos en `src/index.ts` (o un módulo que ese archivo invoque), `src/admin/app.tsx`, `src/admin/api.ts` y `src/admin/pages/CuentasContablesPage.tsx`.
- Base de datos: tabla nueva y relación self de Strapi. No hay migración de filas existentes.
- API: CRUD del content-type vía content-manager del panel. No se agregan rutas admin propias ni se cambia la content-api de `cuenta`.
- Fuera de alcance: 
  - asociar `Movimiento` a `CuentaContable`, sembrar el plan de ejemplo, balance por cuenta contable, y cualquier cambio de la `Cuenta` de caja o banco.
  - que la edicion de movimientos edite tambien el valor cuentaContable
  - que el alta de dtaos agregue una cuentaContable.

