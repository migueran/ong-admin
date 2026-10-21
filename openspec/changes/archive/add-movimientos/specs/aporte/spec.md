# Spec Delta

## Purpose
Registrar los aportes que realizan los grupos a la sede nacional como movimientos HABER.

## ADDED Requirements

### Requirement: Aporte de grupo
El sistema SHALL permitir registrar un aporte asociado a un movimiento de tipo HABER y a un grupo, con fecha obligatoria y descripción opcional.

#### Scenario: Crear un aporte
- **WHEN** se crea un aporte con un movimiento HABER y un grupo existente
- **THEN** el aporte queda registrado y se puede consultar con su movimiento y grupo

#### Scenario: Movimiento de tipo DEBE
- **WHEN** se intenta crear un aporte con un movimiento DEBE
- **THEN** el sistema rechaza la solicitud con error de validación

#### Scenario: Aporte sin grupo
- **WHEN** se intenta crear un aporte sin grupo
- **THEN** el sistema rechaza la solicitud con error de validación

### Requirement: Historial por grupo
El sistema SHALL permitir consultar los aportes de un grupo.

#### Scenario: Filtrar por grupo
- **WHEN** se consultan los aportes filtrando por un grupo
- **THEN** se devuelven solo los aportes de ese grupo
