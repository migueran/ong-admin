## ADDED Requirements

### Requirement: Alta de corrección con movimiento
El alta SHALL crear en una misma operación la Corrección y su Movimiento. El usuario MUST seleccionar el movimiento a corregir y cargar cuenta, monto, fecha, descripción y tipo (Debe o Haber). El Movimiento MUST tener `currency = ARS`, `user` = usuario admin logueado y `saldo` calculado.

#### Scenario: Alta exitosa
- **WHEN** el usuario elige un movimiento a corregir, tipo Haber, cuenta, monto y fecha y guarda
- **THEN** se crean Movimiento (HABER, ARS, usuario logueado) y Corrección vinculados al movimiento corregido

#### Scenario: Fallo parcial
- **WHEN** falla la creación de cualquiera de los registros
- **THEN** no queda ningún registro parcial

#### Scenario: Valores forzados
- **WHEN** una petición envía `currency` o `user` distintos
- **THEN** el servidor los ignora y aplica ARS y el usuario autenticado

### Requirement: Modificación limitada a cuenta
La modificación SHALL permitir cambiar únicamente la `cuenta` del movimiento de la corrección, recalculando el saldo. Cualquier otro campo MUST rechazarse.

#### Scenario: Cambio de cuenta
- **WHEN** el usuario cambia la cuenta de una corrección no bloqueada cuyo movimiento es el último de su cuenta
- **THEN** el movimiento pasa a la nueva cuenta y su saldo se recalcula

#### Scenario: Otro campo
- **WHEN** una petición modifica monto, fecha, tipo o movimiento corregido
- **THEN** la API responde error de validación

### Requirement: Bloqueo de corrección
`Correccion.bloqueado` SHALL ser boolean con default `false`. Una corrección bloqueada MUST NOT poder modificarse ni eliminarse.

#### Scenario: Corrección bloqueada
- **WHEN** se intenta modificar o eliminar una corrección con `bloqueado = true`
- **THEN** la operación es rechazada

### Requirement: Baja de corrección
La baja SHALL eliminar también su movimiento, solo si no está bloqueada y el movimiento es el último de su cuenta.

#### Scenario: Movimiento intermedio
- **WHEN** el movimiento no es el último de su cuenta
- **THEN** la baja es rechazada con mensaje explicativo

### Requirement: Visualización de saldo, usuario y moneda
El `saldo` SHALL mostrarse solo en vista y modificación. El usuario SHALL mostrarse en los listados de correcciones y NO en el formulario. La moneda MUST ser ARS y no editable.

#### Scenario: Formulario de alta
- **WHEN** el usuario abre el alta
- **THEN** no ve saldo ni usuario, y la moneda no es editable

#### Scenario: Listado
- **WHEN** se ve el listado de correcciones
- **THEN** cada fila muestra el usuario que la registró
