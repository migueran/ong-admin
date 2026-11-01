## ADDED Requirements

### Requirement: Alta con movimiento HABER
El alta de Aporte, Espontáneo o Recibo SHALL crear en una misma transacción el detalle y su Movimiento con `type = HABER`, `currency = ARS`, `user` = admin logueado y `saldo` calculado. Estos campos MUST NOT mostrarse ni aceptarse desde el cliente.

#### Scenario: Alta de aporte
- **WHEN** el usuario elige grupo y cuenta, e ingresa monto y fecha
- **THEN** se crean el movimiento (HABER, ARS, usuario logueado) y el aporte vinculado

#### Scenario: Alta de espontáneo
- **WHEN** el usuario elige cuenta e ingresa monto, fecha y aportante (opcional)
- **THEN** se crean movimiento y espontáneo

#### Scenario: Alta de recibo
- **WHEN** el usuario elige cuenta e ingresa monto, fecha y nro de comprobante
- **THEN** se crean movimiento y recibo

#### Scenario: Fallo parcial
- **WHEN** falla la creación de cualquiera de los registros
- **THEN** no queda ningún registro parcial

#### Scenario: Valores forzados
- **WHEN** una petición envía `type`, `currency` o `user`
- **THEN** el servidor los ignora y aplica HABER, ARS y el usuario autenticado

### Requirement: Modificación limitada a cuenta
La modificación SHALL permitir cambiar únicamente la `cuenta` del movimiento asociado, recalculando el saldo. Todos los datos MUST ser visibles en el formulario de edición y en la vista. Cualquier otro cambio MUST rechazarse.

#### Scenario: Cambio de cuenta
- **WHEN** el usuario cambia la cuenta de un registro no bloqueado cuyo movimiento es el último de su cuenta
- **THEN** el movimiento pasa a la nueva cuenta y su saldo se recalcula

#### Scenario: Movimiento no es el último
- **WHEN** el movimiento no es el último de su cuenta
- **THEN** el cambio se rechaza con un mensaje explicativo

#### Scenario: Otro campo
- **WHEN** una petición modifica cualquier campo distinto de cuenta (o bloqueado)
- **THEN** la API responde error de validación

### Requirement: Bloqueo
`bloqueado` SHALL ser boolean con default `false` en Aporte, Espontáneo y Recibo. Un registro bloqueado MUST NOT poder modificarse, salvo para desbloquearlo.

#### Scenario: Modificar bloqueado
- **WHEN** se intenta cambiar la cuenta de un registro bloqueado
- **THEN** la operación se rechaza y la UI deshabilita la edición

### Requirement: Visualización de saldo y usuario
El `saldo` SHALL mostrarse solo en la vista y la modificación, nunca en el alta. Los listados SHALL mostrar el usuario del movimiento.

#### Scenario: Alta sin saldo
- **WHEN** se abre el formulario de alta
- **THEN** no se muestran saldo, tipo, moneda ni usuario

#### Scenario: Listado
- **WHEN** se abre cualquiera de los listados
- **THEN** cada fila muestra el usuario que registró el movimiento
