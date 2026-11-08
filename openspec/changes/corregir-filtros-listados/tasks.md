# Tasks

## 1. Filtros en el servidor

- [x] 1.1 Definir el tipo y la validación compartida de filtros opcionales, con fechas reales `YYYY-MM-DD` y rangos coherentes; verificar fechas inválidas, rangos invertidos y ambos límites inclusivos en la zona del servidor.
- [ ] 1.2 Extender `listadoDetalle` para filtrar por `movimiento.cuenta.documentId` y fecha del detalle antes de paginar; verificar combinaciones, ausencia de filtros, totales y relaciones pobladas.
- [ ] 1.3 Transmitir los filtros desde los controladores y servicios de recibos, pagos, rectificaciones, aportes y espontáneos; verificar cada ruta administrativa con y sin filtros, manteniendo su respuesta y autenticación.

## 2. Filtros en el panel

- [x] 2.1 Enviar la consulta completa desde `useMovimientosApi` y normalizar filtros vacíos o «Todas»; verificar los parámetros generados y la ruta existente.
- [ ] 2.2 Conectar los filtros de pagos y rectificaciones y separar cuenta de filtro y formulario en esas pantallas y `IngresoPage`; verificar alta, edición, cancelación, cambio de filtro y vuelta a la primera página en los cinco recursos.
- [ ] 2.3 Impedir que solicitudes antiguas sobrescriban resultados, errores o estado de carga de solicitudes más recientes; verificar respuestas fuera de orden y listados sin coincidencias.

## 3. Verificación integrada

- [ ] 3.1 Ejecutar las pruebas pertinentes y la compilación o verificación de tipos disponible; confirmar filtros combinados, días límite, paginación y compatibilidad sin filtros.
- [ ] 3.2 Verificar en la interfaz los cinco listados con cuenta, fechas y formularios, y documentar cualquier impedimento de entorno o diferencia de zona horaria detectada.
