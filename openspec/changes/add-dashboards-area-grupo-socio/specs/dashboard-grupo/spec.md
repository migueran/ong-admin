# Spec Delta

## Purpose
Permitir gestionar los grupos desde el panel, incluyendo la creación de su área en el mismo formulario y la asignación de referentes.

## ADDED Requirements

### Requirement: Listado de grupos
El panel SHALL ofrecer una página "Grupos" que liste los grupos con nombre, área, ubicación y referentes RSG y alterno, paginados.

#### Scenario: Ver grupos
- **WHEN** un usuario autenticado abre la página de Grupos
- **THEN** ve el listado con el área de cada grupo

### Requirement: Alta de grupo con área existente o nueva
El formulario de grupo SHALL requerir nombre y un área, que puede elegirse entre las existentes o crearse desde el mismo formulario indicando su nombre y descripción opcional.

#### Scenario: Grupo con área existente
- **WHEN** el usuario completa el nombre, elige un área existente y guarda
- **THEN** el grupo se crea asociado a esa área

#### Scenario: Grupo con área nueva
- **WHEN** el usuario completa el nombre, elige "crear área nueva", indica su nombre y guarda
- **THEN** se crea el área y el grupo asociado a ella

#### Scenario: Falla al crear el grupo
- **WHEN** se creó el área nueva pero falla la creación del grupo
- **THEN** el área recién creada se elimina y se informa el error

#### Scenario: Sin área
- **WHEN** el usuario intenta guardar sin elegir ni crear un área
- **THEN** se muestra un error de validación

### Requirement: Referentes RSG y alterno
Al modificar un grupo, el formulario SHALL permitir elegir como RSG y como alterno, de forma opcional, a socios que pertenezcan a ese grupo; RSG y alterno MUST ser socios distintos.

#### Scenario: Asignar referentes
- **WHEN** el usuario elige un RSG y un alterno distintos entre los socios del grupo y guarda
- **THEN** el grupo muestra ambos referentes

#### Scenario: Mismo socio en ambos roles
- **WHEN** el usuario elige el mismo socio como RSG y alterno
- **THEN** se muestra un error de validación y no se guarda

### Requirement: Modificación de grupo
El formulario SHALL permitir editar nombre, descripción, ubicación y área.

#### Scenario: Cambiar de área
- **WHEN** el usuario cambia el área de un grupo y guarda
- **THEN** el listado muestra la nueva área

### Requirement: Baja de grupo
La página SHALL permitir eliminar un grupo previa confirmación. Si el grupo tiene socios, el sistema MUST impedir la baja e informar el motivo.

#### Scenario: Eliminar grupo sin socios
- **WHEN** el usuario confirma la baja de un grupo sin socios
- **THEN** el grupo desaparece del listado

#### Scenario: Eliminar grupo con socios
- **WHEN** el usuario intenta eliminar un grupo con socios
- **THEN** se informa que no se puede eliminar y el grupo se conserva
