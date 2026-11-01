## Why

No hay una vista única de todos los movimientos de tesorería. Para conciliar cuentas hay que revisar por separado recibos, aportes, espontáneos, pagos y correcciones, sin ver el saldo ni el origen de cada movimiento.

## What Changes

- Nuevo reporte **Movimientos** en el panel admin (solo lectura), con filtros por cuenta y rango de fechas.
- Cada fila muestra: tipo de origen (Recibo, Aporte, Espontáneo, Corrección, Pago), fecha, usuario, monto en columna **Debe** o **Haber** según corresponda, y saldo.
- Fila expandible con los datos del detalle asociado (recibo, pago, aporte, corrección o espontáneo), si existe.
- Vista de detalle de cada movimiento con todos sus datos.
- Exportación a Excel (.xlsx) de toda la tabla según los filtros aplicados (no solo la página visible).
- Ningún movimiento puede borrarse: se bloquea la baja de `Movimiento` en el servidor (también por content-manager y API); el reporte no ofrece acciones de baja ni edición.

## Capabilities

### New Capabilities
- `reporte-movimientos`: listado filtrable, expandible, con detalle y exportación a Excel; baja de movimientos prohibida.

### Modified Capabilities
<!-- Ninguna -->

## Impact

- Backend: endpoints admin `GET /ong/movimientos/reporte` y `GET /ong/movimientos/exportar`, servicio de reporte en `src/api/movimiento`, bloqueo de `delete` de movimientos en el middleware de documentos de `src/index.ts`.
- Admin UI: nueva `MovimientosReportePage.tsx`, menú en `src/admin/app.tsx`, cliente en `src/admin/api.ts`.
- Dependencias: librería para generar xlsx (se propone `exceljs`).

## Assumptions

- Los movimientos no tienen relación inversa hacia sus detalles; el origen se resuelve buscando en cada tipo de detalle por `movimiento`. Un movimiento sin detalle se muestra con tipo "Sin origen".
- Los borrados internos que hacen Pagos/Correcciones al dar de baja o cambiar de cuenta siguen permitidos (son operaciones del servidor sobre el último movimiento); el bloqueo aplica a bajas externas directas del movimiento.
- Orden: fecha descendente; paginado de 20 en pantalla.
