# Proposal

## Why

La lógica de los formularios está mezclada con las vistas y es difícil de mantener y verificar. Extraerla a hooks tipados permitirá evolucionar las páginas sin alterar los flujos existentes.

## What Changes

- Extraer estado, apertura, cierre, validación y guardado de los formularios de aportes, recibos, espontáneos, pagos, grupos, socios, áreas, proveedores, correcciones y cuentas contables a hooks TypeScript específicos.
- Reutilizar los hooks preparados y revisar el hook existente de aportes, incluida la estabilidad de la carga de opciones.
- Mantener en las páginas el listado, los filtros, la paginación, la consulta de detalles y la eliminación, salvo las dependencias necesarias del formulario.
- Preservar el comportamiento visible, las llamadas API, los bloqueos, mensajes y reglas específicas; adaptar las pruebas para verificar comportamiento.
- Excluir el reporte de movimientos y cambios funcionales o de contrato API.

## Capabilities

### New Capabilities

Ninguna: la extracción no introduce comportamiento de producto.

### Modified Capabilities

Ninguna: se conservan los requisitos existentes. Las especificaciones de aportes, recibos y espontáneos siguen vigentes; las diferencias preexistentes entre textos de especificación y mensajes reales no se cambian en esta refactorización.

## Impact

- Páginas y hooks de `src/admin/pages/`, utilidades del formulario y pruebas administrativas relacionadas.
- Sin cambios previstos en endpoints, modelo de datos ni dependencias. Se verifican el compilado y las pruebas existentes.
