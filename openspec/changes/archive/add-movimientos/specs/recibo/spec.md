# Spec Delta

## Purpose
Registrar los recibos emitidos (por ejemplo venta de libros) como movimientos HABER.

## ADDED Requirements

### Requirement: Recibo
El sistema SHALL permitir registrar un recibo asociado a un movimiento de tipo HABER, con número de comprobante y fecha obligatorios, y descripción opcional.

#### Scenario: Crear un recibo
- **WHEN** se crea un recibo con número de comprobante y un movimiento HABER
- **THEN** el recibo queda registrado

#### Scenario: Recibo sin comprobante
- **WHEN** se intenta crear un recibo sin número de comprobante
- **THEN** el sistema rechaza la solicitud con error de validación

#### Scenario: Movimiento de tipo DEBE
- **WHEN** se intenta crear un recibo con un movimiento DEBE
- **THEN** el sistema rechaza la solicitud con error de validación
