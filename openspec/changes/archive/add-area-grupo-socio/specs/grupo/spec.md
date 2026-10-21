# Spec Delta

## Purpose
Gestionar los grupos de la ONG, su pertenencia a un área y sus socios referentes (RSG y alterno).

## ADDED Requirements

### Requirement: Registro de grupos
El sistema SHALL permitir crear, consultar, modificar y eliminar grupos con nombre obligatorio, descripción y ubicación opcionales.

#### Scenario: Crear un grupo
- **WHEN** se crea un grupo con nombre y un área existente
- **THEN** el grupo queda registrado asociado a esa área

### Requirement: Pertenencia a un área
Cada grupo SHALL pertenecer exactamente a un área.

#### Scenario: Grupo sin área
- **WHEN** se intenta crear un grupo sin área
- **THEN** el sistema rechaza la solicitud con error de validación

### Requirement: Referentes RSG y alterno
Un grupo SHALL poder tener, de forma opcional, un socio referente `rsg` y un socio referente `alterno`. Un socio MUST NOT ser referente de más de un grupo en el mismo rol.

#### Scenario: Asignar referentes
- **WHEN** se asigna un socio como rsg y otro como alterno de un grupo
- **THEN** al consultar el grupo con sus relaciones se devuelven ambos socios

#### Scenario: Grupo sin referentes
- **WHEN** se crea un grupo sin rsg ni alterno
- **THEN** el grupo se registra correctamente con ambos campos vacíos

#### Scenario: Socio ya referente de otro grupo
- **WHEN** se asigna como rsg a un socio que ya es rsg de otro grupo
- **THEN** el sistema mantiene la relación uno a uno, quedando el socio como rsg solo del último grupo asignado
