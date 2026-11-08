# Proposal

## Why

Los filtros de cuenta y fechas de recibos, pagos y rectificaciones no llegan o no se aplican en los listados. Los ingresos comparten la misma pantalla y API, por lo que aportes y espontáneos presentan el mismo problema.

## What Changes

- Aplicar los filtros opcionales de cuenta, fecha desde y fecha hasta en los listados de recibos, pagos, rectificaciones, aportes y espontáneos, antes de paginar.
- Mantener independientes la cuenta seleccionada en el filtro y la utilizada en los formularios.
- Conservar las rutas de listado existentes y el comportamiento sin filtros, incluida la estructura de respuesta.
- Comprobar límites de fecha, combinaciones de filtros, paginación y operaciones de formulario.

## Capabilities

### New Capabilities

- `filtros-listados-movimientos`: filtrado y paginación de listados de detalles de movimiento por cuenta y fechas.

### Modified Capabilities

Ninguna: el proyecto no tiene especificaciones existentes.

## Impact

- Panel administrativo: `IngresoPage`, páginas de pagos y rectificaciones y cliente de API compartido.
- Servidor: controladores y servicios de los cinco tipos de detalle y helper compartido de listado.
- Las rutas administrativas actuales aceptarán parámetros opcionales; no se prevén rutas nuevas ni cambios de esquema de datos.
- El reporte general de movimientos y su exportación quedan fuera del alcance.
