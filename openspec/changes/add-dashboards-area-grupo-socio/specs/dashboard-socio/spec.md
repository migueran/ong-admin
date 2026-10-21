# Spec Delta

## Purpose
Permitir gestionar los socios desde el panel, eligiendo su grupo existente o creándolo (junto con su área si hace falta) desde el mismo formulario.

## ADDED Requirements

### Requirement: Listado de socios
El panel SHALL ofrecer una página "Socios" que liste los socios con nombre, apellido, grupo, estado activo y usuario vinculado, paginados y con filtro por grupo y por estado activo.

#### Scenario: Ver socios
- **WHEN** un usuario autenticado abre la página de Socios
- **THEN** ve el listado de socios con su grupo

#### Scenario: Filtrar por grupo
- **WHEN** el usuario filtra por un grupo
- **THEN** solo se listan los socios de ese grupo

### Requirement: Alta de socio con grupo existente o nuevo
El formulario de socio SHALL requerir nombre, apellido y un grupo, que puede elegirse entre los existentes o crearse desde el mismo formulario indicando su nombre y un área (existente o nueva creada en línea).

#### Scenario: Socio con grupo existente
- **WHEN** el usuario completa nombre, apellido, elige un grupo existente y guarda
- **THEN** el socio se crea asociado a ese grupo y activo

#### Scenario: Socio con grupo nuevo
- **WHEN** el usuario elige "crear grupo nuevo", indica su nombre y un área existente y guarda
- **THEN** se crea el grupo y el socio asociado a él

#### Scenario: Socio con grupo y área nuevos
- **WHEN** el usuario crea un grupo nuevo con un área nueva y guarda
- **THEN** se crean el área, el grupo y el socio, correctamente asociados

#### Scenario: Falla parcial
- **WHEN** se crearon área o grupo nuevos pero falla la creación del socio
- **THEN** los registros recién creados en ese envío se eliminan y se informa el error

### Requirement: Datos del socio y usuario opcional
El formulario SHALL permitir cargar cuil, domicilio, descripción, mail, teléfono y estado activo, y vincular opcionalmente un usuario de Strapi que no esté vinculado a otro socio.

#### Scenario: Socio sin usuario
- **WHEN** el usuario guarda un socio sin elegir usuario
- **THEN** el socio se crea sin usuario vinculado

#### Scenario: Usuario ya vinculado
- **WHEN** el usuario elige un usuario ya vinculado a otro socio
- **THEN** ese usuario no está disponible para elegir

### Requirement: Modificación de socio
El formulario SHALL permitir editar todos los datos del socio, incluido su grupo.

#### Scenario: Cambiar de grupo
- **WHEN** el usuario cambia el grupo de un socio y guarda
- **THEN** el listado muestra el nuevo grupo

### Requirement: Baja de socio
La página SHALL permitir eliminar un socio previa confirmación. Si el socio es RSG o alterno de un grupo, el sistema MUST impedir la baja e informar el motivo.

#### Scenario: Eliminar socio común
- **WHEN** el usuario confirma la baja de un socio que no es referente
- **THEN** el socio desaparece del listado

#### Scenario: Eliminar socio referente
- **WHEN** el usuario intenta eliminar un socio que es RSG o alterno
- **THEN** se informa que no se puede eliminar y el socio se conserva
