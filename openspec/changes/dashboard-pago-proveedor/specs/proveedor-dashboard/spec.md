## ADDED Requirements

### Requirement: Gestión de proveedores
El panel admin SHALL ofrecer un dashboard de Proveedores con listado paginado, vista de detalle, alta, modificación y baja.

#### Scenario: Alta de proveedor
- **WHEN** el usuario completa nombre (obligatorio) y datos opcionales y guarda
- **THEN** se crea el proveedor con `bloqueado = false`

#### Scenario: Lectura
- **WHEN** el usuario abre un proveedor del listado
- **THEN** ve todos sus datos en modo solo lectura

#### Scenario: Baja con pagos asociados
- **WHEN** el usuario elimina un proveedor que tiene pagos
- **THEN** la baja es rechazada con un mensaje de error

### Requirement: Bloqueo de proveedor
`Proveedor.bloqueado` SHALL ser boolean con default `false`. Un proveedor bloqueado MUST NOT poder modificarse ni eliminarse, tanto en UI como en la API.

#### Scenario: Modificar proveedor bloqueado
- **WHEN** se intenta actualizar un proveedor con `bloqueado = true`
- **THEN** la API responde error de validación y la UI deshabilita la edición

#### Scenario: Desbloqueo
- **WHEN** el usuario envía `bloqueado = false` sobre un proveedor bloqueado sin otros cambios
- **THEN** el cambio se acepta (única modificación permitida)
