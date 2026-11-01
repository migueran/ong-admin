## Context

Strapi 5. `Movimiento` (date, type DEBE/HABER, amount, currency, saldo, cuenta, user) no referencia a sus detalles; cada detalle (`aporte`, `espontaneo`, `recibo`, `pago`, `correccion`) tiene `movimiento` oneToOne. Ya existen utilidades en `src/utils/movimientos.ts` y rutas admin montadas en `src/index.ts` con `admin::isAuthenticatedAdmin`.

## Goals / Non-Goals

**Goals:** reporte de solo lectura con filtros, expansión, detalle, exportación completa y prohibición de baja.
**Non-Goals:** edición desde el reporte, otros formatos, totales/gráficos.

## Decisions

1. **Endpoint `GET /ong/movimientos/reporte?cuenta&desde&hasta&page`**: consulta `movimiento` con filtros (`cuenta.documentId`, `date >= desde`, `date <= hasta` fin de día), orden `date desc, id desc`, populate de `cuenta` y `user` (campos limitados). Luego una consulta por tipo de detalle con `movimiento.id $in` de la página y arma un mapa `movimientoId → {origen, detalle}`; evita N+1.
2. **Origen**: función `origenDe(movimiento)` que devuelve `Recibo | Aporte | Espontáneo | Corrección | Pago | Sin origen` y el detalle populado (proveedor en pago, grupo en aporte, movimientoCorregido en corrección).
3. **Debe/Haber**: el servidor devuelve `debe` y `haber` (monto en una, null en la otra) además de `amount`/`type`.
4. **Exportación `GET /ong/movimientos/exportar?...`**: mismas reglas de filtro sin paginar, genera xlsx con `exceljs` y lo devuelve como adjunto (`Content-Disposition`). El panel lo descarga con `useFetchClient` (`responseType: 'blob'`) para mantener el token. Columnas: Tipo, Fecha, Cuenta, Usuario, Debe, Haber, Saldo, y descripción del detalle.
5. **Sin baja**: en el middleware de documentos, `action === 'delete'` sobre `movimiento` se rechaza, salvo cuando la operación la inicia un flujo interno (los servicios de pago/corrección/cambio de cuenta usan un flag en contexto de ejecución, p. ej. `AsyncLocalStorage`/helper `permitirBajaInterna(fn)` en `utils/movimientos.ts`). Se rechaza con `ValidationError`.
6. **UI**: `MovimientosReportePage` con filtros (Select cuenta, dos date inputs), tabla con fila expandible (toggle) que muestra el detalle resumido, botón Ver (modal con todos los datos del movimiento y detalle), botón "Exportar a Excel", `Pager`. Sin botones de editar/eliminar.

## Risks / Trade-offs

- [Consulta por detalle por página] 5 consultas extra por página → aceptable con `$in`.
- [Bloqueo de baja con excepción interna] si el mecanismo de excepción falla, Pagos/Correcciones no podrían dar de baja → cubrir con prueba manual de baja de pago.
- [Exportaciones muy grandes] se arma en memoria; se asume volumen moderado.

## Open Questions

- ¿Se prefiere `exceljs` o `xlsx`? Se propone `exceljs` (mantenido, sin vulnerabilidades conocidas abiertas en npm `xlsx`).
