# Spec Delta

## Purpose
Gestionar los bancos con los que opera la ONG y sus cuentas asociadas.

## ADDED Requirements

### Requirement: Registro de bancos
El sistema SHALL permitir crear, consultar, modificar y eliminar bancos con nombre obligatorio, y cuit y descripción opcionales.

#### Scenario: Crear un banco
- **WHEN** se crea un banco con nombre "Banco Nación"
- **THEN** el banco queda registrado y es consultable por la API

#### Scenario: Banco sin nombre
- **WHEN** se intenta crear un banco sin nombre
- **THEN** el sistema rechaza la solicitud con error de validación

### Requirement: Cuentas de un banco
El sistema SHALL exponer las cuentas que pertenecen a cada banco.

#### Scenario: Consultar cuentas de un banco
- **WHEN** se consulta un banco poblando sus cuentas
- **THEN** se devuelven las cuentas asociadas a él
