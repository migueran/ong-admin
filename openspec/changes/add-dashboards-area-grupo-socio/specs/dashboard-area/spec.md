# Spec Delta

## Purpose
Permitir a los usuarios del panel de administración gestionar las áreas de la ONG desde una pantalla dedicada.

## ADDED Requirements

### Requirement: Listado de áreas
El panel SHALL ofrecer una página "Áreas" que liste las áreas existentes con su nombre y descripción, paginadas.

#### Scenario: Ver áreas
- **WHEN** un usuario autenticado abre la página de Áreas
- **THEN** ve el listado de áreas existentes

### Requirement: Alta de área
La página SHALL permitir crear un área con nombre obligatorio y descripción opcional.

#### Scenario: Crear área
- **WHEN** el usuario completa el nombre y confirma
- **THEN** el área se crea y aparece en el listado

#### Scenario: Nombre vacío
- **WHEN** el usuario intenta guardar sin nombre
- **THEN** se muestra un error de validación y no se crea el área

### Requirement: Modificación de área
La página SHALL permitir editar el nombre y la descripción de un área.

#### Scenario: Editar área
- **WHEN** el usuario modifica el nombre de un área y guarda
- **THEN** el listado muestra el nombre actualizado

### Requirement: Baja de área
La página SHALL permitir eliminar un área previa confirmación. Si el área tiene grupos asociados, el sistema MUST impedir la baja e informar el motivo.

#### Scenario: Eliminar área sin grupos
- **WHEN** el usuario confirma la baja de un área sin grupos
- **THEN** el área desaparece del listado

#### Scenario: Eliminar área con grupos
- **WHEN** el usuario intenta eliminar un área que tiene grupos
- **THEN** se informa que no se puede eliminar y el área se conserva
