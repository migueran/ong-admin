## 1. Backend

- [x] 1.1 Servicio de reporte en `src/api/movimiento`: filtros (cuenta, desde, hasta), paginación, populate de cuenta/usuario y resolución del origen/detalle por tipo con consultas `$in`
- [x] 1.2 Controlador y rutas admin `GET /ong/movimientos/reporte` y `GET /ong/movimientos/exportar` en `src/index.ts` con `admin::isAuthenticatedAdmin`
- [x] 1.3 Agregar dependencia `exceljs` y generar el xlsx (columnas Tipo, Fecha, Cuenta, Usuario, Debe, Haber, Saldo, Detalle) sin paginar
- [x] 1.4 Rechazar `delete` de `movimiento` en el middleware de documentos, con excepción para bajas internas de pagos/correcciones/cambio de cuenta (helper en `src/utils/movimientos.ts`)

## 2. Panel admin

- [x] 2.1 Cliente en `src/admin/api.ts` (reporte y descarga de blob con el token de sesión)
- [x] 2.2 `MovimientosReportePage.tsx`: filtros, tabla con columnas Debe/Haber y saldo, fila expandible con detalle, modal Ver, botón Exportar, paginación, sin acciones de edición/baja
- [x] 2.3 Registrar menú en `src/admin/app.tsx`

## 3. Documentación y verificación

- [x] 3.1 Documentar el reporte y la regla de no-baja en `openspec/specs/database.md` / `api-spec.md`
- [ ] 3.2 Probar filtros, expansión por cada tipo de origen, exportación completa y rechazo de baja directa
- [ ] 3.3 Probar que la baja de un pago/corrección sigue funcionando
- [x] 3.4 `npm run build` sin errores
