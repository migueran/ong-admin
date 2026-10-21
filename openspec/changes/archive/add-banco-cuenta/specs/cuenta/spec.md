# Spec Delta

## Purpose
Gestionar las cuentas de la ONG, bancarias o caja en efectivo, sobre las que se registrarán movimientos.

## ADDED Requirements

### Requirement: Registro de cuentas
El sistema SHALL permitir crear, consultar, modificar y eliminar cuentas con nombre obligatorio, y cbu y descripción opcionales.

#### Scenario: Crear una cuenta
- **WHEN** se crea una cuenta con nombre "Cuenta corriente"
- **THEN** la cuenta queda registrada

#### Scenario: Cuenta sin nombre
- **WHEN** se intenta crear una cuenta sin nombre
- **THEN** el sistema rechaza la solicitud con error de validación

### Requirement: Banco opcional
Una cuenta SHALL poder estar asociada, de forma opcional, a un banco; una cuenta sin banco representa una caja en efectivo.

#### Scenario: Cuenta bancaria
- **WHEN** se crea una cuenta asociada a un banco existente
- **THEN** al consultarla con sus relaciones se devuelve ese banco

#### Scenario: Caja en efectivo
- **WHEN** se crea una cuenta sin banco
- **THEN** la cuenta se registra correctamente con el banco vacío
