# Spec Delta

## Purpose
Registrar los aportes espontáneos y anónimos recibidos por la ONG como movimientos HABER.

## ADDED Requirements

### Requirement: Aporte espontáneo
El sistema SHALL permitir registrar un aporte espontáneo asociado a un movimiento de tipo HABER, con fecha obligatoria, y descripción y aportante opcionales.

#### Scenario: Crear un espontáneo anónimo
- **WHEN** se crea un espontáneo con un movimiento HABER y sin aportante
- **THEN** el espontáneo queda registrado

#### Scenario: Movimiento de tipo DEBE
- **WHEN** se intenta crear un espontáneo con un movimiento DEBE
- **THEN** el sistema rechaza la solicitud con error de validación
