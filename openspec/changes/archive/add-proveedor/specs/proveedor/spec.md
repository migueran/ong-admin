# Spec Delta

## Purpose
Gestionar los proveedores a los que la ONG realiza pagos.

## ADDED Requirements

### Requirement: Registro de proveedores
El sistema SHALL permitir crear, consultar, modificar y eliminar proveedores con nombre obligatorio, y cuit, domicilio, mail, teléfono y descripción opcionales.

#### Scenario: Crear un proveedor
- **WHEN** se crea un proveedor con nombre "Imprenta SA"
- **THEN** el proveedor queda registrado y es consultable por la API

#### Scenario: Proveedor sin nombre
- **WHEN** se intenta crear un proveedor sin nombre
- **THEN** el sistema rechaza la solicitud con error de validación

#### Scenario: Mail inválido
- **WHEN** se crea un proveedor con un mail con formato inválido
- **THEN** el sistema rechaza la solicitud con error de validación
