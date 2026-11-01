## ADDED Requirements

### Requirement: Listado de movimientos
El reporte SHALL listar todos los movimientos paginados por fecha descendente, mostrando tipo de origen (Recibo, Aporte, Espontáneo, Corrección, Pago o Sin origen), fecha, usuario, monto en columna Debe si el movimiento es DEBE o en columna Haber si es HABER, y saldo.

#### Scenario: Movimiento DEBE
- **WHEN** un movimiento es de tipo DEBE
- **THEN** su monto aparece en la columna Debe y la columna Haber queda vacía

#### Scenario: Movimiento HABER
- **WHEN** un movimiento es de tipo HABER
- **THEN** su monto aparece en la columna Haber y la columna Debe queda vacía

### Requirement: Filtros
El reporte SHALL permitir filtrar por cuenta y por rango de fechas (desde/hasta, inclusivos), de forma combinable.

#### Scenario: Filtro por cuenta y fechas
- **WHEN** el usuario elige una cuenta y un rango de fechas
- **THEN** solo se listan movimientos de esa cuenta dentro del rango

### Requirement: Fila expandible
Al expandir una fila el reporte SHALL mostrar los datos del recibo, pago, aporte, corrección o espontáneo asociado, si existe.

#### Scenario: Movimiento con detalle
- **WHEN** el usuario expande un movimiento que tiene un pago asociado
- **THEN** ve los datos del pago (comprobante, proveedor, descripción)

#### Scenario: Movimiento sin detalle
- **WHEN** el usuario expande un movimiento sin detalle
- **THEN** se indica que no tiene documento asociado

### Requirement: Detalle completo
El reporte SHALL ofrecer una vista de detalle con todos los datos del movimiento y de su documento asociado.

#### Scenario: Ver detalle
- **WHEN** el usuario pulsa Ver en un movimiento
- **THEN** se muestra un modal con fecha, tipo, cuenta, usuario, monto, moneda, saldo y los datos del documento asociado

### Requirement: Exportación a Excel
El reporte SHALL exportar a un archivo .xlsx toda la tabla que cumple los filtros vigentes (todas las páginas), con las mismas columnas del listado.

#### Scenario: Exportar con filtros
- **WHEN** el usuario pulsa "Exportar a Excel" con filtros activos
- **THEN** se descarga un .xlsx con todos los movimientos filtrados, no solo la página visible

### Requirement: Movimientos no eliminables
Ningún movimiento SHALL poder eliminarse por la API, el content-manager ni el reporte. Las bajas de pagos y correcciones que eliminan su propio movimiento siguen permitidas.

#### Scenario: Intento de baja
- **WHEN** se intenta eliminar un movimiento directamente
- **THEN** la operación es rechazada con un mensaje de error

#### Scenario: Baja de pago
- **WHEN** se da de baja un pago permitido
- **THEN** su movimiento se elimina como parte de esa operación
