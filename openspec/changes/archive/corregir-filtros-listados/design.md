# Design

## Context

Ver la motivación en `proposal.md`. Los cinco servicios de detalle usan `listadoDetalle`; la cuenta pertenece al movimiento relacionado y cada detalle tiene su propia fecha. El cliente compartido construye una consulta filtrada pero actualmente solo envía la página. El reporte general ya interpreta fechas en la zona horaria local del servidor.

## Goals / Non-Goals

**Goals:**

- Conservar el contrato de las rutas administrativas y devolver datos y totales coherentes para todos los filtros.
- Evitar que el formulario altere el estado del filtro o que respuestas desactualizadas reemplacen los resultados recientes.

**Non-Goals:**

- Cambiar la zona horaria o el comportamiento del reporte general y su exportación.
- Modificar los modelos de datos, agregar rutas de reporte por tipo o rediseñar los formularios.

## Decisions

1. **Extender el listado existente de extremo a extremo.** Enviar `cuenta`, `desde` y `hasta` opcionales con `page` a `/ong/{recurso}`; los cinco controladores los transmitirán a sus servicios y estos al helper compartido. Se evita revivir `/reporte`, ruta que no existe para estos recursos. Las solicitudes sin filtros seguirán usando las mismas respuestas y relaciones pobladas.
2. **Filtrar en base de datos antes de paginar.** El helper combinará el `documentId` de `movimiento.cuenta` y la fecha del detalle en el `where` de `findPage`, conservando tamaño de página y relaciones actuales. Filtrar solo los resultados de la página en el cliente produciría totales y páginas incorrectos.
3. **Usar días completos en hora local del servidor.** Para `YYYY-MM-DD`, interpretar desde como comienzo del día y hasta como comienzo exclusivo del día siguiente, coherente con la zona local ya empleada por el reporte; evitar sumar 24 horas fijas para no asumir que todos los días duran lo mismo. Rechazar fechas mal formadas o imposibles y rangos invertidos de forma explícita, sin convertirlos en filtros vacíos. Esto preserva la convención existente, aunque no garantiza la misma fecha local para un navegador en otra zona.
4. **Separar estados de pantalla y formulario.** Cada pantalla tendrá una cuenta de filtro distinta de la cuenta del formulario; «Todas» se normaliza a filtro ausente y cambiar filtros vuelve a la primera página. Al guardar, la recarga conserva los filtros vigentes.
5. **Proteger el resultado más reciente.** Ignorar o cancelar respuestas anteriores cuando cambian página o filtros, incluyendo errores y estados de carga, para que una consulta lenta no sobrescriba la más reciente. La alternativa de solo disparar una nueva consulta no evita carreras.

## Risks / Trade-offs

- [Zona horaria del servidor distinta de la del usuario] → Mantener la convención del reporte actual y verificar explícitamente los límites; una zona de negocio configurable se trataría en otro cambio.
- [Datos históricos con fechas diferentes en detalle y movimiento] → Filtrar por la fecha del detalle, que es la mostrada y ordenada en estos listados.
- [Consultas por relaciones o filtros combinados] → Probar los cinco recursos, la paginación y sus relaciones pobladas contra la base de datos configurada.
- [Cambios locales existentes] → Integrar las modificaciones presentes sin sobrescribirlas.

## Migration Plan

Desplegar cliente y servidor juntos; no hay migración de datos. Para revertir, desplegar las versiones anteriores de ambos, teniendo en cuenta que los filtros volverán a no funcionar. Las llamadas sin filtros seguirán siendo compatibles durante el despliegue.
