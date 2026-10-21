# Spec Delta

## Purpose
Gestionar las áreas de la ONG, que agrupan a los grupos.

## ADDED Requirements

### Requirement: Registro de áreas
El sistema SHALL permitir crear, consultar, modificar y eliminar áreas con un nombre obligatorio y una descripción opcional.

#### Scenario: Crear un área
- **WHEN** se crea un área con nombre "Norte"
- **THEN** el área queda registrada y es consultable por la API

#### Scenario: Área sin nombre
- **WHEN** se intenta crear un área sin nombre
- **THEN** el sistema rechaza la solicitud con error de validación

### Requirement: Grupos de un área
El sistema SHALL exponer los grupos que pertenecen a cada área.

#### Scenario: Consultar grupos de un área
- **WHEN** se consulta un área poblando sus grupos
- **THEN** se devuelven los grupos asociados a ella
