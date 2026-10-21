# Spec Delta

## Purpose
Gestionar los socios de la ONG, su pertenencia a un grupo y su vínculo opcional con un usuario nativo de Strapi.

## ADDED Requirements

### Requirement: Registro de socios
El sistema SHALL permitir crear, consultar, modificar y eliminar socios con nombre y apellido obligatorios, y cuil, domicilio, descripción, mail y teléfono opcionales. El campo `active` SHALL ser booleano con valor por defecto verdadero.

#### Scenario: Crear un socio
- **WHEN** se crea un socio con nombre, apellido y un grupo existente
- **THEN** el socio queda registrado y activo

#### Scenario: Socio sin apellido
- **WHEN** se intenta crear un socio sin apellido
- **THEN** el sistema rechaza la solicitud con error de validación

### Requirement: Pertenencia a un grupo
Cada socio SHALL pertenecer exactamente a un grupo.

#### Scenario: Socio sin grupo
- **WHEN** se intenta crear un socio sin grupo
- **THEN** el sistema rechaza la solicitud con error de validación

### Requirement: Vínculo opcional con usuario de Strapi
Un socio SHALL poder estar vinculado, de forma opcional, a un usuario nativo de Strapi (users-permissions), y cada usuario MUST estar vinculado a lo sumo a un socio.

#### Scenario: Socio sin usuario
- **WHEN** se crea un socio sin usuario
- **THEN** el socio se registra correctamente

#### Scenario: Socio con usuario
- **WHEN** se crea un socio vinculado a un usuario existente
- **THEN** al consultar el socio con sus relaciones se devuelve ese usuario

#### Scenario: Usuario ya vinculado
- **WHEN** se vincula un usuario que ya pertenece a otro socio
- **THEN** el sistema mantiene la relación uno a uno, quedando el usuario vinculado solo al último socio
