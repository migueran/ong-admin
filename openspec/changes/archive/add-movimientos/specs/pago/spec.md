# Spec Delta

## Purpose
Registrar los pagos a proveedores como movimientos DEBE.

## ADDED Requirements

### Requirement: Pago a proveedor
El sistema SHALL permitir registrar un pago asociado a un movimiento de tipo DEBE y a un proveedor, con número de comprobante y fecha obligatorios, y descripción opcional.

#### Scenario: Crear un pago
- **WHEN** se crea un pago con un proveedor existente y un movimiento DEBE
- **THEN** el pago queda registrado y se puede consultar con su proveedor y movimiento

#### Scenario: Pago sin proveedor
- **WHEN** se intenta crear un pago sin proveedor
- **THEN** el sistema rechaza la solicitud con error de validación

#### Scenario: Movimiento de tipo HABER
- **WHEN** se intenta crear un pago con un movimiento HABER
- **THEN** el sistema rechaza la solicitud con error de validación

### Requirement: Pagos de un proveedor
El sistema SHALL permitir consultar los pagos de un proveedor.

#### Scenario: Filtrar por proveedor
- **WHEN** se consultan los pagos filtrando por un proveedor
- **THEN** se devuelven solo los pagos de ese proveedor
