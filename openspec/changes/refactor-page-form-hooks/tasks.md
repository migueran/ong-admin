# Tasks

## 1. Recibos y espontáneos

- [x] 1.1 Extraer el formulario de recibos a `useReciboForm` y conectar la página; verificar alta, edición, validación, bloqueo, fechas y errores con pruebas focalizadas.
- [x] 1.2 Extraer el formulario de espontáneos a `useEspontaneoForm` y conectar la página; verificar alta, edición, aportante opcional, bloqueo, fechas y errores con pruebas focalizadas.
- [x] 1.3 Adaptar las pruebas afectadas para observar acciones y resultados sin depender de posiciones de `useState`; ejecutar las pruebas de las dos páginas.

## 2. Pagos, grupos y socios

- [ ] 2.1 Extraer el formulario de pagos a `usePagoForm`, conservando proveedor existente/nuevo y recargas; verificar payloads de alta y edición, bloqueo y fallos.
- [ ] 2.2 Extraer el formulario de grupos a `useGrupoForm`; verificar carga de áreas y socios, responsables distintos, guardado de relaciones y rollback ante errores.
- [ ] 2.3 Extraer el formulario de socios a `useSocioForm`; verificar carga de opciones, filtrado de usuarios, guardado de relaciones, refrescos y rollback ante errores.
- [ ] 2.4 Adaptar las pruebas afectadas y ejecutar las pruebas focalizadas de pagos, grupos y socios sin depender del orden interno de los hooks.

## 3. Formularios restantes

- [ ] 3.1 Extraer el formulario de áreas a un hook próximo a la página; verificar inicialización, alta, edición, validaciones y errores.
- [ ] 3.2 Extraer el formulario de proveedores a un hook próximo a la página; verificar inicialización, normalización, alta, edición y errores.
- [ ] 3.3 Extraer el formulario de correcciones a un hook próximo a la página; verificar carga de movimientos, validaciones, payload, fecha, errores y recarga.
- [ ] 3.4 Extraer el formulario de cuentas contables a un hook junto a sus utilidades; verificar inicialización, payload, opciones de padre y guardado.
- [ ] 3.5 Ejecutar las pruebas focalizadas de las cuatro páginas y comprobar que filtros, detalles y eliminación conservan su comportamiento.

## 4. Aportes y estabilidad

- [ ] 4.1 Revisar `useAporteForm` y estabilizar las dependencias de carga sin referencias obsoletas; verificar con montaje y rerender reales que las opciones no se solicitan indefinidamente y que se limpian efectos al desmontar.
- [ ] 4.2 Verificar apertura, cierre, alta, edición, bloqueo, fecha, errores y recarga de aportes; adaptar las pruebas existentes sin depender de posiciones de `useState`.

## 5. Integración

- [ ] 5.1 Ejecutar el compilado y la suite existente; verificar que los diez formularios compilan y que no hay regresiones.
- [ ] 5.2 Revisar el diff y confirmar que no cambian endpoints, contratos, rutas, reporte ni comportamiento de eliminación.
