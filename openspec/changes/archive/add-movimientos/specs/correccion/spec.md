# Spec Delta

## Purpose
Registrar correcciones, que son movimientos DEBE o HABER asociados al movimiento que corrigen.

## ADDED Requirements

### Requirement: Corrección de un movimiento
El sistema SHALL permitir registrar una corrección con fecha y tipo (`DEBE` o `HABER`) obligatorios, descripción opcional, su propio movimiento y el movimiento corregido. El tipo de la corrección MUST coincidir con el tipo de su movimiento.

#### Scenario: Corrección HABER
- **WHEN** se crea una corrección de tipo HABER con un movimiento HABER y un movimiento corregido existente
- **THEN** la corrección queda registrada asociada a ambos movimientos

#### Scenario: Corrección DEBE
- **WHEN** se crea una corrección de tipo DEBE con un movimiento DEBE y un movimiento corregido existente
- **THEN** la corrección queda registrada

#### Scenario: Tipo no coincide
- **WHEN** se crea una corrección de tipo DEBE con un movimiento HABER
- **THEN** el sistema rechaza la solicitud con error de validación

### Requirement: Movimiento corregido distinto
El movimiento corregido SHALL ser distinto del movimiento propio de la corrección.

#### Scenario: Autocorrección
- **WHEN** se crea una corrección cuyo movimiento corregido es su propio movimiento
- **THEN** el sistema rechaza la solicitud con error de validación
